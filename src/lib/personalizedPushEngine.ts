/**
 * Personalized Push Notification & Smart Service Recommendation Engine
 * Analyzes:
 * 1. User's Confirmed Booking History (services, categories, intervals)
 * 2. 'Recently Viewed' Category Patterns (view count, recency, search intent)
 * 3. Cross-service affinities (e.g. Inverter -> Solar Panel Wash, AC -> Coil Degreasing, Gen -> AVR Check)
 * Dispatches:
 * - Browser Web Push Notifications (if permitted)
 * - In-App Reactive Alert Banners
 * - Audio Chime & Mobile Haptic Triggers
 * - History logging into Notification Drawer
 */

import { triggerHaptic } from './deviceDetection.ts';
import {
  isNotificationSupported,
  playNotificationChime,
} from './localNotifications.ts';
import { getConfirmedBookingsFromStorage, ConfirmedUpcomingBooking } from './upcomingBookings.ts';

export interface RecentlyViewedCategoryPattern {
  categorySlug: string;
  categoryName: string;
  viewCount: number;
  firstViewed: number;
  lastViewed: number;
  recentServices: string[];
}

export interface PersonalizedServiceRecommendation {
  id: string;
  title: string;
  body: string;
  reasonTag: string; // e.g. "Based on your Inverter booking" or "Recently Viewed: AC & Cooling (3x)"
  reasonType: 'booking_history' | 'recently_viewed' | 'seasonal_affinity';
  recommendedServiceTitle: string;
  recommendedCategorySlug: string;
  providerId: number;
  providerName: string;
  providerAvatar: string;
  providerRating: number;
  providerSpecialty: string;
  priceFrom: number;
  priceTo: number;
  urgency: 'high' | 'medium' | 'standard';
  serviceId?: number;
  createdAt: string;
}

const VIEWED_CATEGORIES_KEY = 'nairahelp_recently_viewed_categories';
const ACTIVE_SUGGESTION_KEY = 'nairahelp_active_personalized_suggestion';
const SUGGESTION_HISTORY_KEY = 'nairahelp_personalized_history';
const ENGINE_ENABLED_KEY = 'nairahelp_personalized_engine_enabled';
const LAST_PUSH_TIMESTAMP_KEY = 'nairahelp_last_personalized_push_time';

/**
 * Check if the personalized push engine is enabled by user
 */
export function isPersonalizedEngineEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  const saved = localStorage.getItem(ENGINE_ENABLED_KEY);
  if (saved === null) return true; // Default ON
  return saved === 'true';
}

/**
 * Toggle the personalized push engine preference
 */
export function setPersonalizedEngineEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ENGINE_ENABLED_KEY, String(enabled));
  } catch {}
}

/**
 * Record a viewed category and optional service
 */
