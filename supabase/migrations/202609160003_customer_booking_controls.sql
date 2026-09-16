drop function if exists public.cancel_own_booking(uuid);

create function public.cancel_own_booking(p_booking_id uuid, p_expected_version integer)
returns public.bookings language plpgsql security definer set search_path = public as $$
declare
  current_booking public.bookings%rowtype;
  previous_status public.booking_status;
begin
  select * into current_booking from public.bookings where id = p_booking_id and customer_id = auth.uid() for update;
  if not found then raise exception 'Booking not found'; end if;
  if current_booking.version <> p_expected_version then raise exception 'Booking was updated by another user'; end if;
  if current_booking.status not in ('pending', 'confirmed') then raise exception 'Booking can no longer be cancelled'; end if;
  previous_status := current_booking.status;
  update public.bookings set status = 'cancelled', version = version + 1 where id = p_booking_id returning * into current_booking;
  insert into public.booking_events(booking_id, actor_id, from_status, to_status, note)
    values(p_booking_id, auth.uid(), previous_status, 'cancelled', 'Cancelled by customer');
  insert into public.audit_logs(actor_id, action, entity_type, entity_id)
    values(auth.uid(), 'booking.cancelled_by_customer', 'booking', p_booking_id);
  return current_booking;
end;
$$;

create function public.reschedule_own_booking(p_booking_id uuid, p_starts_at timestamptz, p_expected_version integer)
returns public.bookings language plpgsql security definer set search_path = public as $$
declare
  current_booking public.bookings%rowtype;
  selected_service public.services%rowtype;
  selected_bay uuid;
  calculated_end timestamptz;
  old_start timestamptz;
begin
  select * into current_booking from public.bookings where id = p_booking_id and customer_id = auth.uid() for update;
  if not found then raise exception 'Booking not found'; end if;
  if current_booking.version <> p_expected_version then raise exception 'Booking was updated by another user'; end if;
  if current_booking.status not in ('pending', 'confirmed') then raise exception 'Booking can no longer be rescheduled'; end if;
  if p_starts_at < now() + interval '30 minutes' then raise exception 'New booking time is too soon'; end if;

  select * into selected_service from public.services where id = current_booking.service_id and station_id = current_booking.station_id and active;
  if not found then raise exception 'Service is unavailable'; end if;
  calculated_end := p_starts_at + make_interval(mins => selected_service.duration_minutes);

  select b.id into selected_bay
  from public.bays b
  where b.station_id = current_booking.station_id and b.active
    and not exists (
      select 1 from public.bookings existing
      where existing.bay_id = b.id and existing.id <> p_booking_id
        and existing.status in ('pending', 'confirmed', 'washing')
        and tstzrange(existing.starts_at, existing.ends_at, '[)') && tstzrange(p_starts_at, calculated_end, '[)')
    )
  order by b.name
  for update skip locked
  limit 1;
  if selected_bay is null then raise exception 'No bay is available for this time'; end if;

  old_start := current_booking.starts_at;
  update public.bookings
    set starts_at = p_starts_at, ends_at = calculated_end, bay_id = selected_bay, version = version + 1
    where id = p_booking_id returning * into current_booking;
  insert into public.booking_events(booking_id, actor_id, from_status, to_status, note)
    values(p_booking_id, auth.uid(), current_booking.status, current_booking.status, 'Rescheduled by customer');
  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
    values(auth.uid(), 'booking.rescheduled_by_customer', 'booking', p_booking_id, jsonb_build_object('from', old_start, 'to', p_starts_at));
  return current_booking;
end;
$$;

revoke all on function public.cancel_own_booking(uuid, integer) from public;
revoke all on function public.reschedule_own_booking(uuid, timestamptz, integer) from public;
grant execute on function public.cancel_own_booking(uuid, integer) to authenticated;
grant execute on function public.reschedule_own_booking(uuid, timestamptz, integer) to authenticated;
