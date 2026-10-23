import React, { useState } from 'react';
import { ProviderProfile } from '../types/index.ts';
import {
  Star,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Briefcase,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { formatNaira } from '../lib/currency.ts';
import { triggerHaptic } from '../lib/deviceDetection.ts';
import { getProviderCompletedJobs } from '../lib/providerExperience.ts';

interface ProviderCardProps {
  provider: ProviderProfile;
  onSelect: (provider: ProviderProfile) => void;
  onBookNow: (provider: ProviderProfile, serviceId?: number) => void;
}

export const ProviderCard: React.FC<ProviderCardProps> = ({
  provider,
  onSelect,
  onBookNow,
}) => {
  const [experienceExpanded, setExperienceExpanded] = useState(false);
  const topService = provider.services?.[0];
  const minPrice = topService ? topService.priceFrom : 8000;
  const displayFullName = provider.user?.fullName || provider.businessName;
  const specialtyLabel = provider.specialty || topService?.name || 'Verified Specialist';
  const neighborhood = provider.user?.neighborhood || 'GRA Phase 2';
  const city = provider.user?.city || 'Port Harcourt';

  const numericRating = Number(provider.rating || 5);
  const completedJobsCount = provider.completedJobs ?? 0;
  const experienceList = getProviderCompletedJobs(provider);

  return (
    <div
      onClick={() => onSelect(provider)}
      className="bg-[#FAF9F5] rounded-2xl border border-stone-300/80 hover:border-[#16382D] transition-colors p-5 flex flex-col justify-between cursor-pointer group shadow-2xs"
    >
      <div>
        {/* Kicker Row: Verified Provider Badge + Star-Rating System */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-3">
          {provider.verificationStatus === 'verified' ? (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#16382D]/10 text-[#16382D] text-[11px] font-semibold border border-[#16382D]/20 animate-subtle-badge-pulse shrink-0">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#16382D]" />
              </span>
              <span className="truncate">✓ Verified Provider</span>
            </span>
          ) : (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 text-[11px] font-semibold border border-stone-200 shrink-0">
              Registered
            </span>
          )}

          {/* Star-Rating System next to Verified Provider Badge */}
          <div
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200/80 text-[11px] text-amber-950 shrink-0 shadow-2xs"
            title={`Average Rating: ${numericRating.toFixed(1)}/5 stars based on ${completedJobsCount} completed jobs`}
          >
            <div className="flex items-center gap-0.5 text-[#C87D3B]" aria-label={`${numericRating.toFixed(1)} stars`}>
              {[1, 2, 3, 4, 5].map((starIdx) => (
                <Star
                  key={starIdx}
                  className={`w-3 h-3 ${
                    starIdx <= Math.round(numericRating)
                      ? 'fill-[#C87D3B] text-[#C87D3B]'
                      : 'text-stone-300 fill-stone-100'
                  }`}
                />
              ))}
            </div>
            <span className="font-bold font-mono tabular-nums text-slate-900">
              {numericRating.toFixed(1)}
            </span>
            <span className="text-stone-500 font-normal">
              ({completedJobsCount} {completedJobsCount === 1 ? 'job' : 'jobs'})
            </span>
          </div>

          <span className="text-xs text-slate-500 ml-auto truncate shrink-0">
            📍 {neighborhood}, {city}
          </span>
        </div>

        {/* Provider Identity Header */}
        <div className="flex items-start gap-3.5">
          <img
            src={
              provider.user?.avatarUrl ||
              `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(displayFullName)}`
            }
            alt={provider.businessName}
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-2xl object-cover bg-slate-100 border border-slate-200/80 shrink-0"
          />

          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-slate-900 text-base group-hover:text-emerald-800 transition-colors truncate">
              {provider.businessName}
            </h3>
            <p className="text-xs font-medium text-slate-600 truncate mt-0.5">
              {displayFullName} · {specialtyLabel}
            </p>
            <p className="text-[11px] text-slate-400 truncate mt-0.5">
              Responds in {provider.responseTime} · {completedJobsCount} jobs completed
            </p>
          </div>
        </div>

        {/* Concise Description */}
        <p className="mt-3 text-xs text-slate-600 line-clamp-2 leading-relaxed">
          {provider.bio}
        </p>

        {/* Active Services Unboxed Summary */}
        {provider.services && provider.services.length > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500 truncate">
            <span className="font-medium text-slate-700">Services: </span>
            {provider.services.map((s) => s.name).join(' · ')}
          </div>
        )}

        {/* Expandable Experience Section */}
        <div className="mt-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerHaptic('light');
              setExperienceExpanded(!experienceExpanded);
            }}
            className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors border cursor-pointer ${
              experienceExpanded
                ? 'bg-emerald-950/10 border-emerald-800/30 text-emerald-900'
                : 'bg-stone-50/80 hover:bg-stone-100 border-stone-200/80 text-slate-700'
            }`}
            aria-expanded={experienceExpanded}
          >
            <span className="flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-emerald-800" />
              <span>Expandable Experience</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-900 font-mono font-bold">
                {experienceList.length} verified jobs
              </span>
            </span>
            <span className="flex items-center gap-1 text-[11px] text-slate-500 font-normal">
              <span>{experienceExpanded ? 'Hide' : 'View recent jobs & feedback'}</span>
              {experienceExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </span>
          </button>

          {experienceExpanded && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-2.5 p-3 bg-stone-50/90 border border-stone-200 rounded-xl space-y-2.5 animate-in fade-in slide-in-from-top-1 duration-150"
            >
              <div className="flex items-center justify-between text-[11px] text-slate-500 border-b border-stone-200/80 pb-1.5">
                <span className="font-semibold text-slate-700 uppercase tracking-wider text-[10px] flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-500" />
                  Recent Completed Jobs
                </span>
                <span className="text-[10px] font-mono text-emerald-800 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  100% Escrow Settled
                </span>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                {experienceList.map((job) => (
                  <div
                    key={job.id}
                    className="p-2.5 bg-white border border-stone-200/80 rounded-lg space-y-1.5 text-xs shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h5 className="font-bold text-slate-900 text-xs truncate">
                          {job.serviceTitle}
                        </h5>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                          <span className="truncate">📍 {job.location}</span>
                          <span>·</span>
                          <span className="font-mono shrink-0">{job.date}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 text-amber-500 shrink-0">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-2.5 h-2.5 ${
                              s <= job.rating ? 'fill-[#C87D3B] text-[#C87D3B]' : 'text-stone-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-600 italic bg-stone-50/80 p-2 rounded border border-stone-100 leading-relaxed">
                      "{job.clientFeedback}"
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>
                        Client:{' '}
                        <strong className="text-slate-600 font-semibold">{job.clientName}</strong>
                      </span>
                      <span className="text-emerald-700 font-medium">✓ Verified Escrow Release</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Price & Action Bar */}
      <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
        <div>
          <span className="text-[11px] text-slate-400 block">Starting rate</span>
          <span className="text-base font-bold text-slate-900 font-mono tabular-nums">
            {formatNaira(minPrice)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(provider);
            }}
            className="min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            Details
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onBookNow(provider, topService?.id);
            }}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#16382D] hover:bg-[#0F2920] text-[#F7F4EB] text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap ios-press"
          >
            <span>Book</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#E5B869]" />
          </button>
        </div>
      </div>
    </div>
  );
};
