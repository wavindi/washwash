import { describe, expect, it } from 'vitest';
import { availabilitySlotInputSchema, bookingInputSchema, canTransitionBooking, customerProfileSchema, manualWashInputSchema, memberInvitationSchema, portalRoleSchema, vehicleInputSchema } from './schemas';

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

  it('validates operator-created washes without customer identity', () => {
    expect(manualWashInputSchema.safeParse({ stationId: '20000000-0000-4000-8000-000000000001', serviceId: '30000000-0000-4000-8000-000000000001', startsAt: '2027-09-16T14:30:00+01:00', plate: '218 TUN 5420', model: 'Golf 8', color: 'Gris' }).success).toBe(true);
  });

  it('rejects availability windows whose end is before their start', () => {
    expect(availabilitySlotInputSchema.safeParse({ stationId: '20000000-0000-4000-8000-000000000001', startsAt: '2027-09-16T18:00:00+01:00', endsAt: '2027-09-16T09:00:00+01:00', visible: true }).success).toBe(false);
  });

  it('validates editable customer profile settings', () => {
    expect(customerProfileSchema.safeParse({ fullName: 'Aymen Ben Salem', email: 'aymen@example.com', phone: '+216 20 000 000', language: 'fr', bookingReminders: true, marketingUpdates: false, invoiceName: '', taxId: '' }).success).toBe(true);
    expect(customerProfileSchema.safeParse({ fullName: 'A', email: 'invalid', phone: '12', language: 'fr', bookingReminders: true, marketingUpdates: false, invoiceName: '', taxId: '' }).success).toBe(false);
  });

  it('accepts only the segregated application roles', () => {
    expect(['customer', 'worker', 'owner', 'super_admin'].every((role) => portalRoleSchema.safeParse(role).success)).toBe(true);
    expect(portalRoleSchema.safeParse('business').success).toBe(false);
    expect(portalRoleSchema.safeParse('admin').success).toBe(false);
  });

  it('allows owner and worker invitations but rejects the legacy manager role', () => {
    const base = { organizationId: '10000000-0000-4000-8000-000000000001', email: 'team@example.com' };
    expect(memberInvitationSchema.safeParse({ ...base, memberRole: 'owner' }).success).toBe(true);
    expect(memberInvitationSchema.safeParse({ ...base, memberRole: 'worker' }).success).toBe(true);
    expect(memberInvitationSchema.safeParse({ ...base, memberRole: 'manager' }).success).toBe(false);
  });
});
