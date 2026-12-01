/**
 * Local Push Notification & 1-Hour Appointment Reminder Logic
 * Supports:
 * - W3C Web Notification API (System push alert / OS desktop & mobile notification)
 * - LocalStorage persistence for scheduled reminders
 * - 1-hour-before-appointment calculation
 * - Audio chime synthesis (Web Audio API) & device vibration haptics
 * - In-app CustomEvent broadcast for UI alert banners
 * - Instant test simulation mode for verification
 */

import { triggerHaptic } from './deviceDetection.ts';

export interface ScheduledAppointmentReminder {
  id: string;
  bookingId?: number | string;
  providerName: string;
  providerAvatar?: string | null;
  serviceName: string;
  scheduledDate: string; // "YYYY-MM-DD"
  scheduledTime: string; // e.g. "10:00 AM" or "02:30 PM"
  appointmentTimestamp: number;
  reminderTimestamp: number; // appointmentTimestamp - 60 * 60 * 1000
  location: string;
  enabled: boolean;
  notified: boolean;
  notifiedAt?: string;
  createdAt: string;
}

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

const STORAGE_KEY = 'nairahelp_appointment_reminders';
const ACTIVE_ALERT_STORAGE_KEY = 'nairahelp_active_inapp_alert';

/**
 * Check if the current browser environment supports the Web Notification API
 */
export function isNotificationSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return 'Notification' in window && typeof window.Notification !== 'undefined';
}

/**
 * Get current browser notification permission status
 */
export function getNotificationPermissionStatus(): NotificationPermissionState {
  if (!isNotificationSupported()) {
    return 'unsupported';
  }
  return Notification.permission as NotificationPermissionState;
}

/**
 * Request notification permission from the user
 */
export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (!isNotificationSupported()) {
    return 'unsupported';
  }

  try {
    const result = await Notification.requestPermission();
    if (result === 'granted') {
      triggerHaptic('success');
    }
    return result as NotificationPermissionState;
  } catch (err) {
    console.warn('Failed to request notification permission:', err);
    return getNotificationPermissionStatus();
  }
}

/**
 * Parse date string ("YYYY-MM-DD") and time string ("10:00 AM", "02:30 PM", or "14:00")
 * into a reliable Unix millisecond timestamp.
 */
export function parseAppointmentDateTime(dateStr: string, timeStr: string): number {
  try {
    // If timeStr contains AM/PM
    const cleanTime = timeStr.trim();
    const isAmPm = /am|pm/i.test(cleanTime);

    let hours = 10;
    let minutes = 0;

    if (isAmPm) {
      const match = cleanTime.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
      if (match) {
        hours = parseInt(match[1], 10);
        minutes = parseInt(match[2], 10);
        const ampm = match[3].toUpperCase();
        if (ampm === 'PM' && hours < 12) hours += 12;
        if (ampm === 'AM' && hours === 12) hours = 0;
      } else {
        // Fallback for simple "10 AM"
        const simpleMatch = cleanTime.match(/(\d{1,2})\s*(AM|PM)/i);
        if (simpleMatch) {
          hours = parseInt(simpleMatch[1], 10);
          const ampm = simpleMatch[2].toUpperCase();
          if (ampm === 'PM' && hours < 12) hours += 12;
          if (ampm === 'AM' && hours === 12) hours = 0;
        }
      }
    } else {
      // 24-hour format: "14:30"
      const parts = cleanTime.split(':');
      if (parts.length >= 2) {
        hours = parseInt(parts[0], 10) || 10;
        minutes = parseInt(parts[1], 10) || 0;
      }
    }

    // Split date
    const dateParts = dateStr.split('-');
    if (dateParts.length === 3) {
      const year = parseInt(dateParts[0], 10);
      const month = parseInt(dateParts[1], 10) - 1; // 0-indexed
      const day = parseInt(dateParts[2], 10);
      const parsedDate = new Date(year, month, day, hours, minutes, 0, 0);
      return parsedDate.getTime();
    }

    // Direct Date fallback
    const direct = new Date(`${dateStr} ${timeStr}`);
    if (!isNaN(direct.getTime())) {
      return direct.getTime();
    }
  } catch (e) {
    console.error('Error parsing appointment datetime:', e);
  }

  // Sensible fallback: 2 hours from now
  return Date.now() + 2 * 60 * 60 * 1000;
}

/**
 * Calculate the exact 1-hour-prior reminder timestamp
 */
