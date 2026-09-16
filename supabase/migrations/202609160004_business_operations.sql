alter table public.organization_members drop constraint if exists organization_members_member_role_check;
update public.organization_members set member_role = 'worker' where member_role = 'staff';
alter table public.organization_members add constraint organization_members_member_role_check
  check (member_role in ('owner', 'manager', 'worker'));

alter table public.bookings alter column customer_id drop not null;
alter table public.bookings alter column vehicle_id drop not null;
alter table public.bookings add column walk_in_plate text;
alter table public.bookings add column walk_in_model text;
alter table public.bookings add column walk_in_color text;
alter table public.bookings add constraint booking_vehicle_source check (
  (customer_id is not null and vehicle_id is not null and walk_in_plate is null)
  or (customer_id is null and vehicle_id is null and walk_in_plate is not null and walk_in_model is not null)
);

create table public.availability_slots (
  id uuid primary key default gen_random_uuid(),
  station_id uuid not null references public.stations(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  visible boolean not null default true,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  unique (station_id, starts_at, ends_at)
);

create table public.organization_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email text not null,
  member_role text not null check (member_role in ('manager', 'worker')),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  invited_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (organization_id, email)
);

create index availability_slots_station_time_idx on public.availability_slots(station_id, starts_at);

alter table public.availability_slots enable row level security;
alter table public.organization_invitations enable row level security;

create policy availability_slots_read on public.availability_slots for select using (
  visible or public.current_role() = 'admin' or exists (
    select 1 from public.stations s where s.id = station_id and public.is_org_member(s.organization_id)
  )
);
create policy organization_invitations_read on public.organization_invitations for select using (
  public.current_role() = 'admin' or public.is_org_member(organization_id)
);

grant select on public.availability_slots to anon, authenticated;
grant select on public.organization_invitations to authenticated;

create function public.validate_customer_availability() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.current_role() = 'customer'
    and exists(select 1 from public.availability_slots a where a.station_id = new.station_id and a.starts_at >= now())
    and not exists(select 1 from public.availability_slots a where a.station_id = new.station_id and a.starts_at = new.starts_at and a.visible)
  then raise exception 'This time is not available to customers'; end if;
  return new;
end;
$$;

create trigger bookings_validate_customer_availability
before insert or update of starts_at on public.bookings
for each row execute function public.validate_customer_availability();

create function public.get_visible_bookings()
returns table (
  id uuid,
  status public.booking_status,
  starts_at timestamptz,
  total_millimes integer,
  version integer,
  station_name text,
  bay_name text,
  service_name text,
  customer_name text,
  vehicle_make text,
  vehicle_model text,
  vehicle_plate text,
  vehicle_color text,
  walk_in boolean
) language sql stable security definer set search_path = public as $$
  select
    b.id, b.status, b.starts_at, b.total_millimes, b.version,
    s.name, bay.name, svc.name,
    case when public.current_role() = 'business' then null else p.full_name end,
    coalesce(v.make, ''), coalesce(v.model, b.walk_in_model), coalesce(v.plate, b.walk_in_plate), coalesce(v.color, b.walk_in_color),
    b.customer_id is null
  from public.bookings b
  join public.stations s on s.id = b.station_id
  join public.bays bay on bay.id = b.bay_id
  join public.services svc on svc.id = b.service_id
  left join public.vehicles v on v.id = b.vehicle_id
  left join public.profiles p on p.id = b.customer_id
  where
    (public.current_role() = 'customer' and b.customer_id = auth.uid())
    or (public.current_role() = 'business' and public.is_org_member(s.organization_id))
    or public.current_role() = 'admin'
  order by b.starts_at desc
$$;

