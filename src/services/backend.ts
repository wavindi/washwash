import { bookingInputSchema, BookingInput, bookingStatusSchema, vehicleInputSchema, VehicleInput } from '../domain/schemas';
import { supabase } from '../lib/supabase';
import { Booking, Station, Vehicle } from '../types';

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

export async function loadStations(): Promise<Station[]> {
  const client = requireClient();
  const { data, error } = await client.from('stations').select('id,name,address,latitude,longitude,bays(id),services(id,name,description,duration_minutes,price_millimes)').eq('active', true).eq('services.active', true).eq('bays.active', true).order('name');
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
    serviceOptions: (row.services ?? []).map((service: any) => ({ id: service.id, name: service.name, description: service.description, duration: `${service.duration_minutes} min`, price: service.price_millimes / 1000 })),
  }));
}

export async function loadBookings(): Promise<Booking[]> {
  const client = requireClient();
  const { data, error } = await client.from('bookings').select('id,status,starts_at,total_millimes,version,stations(name),vehicles(make,model,plate),services(name),profiles!bookings_customer_id_fkey(full_name),bays(name)').order('starts_at', { ascending: false });
  if (error) throw error;
  return data.map((row: any) => {
    const date = new Date(row.starts_at);
    return {
      id: row.id,
      customer: row.profiles?.full_name ?? 'Client',
      station: row.stations?.name ?? 'Station',
      vehicle: `${row.vehicles?.make ?? ''} ${row.vehicles?.model ?? ''} · ${row.vehicles?.plate ?? ''}`.trim(),
      service: row.services?.name ?? 'Lavage',
      date: new Intl.DateTimeFormat('fr-TN', { day: 'numeric', month: 'short', timeZone: 'Africa/Tunis' }).format(date),
      time: new Intl.DateTimeFormat('fr-TN', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Tunis' }).format(date),
      startsAt: row.starts_at,
      total: row.total_millimes / 1000,
      status: bookingStatusSchema.parse(row.status),
      bay: row.bays?.name,
      version: row.version,
    };
  });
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
