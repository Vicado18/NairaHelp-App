export type OfflineActionType = 'message' | 'booking' | 'review' | 'request' | 'customer_care';

export interface QueuedOfflineAction {
  id: string;
  type: OfflineActionType;
  title: string;
  subtitle: string;
  badge: string;
  endpoint: string;
  method: 'POST' | 'PUT' | 'PATCH';
  payload: any;
  headers?: Record<string, string>;
  queuedAt: string;
  status: 'pending' | 'syncing' | 'failed' | 'synced';
  error?: string;
  retryCount?: number;
}

const STORAGE_KEY = 'nairahelp_offline_action_queue';
const QUEUE_EVENT = 'nairahelp_queue_change';

/**
 * Read the current queue from localStorage
 */
export function getOfflineQueue(): QueuedOfflineAction[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Error reading offline queue from localStorage:', err);
    return [];
  }
}

/**
 * Get count of pending actions waiting to sync
 */
export function getPendingQueueCount(): number {
  const queue = getOfflineQueue();
  return queue.filter((item) => item.status === 'pending' || item.status === 'failed').length;
}

/**
 * Save queue to localStorage and trigger change events
 */
function persistQueue(queue: QueuedOfflineAction[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
    window.dispatchEvent(new CustomEvent(QUEUE_EVENT, { detail: { queue } }));
  } catch (err) {
    console.error('Error saving offline queue to localStorage:', err);
  }
}

/**
 * Enqueue a new action performed while offline
 */
export function enqueueAction(
  item: Omit<QueuedOfflineAction, 'id' | 'queuedAt' | 'status'>
): QueuedOfflineAction {
  const queue = getOfflineQueue();
  const newAction: QueuedOfflineAction = {
    ...item,
    id: `queue_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    queuedAt: new Date().toISOString(),
    status: 'pending',
    retryCount: 0,
  };

  const updated = [newAction, ...queue];
  persistQueue(updated);
  return newAction;
}

/**
 * Remove an item from the queue
 */
export function removeQueueAction(id: string): void {
  const queue = getOfflineQueue();
  const updated = queue.filter((item) => item.id !== id);
  persistQueue(updated);
}

/**
 * Clear all items in the offline queue
 */
export function clearOfflineQueue(): void {
  persistQueue([]);
}

/**
 * Subscribe to queue state changes across the application
 */
export function subscribeToQueue(callback: (queue: QueuedOfflineAction[]) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleCustomEvent = (e: Event) => {
    const detail = (e as CustomEvent).detail;
    if (detail && Array.isArray(detail.queue)) {
      callback(detail.queue);
    } else {
      callback(getOfflineQueue());
    }
  };

  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      callback(getOfflineQueue());
    }
  };

  window.addEventListener(QUEUE_EVENT, handleCustomEvent);
  window.addEventListener('storage', handleStorage);

  // Return unsubscribe
  return () => {
    window.removeEventListener(QUEUE_EVENT, handleCustomEvent);
    window.removeEventListener('storage', handleStorage);
  };
}

/**
 * Process and dispatch all pending offline actions to the backend API
 */
export async function processOfflineSync(
  defaultAuthHeader?: string
): Promise<{ synced: number; failed: number }> {
  const queue = getOfflineQueue();
  const pendingItems = queue.filter((item) => item.status === 'pending' || item.status === 'failed');

  if (pendingItems.length === 0) {
    return { synced: 0, failed: 0 };
  }

  // Mark all pending as 'syncing'
  const inProgressQueue = queue.map((item) =>
    pendingItems.some((p) => p.id === item.id) ? { ...item, status: 'syncing' as const } : item
  );
  persistQueue(inProgressQueue);

  let syncedCount = 0;
  let failedCount = 0;
  const remainingQueue: QueuedOfflineAction[] = [];

  for (const item of pendingItems) {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(defaultAuthHeader ? { Authorization: defaultAuthHeader } : {}),
        ...(item.headers || {}),
      };

      const response = await fetch(item.endpoint, {
        method: item.method || 'POST',
        headers,
        body: JSON.stringify(item.payload),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      // Successfully synced!
      syncedCount += 1;
    } catch (err: any) {
      console.warn(`Failed to sync queued item ${item.id} (${item.title}):`, err);
      failedCount += 1;
      remainingQueue.push({
        ...item,
        status: 'failed',
        error: err.message || 'Network sync failed',
        retryCount: (item.retryCount || 0) + 1,
      });
    }
  }

  // Keep non-pending items plus those that failed
  const finalQueue = [
    ...remainingQueue,
    ...queue.filter((item) => !pendingItems.some((p) => p.id === item.id)),
  ];
  persistQueue(finalQueue);

  return { synced: syncedCount, failed: failedCount };
}

/**
 * Generate a sample offline action for demonstration & quick testing
 */
export function createSampleQueueItem(type: 'message' | 'booking' | 'review'): QueuedOfflineAction {
  if (type === 'message') {
    return enqueueAction({
      type: 'message',
      title: 'Message to Chinedu Okoro',
      subtitle: '“Please confirm if you bring your gauge manifold for the AC check.”',
      badge: 'Message',
      endpoint: '/api/messages',
      method: 'POST',
      payload: {
        bookingId: 1,
        message: 'Please confirm if you bring your gauge manifold for the AC check.',
      },
    });
  }

  if (type === 'review') {
    return enqueueAction({
      type: 'review',
      title: '5★ Review for Emeka Nwosu (Electrical)',
      subtitle: '“Fast diagnosis of phase outage in Peter Odili Rd. Highly recommended!”',
      badge: 'Review',
      endpoint: '/api/reviews',
      method: 'POST',
      payload: {
        bookingId: 2,
        rating: 5,
        comment: 'Fast diagnosis of phase outage in Peter Odili Rd. Highly recommended!',
      },
    });
  }

  // booking
  return enqueueAction({
    type: 'booking',
    title: 'Booking: Plumbing Leak Inspection',
    subtitle: '₦12,500 Escrow · 24 Olu Obasanjo Rd, GRA Phase 2',
    badge: 'Booking',
    endpoint: '/api/bookings',
    method: 'POST',
    payload: {
      providerId: 2,
      serviceId: 3,
      scheduledAt: 'Tomorrow at 11:00 AM',
      location: 'No. 24 Olu Obasanjo Road, GRA Phase 2, Port Harcourt',
      subtotal: 12500,
      platformFee: 625,
      total: 13125,
      notes: 'Customer queued booking while offline',
    },
  });
}
