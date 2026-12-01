import React from 'react';
import { NotificationItem } from '../types/index.ts';
import { X, Check, Mail, Bell, ShieldAlert, CreditCard, Calendar, AlertTriangle, Sparkles } from 'lucide-react';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkAsRead: (id: number) => void;
  userEmail?: string | null;
  userPhone?: string | null;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkAsRead,
  userEmail,
  userPhone,
}) => {
  if (!isOpen) return null;

  const getIcon = (type: string) => {
    switch (type) {
      case 'security_alert':
        return <ShieldAlert className="w-5 h-5 text-amber-500" />;
      case 'auth_alert':
        return <Mail className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
      case 'payment_alert':
        return <CreditCard className="w-5 h-5 text-emerald-600" />;
      case 'booking_alert':
        return <Calendar className="w-5 h-5 text-blue-600" />;
      case 'dispute_alert':
        return <AlertTriangle className="w-5 h-5 text-rose-500" />;
      case 'recommendation':
      case 'personalized_service':
        return <Sparkles className="w-5 h-5 text-amber-500" />;
      default:
        return <Bell className="w-5 h-5 text-emerald-600" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-xs flex justify-end animate-in fade-in">
      <div 
        className="w-full max-w-md bg-white dark:bg-[#0F1420] text-slate-900 dark:text-slate-100 h-full shadow-2xl flex flex-col transform transition-transform duration-300 ease-out border-l border-slate-200 dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-emerald-950 text-white">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-base">Alerts & System Notifications</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-slate-300 hover:text-white hover:bg-emerald-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Email & Phone sync banner */}
        <div className="bg-emerald-50 dark:bg-emerald-950/60 px-4 py-2.5 border-b border-emerald-100 dark:border-emerald-800/60 flex items-start gap-2.5 text-xs text-emerald-950 dark:text-emerald-200">
          <Mail className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5 flex-1 min-w-0">
            <span className="block truncate">
              Notices sent to: <strong>{userEmail || 'registered inbox'}</strong>
            </span>
            {userPhone && (
              <span className="block text-[11px] text-emerald-700 dark:text-emerald-300 truncate">
                📱 Paired mobile number: <strong>{userPhone}</strong>
              </span>
            )}
          </div>
        </div>

        {/* Notification list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {notifications.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Bell className="w-12 h-12 mx-auto mb-3 stroke-1 text-slate-300" />
              <p className="text-sm font-medium">No new notifications</p>
              <p className="text-xs text-slate-400 mt-1">You're completely up to date.</p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => !n.read && onMarkAsRead(n.id)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  n.read
                    ? 'bg-white dark:bg-[#151B2B] border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    : 'bg-emerald-50/50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/80 text-slate-900 dark:text-slate-100 shadow-xs'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                    {getIcon(n.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <h4 className="text-xs font-bold truncate text-slate-900 dark:text-slate-100">{n.title}</h4>
                      {!n.read && (
                        <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0"></span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-2">{n.body}</p>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500">
                      <span>{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      {n.emailSent && (
                        <span className="flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-950/80 px-1.5 py-0.5 rounded-xs">
                          <Mail className="w-3 h-3" /> Email & SMS Dispatched
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#151B2B] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>{notifications.filter(n => !n.read).length} unread alerts</span>
          <button 
            onClick={() => notifications.forEach(n => !n.read && onMarkAsRead(n.id))}
            className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
          >
            Mark all read
          </button>
        </div>
      </div>
    </div>
  );
};
