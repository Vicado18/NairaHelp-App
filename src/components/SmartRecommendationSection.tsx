import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  History,
  Eye,
  CheckCircle2,
  ArrowRight,
  BellRing,
  RotateCcw,
  Zap,
  Sliders,
  Star,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  getRecentlyViewedPatterns,
  generatePersonalizedRecommendations,
  simulatePersonalizedPushSuggestion,
  clearRecentlyViewedPatterns,
  isPersonalizedEngineEnabled,
  setPersonalizedEngineEnabled,
  RecentlyViewedCategoryPattern,
  PersonalizedServiceRecommendation,
} from '../lib/personalizedPushEngine.ts';
import { formatNaira } from '../lib/currency.ts';
import { triggerHaptic } from '../lib/deviceDetection.ts';

interface SmartRecommendationSectionProps {
  onSelectCategory?: (categorySlug: string) => void;
  onBookService?: (providerId: number, serviceTitle: string) => void;
  onViewProvider?: (providerId: number) => void;
}

export const SmartRecommendationSection: React.FC<SmartRecommendationSectionProps> = ({
  onSelectCategory,
  onBookService,
  onViewProvider,
}) => {
  const [patterns, setPatterns] = useState<RecentlyViewedCategoryPattern[]>(() =>
    getRecentlyViewedPatterns()
  );
  const [recommendations, setRecommendations] = useState<PersonalizedServiceRecommendation[]>(() =>
    generatePersonalizedRecommendations()
  );
  const [engineEnabled, setEngineEnabled] = useState<boolean>(() => isPersonalizedEngineEnabled());
  const [simulatedFeedback, setSimulatedFeedback] = useState<string | null>(null);

  const refreshData = () => {
    setPatterns(getRecentlyViewedPatterns());
    setRecommendations(generatePersonalizedRecommendations());
  };

  useEffect(() => {
    const handleStorage = () => refreshData();
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleToggleEngine = () => {
    triggerHaptic('light');
    const next = !engineEnabled;
    setEngineEnabled(next);
    setPersonalizedEngineEnabled(next);
  };

  const handleSimulate = (catSlug?: string) => {
    triggerHaptic('medium');
    const fired = simulatePersonalizedPushSuggestion(catSlug);
    setSimulatedFeedback(`Dispatched: ${fired.recommendedServiceTitle}`);
    setTimeout(() => setSimulatedFeedback(null), 4000);
    refreshData();
  };

  const handleClear = () => {
    triggerHaptic('light');
    clearRecentlyViewedPatterns();
    refreshData();
  };

  const topRec = recommendations[0];

  return (
    <div className="bg-white dark:bg-[#0F1420] text-slate-900 dark:text-slate-100 rounded-3xl border border-stone-200/90 dark:border-slate-800 shadow-sm p-5 sm:p-6 space-y-5">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-[#E5B869] animate-ping"></span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#C87D3B] dark:text-[#E5B869] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Personalized Recommendation Engine</span>
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Tailored Services for You
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Suggests follow-ups and high-intent trades based on your booking records & recently viewed categories.
          </p>
        </div>

        {/* Engine Toggle & Simulator Button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleSimulate()}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#16382D] hover:bg-[#0F261F] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-xs ios-press"
            title="Simulate a personalized push notification alert right now"
          >
            <BellRing className="w-3.5 h-3.5 text-[#E5B869]" />
            <span>Simulate Smart Push</span>
          </button>

          <label className="flex items-center gap-2 cursor-pointer bg-stone-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl">
            <input
              type="checkbox"
              checked={engineEnabled}
              onChange={handleToggleEngine}
              className="accent-[#16382D] w-3.5 h-3.5 cursor-pointer"
            />
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              {engineEnabled ? 'Active' : 'Paused'}
            </span>
          </label>
        </div>
      </div>

      {simulatedFeedback && (
        <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center justify-between animate-in fade-in">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{simulatedFeedback}</span>
          </span>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono">
            Push + Chime Fired
          </span>
        </div>
      )}

      {/* 2-Column Grid: Left: Recently Viewed Activity Patterns | Right: Top Personalized Recommendation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left Column: 'Recently Viewed' Category Patterns */}
        <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#121826] border border-stone-200/80 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-[#C87D3B] dark:text-[#E5B869]" />
              <span>Recently Viewed Patterns</span>
            </span>
            {patterns.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="text-[10px] text-slate-400 hover:text-rose-600 font-medium cursor-pointer"
              >
                Clear History
              </button>
            )}
          </div>

          {patterns.length === 0 ? (
            <p className="text-xs text-slate-400 py-3 text-center">
              Browse services or categories to build your personalized pattern profile.
            </p>
          ) : (
            <div className="space-y-2">
              {patterns.slice(0, 3).map((pat) => (
                <div
                  key={pat.categorySlug}
                  className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-stone-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 dark:text-slate-100 block truncate">
                      {pat.categoryName}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {pat.viewCount} views ·{' '}
                      {pat.recentServices[0] ? `Browsed: ${pat.recentServices[0]}` : 'General category view'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSimulate(pat.categorySlug)}
                    className="p-1.5 rounded-lg bg-stone-100 dark:bg-slate-800 hover:bg-[#16382D] hover:text-white text-slate-600 dark:text-slate-300 text-[10px] font-bold cursor-pointer transition-colors shrink-0"
                    title={`Trigger recommendation for ${pat.categoryName}`}
                  >
                    Simulate
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 border-t border-stone-200/60 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Correlation: <strong>1 Confirmed Booking + {patterns.length} Viewed Categories</strong></span>
          </div>
        </div>

        {/* Right Column: Top Active Personalized Recommendation Card */}
        {topRec && (
          <div className="p-4 rounded-2xl bg-[#0F261F] text-white border border-[#1E4236] space-y-3 flex flex-col justify-between shadow-xs">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="bg-[#1E4236] text-[#A3E635] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  {topRec.reasonTag}
                </span>
                <span className="text-xs font-mono font-bold text-[#E5B869]">
                  {formatNaira(topRec.priceFrom)} – {formatNaira(topRec.priceTo)}
                </span>
              </div>

              <h4 className="text-sm font-extrabold text-[#FAF9F5] leading-snug">
                {topRec.recommendedServiceTitle}
              </h4>

              <p className="text-xs text-stone-300 line-clamp-2 leading-relaxed">
                {topRec.body}
              </p>

              <div className="flex items-center gap-2 pt-1 text-xs text-stone-300">
                <img
                  src={topRec.providerAvatar}
                  alt={topRec.providerName}
                  className="w-6 h-6 rounded-full object-cover border border-[#E5B869]"
                />
                <span className="font-semibold text-white">{topRec.providerName}</span>
                <span>·</span>
                <span className="text-[#E5B869] font-bold flex items-center gap-0.5">
                  <Star className="w-3 h-3 fill-current" />
                  <span>{topRec.providerRating.toFixed(1)}</span>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('medium');
                  if (onBookService) {
                    onBookService(topRec.providerId, topRec.recommendedServiceTitle);
                  } else if (onViewProvider) {
                    onViewProvider(topRec.providerId);
                  }
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-[#E5B869] hover:bg-[#d8a857] text-[#0F261F] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-2xs ios-press"
              >
                <span>Book This Service</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              {onViewProvider && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onViewProvider(topRec.providerId);
                  }}
                  className="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  View Profile
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
