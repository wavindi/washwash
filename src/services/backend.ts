import { availabilitySlotInputSchema, AvailabilitySlotInput, bookingInputSchema, BookingInput, bookingStatusSchema, customerProfileSchema, CustomerProfileInput, manualWashInputSchema, ManualWashInput, memberInvitationSchema, MemberInvitationInput, vehicleInputSchema, VehicleInput } from '../domain/schemas';
import { supabase } from '../lib/supabase';
import { AppNotification, AvailabilitySlot, Booking, CustomerProfile, Station, Vehicle, WorkerOption } from '../types';

function requireClient() {
  if (!supabase) throw new Error('Le backend WashNow n’est pas configuré.');
  return supabase;
}

export async function loadVehicles(): Promise<Vehicle[]> {
  const client = requireClient();
  const { data, error } = await client.from('vehicles').select('*').order('created_at');
  if (error) throw error;
  return data.map((row) => ({ id: row.id, make: row.make, model: row.model, year: row.production_year, plate: row.plate, color: row.color ?? 'Non renseignée', category: row.category ?? 'Standard', status: 'due' as const }));
}

export async function loadCustomerProfile(): Promise<CustomerProfile> {
  const client = requireClient();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError || !authData.user) throw authError ?? new Error('Authentication required');
  const [{ data: profile, error: profileError }, { data: preferences, error: preferencesError }] = await Promise.all([
    client.from('profiles').select('full_name,phone').eq('id', authData.user.id).single(),
    client.from('customer_preferences').select('language,booking_reminders,marketing_updates,invoice_name,tax_id').eq('user_id', authData.user.id).maybeSingle(),
  ]);
  if (profileError) throw profileError;
  if (preferencesError) throw preferencesError;
  return {
    fullName: profile.full_name,
    email: authData.user.email ?? '',
    phone: profile.phone ?? '',
    language: preferences?.language ?? 'fr',
    bookingReminders: preferences?.booking_reminders ?? true,
    marketingUpdates: preferences?.marketing_updates ?? false,
    invoiceName: preferences?.invoice_name ?? '',
    taxId: preferences?.tax_id ?? '',
  };
}

export async function updateCustomerProfile(input: CustomerProfileInput) {
  const client = requireClient();
  const parsed = customerProfileSchema.parse(input);
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError || !authData.user) throw authError ?? new Error('Authentication required');
  const { error: profileError } = await client.from('profiles').update({ full_name: parsed.fullName, phone: parsed.phone }).eq('id', authData.user.id);
  if (profileError) throw profileError;
  const { error: preferencesError } = await client.from('customer_preferences').upsert({ user_id: authData.user.id, language: parsed.language, booking_reminders: parsed.bookingReminders, marketing_updates: parsed.marketingUpdates, invoice_name: parsed.invoiceName || null, tax_id: parsed.taxId || null });
  if (preferencesError) throw preferencesError;
}

