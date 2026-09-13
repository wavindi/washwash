import { Booking, Service, Station, Vehicle } from './types';

export const stations: Station[] = [
  {
    id: 'mars',
    name: 'AutoClean Pro Marsa',
    area: 'La Marsa, Tunis',
    distance: '1.8 km',
    rating: 4.9,
    reviews: 184,
    wait: '< 5 min',
    bays: 3,
    tier: 'Gold',
    image: 'https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&w=1200&q=85',
    services: ['Premium', 'Express', 'Céramique'],
  },
  {
    id: 'lac',
    name: 'AutoShine Detailing Lac',
    area: 'Les Berges du Lac 1',
    distance: '3.2 km',
    rating: 4.8,
    reviews: 267,
    wait: '12 min',
    bays: 4,
    tier: 'Premium',
    image: 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=1200&q=85',
    services: ['Intégral', 'Detailing', 'Habitacle'],
  },
  {
    id: 'ennasr',
    name: 'Shell Express Ariana Ennasr',
    area: 'Ennasr 2, Ariana',
    distance: '5.6 km',
    rating: 4.6,
    reviews: 119,
    wait: '20 min',
    bays: 2,
    tier: 'Express',
    image: 'https://images.unsplash.com/photo-1552930294-6b595f4c2974?auto=format&fit=crop&w=1200&q=85',
    services: ['Express', 'Jantes', 'Séchage'],
  },
  {
    id: 'megrine',
    name: 'Agil Mégrine Autoroute Sud',
    area: 'Mégrine, Ben Arous',
    distance: '8.4 km',
    rating: 4.7,
    reviews: 92,
    wait: '8 min',
    bays: 3,
    tier: 'Gold',
    image: 'https://images.unsplash.com/photo-1507136566006-cfc505b114fc?auto=format&fit=crop&w=1200&q=85',
    services: ['Premium', 'Express', 'Flotte'],
  },
];

export const services: Service[] = [
  {
    id: 'premium',
    name: 'Lavage Intégral Premium',
    description: 'Mousse active, jantes, aspiration habitacle, vitres et séchage microfibre.',
    duration: '45 min',
    price: 35,
    popular: true,
  },
  {
    id: 'express',
    name: 'Lavage Express Extérieur',
    description: 'Prélavage haute pression, shampoing lustrant et rinçage sans traces.',
    duration: '20 min',
    price: 15,
  },
  {
    id: 'ceramic',
    name: 'Detailing Céramique',
    description: 'Décontamination, protection SiO₂ hydrophobe et rénovation des plastiques.',
    duration: '90 min',
    price: 70,
  },
];

export const initialVehicles: Vehicle[] = [
  {
    id: 'golf',
    make: 'Volkswagen',
    model: 'Golf 8',
    year: 2022,
    plate: '218 تونس 5420',
    color: 'Gris Dauphin',
    category: 'Berline compacte',
    status: 'clean',
  },
  {
    id: 'sportage',
    make: 'Kia',
    model: 'Sportage',
    year: 2021,
    plate: '198 تونس 1140',
    color: 'Noir',
    category: 'SUV',
    status: 'due',
  },
];

export const initialBookings: Booking[] = [
  {
    id: 'WN-2410-8942',
    customer: 'Mehdi Ben Salem',
    station: 'AutoClean Pro Marsa',
    vehicle: 'Volkswagen Golf 8 · 218 تونس 5420',
    service: 'Lavage Intégral Premium + Cire',
    date: "Aujourd’hui",
    time: '14:30',
    total: 45,
    status: 'confirmed',
    bay: 'Baie 2',
  },
  {
    id: 'WN-2410-8956',
    customer: 'Yassine Ben Salem',
    station: 'AutoShine Detailing Lac',
    vehicle: 'Peugeot Partner · 245 تونس 8912',
    service: 'Lavage Express Flotte',
    date: "Aujourd’hui",
    time: '15:15',
    total: 18,
    status: 'pending',
  },
  {
    id: 'WN-2410-8921',
    customer: 'Meriem Khemir',
    station: 'AutoClean Pro Marsa',
    vehicle: 'Kia Sportage · 198 تونس 1140',
    service: 'Detailing Céramique',
    date: 'Demain',
    time: '10:00',
    total: 70,
    status: 'pending',
  },
];

export const fleetVehicles = [
  { name: 'Peugeot Partner', plate: '245 تونس 8912', driver: 'Sami K.', quota: '2 / 2', state: 'Propre', tone: 'success' as const },
  { name: 'Volkswagen Golf 8', plate: '218 تونس 5420', driver: 'Mehdi B.', quota: '1 / 3', state: 'Lavé aujourd’hui', tone: 'success' as const },
  { name: 'Citroën Berlingo', plate: '232 تونس 1405', driver: 'Karim B.', quota: '0 / 2', state: 'Lavage requis', tone: 'danger' as const },
  { name: 'Hyundai Tucson', plate: '229 تونس 6780', driver: 'Yassine T.', quota: '1 / 2', state: 'En lavage', tone: 'warning' as const },
];

