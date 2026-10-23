import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  MessageSquare,
  ArrowRight,
  X,
  Sparkles,
  Phone,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { ConfirmedUpcomingBooking } from '../lib/upcomingBookings.ts';
import { formatNaira } from '../lib/currency.ts';

interface UpcomingBookingToastProps {
  upcomingData: {
    booking: ConfirmedUpcomingBooking;
    hoursRemaining: number;
    minutesRemaining: number;
    isStartingSoon: boolean;
    timeFormatted: string;
  };
  onDismiss: () => void;
  onOpenChat: (bookingId: number, providerName: string) => void;
  onViewActivity: () => void;
}

export const UpcomingBookingToast: React.FC<UpcomingBookingToastProps> = ({
  upcomingData,
  onDismiss,
  onOpenChat,
  onViewActivity,
}) => {
  const { booking, isStartingSoon, timeFormatted } = upcomingData;
  const [isDismissing, setIsDismissing] = useState(false);

  const handleClose = () => {
    setIsDismissing(true);
    setTimeout(() => {
      onDismiss();
    }, 250);
  };

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`relative overflow-hidden rounded-3xl bg-white/95 text-slate-900 border border-[#16382D]/20 shadow-xl backdrop-blur-xl transition-all duration-300 ${
        isDismissing ? 'opacity-0 scale-95 -translate-y-2' : 'opacity-100 scale-100 translate-y-0'
      }`}
    >
      {/* Top iOS Live Activity Beacon Bar */}
      <div className="bg-[#16382D] text-white px-4 py-2.5 flex items-center justify-between text-xs border-b border-[#16382D]/40">
        <div className="flex items-center gap-2 min-w-0">
          {/* Animated iOS Live Beacon Dot */}
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-300"></span>
          </span>
          <span className="font-bold tracking-wider uppercase text-[10px] text-emerald-200">
            Upcoming Service · Next 24 Hours
          </span>
          <span className="hidden sm:inline text-emerald-400/60">|</span>
          <span className="hidden sm:inline font-mono font-medium text-emerald-100 text-[11px] truncate">
            {timeFormatted} ({booking.scheduledTime})
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2 py-0.5 rounded-full bg-emerald-800/80 text-emerald-200 font-semibold text-[10px] border border-emerald-600/30">
            100% Escrow Funded
          </span>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Dismiss upcoming booking notification"
            className="p-1 rounded-full text-emerald-200 hover:text-white hover:bg-emerald-800/60 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Card Content */}
      <div className="p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Provider & Service Information */}
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="relative shrink-0">
              <img
                src={
                  booking.providerAvatar ||
                  `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(booking.providerName)}`
                }
                alt={booking.providerName}
                className="w-13 h-13 rounded-2xl object-cover border border-slate-200/90 shadow-xs"
              />
              <span className="absolute -bottom-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#16382D] text-white text-[9px] border-2 border-white">
                ✓
              </span>
            </div>

            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {booking.providerName}
                </h4>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#16382D]/10 text-[#16382D] text-[10px] font-bold border border-[#16382D]/20 animate-subtle-badge-pulse">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-600 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-600"></span>
                  </span>
                  Verified Provider
                </span>
                {booking.providerRating && (
                  <span className="text-[11px] font-semibold text-amber-600">
                    ★ {booking.providerRating.toFixed(1)}
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-sm font-semibold text-emerald-900 truncate">
                {booking.serviceName}
              </p>

              <div className="flex items-center gap-3 text-xs text-slate-500 pt-0.5 flex-wrap">
                <span className="flex items-center gap-1 font-medium text-slate-700">
                  <Calendar className="w-3.5 h-3.5 text-emerald-700" />
                  {booking.scheduledDate === new Date().toISOString().split('T')[0]
                    ? 'Today'
                    : booking.scheduledDate}{' '}
                  at {booking.scheduledTime}
                </span>
                <span className="flex items-center gap-1 text-slate-600 truncate max-w-xs">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{booking.address}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Escrow Value Badge */}
          <div className="sm:text-right shrink-0 bg-stone-50 sm:bg-transparent p-2.5 sm:p-0 rounded-xl border sm:border-0 border-stone-200">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Escrow Protection
            </p>
            <p className="text-base sm:text-lg font-extrabold text-[#16382D] font-mono tabular-nums">
              {formatNaira(booking.totalAmount)}
            </p>
            <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1 sm:justify-end">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              Held in Vault
            </p>
          </div>
        </div>

        {/* Action Buttons Row (Apple iOS Native Touch Hierarchy) */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
            <span>
              {isStartingSoon
                ? 'Provider is getting ready to depart to your address.'
                : 'Funds remain locked in Escrow until you inspect and approve completion.'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenChat(booking.id, booking.providerName)}
              className="flex-1 sm:flex-initial min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ios-press whitespace-nowrap shadow-xs"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-700" />
              <span>Chat with {booking.providerName.split(' ')[0]}</span>
            </button>

            <button
              type="button"
              onClick={onViewActivity}
              className="flex-1 sm:flex-initial min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#16382D] hover:bg-[#1f4a3d] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ios-press whitespace-nowrap shadow-xs"
            >
              <span>View Activity</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleClose}
              className="hidden sm:inline-flex min-h-[38px] px-3 py-1.5 rounded-xl text-slate-400 hover:text-slate-600 text-xs font-semibold cursor-pointer transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
