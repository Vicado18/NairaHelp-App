import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  X,
  Star,
  ShieldCheck,
  ArrowRight,
  Clock,
  Wrench,
  Tag,
  Zap,
} from 'lucide-react';
import {
  PersonalizedServiceRecommendation,
  getActivePersonalizedSuggestion,
  dismissActivePersonalizedSuggestion,
} from '../lib/personalizedPushEngine.ts';
import { formatNaira } from '../lib/currency.ts';
import { triggerHaptic } from '../lib/deviceDetection.ts';

interface PersonalizedSuggestionBannerProps {
  onSelectServiceToBook?: (providerId: number, serviceTitle: string) => void;
  onViewProvider?: (providerId: number) => void;
  onExploreCategory?: (categorySlug: string) => void;
}

export const PersonalizedSuggestionBanner: React.FC<PersonalizedSuggestionBannerProps> = ({
  onSelectServiceToBook,
  onViewProvider,
  onExploreCategory,
}) => {
  const [suggestion, setSuggestion] = useState<PersonalizedServiceRecommendation | null>(() =>
    getActivePersonalizedSuggestion()
  );
  const [isDismissing, setIsDismissing] = useState(false);

  useEffect(() => {
    const handleCustomEvent = (e: any) => {
      if (e?.detail) {
        setSuggestion(e.detail);
        setIsDismissing(false);
      }
    };

    window.addEventListener('nairahelp_personalized_suggestion', handleCustomEvent);
    return () => {
      window.removeEventListener('nairahelp_personalized_suggestion', handleCustomEvent);
    };
  }, []);

  if (!suggestion) return null;

  const handleDismiss = () => {
    triggerHaptic('light');
    setIsDismissing(true);
    setTimeout(() => {
      dismissActivePersonalizedSuggestion();
      setSuggestion(null);
      setIsDismissing(false);
    }, 250);
  };

  const handleBook = () => {
    triggerHaptic('medium');
    if (onSelectServiceToBook) {
      onSelectServiceToBook(suggestion.providerId, suggestion.recommendedServiceTitle);
    } else if (onViewProvider) {
      onViewProvider(suggestion.providerId);
    }
    handleDismiss();
  };

  const handleView = () => {
    triggerHaptic('light');
    if (onViewProvider) {
      onViewProvider(suggestion.providerId);
    } else if (onExploreCategory) {
      onExploreCategory(suggestion.recommendedCategorySlug);
    }
    handleDismiss();
  };

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`fixed bottom-20 sm:bottom-6 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-md z-50 transition-all duration-300 ${
        isDismissing ? 'opacity-0 translate-y-6 scale-95' : 'opacity-100 translate-y-0 scale-100'
      }`}
    >
      <div className="bg-[#0F261F] text-white rounded-3xl shadow-2xl border-2 border-[#E5B869] overflow-hidden backdrop-blur-xl">
        {/* Top Header Beacon */}
        <div className="bg-[#16382D] px-4 py-2.5 flex items-center justify-between border-b border-[#1E4236]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E5B869] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#E5B869]"></span>
            </span>
            <span className="text-[11px] font-extrabold tracking-wider uppercase text-[#E5B869] flex items-center gap-1 truncate">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Smart Recommendation</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] font-medium bg-[#1E4236] text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-600/30">
              {suggestion.reasonTag}
            </span>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss suggestion"
              className="p-1 rounded-full text-stone-300 hover:text-white hover:bg-white/10 cursor-pointer transition-colors ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 space-y-3.5">
          <div className="flex items-start gap-3">
            <div className="relative shrink-0">
              <img
                src={suggestion.providerAvatar}
                alt={suggestion.providerName}
                className="w-12 h-12 rounded-2xl object-cover border border-[#E5B869]/50 shadow-sm"
              />
              <span className="absolute -bottom-1 -right-1 bg-[#16382D] text-[#E5B869] text-[9px] font-bold rounded-full p-0.5 border border-[#E5B869]">
                ✓
              </span>
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <h4 className="text-sm font-extrabold text-[#FAF9F5] leading-tight">
                {suggestion.recommendedServiceTitle}
              </h4>

              <div className="flex items-center gap-2 text-xs text-stone-300 flex-wrap">
                <span>By <strong className="text-white font-semibold">{suggestion.providerName}</strong></span>
                <span className="text-stone-400">·</span>
                <span className="text-[#E5B869] font-bold flex items-center gap-0.5">
                  <Star className="w-3 h-3 fill-current" />
                  <span>{suggestion.providerRating.toFixed(1)}</span>
                </span>
              </div>

              <div className="text-xs font-mono font-bold text-[#E5B869] pt-0.5">
                {formatNaira(suggestion.priceFrom)} – {formatNaira(suggestion.priceTo)}
              </div>
            </div>
          </div>

          {/* Rationale Explanation */}
          <p className="text-xs text-stone-300 leading-relaxed bg-[#16382D]/70 p-2.5 rounded-xl border border-[#1E4236]">
            {suggestion.body}
          </p>

          {/* Action CTAs */}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleBook}
              className="flex-1 py-2.5 px-3 rounded-xl bg-[#E5B869] hover:bg-[#d8a857] text-[#0F261F] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs ios-press"
            >
              <span>Book Service</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleView}
              className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              View Artisan
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              className="py-2.5 px-2.5 rounded-xl text-stone-400 hover:text-white text-xs font-medium cursor-pointer transition-colors"
            >
              Later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
