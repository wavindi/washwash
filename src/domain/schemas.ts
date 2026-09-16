import { z } from 'zod';

export const portalRoleSchema = z.enum(['customer', 'business', 'admin']);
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

export type BookingInput = z.infer<typeof bookingInputSchema>;
export type VehicleInput = z.infer<typeof vehicleInputSchema>;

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
