export interface ConfirmedUpcomingBooking {
  id: number;
  providerId: number;
  providerName: string;
  providerAvatar?: string;
  providerPhone?: string;
  providerRating?: number;
  serviceId?: number;
  serviceName: string;
  categoryName?: string;
  scheduledDate: string; // "YYYY-MM-DD"
  scheduledTime: string; // e.g. "02:30 PM"
  scheduledTimestamp: number; // millisecond timestamp
  address: string;
  subtotal: number;
  totalAmount: number;
  escrowStatus: 'held_in_escrow' | 'paid_in_escrow' | 'released';
  status: 'confirmed' | 'accepted' | 'provider_en_route' | 'in_progress';
  complexityTier?: 'basic' | 'standard' | 'overhaul';
  notes?: string;
  createdAt: string;
}

const STORAGE_KEY = 'nairahelp_confirmed_bookings';
const DISMISSED_KEY = 'nairahelp_dismissed_upcoming_toasts';
const JUST_LOGGED_IN_KEY = 'nairahelp_just_logged_in';

/**
 * Returns a timestamp within the next 2-4 hours from current time today
 */
function getSuggestedUpcomingTimestamp(): { dateStr: string; timeStr: string; timestamp: number } {
  const now = new Date();
  // Schedule 2.5 hours in the future
  const future = new Date(now.getTime() + 2.5 * 60 * 60 * 1000);
  
  const yyyy = future.getFullYear();
  const mm = String(future.getMonth() + 1).padStart(2, '0');
  const dd = String(future.getDate()).padStart(2, '0');
  const dateStr = `${yyyy}-${mm}-${dd}`;

  let hours = future.getHours();
  const minutes = future.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // 0 becomes 12
  const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;
  const timeStr = `${hours}:${formattedMinutes} ${ampm}`;

  return {
    dateStr,
    timeStr,
    timestamp: future.getTime(),
  };
}

/**
 * Load confirmed bookings from localStorage.
 * If empty, seeds a realistic upcoming confirmed booking within next 24h.
 */
export function getConfirmedBookingsFromStorage(): ConfirmedUpcomingBooking[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to parse confirmed bookings from localStorage:', err);
  }

  // Seed default confirmed booking scheduled in the next 24 hours
  const { dateStr, timeStr, timestamp } = getSuggestedUpcomingTimestamp();
  const defaultBooking: ConfirmedUpcomingBooking = {
    id: 101,
    providerId: 1,
    providerName: 'Engr. Emeka Okafor',
    providerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
    providerPhone: '+234 803 456 7890',
    providerRating: 4.9,
    serviceId: 1,
    serviceName: 'Solar Inverter Diagnostic & Battery Equalization',
    categoryName: 'Electrical & Solar',
    scheduledDate: dateStr,
    scheduledTime: timeStr,
    scheduledTimestamp: timestamp,
    address: 'No. 24 Olu Obasanjo Road, GRA Phase 2, Port Harcourt',
    subtotal: 28000,
    totalAmount: 29400,
    escrowStatus: 'paid_in_escrow',
    status: 'confirmed',
    complexityTier: 'standard',
    notes: 'Escrow funded via Paystack. Provider scheduled to arrive at your address with diagnostic equipment.',
    createdAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([defaultBooking]));
  } catch (e) {
    console.error('Failed to seed default confirmed booking:', e);
  }

  return [defaultBooking];
}

/**
 * Save or update a confirmed booking in localStorage
 */
