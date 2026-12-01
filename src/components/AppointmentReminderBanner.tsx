import React, { useState, useEffect } from 'react';
import {
  BellRing,
  Clock,
  MapPin,
  X,
  Volume2,
  Calendar,
  ShieldCheck,
  MessageSquare,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import {
  getActiveInAppAlert,
  dismissActiveInAppAlert,
} from '../lib/localNotifications.ts';

interface AppointmentReminderBannerProps {
  onOpenChat?: (bookingId: number, providerName: string) => void;
  onViewBooking?: () => void;
}

export const AppointmentReminderBanner: React.FC<AppointmentReminderBannerProps> = ({
  onOpenChat,
  onViewBooking,
}) => {
  const [activeAlert, setActiveAlert] = useState<any | null>(() => getActiveInAppAlert());
  const [isDismissing, setIsDismissing] = useState(false);

  useEffect(() => {
    const handleAlertEvent = (e: any) => {
      if (e?.detail) {
        setActiveAlert(e.detail);
        setIsDismissing(false);
      }
    };

    window.addEventListener('nairahelp_appointment_alert', handleAlertEvent);
    return () => {
      window.removeEventListener('nairahelp_appointment_alert', handleAlertEvent);
    };
  }, []);

  if (!activeAlert) return null;

  const handleDismiss = () => {
    setIsDismissing(true);
    setTimeout(() => {
      dismissActiveInAppAlert();
      setActiveAlert(null);
      setIsDismissing(false);
    }, 250);
  };

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`fixed top-4 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-lg z-50 transition-all duration-300 ${
        isDismissing ? 'opacity-0 -translate-y-4 scale-95' : 'opacity-100 translate-y-0 scale-100'
      }`}
    >
      <div className="bg-[#0F261F] text-white rounded-3xl shadow-2xl border-2 border-[#E5B869] overflow-hidden backdrop-blur-xl">
        {/* Top Header Bar */}
        <div className="bg-[#16382D] px-4 py-2 flex items-center justify-between border-b border-[#1E4236]">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E5B869] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#E5B869]"></span>
            </span>
            <span className="text-[11px] font-bold tracking-wider uppercase text-[#E5B869] flex items-center gap-1">
              <BellRing className="w-3.5 h-3.5" />
              <span>Service Alert · 1 Hour Remaining</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full text-stone-300 font-mono">
              Push Triggered
            </span>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss 1-hour appointment alert"
              className="p-1 rounded-full text-stone-300 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Banner Body */}
        <div className="p-4 sm:p-5 space-y-3">
          <div className="flex items-start gap-3.5">
            <div className="relative shrink-0">
              <img
                src={
                  activeAlert.providerAvatar ||
                  `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                    activeAlert.providerName || 'Artisan'
                  )}`
                }
                alt={activeAlert.providerName}
                className="w-12 h-12 rounded-2xl object-cover border border-[#E5B869]/40 shadow-sm"
              />
              <span className="absolute -bottom-1 -right-1 bg-[#E5B869] text-[#0F261F] rounded-full p-0.5 text-[10px] font-bold">
                ✓
              </span>
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm font-extrabold text-[#FAF9F5] truncate">
                  {activeAlert.providerName}
                </h4>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-[#1E4236] text-[#A3E635] px-2 py-0.5 rounded-full">
                  Arriving Soon
                </span>
              </div>

              <p className="text-xs font-semibold text-[#E5B869]">
                {activeAlert.serviceName}
              </p>

              <div className="flex items-center gap-2 text-[11px] text-stone-300 flex-wrap pt-0.5">
                <span className="flex items-center gap-1 font-mono font-bold text-white">
                  <Clock className="w-3.5 h-3.5 text-[#E5B869]" />
                  <span>Scheduled: {activeAlert.scheduledTime}</span>
                </span>
                <span className="text-stone-400">·</span>
                <span className="flex items-center gap-1 truncate max-w-xs text-stone-300">
                  <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  <span className="truncate">{activeAlert.location}</span>
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs text-stone-300 leading-relaxed bg-[#16382D]/60 p-2.5 rounded-xl border border-[#1E4236]">
            {activeAlert.body}
          </p>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 pt-1">
            {onOpenChat && (
              <button
                type="button"
                onClick={() => {
                  onOpenChat(
                    Number(activeAlert.bookingId) || 1,
                    activeAlert.providerName || 'Provider'
                  );
                  handleDismiss();
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#E5B869]" />
                <span>Chat Provider</span>
              </button>
            )}

            {onViewBooking && (
              <button
                type="button"
                onClick={() => {
                  onViewBooking();
                  handleDismiss();
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-[#E5B869] hover:bg-[#d8a857] text-[#0F261F] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>View Booking</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={handleDismiss}
              className="py-2 px-3 rounded-xl text-stone-400 hover:text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
