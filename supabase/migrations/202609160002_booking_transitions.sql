create function public.transition_booking(p_booking_id uuid, p_to_status public.booking_status, p_expected_version integer)
returns public.bookings language plpgsql security definer set search_path = public as $$
declare
  current_booking public.bookings%rowtype;
  previous_status public.booking_status;
  permitted boolean := false;
begin
  select * into current_booking from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Booking not found'; end if;
  if current_booking.version <> p_expected_version then raise exception 'Booking was updated by another user'; end if;
  if not (public.current_role() = 'admin' or exists(select 1 from public.stations s where s.id = current_booking.station_id and public.is_org_member(s.organization_id))) then raise exception 'Not authorized'; end if;
  permitted := case current_booking.status
    when 'pending' then p_to_status in ('confirmed', 'declined')
    when 'confirmed' then p_to_status in ('washing', 'cancelled')
    when 'washing' then p_to_status = 'ready'
    when 'ready' then p_to_status = 'completed'
    else false end;
  if not permitted then raise exception 'Invalid booking transition'; end if;
  previous_status := current_booking.status;
  update public.bookings set status = p_to_status, version = version + 1 where id = p_booking_id returning * into current_booking;
  insert into public.booking_events(booking_id, actor_id, from_status, to_status) values(p_booking_id, auth.uid(), previous_status, p_to_status);
  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata) values(auth.uid(), 'booking.transition', 'booking', p_booking_id, jsonb_build_object('to', p_to_status));
  return current_booking;
end;
$$;

create function public.cancel_own_booking(p_booking_id uuid)
returns public.bookings language plpgsql security definer set search_path = public as $$
declare
  current_booking public.bookings%rowtype;
  previous_status public.booking_status;
begin
  select * into current_booking from public.bookings where id = p_booking_id and customer_id = auth.uid() for update;
  if not found then raise exception 'Booking not found'; end if;
  if current_booking.status not in ('pending', 'confirmed') then raise exception 'Booking can no longer be cancelled'; end if;
  if current_booking.starts_at < now() + interval '2 hours' then raise exception 'Cancellation window has closed'; end if;
  previous_status := current_booking.status;
  update public.bookings set status = 'cancelled', version = version + 1 where id = p_booking_id returning * into current_booking;
  insert into public.booking_events(booking_id, actor_id, from_status, to_status) values(p_booking_id, auth.uid(), previous_status, 'cancelled');
  return current_booking;
end;
$$;

revoke all on function public.transition_booking(uuid, public.booking_status, integer) from public;
revoke all on function public.cancel_own_booking(uuid) from public;
grant execute on function public.transition_booking(uuid, public.booking_status, integer) to authenticated;
grant execute on function public.cancel_own_booking(uuid) to authenticated;
