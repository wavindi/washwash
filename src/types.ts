export type PortalRole = 'customer' | 'worker' | 'owner' | 'super_admin';
export type BusinessMemberRole = 'owner' | 'worker';

export type CustomerProfile = {
  fullName: string;
  email: string;
  phone: string;
  language: 'fr' | 'ar' | 'en';
  bookingReminders: boolean;
  marketingUpdates: boolean;
  invoiceName: string;
  taxId: string;
};

export type AvailabilitySlot = {
  id: string;
  stationId: string;
  startsAt: string;
  endsAt: string;
  visible: boolean;
};

export type ManualWashDraft = {
  stationId: string;
  serviceId: string;
  startsAt: string;
  plate: string;
  model: string;
  color?: string;
};

export type WorkerOption = { id: string; fullName: string };

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  bookingId?: string;
  recipientRole?: 'owner' | 'worker';
};

export type AvailabilitySlotDraft = Omit<AvailabilitySlot, 'id'>;

export type Station = {
  id: string;
  name: string;
  area: string;
  distance: string;
  rating: number;
  reviews: number;
  wait: string;
  bays: number;
  image: string;
  tier: 'Gold' | 'Premium' | 'Express';
  services: string[];
  latitude?: number;
  longitude?: number;
  serviceOptions?: Service[];
  availabilitySlots?: AvailabilitySlot[];
};

export type Service = {
  id: string;
  name: string;
  description: string;
  duration: string;
  price: number;
  popular?: boolean;
};

export type Vehicle = {
  id: string;
  make: string;
  model: string;
  year: number;
  plate: string;
  color: string;
  category: string;
  status: 'clean' | 'due' | 'washing';
};

export type Booking = {
  id: string;
  customer: string;
  station: string;
  vehicle: string;
  service: string;
  date: string;
  time: string;
  total: number;
  status: 'pending' | 'confirmed' | 'washing' | 'ready' | 'completed' | 'declined' | 'cancelled';
  bay?: string;
  stationId?: string;
  serviceId?: string;
  vehicleId?: string;
  startsAt?: string;
  version?: number;
  vehicleColor?: string;
  walkIn?: boolean;
  assignedWorkerId?: string;
  assignedWorkerName?: string;
};
