import { describe, expect, it } from 'vitest';
import { bookingInputSchema, canTransitionBooking, vehicleInputSchema } from './schemas';

describe('booking domain rules', () => {
  it('allows the operational happy path', () => {
    expect(canTransitionBooking('pending', 'confirmed')).toBe(true);
    expect(canTransitionBooking('confirmed', 'washing')).toBe(true);
    expect(canTransitionBooking('washing', 'ready')).toBe(true);
    expect(canTransitionBooking('ready', 'completed')).toBe(true);
  });

  it('rejects invalid status jumps', () => {
    expect(canTransitionBooking('pending', 'completed')).toBe(false);
    expect(canTransitionBooking('completed', 'washing')).toBe(false);
  });

  it('validates booking and vehicle inputs', () => {
    expect(bookingInputSchema.safeParse({ stationId: 'bad', serviceId: 'bad', vehicleId: 'bad', startsAt: 'today' }).success).toBe(false);
    expect(vehicleInputSchema.safeParse({ make: 'Kia', model: 'Rio', year: 2024, plate: '218 TUN 5420', color: 'Noir', category: 'Berline' }).success).toBe(true);
  });
});
