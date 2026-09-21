-- Role segregation is additive so existing WashNow installations can upgrade safely.
create type public.app_role as enum ('guest', 'customer', 'worker', 'owner', 'super_admin');

alter table public.profiles add column app_role public.app_role not null default 'customer';
update public.profiles set app_role = case role::text
  when 'business' then 'owner'::public.app_role
  when 'admin' then 'super_admin'::public.app_role
  else 'customer'::public.app_role
end;

update public.organization_members set member_role = 'owner' where member_role = 'manager';
alter table public.organization_members drop constraint if exists organization_members_member_role_check;
alter table public.organization_members add constraint organization_members_member_role_check check (member_role in ('owner', 'worker'));

update public.organization_invitations set member_role = 'owner' where member_role = 'manager';
alter table public.organization_invitations drop constraint if exists organization_invitations_member_role_check;
alter table public.organization_invitations add constraint organization_invitations_member_role_check check (member_role in ('owner', 'worker'));

alter table public.bookings add column assigned_worker_id uuid references public.profiles(id) on delete set null;
create index bookings_assigned_worker_idx on public.bookings(assigned_worker_id, starts_at) where assigned_worker_id is not null;

create or replace function public.current_app_role() returns public.app_role
language sql stable security definer set search_path = public as $$
  select case auth.jwt() ->> 'app_role'
    when 'guest' then 'guest'::public.app_role
    when 'customer' then 'customer'::public.app_role
    when 'worker' then 'worker'::public.app_role
    when 'owner' then 'owner'::public.app_role
    when 'super_admin' then 'super_admin'::public.app_role
    else coalesce((select p.app_role from public.profiles p where p.id = auth.uid()), 'guest'::public.app_role)
  end
$$;

