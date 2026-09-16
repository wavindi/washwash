create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create type public.user_role as enum ('customer', 'business', 'admin');
create type public.booking_status as enum ('pending', 'confirmed', 'washing', 'ready', 'completed', 'declined', 'cancelled');
create type public.payment_status as enum ('pending', 'authorized', 'paid', 'failed', 'refunded');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 100),
  phone text,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  legal_name text,
  tax_id text,
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organization_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_role text not null check (member_role in ('owner', 'manager', 'staff')),
  primary key (organization_id, user_id)
);

create table public.stations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  name text not null,
  address text not null,
  latitude numeric(9,6),
  longitude numeric(9,6),
  timezone text not null default 'Africa/Tunis',
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.bays (
  id uuid primary key default gen_random_uuid(),
  station_id uuid not null references public.stations(id) on delete cascade,
  name text not null,
  active boolean not null default true,
  unique (station_id, name)
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  station_id uuid not null references public.stations(id) on delete cascade,
  name text not null,
  description text not null default '',
  duration_minutes integer not null check (duration_minutes between 5 and 480),
  price_millimes integer not null check (price_millimes >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  make text not null,
  model text not null,
  production_year integer check (production_year between 1980 and 2100),
  plate text not null,
  color text,
  category text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, plate)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  station_id uuid not null references public.stations(id) on delete restrict,
  bay_id uuid not null references public.bays(id) on delete restrict,
  service_id uuid not null references public.services(id) on delete restrict,
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.booking_status not null default 'pending',
  total_millimes integer not null check (total_millimes >= 0),
  currency char(3) not null default 'TND',
  notes text check (char_length(notes) <= 500),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

alter table public.bookings add constraint bookings_no_bay_overlap
  exclude using gist (bay_id with =, tstzrange(starts_at, ends_at, '[)') with &&)
  where (status in ('pending', 'confirmed', 'washing'));

create table public.booking_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  from_status public.booking_status,
  to_status public.booking_status not null,
  note text,
  created_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  provider text not null,
  provider_reference text,
  amount_millimes integer not null check (amount_millimes >= 0),
  currency char(3) not null default 'TND',
  status public.payment_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index bookings_customer_idx on public.bookings(customer_id, starts_at desc);
create index bookings_station_idx on public.bookings(station_id, starts_at desc);
create index booking_events_booking_idx on public.booking_events(booking_id, created_at);
create index stations_location_idx on public.stations(latitude, longitude) where active;

create function public.set_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger organizations_set_updated_at before update on public.organizations for each row execute function public.set_updated_at();
create trigger stations_set_updated_at before update on public.stations for each row execute function public.set_updated_at();
create trigger vehicles_set_updated_at before update on public.vehicles for each row execute function public.set_updated_at();
create trigger bookings_set_updated_at before update on public.bookings for each row execute function public.set_updated_at();
create trigger payments_set_updated_at before update on public.payments for each row execute function public.set_updated_at();

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), 'Nouveau client'));
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create function public.current_role() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create function public.is_org_member(org_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.organization_members where organization_id = org_id and user_id = auth.uid())
$$;

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.stations enable row level security;
alter table public.bays enable row level security;
alter table public.services enable row level security;
alter table public.vehicles enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_events enable row level security;
alter table public.payments enable row level security;
alter table public.audit_logs enable row level security;