export function saveConfirmedBookingToStorage(booking: Partial<ConfirmedUpcomingBooking> & { id: number }): void {
  try {
    const current = getConfirmedBookingsFromStorage();
    const existingIndex = current.findIndex((b) => b.id === booking.id);

    let updated: ConfirmedUpcomingBooking[];
    if (existingIndex >= 0) {
      updated = [...current];
      updated[existingIndex] = { ...updated[existingIndex], ...booking } as ConfirmedUpcomingBooking;
    } else {
      const { timestamp } = getSuggestedUpcomingTimestamp();
      const fullBooking: ConfirmedUpcomingBooking = {
        id: booking.id,
        providerId: booking.providerId || 1,
        providerName: booking.providerName || 'Verified Artisan',
        providerAvatar: booking.providerAvatar,
        providerPhone: booking.providerPhone || '+234 814 793 5723',
        providerRating: booking.providerRating || 4.9,
        serviceId: booking.serviceId || 1,
        serviceName: booking.serviceName || 'Standard Service',
        categoryName: booking.categoryName || 'General',
        scheduledDate: booking.scheduledDate || new Date().toISOString().split('T')[0],
        scheduledTime: booking.scheduledTime || '02:30 PM',
        scheduledTimestamp: booking.scheduledTimestamp || timestamp,
        address: booking.address || 'Port Harcourt',
        subtotal: booking.subtotal || 15000,
        totalAmount: booking.totalAmount || 15750,
        escrowStatus: booking.escrowStatus || 'paid_in_escrow',
        status: booking.status || 'confirmed',
        complexityTier: booking.complexityTier || 'standard',
        notes: booking.notes,
        createdAt: booking.createdAt || new Date().toISOString(),
      };
      updated = [fullBooking, ...current];
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    // Clear dismissed state for this booking so user gets notified
    removeDismissedBooking(booking.id);
  } catch (err) {
    console.error('Failed to save confirmed booking to storage:', err);
  }
}

/**
 * Check if there is a confirmed booking within the next 24 hours.
 * Returns the matching booking along with remaining time details.
 */
export function findUpcomingBookingWithin24Hours(): {
  booking: ConfirmedUpcomingBooking;
  hoursRemaining: number;
  minutesRemaining: number;
  isStartingSoon: boolean;
  timeFormatted: string;
} | null {
  const bookings = getConfirmedBookingsFromStorage();
  const dismissed = getDismissedBookings();
  const now = Date.now();
  const twentyFourHoursLater = now + 24 * 60 * 60 * 1000;
  // Allow bookings that started up to 45 mins ago as well (active in progress)
  const windowStart = now - 45 * 60 * 1000;

  const validUpcoming = bookings.find((b) => {
    if (dismissed.includes(b.id)) return false;
    const isConfirmedStatus = ['confirmed', 'accepted', 'provider_en_route', 'in_progress'].includes(b.status);
    if (!isConfirmedStatus) return false;

    // Check timestamp
    let ts = b.scheduledTimestamp;
    if (!ts || isNaN(ts)) {
      // attempt parse from scheduledDate + scheduledTime
      try {
        const d = new Date(`${b.scheduledDate} ${b.scheduledTime}`);
        ts = d.getTime();
      } catch {
        ts = now + 2 * 60 * 60 * 1000; // fallback
      }
    }

    return ts >= windowStart && ts <= twentyFourHoursLater;
  });

  if (!validUpcoming) return null;

  let ts = validUpcoming.scheduledTimestamp;
  if (!ts || isNaN(ts)) ts = now + 2 * 60 * 60 * 1000;

  const diffMs = ts - now;
  const hoursRemaining = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60)));
  const minutesRemaining = Math.max(0, Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60)));
  const isStartingSoon = diffMs <= 60 * 60 * 1000; // under 1 hour

  let timeFormatted = '';
  if (diffMs <= 0) {
    timeFormatted = 'Happening right now';
  } else if (hoursRemaining === 0) {
    timeFormatted = `In ${minutesRemaining} minutes`;
  } else if (hoursRemaining === 1) {
    timeFormatted = `In 1 hour ${minutesRemaining > 0 ? `${minutesRemaining}m` : ''}`;
  } else {
    timeFormatted = `In ${hoursRemaining} hours ${minutesRemaining > 0 ? `${minutesRemaining}m` : ''}`;
  }

  return {
    booking: validUpcoming,
    hoursRemaining,
    minutesRemaining,
    isStartingSoon,
    timeFormatted,
  };
}

/**
 * Get list of dismissed booking IDs
 */
export function getDismissedBookings(): number[] {
  try {
    const raw = localStorage.getItem(DISMISSED_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback
  }
  return [];
}

/**
 * Dismiss an upcoming toast for a booking ID
 */
export function dismissUpcomingBookingToast(bookingId: number): void {
  try {
    const current = getDismissedBookings();
    if (!current.includes(bookingId)) {
      const updated = [...current, bookingId];
      localStorage.setItem(DISMISSED_KEY, JSON.stringify(updated));
    }
  } catch (err) {
    console.error('Failed to dismiss upcoming booking toast:', err);
  }
}

/**
 * Remove a booking ID from dismissed list
 */
export function removeDismissedBooking(bookingId: number): void {
  try {
    const current = getDismissedBookings();
    const updated = current.filter((id) => id !== bookingId);
    localStorage.setItem(DISMISSED_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to remove dismissed booking:', err);
  }
}

/**
 * Reset all dismissed states and seed a fresh upcoming 24h booking for testing
 */
export function resetUpcomingToastTesting(): ConfirmedUpcomingBooking {
  localStorage.removeItem(DISMISSED_KEY);
  const { dateStr, timeStr, timestamp } = getSuggestedUpcomingTimestamp();
  const testBooking: ConfirmedUpcomingBooking = {
    id: Date.now(),
    providerId: 1,
    providerName: 'Engr. Emeka Okafor',
    providerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
    providerPhone: '+234 803 456 7890',
    providerRating: 4.9,
    serviceId: 1,
    serviceName: 'Solar Inverter Diagnostic & Battery Equalization',
    categoryName: 'Electrical & Solar',
    scheduledDate: dateStr,
    scheduledTime: timeStr,
    scheduledTimestamp: timestamp,
    address: 'No. 24 Olu Obasanjo Road, GRA Phase 2, Port Harcourt',
    subtotal: 28000,
    totalAmount: 29400,
    escrowStatus: 'paid_in_escrow',
    status: 'confirmed',
    complexityTier: 'standard',
    notes: 'Escrow funded via Paystack. Provider scheduled to arrive at your address with diagnostic equipment.',
    createdAt: new Date().toISOString(),
  };

  const current = getConfirmedBookingsFromStorage();
  const updated = [testBooking, ...current.filter((b) => b.id !== 101)];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return testBooking;
}

/**
 * Mark that the user just logged in
 */
export function markUserJustLoggedIn(): void {
  try {
    localStorage.setItem(JUST_LOGGED_IN_KEY, 'true');
    // Also clear dismissed notifications on fresh login so the user is proactively reminded
    localStorage.removeItem(DISMISSED_KEY);
  } catch (err) {
    console.error('Error marking user just logged in:', err);
  }
}

/**
 * Check and clear the just-logged-in flag
 */
export function consumeJustLoggedInFlag(): boolean {
  try {
    const val = localStorage.getItem(JUST_LOGGED_IN_KEY);
    if (val === 'true') {
      localStorage.removeItem(JUST_LOGGED_IN_KEY);
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}
