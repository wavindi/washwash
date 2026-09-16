export type PortalRole = 'customer' | 'business' | 'admin';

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
  serviceOptions?: Service[];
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
};
