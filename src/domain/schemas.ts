import { z } from 'zod';

export const portalRoleSchema = z.enum(['customer', 'worker', 'owner', 'super_admin']);
export const bookingStatusSchema = z.enum(['pending', 'confirmed', 'washing', 'ready', 'completed', 'declined', 'cancelled']);

export const vehicleInputSchema = z.object({
  make: z.string().trim().min(2).max(50),
  model: z.string().trim().min(1).max(50),
  year: z.number().int().min(1980).max(new Date().getFullYear() + 1),
  plate: z.string().trim().min(4).max(24),
  color: z.string().trim().min(2).max(30),
  category: z.string().trim().min(2).max(40),
});

export const bookingInputSchema = z.object({
  stationId: z.string().uuid(),
  serviceId: z.string().uuid(),
  vehicleId: z.string().uuid(),
  startsAt: z.string().datetime({ offset: true }),
  notes: z.string().trim().max(500).optional(),
});

export const manualWashInputSchema = z.object({
  stationId: z.string().uuid(),
  serviceId: z.string().uuid(),
  startsAt: z.string().datetime({ offset: true }),
  plate: z.string().trim().min(3).max(24),
  model: z.string().trim().min(2).max(80),
  color: z.string().trim().max(30).optional(),
});

export const availabilitySlotInputSchema = z.object({
  stationId: z.string().uuid(),
  startsAt: z.string().datetime({ offset: true }),
  endsAt: z.string().datetime({ offset: true }),
  visible: z.boolean(),
}).refine((value) => new Date(value.endsAt) > new Date(value.startsAt), { message: 'End time must follow start time', path: ['endsAt'] });

export const memberInvitationSchema = z.object({
  organizationId: z.string().uuid(),
  email: z.string().trim().email(),
  memberRole: z.enum(['owner', 'worker']),
});

export const customerProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  phone: z.string().trim().min(8).max(30),
  language: z.enum(['fr', 'ar', 'en']),
  bookingReminders: z.boolean(),
  marketingUpdates: z.boolean(),
  invoiceName: z.string().trim().max(120),
  taxId: z.string().trim().max(50),
});

export type BookingInput = z.infer<typeof bookingInputSchema>;
export type VehicleInput = z.infer<typeof vehicleInputSchema>;
export type ManualWashInput = z.infer<typeof manualWashInputSchema>;
export type AvailabilitySlotInput = z.infer<typeof availabilitySlotInputSchema>;
export type MemberInvitationInput = z.infer<typeof memberInvitationSchema>;
export type CustomerProfileInput = z.infer<typeof customerProfileSchema>;

const allowedTransitions: Record<z.infer<typeof bookingStatusSchema>, z.infer<typeof bookingStatusSchema>[]> = {
  pending: ['confirmed', 'declined', 'cancelled'],
  confirmed: ['washing', 'cancelled'],
  washing: ['ready'],
  ready: ['completed'],
  completed: [],
  declined: [],
  cancelled: [],
};

export function canTransitionBooking(from: z.infer<typeof bookingStatusSchema>, to: z.infer<typeof bookingStatusSchema>) {
  return allowedTransitions[from].includes(to);
}