export function calculateOneHourBefore(appointmentTimestamp: number): number {
  return appointmentTimestamp - 60 * 60 * 1000;
}

/**
 * Format a human-readable reminder time (e.g. "09:00 AM on Oct 6")
 */
export function formatReminderTime(reminderTimestamp: number): string {
  const d = new Date(reminderTimestamp);
  const now = new Date();

  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();

  let hours = d.getHours();
  const minutes = d.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const timeStr = `${hours}:${minutes < 10 ? `0${minutes}` : minutes} ${ampm}`;

  if (isToday) {
    return `Today at ${timeStr}`;
  }

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${monthNames[d.getMonth()]} ${d.getDate()} at ${timeStr}`;
}

/**
 * Play a gentle, high-clarity notification chime using Web Audio API
 */
export function playNotificationChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    // First harmonic tone: D5 (587.33 Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(0.25, now + 0.04);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.36);

    // Second harmonic tone: A5 (880.00 Hz)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880.0, now + 0.12);
    gain2.gain.setValueAtTime(0, now + 0.12);
    gain2.gain.linearRampToValueAtTime(0.3, now + 0.16);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.12);
    osc2.stop(now + 0.62);
  } catch (err) {
    // Audio context may be restricted by autoplay policy
  }
}

/**
 * Retrieve all scheduled appointment reminders from localStorage
 */
export function getScheduledReminders(): ScheduledAppointmentReminder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to get scheduled reminders:', err);
    return [];
  }
}

/**
 * Save a scheduled appointment reminder to localStorage
 */
export function saveScheduledReminder(reminder: ScheduledAppointmentReminder): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getScheduledReminders();
    const existingIdx = current.findIndex((r) => r.id === reminder.id);
    let updated: ScheduledAppointmentReminder[];
    if (existingIdx >= 0) {
      updated = [...current];
      updated[existingIdx] = reminder;
    } else {
      updated = [reminder, ...current];
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to save scheduled reminder:', err);
  }
}

/**
 * Trigger immediate local push notification & in-app alert banner
 */
export function triggerOneHourAlert(reminder: {
  title?: string;
  body?: string;
  providerName: string;
  providerAvatar?: string | null;
  serviceName: string;
  scheduledTime: string;
  location: string;
  bookingId?: number | string;
}): void {
  const alertTitle = reminder.title || `⏰ Appointment in 1 Hour · ${reminder.serviceName}`;
  const alertBody =
    reminder.body ||
    `Verified artisan ${reminder.providerName} is scheduled to arrive at ${reminder.scheduledTime} at ${reminder.location}.`;

  // 1. Trigger haptic pattern
  triggerHaptic('success');

  // 2. Play audible audio chime
  playNotificationChime();

  // 3. Dispatch System Web Push Notification if permission is granted
  if (isNotificationSupported() && Notification.permission === 'granted') {
    try {
      const systemNotif = new Notification(alertTitle, {
        body: alertBody,
        icon: reminder.providerAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=128&q=80',
        badge: '/favicon.ico',
        tag: `appointment-reminder-${reminder.bookingId || Date.now()}`,
        requireInteraction: true,
      });

      systemNotif.onclick = () => {
        window.focus();
        systemNotif.close();
      };
    } catch (e) {
      console.warn('System notification invocation failed, using in-app fallback:', e);
    }
  }

  // 4. Save active in-app alert to localStorage so it displays on top of the UI
  const alertPayload = {
    id: `alert_${Date.now()}`,
    title: alertTitle,
    body: alertBody,
    providerName: reminder.providerName,
    providerAvatar: reminder.providerAvatar,
    serviceName: reminder.serviceName,
    scheduledTime: reminder.scheduledTime,
    location: reminder.location,
    bookingId: reminder.bookingId,
    timestamp: Date.now(),
  };

  try {
    localStorage.setItem(ACTIVE_ALERT_STORAGE_KEY, JSON.stringify(alertPayload));
  } catch {}

  // 5. Broadcast CustomEvent for immediate reactive React re-render
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('nairahelp_appointment_alert', {
        detail: alertPayload,
      })
    );
  }
}

/**
 * Schedule a 1-hour appointment reminder from BookingModal
 */
export function scheduleAppointmentOneHourReminder(params: {
  bookingId?: number | string;
  providerName: string;
  providerAvatar?: string | null;
  serviceName: string;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // e.g. "10:00 AM"
  location: string;
  enabled?: boolean;
}): ScheduledAppointmentReminder {
  const appointmentTimestamp = parseAppointmentDateTime(params.scheduledDate, params.scheduledTime);
  const reminderTimestamp = calculateOneHourBefore(appointmentTimestamp);

  const reminderId = `reminder_${params.bookingId || Date.now()}_${appointmentTimestamp}`;

  const reminder: ScheduledAppointmentReminder = {
    id: reminderId,
    bookingId: params.bookingId,
    providerName: params.providerName,
    providerAvatar: params.providerAvatar,
    serviceName: params.serviceName,
    scheduledDate: params.scheduledDate,
    scheduledTime: params.scheduledTime,
    appointmentTimestamp,
    reminderTimestamp,
    location: params.location,
    enabled: params.enabled ?? true,
    notified: false,
    createdAt: new Date().toISOString(),
  };

  saveScheduledReminder(reminder);

  // If the scheduled reminder time is in the future and within 24 hours, arm a local timer
  const now = Date.now();
  const timeUntilReminder = reminderTimestamp - now;

  if (reminder.enabled && timeUntilReminder > 0 && timeUntilReminder < 24 * 60 * 60 * 1000) {
    setTimeout(() => {
      // Re-verify reminder is still active and not yet notified
      const freshReminders = getScheduledReminders();
      const match = freshReminders.find((r) => r.id === reminder.id);
      if (match && match.enabled && !match.notified) {
        triggerOneHourAlert({
          providerName: match.providerName,
          providerAvatar: match.providerAvatar,
          serviceName: match.serviceName,
          scheduledTime: match.scheduledTime,
          location: match.location,
          bookingId: match.bookingId,
        });
        match.notified = true;
        match.notifiedAt = new Date().toISOString();
        saveScheduledReminder(match);
      }
    }, timeUntilReminder);
  }

  return reminder;
}

/**
 * Test / Simulation Trigger:
 * Fires the 1-hour alert immediately so the user can verify system push notification,
 * sound chime, haptic vibration, and in-app visual alert.
 */
export function simulateOneHourReminderNow(params: {
  providerName?: string;
  providerAvatar?: string | null;
  serviceName?: string;
  scheduledTime?: string;
  location?: string;
  bookingId?: number | string;
}): void {
  triggerOneHourAlert({
    title: `⏰ [TEST ALERT] Appointment in 1 Hour · ${params.serviceName || 'Electrical Service'}`,
    body: `Reminder: ${params.providerName || 'Engr. Emeka Okafor'} is scheduled to arrive at ${params.scheduledTime || '10:00 AM'} (${params.location || 'GRA Phase 2, Port Harcourt'}).`,
    providerName: params.providerName || 'Engr. Emeka Okafor',
    providerAvatar: params.providerAvatar,
    serviceName: params.serviceName || 'Electrical Service',
    scheduledTime: params.scheduledTime || '10:00 AM',
    location: params.location || 'GRA Phase 2, Port Harcourt',
    bookingId: params.bookingId || 999,
  });
}

/**
 * Check and fire any pending/due reminders
 * Can be called on app mount and periodically every 30s.
 */
export function checkDueReminders(): void {
  const reminders = getScheduledReminders();
  const now = Date.now();

  reminders.forEach((reminder) => {
    // If reminder is enabled, not yet notified, and current time has reached or passed the 1-hour-prior timestamp
    // (within 2 hours after the reminder timestamp to avoid stale alerts from days ago)
    if (
      reminder.enabled &&
      !reminder.notified &&
      now >= reminder.reminderTimestamp &&
      now <= reminder.appointmentTimestamp + 30 * 60 * 1000
    ) {
      triggerOneHourAlert({
        providerName: reminder.providerName,
        providerAvatar: reminder.providerAvatar,
        serviceName: reminder.serviceName,
        scheduledTime: reminder.scheduledTime,
        location: reminder.location,
        bookingId: reminder.bookingId,
      });

      reminder.notified = true;
      reminder.notifiedAt = new Date().toISOString();
      saveScheduledReminder(reminder);
    }
  });
}

/**
 * Dismiss the currently active in-app alert banner
 */
export function dismissActiveInAppAlert(): void {
  try {
    localStorage.removeItem(ACTIVE_ALERT_STORAGE_KEY);
  } catch {}
}

/**
 * Get active in-app alert if any
 */
export function getActiveInAppAlert(): any | null {
  try {
    const raw = localStorage.getItem(ACTIVE_ALERT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