create or replace function public.is_station_owner(p_station_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(
    select 1 from public.stations s
    join public.organization_members m on m.organization_id = s.organization_id
    where s.id = p_station_id and m.user_id = auth.uid() and m.member_role = 'owner'
  )
$$;

create or replace function public.is_station_worker(p_station_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(
    select 1 from public.stations s
    join public.organization_members m on m.organization_id = s.organization_id
    where s.id = p_station_id and m.user_id = auth.uid() and m.member_role = 'worker'
  )
$$;

-- Supabase Custom Access Token Hook. Enable this function in Auth > Hooks.
create or replace function public.custom_access_token_hook(event jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  claims jsonb;
  resolved_role public.app_role;
begin
  select p.app_role into resolved_role from public.profiles p where p.id = (event ->> 'user_id')::uuid;
  claims := event -> 'claims';
  claims := jsonb_set(claims, '{app_role}', to_jsonb(coalesce(resolved_role, 'customer'::public.app_role)::text));
  return jsonb_set(event, '{claims}', claims);
end;
$$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook(jsonb) from authenticated, anon, public;
revoke all on function public.current_app_role() from public;
revoke all on function public.is_station_owner(uuid) from public;
revoke all on function public.is_station_worker(uuid) from public;
grant execute on function public.current_app_role() to authenticated, anon;
grant execute on function public.is_station_owner(uuid) to authenticated;
grant execute on function public.is_station_worker(uuid) to authenticated;

-- Replace legacy booking policies with the segregated role model.
drop policy if exists bookings_customer_read on public.bookings;
drop policy if exists bookings_business_read on public.bookings;
drop policy if exists bookings_admin_read on public.bookings;
drop policy if exists bookings_business_update on public.bookings;

create policy bookings_super_admin_all on public.bookings for all
  using (public.current_app_role() = 'super_admin')
  with check (public.current_app_role() = 'super_admin');
create policy bookings_owner_all on public.bookings for all
  using (public.current_app_role() = 'owner' and public.is_station_owner(station_id))
  with check (public.current_app_role() = 'owner' and public.is_station_owner(station_id));
create policy bookings_worker_update on public.bookings for update
  using (public.current_app_role() = 'worker' and public.is_station_worker(station_id))
  with check (public.current_app_role() = 'worker' and public.is_station_worker(station_id));
create policy bookings_customer_read_new on public.bookings for select
  using (public.current_app_role() = 'customer' and customer_id = auth.uid());
create policy bookings_customer_insert on public.bookings for insert
  with check (public.current_app_role() = 'customer' and customer_id = auth.uid());

create or replace function public.enforce_booking_update_scope() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.current_app_role() = 'worker' then
    if (to_jsonb(new) - array['status','version','updated_at']) is distinct from (to_jsonb(old) - array['status','version','updated_at']) then
      raise exception 'Workers may update booking status only';
    end if;
    if not ((old.status = 'confirmed' and new.status = 'washing')
      or (old.status = 'washing' and new.status = 'ready')
      or (old.status = 'ready' and new.status = 'completed')) then
      raise exception 'Invalid worker status transition';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists bookings_enforce_update_scope on public.bookings;
create trigger bookings_enforce_update_scope before update on public.bookings
for each row execute function public.enforce_booking_update_scope();

create or replace function public.enforce_booking_insert_scope() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.current_app_role() = 'customer' and new.customer_id <> auth.uid() then raise exception 'Customers may create only their own bookings'; end if;
  if public.current_app_role() = 'worker' and (new.customer_id is not null or not public.is_station_worker(new.station_id)) then raise exception 'Workers may create station walk-in washes only'; end if;
  if public.current_app_role() = 'owner' and not public.is_station_owner(new.station_id) then raise exception 'Owners may create bookings only for their stations'; end if;
  if public.current_app_role() = 'guest' then raise exception 'Authentication required'; end if;
  return new;
end;
$$;

drop trigger if exists bookings_enforce_insert_scope on public.bookings;
create trigger bookings_enforce_insert_scope before insert on public.bookings
for each row execute function public.enforce_booking_insert_scope();

-- Super admins receive explicit RLS authority across the application schema.
create policy profiles_super_admin_all on public.profiles for all using (public.current_app_role() = 'super_admin') with check (public.current_app_role() = 'super_admin');
create policy profiles_owner_read_team on public.profiles for select using (
  public.current_app_role() = 'owner' and exists (
    select 1 from public.organization_members mine
    join public.organization_members teammate on teammate.organization_id = mine.organization_id
    where mine.user_id = auth.uid() and mine.member_role = 'owner' and teammate.user_id = profiles.id
  )
);
create policy organizations_super_admin_all on public.organizations for all using (public.current_app_role() = 'super_admin') with check (public.current_app_role() = 'super_admin');
create policy organization_members_super_admin_all on public.organization_members for all using (public.current_app_role() = 'super_admin') with check (public.current_app_role() = 'super_admin');
create policy stations_super_admin_all on public.stations for all using (public.current_app_role() = 'super_admin') with check (public.current_app_role() = 'super_admin');
create policy bays_super_admin_all on public.bays for all using (public.current_app_role() = 'super_admin') with check (public.current_app_role() = 'super_admin');
create policy services_super_admin_all on public.services for all using (public.current_app_role() = 'super_admin') with check (public.current_app_role() = 'super_admin');
create policy vehicles_super_admin_all on public.vehicles for all using (public.current_app_role() = 'super_admin') with check (public.current_app_role() = 'super_admin');
create policy booking_events_super_admin_all on public.booking_events for all using (public.current_app_role() = 'super_admin') with check (public.current_app_role() = 'super_admin');
create policy payments_super_admin_all on public.payments for all using (public.current_app_role() = 'super_admin') with check (public.current_app_role() = 'super_admin');
create policy audit_logs_super_admin_all on public.audit_logs for all using (public.current_app_role() = 'super_admin') with check (public.current_app_role() = 'super_admin');
create policy availability_slots_super_admin_all on public.availability_slots for all using (public.current_app_role() = 'super_admin') with check (public.current_app_role() = 'super_admin');
create policy organization_invitations_super_admin_all on public.organization_invitations for all using (public.current_app_role() = 'super_admin') with check (public.current_app_role() = 'super_admin');
create policy customer_preferences_super_admin_all on public.customer_preferences for all using (public.current_app_role() = 'super_admin') with check (public.current_app_role() = 'super_admin');

drop policy if exists stations_manage on public.stations;
create policy stations_owner_manage on public.stations for update
  using (public.current_app_role() = 'owner' and public.is_station_owner(id))
  with check (public.current_app_role() = 'owner' and public.is_station_owner(id));
create policy services_owner_all on public.services for all
  using (public.current_app_role() = 'owner' and public.is_station_owner(station_id))
  with check (public.current_app_role() = 'owner' and public.is_station_owner(station_id));
create policy bays_owner_all on public.bays for all
  using (public.current_app_role() = 'owner' and public.is_station_owner(station_id))
  with check (public.current_app_role() = 'owner' and public.is_station_owner(station_id));

grant select, insert, update, delete on all tables in schema public to authenticated;

create or replace function public.enforce_profile_update_scope() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.current_app_role() <> 'super_admin'
    and (to_jsonb(new) - array['full_name','phone','updated_at']) is distinct from (to_jsonb(old) - array['full_name','phone','updated_at'])
  then raise exception 'Only profile contact fields may be changed'; end if;
  return new;
end;
$$;

drop trigger if exists profiles_enforce_update_scope on public.profiles;
create trigger profiles_enforce_update_scope before update on public.profiles
for each row execute function public.enforce_profile_update_scope();

drop function if exists public.get_visible_bookings();
create function public.get_visible_bookings()
returns table (
  id uuid, status public.booking_status, starts_at timestamptz, total_millimes integer, version integer,
  station_name text, bay_name text, service_name text, customer_name text,
  vehicle_make text, vehicle_model text, vehicle_plate text, vehicle_color text, walk_in boolean,
  assigned_worker_id uuid
) language sql stable security definer set search_path = public as $$
  select b.id, b.status, b.starts_at, b.total_millimes, b.version, s.name, bay.name, svc.name,
    case when public.current_app_role() = 'super_admin' then p.full_name else null end,
    coalesce(v.make, ''), coalesce(v.model, b.walk_in_model), coalesce(v.plate, b.walk_in_plate), coalesce(v.color, b.walk_in_color),
    b.customer_id is null, b.assigned_worker_id
  from public.bookings b
  join public.stations s on s.id = b.station_id
  join public.bays bay on bay.id = b.bay_id
  join public.services svc on svc.id = b.service_id
  left join public.vehicles v on v.id = b.vehicle_id
  left join public.profiles p on p.id = b.customer_id
  where (public.current_app_role() = 'customer' and b.customer_id = auth.uid())
    or (public.current_app_role() = 'owner' and public.is_station_owner(b.station_id))
    or public.current_app_role() = 'super_admin'
  order by b.starts_at desc
$$;

create function public.get_worker_queue()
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
    and b.status in ('confirmed', 'washing', 'ready')
  order by b.starts_at
$$;

create or replace function public.transition_booking(p_booking_id uuid, p_to_status public.booking_status, p_expected_version integer)
returns void language plpgsql security definer set search_path = public as $$
declare current_booking public.bookings%rowtype;
begin
  select * into current_booking from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Booking not found'; end if;
  if current_booking.version <> p_expected_version then raise exception 'Booking was updated by another user'; end if;
  if public.current_app_role() = 'worker' and not public.is_station_worker(current_booking.station_id) then raise exception 'Worker station access required'; end if;
  if public.current_app_role() = 'owner' and not public.is_station_owner(current_booking.station_id) then raise exception 'Owner station access required'; end if;
  if public.current_app_role() not in ('worker','owner','super_admin') then raise exception 'Not authorized'; end if;
  if public.current_app_role() = 'worker' and not ((current_booking.status = 'confirmed' and p_to_status = 'washing') or (current_booking.status = 'washing' and p_to_status = 'ready') or (current_booking.status = 'ready' and p_to_status = 'completed')) then raise exception 'Invalid worker transition'; end if;
  update public.bookings set status = p_to_status, version = version + 1 where id = p_booking_id;
  insert into public.booking_events(booking_id, actor_id, from_status, to_status) values(p_booking_id, auth.uid(), current_booking.status, p_to_status);
end;
$$;

create function public.reassign_booking(p_booking_id uuid, p_worker_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare target_station uuid;
begin
  select station_id into target_station from public.bookings where id = p_booking_id;
  if public.current_app_role() <> 'super_admin' and not public.is_station_owner(target_station) then raise exception 'Owner access required'; end if;
  if p_worker_id is not null and not exists(
    select 1 from public.organization_members m join public.stations s on s.organization_id = m.organization_id
    where s.id = target_station and m.user_id = p_worker_id and m.member_role = 'worker'
  ) then raise exception 'Worker does not belong to this station'; end if;
  update public.bookings set assigned_worker_id = p_worker_id, version = version + 1 where id = p_booking_id;
  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata) values(auth.uid(), 'booking.reassigned', 'booking', p_booking_id, jsonb_build_object('worker_id', p_worker_id));
end;
$$;

create or replace function public.invite_organization_member(p_organization_id uuid, p_email text, p_member_role text)
returns uuid language plpgsql security definer set search_path = public as $$
declare invitation_id uuid;
begin
  if p_member_role not in ('owner', 'worker') then raise exception 'Invalid member role'; end if;
  if p_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then raise exception 'Invalid email'; end if;
  if public.current_app_role() <> 'super_admin' and not exists(select 1 from public.organization_members m where m.organization_id = p_organization_id and m.user_id = auth.uid() and m.member_role = 'owner') then raise exception 'Owner permission required'; end if;
  insert into public.organization_invitations(organization_id, email, member_role, invited_by)
    values(p_organization_id, lower(trim(p_email)), p_member_role, auth.uid())
    on conflict (organization_id, email) do update set member_role = excluded.member_role, status = 'pending', invited_by = auth.uid(), created_at = now()
    returning id into invitation_id;
  return invitation_id;
end;
$$;

revoke all on function public.get_visible_bookings() from public;
revoke all on function public.get_worker_queue() from public;
revoke all on function public.reassign_booking(uuid, uuid) from public;
grant execute on function public.get_visible_bookings() to authenticated;
grant execute on function public.get_worker_queue() to authenticated;
grant execute on function public.reassign_booking(uuid, uuid) to authenticated;