export function recordCategoryView(
  category: { id?: number; slug?: string; name: string },
  serviceName?: string
): void {
  if (typeof window === 'undefined') return;
  try {
    const slug = (category.slug || category.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')).trim();
    const current = getRecentlyViewedPatterns();
    const now = Date.now();

    const existingIdx = current.findIndex((c) => c.categorySlug === slug);
    let updated: RecentlyViewedCategoryPattern[];

    if (existingIdx >= 0) {
      const match = current[existingIdx];
      const services = match.recentServices || [];
      if (serviceName && !services.includes(serviceName)) {
        services.unshift(serviceName);
      }
      match.viewCount += 1;
      match.lastViewed = now;
      match.recentServices = services.slice(0, 4);

      // Move to top of recency list
      updated = [match, ...current.filter((_, i) => i !== existingIdx)];
    } else {
      const newEntry: RecentlyViewedCategoryPattern = {
        categorySlug: slug,
        categoryName: category.name,
        viewCount: 1,
        firstViewed: now,
        lastViewed: now,
        recentServices: serviceName ? [serviceName] : [],
      };
      updated = [newEntry, ...current].slice(0, 8); // Keep top 8 recent categories
    }

    localStorage.setItem(VIEWED_CATEGORIES_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn('Failed to record category view:', err);
  }
}

/**
 * Retrieve user's recently viewed category patterns
 */
export function getRecentlyViewedPatterns(): RecentlyViewedCategoryPattern[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(VIEWED_CATEGORIES_KEY);
    if (!raw) {
      // Seed initial realistic patterns for demonstration
      const initialSeed: RecentlyViewedCategoryPattern[] = [
        {
          categorySlug: 'ac-refrigeration',
          categoryName: 'AC & Refrigeration',
          viewCount: 3,
          firstViewed: Date.now() - 3600000 * 24,
          lastViewed: Date.now() - 3600000 * 2,
          recentServices: ['AC Chemical Wash & Gas Refill', 'Compressor Diagnostic'],
        },
        {
          categorySlug: 'generator-maintenance',
          categoryName: 'Generator Maintenance & Overhaul',
          viewCount: 2,
          firstViewed: Date.now() - 3600000 * 48,
          lastViewed: Date.now() - 3600000 * 5,
          recentServices: ['Routine Service & Oil Change', 'AVR Starter Overhaul'],
        },
      ];
      localStorage.setItem(VIEWED_CATEGORIES_KEY, JSON.stringify(initialSeed));
      return initialSeed;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Clear recently viewed category patterns
 */
export function clearRecentlyViewedPatterns(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(VIEWED_CATEGORIES_KEY);
  } catch {}
}

/**
 * Knowledge Base of Cross-Service Affinities & Follow-up Recommendations
 */
const SERVICE_RECOMMENDATION_CATALOG = [
  // 1. Follow-up for Electrical & Solar Bookings
  {
    triggerKeyword: 'solar',
    triggerCategory: 'electrical',
    recommendation: {
      title: '⚡ Maximize Solar Yield: Deep Panel Wash & Earthing Check',
      body: 'Based on your recent Solar Inverter diagnostic, dust buildup on Port Harcourt rooftops reduces solar output by 20%. Recommended: Professional panel wash & lightning protection check.',
      reasonTag: 'Recommended from your Inverter Booking',
      reasonType: 'booking_history' as const,
      recommendedServiceTitle: 'Solar Panel Chemical Wash & Output Calibration',
      recommendedCategorySlug: 'electrical-solar',
      providerId: 1,
      providerName: 'Engr. Emeka Okafor',
      providerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
      providerRating: 4.9,
      providerSpecialty: 'Master Solar Inverter & HV Systems Engineer',
      priceFrom: 18000,
      priceTo: 28000,
      urgency: 'high' as const,
    },
  },
  // 2. High-intent for AC & Refrigeration Views
  {
    triggerKeyword: 'ac',
    triggerCategory: 'ac-refrigeration',
    recommendation: {
      title: '❄️ Ready to restore AC Cooling before the heat peak?',
      body: 'You recently checked AC & Refrigeration services 3 times. Verified technician Tamuno Briggs has 2 morning slots open in GRA Phase 2 with full Paystack Escrow protection.',
      reasonTag: 'Recently Viewed: AC & Cooling (3x)',
      reasonType: 'recently_viewed' as const,
      recommendedServiceTitle: 'Split AC Deep Coil Wash & Gas Refill (R410A)',
      recommendedCategorySlug: 'ac-refrigeration',
      providerId: 3,
      providerName: 'Tamuno Briggs',
      providerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
      providerRating: 4.8,
      providerSpecialty: 'Industrial & Residential HVAC Specialist',
      priceFrom: 15000,
      priceTo: 26000,
      urgency: 'medium' as const,
    },
  },
  // 3. Generator Preventive Maintenance
  {
    triggerKeyword: 'gen',
    triggerCategory: 'generator-maintenance',
    recommendation: {
      title: '⚡ Generator Routine Overhaul & AVR Voltage Protection',
      body: 'Based on your recent search pattern in Generator Maintenance, avoid abrupt blackouts. Book a certified mechanic for fresh synthetic oil, de-carbonized plugs, and carburetor tune.',
      reasonTag: 'Recently Viewed: Generator Services',
      reasonType: 'recently_viewed' as const,
      recommendedServiceTitle: 'Soundproof & Petrol Gen Routine Service & AVR Fix',
      recommendedCategorySlug: 'generator-maintenance',
      providerId: 5,
      providerName: 'Engr. Kenneth Amadi',
      providerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80',
      providerRating: 4.9,
      providerSpecialty: 'Heavy Machinery & Soundproof Diesel Mechanic',
      priceFrom: 14000,
      priceTo: 25000,
      urgency: 'timely' as any,
    },
  },
  // 4. Plumbing & Borehole Water Quality
  {
    triggerKeyword: 'plumb',
    triggerCategory: 'plumbing',
    recommendation: {
      title: '💧 Borehole Tank Scrub & Overhead Water Treatment',
      body: 'Protect your household plumbing from sediment. Clean water tanks prevent faucet clogging and extend booster pump lifespan.',
      reasonTag: 'High-Demand in Port Harcourt',
      reasonType: 'seasonal_affinity' as const,
      recommendedServiceTitle: 'Borehole Submersible Inspection & Tank Disinfection',
      recommendedCategorySlug: 'plumbing-water',
      providerId: 2,
      providerName: 'Bright Uche',
      providerAvatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=256&q=80',
      providerRating: 4.9,
      providerSpecialty: 'Certified Master Plumber & Piping Specialist',
      priceFrom: 16000,
      priceTo: 30000,
      urgency: 'medium' as const,
    },
  },
  // 5. Deep Cleaning & Fumigation
  {
    triggerKeyword: 'clean',
    triggerCategory: 'cleaning-pest-control',
    recommendation: {
      title: '🛡️ Eco-Grade Pest Barrier & Deep Steam Extraction',
      body: 'Keep your living space sanitized with safe NAFDAC-approved insect barrier treatment and deep sofa steam wash.',
      reasonTag: 'Popular Household Protection',
      reasonType: 'seasonal_affinity' as const,
      recommendedServiceTitle: 'Whole-Apartment Fumigation & Tile Degreasing',
      recommendedCategorySlug: 'cleaning-pest-control',
      providerId: 4,
      providerName: 'Blessing Jumbo',
      providerAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80',
      providerRating: 4.9,
      providerSpecialty: 'Sanitary Specialist & Residential Deep Cleaner',
      priceFrom: 18000,
      priceTo: 35000,
      urgency: 'standard' as const,
    },
  },
];

/**
 * Generate personalized recommendations dynamically based on user habits
 */
export function generatePersonalizedRecommendations(): PersonalizedServiceRecommendation[] {
  const confirmedBookings: ConfirmedUpcomingBooking[] = getConfirmedBookingsFromStorage();
  const viewedPatterns: RecentlyViewedCategoryPattern[] = getRecentlyViewedPatterns();

  const results: PersonalizedServiceRecommendation[] = [];

  // 1. Analyze Booking History First
  if (confirmedBookings && confirmedBookings.length > 0) {
    const recentBooking = confirmedBookings[0];
    const bookingQuery = `${recentBooking.serviceName} ${recentBooking.categoryName || ''}`.toLowerCase();

    const matchingCatalog = SERVICE_RECOMMENDATION_CATALOG.find((cat) =>
      bookingQuery.includes(cat.triggerKeyword)
    );

    if (matchingCatalog) {
      results.push({
        id: `rec_booking_${recentBooking.id}_${Date.now()}`,
        ...matchingCatalog.recommendation,
        reasonTag: `Based on your ${recentBooking.serviceName.split(' ')[0]} booking`,
        reasonType: 'booking_history',
        createdAt: new Date().toISOString(),
      });
    }
  }

  // 2. Analyze Recently Viewed Category Patterns
  if (viewedPatterns && viewedPatterns.length > 0) {
    // Sort by viewCount descending and recency
    const topViews = [...viewedPatterns].sort((a, b) => b.viewCount - a.viewCount || b.lastViewed - a.lastViewed);

    topViews.forEach((pattern) => {
      const match = SERVICE_RECOMMENDATION_CATALOG.find(
        (cat) =>
          pattern.categorySlug.includes(cat.triggerKeyword) ||
          pattern.categoryName.toLowerCase().includes(cat.triggerKeyword)
      );

      if (match && !results.some((r) => r.recommendedCategorySlug === match.recommendation.recommendedCategorySlug)) {
        results.push({
          id: `rec_view_${pattern.categorySlug}_${Date.now()}`,
          ...match.recommendation,
          reasonTag: `Recently Viewed: ${pattern.categoryName} (${pattern.viewCount}x)`,
          reasonType: 'recently_viewed',
          createdAt: new Date().toISOString(),
        });
      }
    });
  }

  // 3. Fallback to seasonal / high-demand Port Harcourt suggestions if list is sparse
  if (results.length < 3) {
    SERVICE_RECOMMENDATION_CATALOG.forEach((item) => {
      if (!results.some((r) => r.recommendedCategorySlug === item.recommendation.recommendedCategorySlug)) {
        results.push({
          id: `rec_catalog_${item.triggerKeyword}_${Date.now()}`,
          ...item.recommendation,
          createdAt: new Date().toISOString(),
        });
      }
    });
  }

  return results;
}

/**
 * Dispatch a personalized push notification (System Push + Audio + In-App Banner)
 */
export function dispatchPersonalizedPush(recommendation: PersonalizedServiceRecommendation): void {
  if (typeof window === 'undefined') return;

  // 1. Trigger haptic & audio chime
  triggerHaptic('success');
  playNotificationChime();

  // 2. Dispatch System Web Push if permission is granted
  if (isNotificationSupported() && Notification.permission === 'granted') {
    try {
      const notif = new Notification(recommendation.title, {
        body: recommendation.body,
        icon: recommendation.providerAvatar || '/favicon.ico',
        badge: '/favicon.ico',
        tag: `personalized-${recommendation.id}`,
        requireInteraction: true,
      });

      notif.onclick = () => {
        window.focus();
        notif.close();
      };
    } catch (e) {
      console.warn('System push dispatch failed, showing in-app banner:', e);
    }
  }

  // 3. Save as active in-app suggestion
  try {
    localStorage.setItem(ACTIVE_SUGGESTION_KEY, JSON.stringify(recommendation));
    localStorage.setItem(LAST_PUSH_TIMESTAMP_KEY, String(Date.now()));

    // Record in history log
    const rawHistory = localStorage.getItem(SUGGESTION_HISTORY_KEY);
    const historyList = rawHistory ? JSON.parse(rawHistory) : [];
    const updatedHistory = [recommendation, ...historyList.filter((h: any) => h.id !== recommendation.id)].slice(0, 10);
    localStorage.setItem(SUGGESTION_HISTORY_KEY, JSON.stringify(updatedHistory));
  } catch {}

  // 4. Dispatch browser CustomEvent for reactive React updates
  window.dispatchEvent(
    new CustomEvent('nairahelp_personalized_suggestion', {
      detail: recommendation,
    })
  );
}

/**
 * Get active personalized suggestion if present
 */
export function getActivePersonalizedSuggestion(): PersonalizedServiceRecommendation | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(ACTIVE_SUGGESTION_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Dismiss active in-app personalized suggestion
 */
export function dismissActivePersonalizedSuggestion(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(ACTIVE_SUGGESTION_KEY);
  } catch {}
}

/**
 * Immediate Test Simulation:
 * Evaluates user's real pattern history and triggers the top personalized recommendation instantly!
 */
export function simulatePersonalizedPushSuggestion(categorySlugOverride?: string): PersonalizedServiceRecommendation {
  const recommendations = generatePersonalizedRecommendations();
  let selected = recommendations[0];

  if (categorySlugOverride) {
    const match = recommendations.find(
      (r) => r.recommendedCategorySlug === categorySlugOverride || r.reasonTag.toLowerCase().includes(categorySlugOverride)
    );
    if (match) selected = match;
  }

  if (!selected) {
    selected = {
      id: `sim_${Date.now()}`,
      title: '❄️ AC Chemical Wash & Gas Top-up Recommended',
      body: 'Based on your recent search pattern in AC & Refrigeration, book verified technician Tamuno Briggs today with Paystack Escrow protection.',
      reasonTag: 'Recently Viewed: AC & Cooling (3x)',
      reasonType: 'recently_viewed',
      recommendedServiceTitle: 'Split AC Deep Coil Wash & Gas Refill (R410A)',
      recommendedCategorySlug: 'ac-refrigeration',
      providerId: 3,
      providerName: 'Tamuno Briggs',
      providerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
      providerRating: 4.8,
      providerSpecialty: 'Industrial & Residential HVAC Specialist',
      priceFrom: 15000,
      priceTo: 26000,
      urgency: 'high',
      createdAt: new Date().toISOString(),
    };
  }

  dispatchPersonalizedPush(selected);
  return selected;
}

/**
 * Evaluate and trigger automated periodic smart suggestions (e.g. on session return if > 45 mins since last)
 */
export function evaluateSmartSuggestionInterval(): void {
  if (!isPersonalizedEngineEnabled()) return;

  const lastPushTime = Number(localStorage.getItem(LAST_PUSH_TIMESTAMP_KEY) || 0);
  const now = Date.now();
  const fortyFiveMinutes = 45 * 60 * 1000;

  // Only trigger automatically if at least 45 minutes elapsed since last notification
  if (now - lastPushTime > fortyFiveMinutes) {
    const recommendations = generatePersonalizedRecommendations();
    if (recommendations && recommendations.length > 0) {
      dispatchPersonalizedPush(recommendations[0]);
    }
  }
}
