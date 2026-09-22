import React from 'react';
import { BusinessPortal } from './BusinessPortal';
import { AppNotification, AvailabilitySlotDraft, Booking, ManualWashDraft, Station, WorkerOption } from './types';

type OwnerPortalProps = {
  bookings: Booking[];
  stations: Station[];
  onUpdateBooking: (id: string, status: Booking['status']) => Promise<void> | void;
  onCreateManualWash: (input: ManualWashDraft) => Promise<void> | void;
  onCreateAvailability: (input: AvailabilitySlotDraft) => Promise<void> | void;
  onSetAvailabilityVisibility: (id: string, visible: boolean) => Promise<void> | void;
  onInviteMember: (email: string, role: 'owner' | 'worker') => Promise<void> | void;
  workers: WorkerOption[];
  onReassignBooking: (bookingId: string, workerId: string | null) => Promise<void> | void;
  notifications?: AppNotification[];
  onMarkNotificationRead?: (id: string) => Promise<void> | void;
  onChangeRole: () => void;
  sessionAction?: 'switch' | 'logout';
};

/** Owner-only route boundary. Operational workers never import or render this management surface. */
export function OwnerPortal(props: OwnerPortalProps) {
  return <BusinessPortal {...props} memberRole="owner" allowRolePreview={false} />;
}
