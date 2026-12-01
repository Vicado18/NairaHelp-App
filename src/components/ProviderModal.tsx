import React, { useState, useEffect } from 'react';
import { ProviderProfile, Service } from '../types/index.ts';
import {
  X,
  ShieldCheck,
  Star,
  MapPin,
  Clock,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  PhoneCall,
  Award,
  Briefcase,
  Calendar,
} from 'lucide-react';
import { formatNaira } from '../lib/currency.ts';
import { triggerHaptic } from '../lib/deviceDetection.ts';
import { getProviderCompletedJobs } from '../lib/providerExperience.ts';

interface ProviderModalProps {
  provider: ProviderProfile | null;
  isOpen: boolean;
  onClose: () => void;
  onSelectServiceToBook: (provider: ProviderProfile, service: Service) => void;
  onStartMessage: (provider: ProviderProfile) => void;
}

export const ProviderModal: React.FC<ProviderModalProps> = ({
  provider,
  isOpen,
  onClose,
  onSelectServiceToBook,
  onStartMessage,
}) => {
  const [experienceExpanded, setExperienceExpanded] = useState(true);
  const [detailedProvider, setDetailedProvider] = useState<ProviderProfile | null>(provider);

  useEffect(() => {
    setDetailedProvider(provider);
    if (provider?.id) {
      fetch(`/api/providers/${provider.id}`)
        .then((r) => r.ok ? r.json() : null)
        .then((data) => {
          if (data) setDetailedProvider(data);
        })
        .catch(() => {});
    }
  }, [provider]);

  if (!isOpen || !provider) return null;
  const activeProvider = detailedProvider || provider;
  const numericRating = Number(activeProvider.rating || 5);
  const completedJobsCount = activeProvider.completedJobs ?? 0;
  const experienceList = getProviderCompletedJobs(activeProvider);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div 
        className="w-full max-w-2xl bg-white dark:bg-[#0F1420] text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cover / Header */}
        <div className="bg-linear-to-r from-emerald-900 via-emerald-800 to-teal-900 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full text-emerald-200 hover:text-white hover:bg-emerald-800/80 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
            <div className="relative">
              <img
                src={provider.user?.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(provider.businessName)}`}
                alt={provider.businessName}
                className="w-20 h-20 rounded-2xl object-cover border-2 border-emerald-400/40 bg-emerald-950 shadow-md"
              />
              {provider.verificationStatus === 'verified' && (
                <span className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-1 rounded-full ring-2 ring-emerald-950" title="Verified by NAIRAHELP">
                  <ShieldCheck className="w-4 h-4" />
                </span>
              )}
            </div>

            <div className="text-center sm:text-left flex-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h2 className="text-xl font-bold">{activeProvider.businessName}</h2>
                {activeProvider.verificationStatus === 'verified' && (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 animate-subtle-badge-pulse">
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                    </span>
                    <ShieldCheck className="w-3 h-3 text-emerald-400" />
                    ✓ Verified Provider
                  </span>
                )}

                {/* Star-Rating System next to Verified Provider Badge */}
                <div
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-200 border border-amber-400/40 text-[11px] font-semibold"
                  title={`Average score: ${numericRating.toFixed(1)}/5 stars based on ${completedJobsCount} completed jobs`}
                >
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {[1, 2, 3, 4, 5].map((starIdx) => (
                      <Star
                        key={starIdx}
                        className={`w-3 h-3 ${
                          starIdx <= Math.round(numericRating)
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-emerald-800 fill-emerald-950'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-bold font-mono text-white">
                    {numericRating.toFixed(1)}
                  </span>
                  <span className="text-emerald-100 font-normal">
                    ({completedJobsCount} {completedJobsCount === 1 ? 'job' : 'jobs'})
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-2 text-xs text-emerald-100">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-300" />
                  {activeProvider.user?.neighborhood || 'Port Harcourt'}, Rivers State
                </span>
                <span className="flex items-center gap-1 text-emerald-300">
                  <Clock className="w-3.5 h-3.5" />
                  Responds {activeProvider.responseTime}
                </span>
              </div>
            </div>
          </div>

          {/* Trust Badges Bar */}
          <div className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-emerald-800/80 text-center">
            <div className="bg-emerald-950/40 rounded-xl p-2 border border-emerald-700/40">
              <span className="text-[10px] text-emerald-300 uppercase font-semibold block">ID Verified</span>
              <span className="text-xs font-bold text-white flex items-center justify-center gap-1 mt-0.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> NIN Validated
              </span>
            </div>
            <div className="bg-emerald-950/40 rounded-xl p-2 border border-emerald-700/40">
              <span className="text-[10px] text-emerald-300 uppercase font-semibold block">Service Radius</span>
              <span className="text-xs font-bold text-white mt-0.5 block">
                Within {provider.serviceRadius} km of PH
              </span>
            </div>
            <div className="bg-emerald-950/40 rounded-xl p-2 border border-emerald-700/40">
              <span className="text-[10px] text-emerald-300 uppercase font-semibold block">Response Rate</span>
              <span className="text-xs font-bold text-white mt-0.5 block">
                {provider.responseRate} (Fast Response)
              </span>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* About */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">About the Business</h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
              {provider.bio || 'Professional and verified service provider dedicated to quality delivery, punctuality, and customer satisfaction in Port Harcourt.'}
            </p>
          </div>

          {/* Available Services */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Services & Standard Pricing
            </h3>
            <div className="space-y-2.5">
              {provider.services && provider.services.length > 0 ? (
                provider.services.map((service) => (
                  <div
                    key={service.id}
                    className="p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white dark:bg-slate-900"
                  >
                    <div className="flex-1">
                      <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">{service.name}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{service.description}</p>
                      <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-400 dark:text-slate-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          Est. Duration: {service.duration}
                        </span>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2">
                      <div className="text-left sm:text-right">
                        <span className="text-[10px] text-slate-400 uppercase font-semibold block">Price Range</span>
                        <span className="text-sm font-extrabold text-emerald-800 dark:text-emerald-400 font-mono tabular-nums">
                          {formatNaira(service.priceFrom)} – {formatNaira(service.priceTo)}
                        </span>
                      </div>
                      <button
                        onClick={() => onSelectServiceToBook(provider, service)}
                        className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs"
                      >
                        Book Service
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400">No services listed yet.</p>
              )}
            </div>
          </div>

          {/* Expandable Experience Section */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden bg-white dark:bg-[#0F1420] shadow-2xs">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setExperienceExpanded(!experienceExpanded);
              }}
              className="w-full p-4 bg-slate-50/90 dark:bg-slate-900 hover:bg-slate-100/80 dark:hover:bg-slate-850 transition-colors flex items-center justify-between cursor-pointer"
              aria-expanded={experienceExpanded}
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <Briefcase className="w-4 h-4 text-emerald-800 dark:text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                    Expandable Experience & Work History
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {experienceList.length} verified jobs completed with escrow protection in Port Harcourt
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800 hidden sm:inline">
                  {experienceExpanded ? 'Hide' : 'Expand'}
                </span>
                {experienceExpanded ? (
                  <ChevronUp className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                )}
              </div>
            </button>

            {experienceExpanded && (
              <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 space-y-3 bg-white dark:bg-[#0F1420] animate-in fade-in slide-in-from-top-1 duration-150">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Verified Completed Jobs & Dates</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-mono text-[11px] flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    100% Escrow Settled
                  </span>
                </div>

                <div className="space-y-3">
                  {experienceList.map((job) => (
                    <div
                      key={job.id}
                      className="p-3.5 bg-slate-50/80 dark:bg-slate-900/80 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2 transition-all"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">{job.serviceTitle}</h4>
                          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              {job.location}
                            </span>
                            <span>·</span>
                            <span className="font-mono flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              {job.date}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 text-amber-500 bg-amber-50 dark:bg-amber-950/40 px-2 py-1 rounded-lg border border-amber-200/80 dark:border-amber-900/60 shrink-0">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3 h-3 ${
                                s <= job.rating ? 'fill-[#C87D3B] text-[#C87D3B]' : 'text-stone-300 dark:text-slate-700'
                              }`}
                            />
                          ))}
                          <span className="font-bold text-xs text-slate-900 dark:text-slate-100 font-mono ml-1">
                            {job.rating.toFixed(1)}
                          </span>
                        </div>
                      </div>

                      <div className="bg-white dark:bg-slate-950/80 p-3 rounded-lg border border-slate-200/70 dark:border-slate-800">
                        <p className="text-xs text-slate-700 dark:text-slate-300 italic leading-relaxed">
                          "{job.clientFeedback}"
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-0.5">
                        <span className="flex items-center gap-1">
                          Client: <strong className="text-slate-800 dark:text-slate-200 font-semibold">{job.clientName}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200/60 dark:border-emerald-800/60">
                          <CheckCircle2 className="w-3 h-3" />
                          Escrow Payment Confirmed
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Reviews */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Customer Reviews ({provider.reviews?.length || 0})
            </h3>
            <div className="space-y-3">
              {provider.reviews && provider.reviews.length > 0 ? (
                provider.reviews.map((rev) => (
                  <div key={rev.id} className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-full bg-emerald-200 dark:bg-emerald-900 text-emerald-950 dark:text-emerald-100 font-bold text-xs flex items-center justify-center">
                          {rev.reviewerName?.charAt(0) || 'C'}
                        </span>
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{rev.reviewerName || 'Customer'}</p>
                          <p className="text-[10px] text-slate-400">{new Date(rev.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-amber-500">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{rev.comment}</p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 italic">No reviews yet for this provider.</p>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 dark:bg-[#0B0F19] border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <button
            onClick={() => onStartMessage(provider)}
            className="flex-1 py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Chat with Provider</span>
          </button>

          <button
            onClick={() => {
              if (provider.services && provider.services.length > 0) {
                onSelectServiceToBook(provider, provider.services[0]);
              }
            }}
            className="flex-1 py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <span>Request Booking</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