export async function loadStations(): Promise<Station[]> {
  const client = requireClient();
  const { data, error } = await client.from('stations').select('id,name,address,latitude,longitude,bays(id),services(id,name,description,duration_minutes,price_millimes),availability_slots(id,starts_at,ends_at,visible)').eq('active', true).eq('services.active', true).eq('bays.active', true).order('name');
  if (error) throw error;
  return data.map((row: any, index: number) => ({
    id: row.id,
    name: row.name,
    area: row.address,
    distance: 'À proximité',
    rating: 4.8,
    reviews: 0,
    wait: 'Disponibilité en direct',
    bays: row.bays?.length ?? 0,
    image: ['https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&w=1200&q=85', 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=1200&q=85'][index % 2]!,
    tier: 'Premium' as const,
    services: (row.services ?? []).map((service: any) => service.name),
    latitude: row.latitude == null ? undefined : Number(row.latitude),
    longitude: row.longitude == null ? undefined : Number(row.longitude),
    serviceOptions: (row.services ?? []).map((service: any) => ({ id: service.id, name: service.name, description: service.description, duration: `${service.duration_minutes} min`, price: service.price_millimes / 1000 })),
    availabilitySlots: (row.availability_slots ?? []).map((slot: any) => ({ id: slot.id, stationId: row.id, startsAt: slot.starts_at, endsAt: slot.ends_at, visible: slot.visible })),
  }));
}

export async function loadBookings(): Promise<Booking[]> {
  const client = requireClient();
  const { data, error } = await client.rpc('get_visible_bookings');
  if (error) throw error;
  return data.map((row: any) => {
    const date = new Date(row.starts_at);
    return {
      id: row.id,
      customer: row.customer_name ?? '',
      station: row.station_name ?? 'Station',
      vehicle: `${row.vehicle_make ?? ''} ${row.vehicle_model ?? ''} · ${row.vehicle_plate ?? ''}`.trim(),
      vehicleColor: row.vehicle_color ?? 'Non renseignée',
      walkIn: Boolean(row.walk_in),
      service: row.service_name ?? 'Lavage',
      date: new Intl.DateTimeFormat('fr-TN', { day: 'numeric', month: 'short', timeZone: 'Africa/Tunis' }).format(date),
      time: new Intl.DateTimeFormat('fr-TN', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Tunis' }).format(date),
      startsAt: row.starts_at,
      total: row.total_millimes / 1000,
      status: bookingStatusSchema.parse(row.status),
      bay: row.bay_name,
      version: row.version,
      assignedWorkerId: row.assigned_worker_id ?? undefined,
    };
  });
}

export async function loadWorkerQueue(): Promise<Booking[]> {
  const client = requireClient();
  const { data, error } = await client.rpc('get_worker_queue');
  if (error) throw error;
  return data.map((row: any) => mapBookingRow(row));
}

function mapBookingRow(row: any): Booking {
  const date = new Date(row.starts_at);
  return {
    id: row.id,
    customer: '',
    station: row.station_name ?? 'Station',
    vehicle: `${row.vehicle_make ?? ''} ${row.vehicle_model ?? ''} · ${row.vehicle_plate ?? ''}`.trim(),
    vehicleColor: row.vehicle_color ?? 'Non renseignée',
    walkIn: Boolean(row.walk_in),
    service: row.service_name ?? 'Lavage',
    date: new Intl.DateTimeFormat('fr-TN', { day: 'numeric', month: 'short', timeZone: 'Africa/Tunis' }).format(date),
    time: new Intl.DateTimeFormat('fr-TN', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Tunis' }).format(date),
    startsAt: row.starts_at,
    total: Number(row.total_millimes ?? 0) / 1000,
    status: bookingStatusSchema.parse(row.status),
    bay: row.bay_name,
    version: row.version,
    assignedWorkerId: row.assigned_worker_id ?? undefined,
  };
}

export async function createManualWash(input: ManualWashInput) {
  const client = requireClient();
  const parsed = manualWashInputSchema.parse(input);
  const { data, error } = await client.rpc('create_manual_wash', {
    p_station_id: parsed.stationId, p_service_id: parsed.serviceId, p_starts_at: parsed.startsAt,
    p_plate: parsed.plate, p_model: parsed.model, p_color: parsed.color ?? null,
  });
  if (error) throw error;
  return data as string;
}

export async function createAvailabilitySlot(input: AvailabilitySlotInput) {
  const client = requireClient();
  const parsed = availabilitySlotInputSchema.parse(input);
  const { data, error } = await client.rpc('create_availability_slot', {
    p_station_id: parsed.stationId, p_starts_at: parsed.startsAt, p_ends_at: parsed.endsAt, p_visible: parsed.visible,
  });
  if (error) throw error;
  return data as string;
}

export async function setAvailabilityVisibility(id: string, visible: boolean) {
  const client = requireClient();
  const { error } = await client.rpc('set_availability_visibility', { p_slot_id: id, p_visible: visible });
  if (error) throw error;
}

export async function inviteOrganizationMember(input: MemberInvitationInput) {
  const client = requireClient();
  const parsed = memberInvitationSchema.parse(input);
  const { data, error } = await client.rpc('invite_organization_member', {
    p_organization_id: parsed.organizationId, p_email: parsed.email, p_member_role: parsed.memberRole,
  });
  if (error) throw error;
  return data as string;
}

export async function loadOrganizationWorkers(organizationId: string): Promise<WorkerOption[]> {
  const client = requireClient();
  const { data, error } = await client.from('organization_members').select('user_id,profiles!organization_members_user_id_fkey(full_name)').eq('organization_id', organizationId).eq('member_role', 'worker');
  if (error) throw error;
  return data.map((row: any) => ({ id: row.user_id, fullName: row.profiles?.full_name ?? 'Travailleur' }));
}

export async function reassignBooking(id: string, workerId: string | null) {
  const client = requireClient();
  const { error } = await client.rpc('reassign_booking', { p_booking_id: id, p_worker_id: workerId });
  if (error) throw error;
}

export async function loadNotifications(): Promise<AppNotification[]> {
  const client = requireClient();
  const { data, error } = await client.from('notifications').select('id,title,body,created_at,read_at,booking_id').order('created_at', { ascending: false }).limit(40);
  if (error) throw error;
  return data.map((row) => ({ id: row.id, title: row.title, body: row.body, createdAt: row.created_at, read: Boolean(row.read_at), bookingId: row.booking_id ?? undefined }));
}

export async function markNotificationRead(id: string) {
  const client = requireClient();
  const { error } = await client.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}

export function stationSlots(stations: Station[]): AvailabilitySlot[] {
  return stations.flatMap((station) => station.availabilitySlots ?? []);
}

export async function createBooking(input: BookingInput) {
  const client = requireClient();
  const parsed = bookingInputSchema.parse(input);
  const { data, error } = await client.rpc('create_booking', {
    p_station_id: parsed.stationId,
    p_service_id: parsed.serviceId,
    p_vehicle_id: parsed.vehicleId,
    p_starts_at: parsed.startsAt,
    p_notes: parsed.notes ?? null,
  });
  if (error) throw error;
  return data as string;
}

export async function createVehicle(input: VehicleInput) {
  const client = requireClient();
  const parsed = vehicleInputSchema.parse(input);
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError || !userData.user) throw userError ?? new Error('Authentication required');
  const { error } = await client.from('vehicles').insert({ owner_id: userData.user.id, make: parsed.make, model: parsed.model, production_year: parsed.year, plate: parsed.plate, color: parsed.color, category: parsed.category });
  if (error) throw error;
}

export async function transitionBooking(id: string, status: Booking['status'], version: number) {
  const client = requireClient();
  const parsedStatus = bookingStatusSchema.parse(status);
  const { error } = await client.rpc('transition_booking', { p_booking_id: id, p_to_status: parsedStatus, p_expected_version: version });
  if (error) throw error;
}

export async function cancelBooking(id: string, version: number) {
  const client = requireClient();
  const { error } = await client.rpc('cancel_own_booking', { p_booking_id: id, p_expected_version: version });
  if (error) throw error;
}

export async function rescheduleBooking(id: string, startsAt: string, version: number) {
  const client = requireClient();
  const parsedStartsAt = bookingInputSchema.shape.startsAt.parse(startsAt);
  const { error } = await client.rpc('reschedule_own_booking', { p_booking_id: id, p_starts_at: parsedStartsAt, p_expected_version: version });
  if (error) throw error;
}
