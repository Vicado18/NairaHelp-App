import React, { useState, useEffect } from 'react';
import {
  X,
  WifiOff,
  Wifi,
  Layers,
  MessageSquare,
  Calendar,
  Star,
  RefreshCw,
  Trash2,
  Send,
  AlertCircle,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import {
  QueuedOfflineAction,
  getOfflineQueue,
  getPendingQueueCount,
  removeQueueAction,
  clearOfflineQueue,
  subscribeToQueue,
  processOfflineSync,
  createSampleQueueItem,
} from '../lib/offlineQueue.ts';

interface OfflineQueueModalProps {
  isOpen: boolean;
  onClose: () => void;
  isOnline: boolean;
  onToggleOnlineSimulation?: () => void;
  authHeader?: string;
  onSyncCompleted?: (synced: number) => void;
}

export const OfflineQueueModal: React.FC<OfflineQueueModalProps> = ({
  isOpen,
  onClose,
  isOnline,
  onToggleOnlineSimulation,
  authHeader,
  onSyncCompleted,
}) => {
  const [queue, setQueue] = useState<QueuedOfflineAction[]>(() => getOfflineQueue());
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQueue(getOfflineQueue());
    const unsubscribe = subscribeToQueue((updatedQueue) => {
      setQueue(updatedQueue);
    });
    return () => unsubscribe();
  }, [isOpen]);

  if (!isOpen) return null;

  const pendingCount = queue.filter((i) => i.status === 'pending' || i.status === 'failed').length;
  const messagesCount = queue.filter((i) => i.type === 'message').length;
  const bookingsCount = queue.filter((i) => i.type === 'booking').length;
  const otherCount = queue.length - messagesCount - bookingsCount;

  const handleSyncNow = async () => {
    setIsSyncing(true);
    setSyncFeedback(null);
    try {
      // If simulated offline, ask to reconnect first or trigger reconnect
      if (!isOnline && onToggleOnlineSimulation) {
        onToggleOnlineSimulation();
      }

      const result = await processOfflineSync(authHeader);
      if (result.synced > 0) {
        setSyncFeedback(`Successfully synced ${result.synced} pending action(s) to server!`);
        if (onSyncCompleted) {
          onSyncCompleted(result.synced);
        }
      } else if (result.failed > 0) {
        setSyncFeedback(`Sync completed with ${result.failed} error(s). Items remain in queue.`);
      } else {
        setSyncFeedback('No pending actions needed syncing.');
      }
    } catch (err: any) {
      setSyncFeedback(`Sync encountered an error: ${err.message || 'Network issue'}`);
    } finally {
      setIsSyncing(false);
      setQueue(getOfflineQueue());
      setTimeout(() => setSyncFeedback(null), 4000);
    }
  };

  const handleAddDemoAction = (type: 'message' | 'booking' | 'review') => {
    createSampleQueueItem(type);
    setQueue(getOfflineQueue());
  };

  const handleDeleteItem = (id: string) => {
    removeQueueAction(id);
    setQueue(getOfflineQueue());
  };

  const handleClearAll = () => {
    if (confirm('Clear all queued offline actions?')) {
      clearOfflineQueue();
      setQueue([]);
    }
  };

  const formatRelativeTime = (isoString: string) => {
    try {
      const diffMs = Date.now() - new Date(isoString).getTime();
      const diffSec = Math.floor(diffMs / 1000);
      if (diffSec < 45) return 'Just now';
      const diffMin = Math.floor(diffSec / 60);
      if (diffMin < 60) return `${diffMin}m ago`;
      const diffHr = Math.floor(diffMin / 60);
      return `${diffHr}h ago`;
    } catch {
      return 'Recently';
    }
  };

  const getItemIcon = (type: string) => {
    switch (type) {
      case 'message':
        return <MessageSquare className="w-4 h-4 text-emerald-400" />;
      case 'booking':
        return <Calendar className="w-4 h-4 text-amber-400" />;
      case 'review':
        return <Star className="w-4 h-4 text-yellow-400" />;
      default:
        return <Send className="w-4 h-4 text-sky-400" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#FAF9F5] rounded-3xl shadow-2xl border border-stone-300/80 overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0F261F] text-white p-5 border-b border-[#1E4236] shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-white/10 text-[#E5B869] border border-white/10">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-base tracking-tight text-white">
                    Offline Sync Queue
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-black bg-amber-400/20 text-amber-300 border border-amber-400/30">
                    <Clock className="w-3 h-3" />
                    <span>{pendingCount} Pending</span>
                  </span>
                </div>
                <p className="text-xs text-stone-300 mt-0.5">
                  Actions stored safely on device waiting for network sync
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Network Banner */}
        <div
          className={`px-4 py-2.5 text-xs flex items-center justify-between border-b ${
            isOnline
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-rose-50 text-rose-950 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {isOnline ? (
              <Wifi className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <WifiOff className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="font-semibold">
              {isOnline ? 'Online (Ready to sync)' : 'Offline (Changes cached locally)'}
            </span>
          </div>

          {onToggleOnlineSimulation && (
            <button
              type="button"
              onClick={onToggleOnlineSimulation}
              className="font-bold underline text-xs cursor-pointer hover:opacity-80 transition-opacity"
            >
              {isOnline ? 'Simulate Offline' : 'Reconnect Online'}
            </button>
          )}
        </div>

        {/* Feedback Alert */}
        {syncFeedback && (
          <div className="mx-4 mt-3 p-3 rounded-xl bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{syncFeedback}</span>
          </div>
        )}

        {/* Breakdown counters */}
        <div className="p-4 grid grid-cols-3 gap-2 border-b border-stone-200/80 bg-stone-100/60">
          <div className="p-2.5 rounded-2xl bg-white border border-stone-200 text-center shadow-xs">
            <div className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">Messages</div>
            <div className="text-lg font-black text-slate-800 tabular-nums">{messagesCount}</div>
          </div>
          <div className="p-2.5 rounded-2xl bg-white border border-stone-200 text-center shadow-xs">
            <div className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">Bookings</div>
            <div className="text-lg font-black text-[#16382D] tabular-nums">{bookingsCount}</div>
          </div>
          <div className="p-2.5 rounded-2xl bg-white border border-stone-200 text-center shadow-xs">
            <div className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">Other Actions</div>
            <div className="text-lg font-black text-slate-800 tabular-nums">{otherCount}</div>
          </div>
        </div>

        {/* Queue Items List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {queue.length === 0 ? (
            <div className="py-10 text-center px-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-3 border border-emerald-100">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-slate-800 text-sm">All caught up!</h4>
              <p className="text-xs text-stone-500 max-w-xs mx-auto mt-1 leading-relaxed">
                No pending actions in the offline queue. When you send messages or create bookings while offline, they will queue up here.
              </p>

              {/* Quick simulation buttons to test the queue */}
              <div className="mt-5 pt-4 border-t border-stone-200">
                <p className="text-[11px] font-semibold text-stone-600 mb-2">
                  Test the offline queue counter:
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddDemoAction('message')}
                    className="px-2.5 py-1.5 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-slate-700 hover:bg-stone-50 transition-colors cursor-pointer shadow-2xs"
                  >
                    + Queue Test Message
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddDemoAction('booking')}
                    className="px-2.5 py-1.5 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-[#16382D] hover:bg-stone-50 transition-colors cursor-pointer shadow-2xs"
                  >
                    + Queue Test Booking
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddDemoAction('review')}
                    className="px-2.5 py-1.5 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-amber-800 hover:bg-stone-50 transition-colors cursor-pointer shadow-2xs"
                  >
                    + Queue Test Review
                  </button>
                </div>
              </div>
            </div>
          ) : (
            queue.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-2xl bg-white border border-stone-200/90 hover:border-stone-300 shadow-2xs flex items-start justify-between gap-3 transition-all"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="p-2 rounded-xl bg-stone-100 border border-stone-200 shrink-0 mt-0.5">
                    {getItemIcon(item.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-xs text-slate-900 truncate">
                        {item.title}
                      </span>
                      <span className="px-1.5 py-0.2 rounded-md bg-stone-100 text-[10px] font-bold text-stone-600 border border-stone-200">
                        {item.badge}
                      </span>
                      <span
                        className={`px-1.5 py-0.2 rounded-md text-[10px] font-bold ${
                          item.status === 'failed'
                            ? 'bg-rose-100 text-rose-800'
                            : item.status === 'syncing'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.status === 'syncing'
                          ? 'Syncing...'
                          : item.status === 'failed'
                          ? 'Retry Needed'
                          : 'Waiting to sync'}
                      </span>
                    </div>

                    <p className="text-xs text-stone-600 line-clamp-2 mt-1 leading-snug">
                      {item.subtitle}
                    </p>

                    <div className="flex items-center gap-2 text-[10px] text-stone-400 mt-2 font-mono">
                      <span>{item.method} {item.endpoint}</span>
                      <span>•</span>
                      <span>{formatRelativeTime(item.queuedAt)}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteItem(item.id)}
                  title="Remove from queue"
                  className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer controls */}
        <div className="p-4 bg-stone-100/80 border-t border-stone-200/90 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {queue.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="px-3 py-2 text-xs font-semibold text-rose-700 hover:text-rose-800 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
              >
                Clear Queue
              </button>
            )}

            <div className="flex items-center gap-1.5 text-stone-500 text-[11px]">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span>Offline Escrow Protected</span>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            {queue.length > 0 && (
              <button
                type="button"
                onClick={handleSyncNow}
                disabled={isSyncing}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#16382D] hover:bg-[#0F261F] text-white text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Syncing...' : isOnline ? 'Sync All Now' : 'Reconnect & Sync All'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
