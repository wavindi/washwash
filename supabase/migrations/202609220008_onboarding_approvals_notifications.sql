-- First-login onboarding and operational notification workflow.
alter table public.profiles
  add column if not exists onboarding_completed boolean not null default false;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete cascade,
  type text not null check (type in ('booking_approved', 'booking_assigned', 'booking_status')),
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_recipient_idx
  on public.notifications(recipient_id, created_at desc);

alter table public.notifications enable row level security;

create policy notifications_read_own on public.notifications for select
  using (recipient_id = auth.uid() or public.current_app_role() = 'super_admin');
create policy notifications_update_own on public.notifications for update
  using (recipient_id = auth.uid() or public.current_app_role() = 'super_admin')
  with check (recipient_id = auth.uid() or public.current_app_role() = 'super_admin');
create policy notifications_super_admin_all on public.notifications for all
  using (public.current_app_role() = 'super_admin')
  with check (public.current_app_role() = 'super_admin');

grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Allow a user to finish only their own onboarding without opening role fields.
create or replace function public.enforce_profile_update_scope() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.current_app_role() <> 'super_admin'
    and (to_jsonb(new) - array['full_name','phone','onboarding_completed','updated_at'])
      is distinct from (to_jsonb(old) - array['full_name','phone','onboarding_completed','updated_at'])
  then raise exception 'Only profile contact and onboarding fields may be changed'; end if;
  return new;
end;
$$;

create or replace function public.get_worker_queue()
returns table (
  id uuid, status public.booking_status, starts_at timestamptz, version integer,
  station_name text, bay_name text, service_name text,
  vehicle_make text, vehicle_model text, vehicle_plate text, vehicle_color text, walk_in boolean,
  assigned_worker_id uuid
) language sql stable security definer set search_path = public as $$
  select b.id, b.status, b.starts_at, b.version, s.name, bay.name, svc.name,
    coalesce(v.make, ''), coalesce(v.model, b.walk_in_model), coalesce(v.plate, b.walk_in_plate), coalesce(v.color, b.walk_in_color),
    b.customer_id is null, b.assigned_worker_id
  from public.bookings b
  join public.stations s on s.id = b.station_id
  join public.bays bay on bay.id = b.bay_id
  join public.services svc on svc.id = b.service_id
  left join public.vehicles v on v.id = b.vehicle_id
  where public.current_app_role() = 'worker'
    and public.is_station_worker(b.station_id)
    and b.status in ('pending', 'confirmed', 'washing', 'ready')
  order by b.starts_at
$$;

create or replace function public.enforce_booking_update_scope() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.current_app_role() = 'worker' then
    if (to_jsonb(new) - array['status','version','updated_at']) is distinct from (to_jsonb(old) - array['status','version','updated_at']) then
      raise exception 'Workers may update booking status only';
    end if;
    if not ((old.status = 'pending' and new.status = 'confirmed')
      or (old.status = 'confirmed' and new.status = 'washing')
      or (old.status = 'washing' and new.status = 'ready')
      or (old.status = 'ready' and new.status = 'completed')) then
      raise exception 'Invalid worker status transition';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.transition_booking(p_booking_id uuid, p_to_status public.booking_status, p_expected_version integer)
returns void language plpgsql security definer set search_path = public as $$
declare current_booking public.bookings%rowtype;
declare vehicle_label text;
begin
  select * into current_booking from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Booking not found'; end if;
  if current_booking.version <> p_expected_version then raise exception 'Booking was updated by another user'; end if;
  if public.current_app_role() = 'worker' and not public.is_station_worker(current_booking.station_id) then raise exception 'Worker station access required'; end if;
  if public.current_app_role() = 'owner' and not public.is_station_owner(current_booking.station_id) then raise exception 'Owner station access required'; end if;
  if public.current_app_role() not in ('worker','owner','super_admin') then raise exception 'Not authorized'; end if;
  if public.current_app_role() = 'worker' and not ((current_booking.status = 'pending' and p_to_status = 'confirmed') or (current_booking.status = 'confirmed' and p_to_status = 'washing') or (current_booking.status = 'washing' and p_to_status = 'ready') or (current_booking.status = 'ready' and p_to_status = 'completed')) then raise exception 'Invalid worker transition'; end if;

  update public.bookings set status = p_to_status, version = version + 1 where id = p_booking_id;
  insert into public.booking_events(booking_id, actor_id, from_status, to_status) values(p_booking_id, auth.uid(), current_booking.status, p_to_status);

  if public.current_app_role() = 'worker' and current_booking.status = 'pending' and p_to_status = 'confirmed' then
    select coalesce(v.make || ' ' || v.model || ' · ' || v.plate, current_booking.walk_in_model || ' · ' || current_booking.walk_in_plate, 'Véhicule')
      into vehicle_label from public.vehicles v where v.id = current_booking.vehicle_id;
    insert into public.notifications(recipient_id, booking_id, type, title, body)
      select m.user_id, current_booking.id, 'booking_approved', 'Réservation approuvée',
        coalesce(vehicle_label, 'Véhicule') || ' a été approuvé par un travailleur.'
      from public.stations s
      join public.organization_members m on m.organization_id = s.organization_id and m.member_role = 'owner'
      where s.id = current_booking.station_id;
  end if;
end;
$$;

create or replace function public.reassign_booking(p_booking_id uuid, p_worker_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare target_station uuid;
declare booking_time timestamptz;
begin
  select station_id, starts_at into target_station, booking_time from public.bookings where id = p_booking_id;
  if public.current_app_role() <> 'super_admin' and not public.is_station_owner(target_station) then raise exception 'Owner access required'; end if;
  if p_worker_id is not null and not exists(
    select 1 from public.organization_members m join public.stations s on s.organization_id = m.organization_id
    where s.id = target_station and m.user_id = p_worker_id and m.member_role = 'worker'
  ) then raise exception 'Worker does not belong to this station'; end if;
  update public.bookings set assigned_worker_id = p_worker_id, version = version + 1 where id = p_booking_id;
  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata) values(auth.uid(), 'booking.reassigned', 'booking', p_booking_id, jsonb_build_object('worker_id', p_worker_id));
  if p_worker_id is not null then
    insert into public.notifications(recipient_id, booking_id, type, title, body)
      values(p_worker_id, p_booking_id, 'booking_assigned', 'Nouveau lavage affecté', 'Un lavage prévu le ' || to_char(booking_time at time zone 'Africa/Tunis', 'DD/MM à HH24:MI') || ' vous a été affecté.');
  end if;
end;
$$;
