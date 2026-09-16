import AsyncStorage from '@react-native-async-storage/async-storage';
import { Booking, CustomerProfile, PortalRole, Vehicle } from './types';

const STORAGE_KEY = '@washnow/mvp-state-v1';

export type PersistedState = {
  role: PortalRole | null;
  bookings: Booking[];
  vehicles: Vehicle[];
  profile: CustomerProfile;
};

export async function loadState(): Promise<Partial<PersistedState> | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      role: parsed.role === 'customer' || parsed.role === 'business' || parsed.role === 'admin' ? parsed.role : null,
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : undefined,
      vehicles: Array.isArray(parsed.vehicles) ? parsed.vehicles : undefined,
      profile: parsed.profile && typeof parsed.profile.fullName === 'string' ? parsed.profile : undefined,
    };
  } catch {
    return null;
  }
}

export async function saveState(state: PersistedState) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Persistence should never prevent the booking experience from working.
  }
}