create function public.create_availability_slot(p_station_id uuid, p_starts_at timestamptz, p_ends_at timestamptz, p_visible boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  organization_id uuid;
  slot_id uuid;
begin
  select s.organization_id into organization_id from public.stations s where s.id = p_station_id;
  if not exists (
    select 1 from public.organization_members m
    where m.organization_id = organization_id and m.user_id = auth.uid() and m.member_role in ('owner', 'manager')
  ) and public.current_role() <> 'admin' then raise exception 'Owner or manager permission required'; end if;
  if p_starts_at < now() or p_ends_at <= p_starts_at then raise exception 'Invalid availability window'; end if;
  insert into public.availability_slots(station_id, starts_at, ends_at, visible, created_by)
    values(p_station_id, p_starts_at, p_ends_at, p_visible, auth.uid()) returning id into slot_id;
  return slot_id;
end;
$$;

create function public.set_availability_visibility(p_slot_id uuid, p_visible boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  organization_id uuid;
begin
  select s.organization_id into organization_id from public.availability_slots a join public.stations s on s.id = a.station_id where a.id = p_slot_id;
  if not exists (
    select 1 from public.organization_members m
    where m.organization_id = organization_id and m.user_id = auth.uid() and m.member_role in ('owner', 'manager')
  ) and public.current_role() <> 'admin' then raise exception 'Owner or manager permission required'; end if;
  update public.availability_slots set visible = p_visible where id = p_slot_id;
end;
$$;

create function public.create_manual_wash(
  p_station_id uuid, p_service_id uuid, p_starts_at timestamptz,
  p_plate text, p_model text, p_color text default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  selected_service public.services%rowtype;
  selected_bay uuid;
  calculated_end timestamptz;
  booking_id uuid;
begin
  if not exists (
    select 1 from public.stations s where s.id = p_station_id and public.is_org_member(s.organization_id)
  ) and public.current_role() <> 'admin' then raise exception 'Station permission required'; end if;
  if char_length(trim(p_plate)) < 3 or char_length(trim(p_model)) < 2 then raise exception 'Vehicle details are required'; end if;
  select * into selected_service from public.services where id = p_service_id and station_id = p_station_id and active;
  if not found then raise exception 'Service unavailable'; end if;
  calculated_end := p_starts_at + make_interval(mins => selected_service.duration_minutes);
  select b.id into selected_bay from public.bays b
    where b.station_id = p_station_id and b.active
      and not exists(select 1 from public.bookings x where x.bay_id = b.id and x.status in ('pending','confirmed','washing') and tstzrange(x.starts_at, x.ends_at, '[)') && tstzrange(p_starts_at, calculated_end, '[)'))
    order by b.name limit 1 for update skip locked;
  if selected_bay is null then raise exception 'No bay available for this time'; end if;
  insert into public.bookings(customer_id, station_id, bay_id, service_id, vehicle_id, starts_at, ends_at, status, total_millimes, walk_in_plate, walk_in_model, walk_in_color, notes)
    values(null, p_station_id, selected_bay, p_service_id, null, p_starts_at, calculated_end, 'confirmed', selected_service.price_millimes, upper(trim(p_plate)), trim(p_model), nullif(trim(p_color), ''), 'Walk-in wash created by staff')
    returning id into booking_id;
  insert into public.booking_events(booking_id, actor_id, to_status, note) values(booking_id, auth.uid(), 'confirmed', 'Created manually by staff');
  insert into public.audit_logs(actor_id, action, entity_type, entity_id) values(auth.uid(), 'booking.manual_created', 'booking', booking_id);
  return booking_id;
end;
$$;

create function public.invite_organization_member(p_organization_id uuid, p_email text, p_member_role text)
returns uuid language plpgsql security definer set search_path = public as $$
declare invitation_id uuid;
begin
  if p_member_role not in ('manager', 'worker') then raise exception 'Invalid member role'; end if;
  if p_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then raise exception 'Invalid email'; end if;
  if not exists (
    select 1 from public.organization_members m
    where m.organization_id = p_organization_id and m.user_id = auth.uid() and m.member_role = 'owner'
  ) and public.current_role() <> 'admin' then raise exception 'Owner permission required'; end if;
  insert into public.organization_invitations(organization_id, email, member_role, invited_by)
    values(p_organization_id, lower(trim(p_email)), p_member_role, auth.uid())
    on conflict (organization_id, email) do update set member_role = excluded.member_role, status = 'pending', invited_by = auth.uid(), created_at = now()
    returning id into invitation_id;
  return invitation_id;
end;
$$;

revoke select on public.bookings from authenticated;
revoke all on function public.get_visible_bookings() from public;
revoke all on function public.create_availability_slot(uuid, timestamptz, timestamptz, boolean) from public;
revoke all on function public.set_availability_visibility(uuid, boolean) from public;
revoke all on function public.create_manual_wash(uuid, uuid, timestamptz, text, text, text) from public;
revoke all on function public.invite_organization_member(uuid, text, text) from public;
grant execute on function public.get_visible_bookings() to authenticated;
grant execute on function public.create_availability_slot(uuid, timestamptz, timestamptz, boolean) to authenticated;
grant execute on function public.set_availability_visibility(uuid, boolean) to authenticated;
grant execute on function public.create_manual_wash(uuid, uuid, timestamptz, text, text, text) to authenticated;
grant execute on function public.invite_organization_member(uuid, text, text) to authenticated;