create policy profiles_read_self on public.profiles for select using (id = auth.uid() or public.current_role() = 'admin');
create policy profiles_update_self on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy organizations_read_members on public.organizations for select using (public.current_role() = 'admin' or public.is_org_member(id));
create policy organizations_admin_all on public.organizations for all using (public.current_role() = 'admin') with check (public.current_role() = 'admin');
create policy organization_members_read on public.organization_members for select using (user_id = auth.uid() or public.current_role() = 'admin' or public.is_org_member(organization_id));
create policy stations_public_read on public.stations for select using (active or public.current_role() = 'admin' or public.is_org_member(organization_id));
create policy stations_manage on public.stations for update using (public.current_role() = 'admin' or public.is_org_member(organization_id));
create policy bays_public_read on public.bays for select using (active);
create policy services_public_read on public.services for select using (active);
create policy vehicles_owner_all on public.vehicles for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy bookings_customer_read on public.bookings for select using (customer_id = auth.uid());
create policy bookings_business_read on public.bookings for select using (exists(select 1 from public.stations s where s.id = station_id and public.is_org_member(s.organization_id)));
create policy bookings_admin_read on public.bookings for select using (public.current_role() = 'admin');
create policy bookings_business_update on public.bookings for update using (exists(select 1 from public.stations s where s.id = station_id and public.is_org_member(s.organization_id)) or public.current_role() = 'admin');
create policy booking_events_read on public.booking_events for select using (exists(select 1 from public.bookings b where b.id = booking_id and (b.customer_id = auth.uid() or public.current_role() = 'admin' or exists(select 1 from public.stations s where s.id = b.station_id and public.is_org_member(s.organization_id)))));
create policy payments_customer_read on public.payments for select using (exists(select 1 from public.bookings b where b.id = booking_id and b.customer_id = auth.uid()) or public.current_role() = 'admin');
create policy audit_admin_read on public.audit_logs for select using (public.current_role() = 'admin');

-- Explicit least-privilege grants. RLS decides which rows; grants decide which operations are possible at all.
revoke all on all tables in schema public from anon, authenticated;
grant select on public.stations, public.bays, public.services to anon, authenticated;
grant select on public.profiles, public.organizations, public.organization_members, public.vehicles, public.bookings, public.booking_events, public.payments, public.audit_logs to authenticated;
grant insert, delete on public.vehicles to authenticated;
grant update (make, model, production_year, plate, color, category) on public.vehicles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
grant usage, select on all sequences in schema public to authenticated;
revoke all on function public.current_role() from public;
revoke all on function public.is_org_member(uuid) from public;
grant execute on function public.current_role() to authenticated;
grant execute on function public.is_org_member(uuid) to authenticated;

create function public.create_booking(p_station_id uuid, p_service_id uuid, p_vehicle_id uuid, p_starts_at timestamptz, p_notes text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  selected_service public.services%rowtype;
  selected_bay uuid;
  booking_id uuid;
  calculated_end timestamptz;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into selected_service from public.services where id = p_service_id and station_id = p_station_id and active;
  if not found then raise exception 'Service unavailable'; end if;
  if not exists(select 1 from public.vehicles where id = p_vehicle_id and owner_id = auth.uid()) then raise exception 'Vehicle not owned by user'; end if;
  if p_starts_at < now() + interval '15 minutes' then raise exception 'Booking must be at least 15 minutes in the future'; end if;
  calculated_end := p_starts_at + make_interval(mins => selected_service.duration_minutes);
  select b.id into selected_bay from public.bays b
    where b.station_id = p_station_id and b.active
      and not exists(select 1 from public.bookings x where x.bay_id = b.id and x.status in ('pending','confirmed','washing') and tstzrange(x.starts_at, x.ends_at, '[)') && tstzrange(p_starts_at, calculated_end, '[)'))
    order by b.name limit 1 for update skip locked;
  if selected_bay is null then raise exception 'No bay available for this time'; end if;
  insert into public.bookings(customer_id, station_id, bay_id, service_id, vehicle_id, starts_at, ends_at, total_millimes, notes)
    values(auth.uid(), p_station_id, selected_bay, p_service_id, p_vehicle_id, p_starts_at, calculated_end, selected_service.price_millimes, p_notes)
    returning id into booking_id;
  insert into public.booking_events(booking_id, actor_id, to_status) values(booking_id, auth.uid(), 'pending');
  return booking_id;
end;
$$;

revoke all on function public.create_booking(uuid, uuid, uuid, timestamptz, text) from public;
grant execute on function public.create_booking(uuid, uuid, uuid, timestamptz, text) to authenticated;
