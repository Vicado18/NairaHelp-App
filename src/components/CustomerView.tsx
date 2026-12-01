import React, { useState, useEffect, useRef } from 'react';
import { User, ProviderProfile, Category } from '../types/index.ts';
import { ProviderCard } from './ProviderCard.tsx';
import { ProviderCardSkeleton } from './ProviderCardSkeleton.tsx';
import { MessagesScreen } from './MessagesScreen.tsx';
import {
  IosLargeHeader,
  IosSegmentedControl,
  IosGroupedSection,
  IosSearchBar,
  IosEmptyState,
  IosActivitySpinner,
  IosDisclosureGroup,
  IosAccordionEntry,
} from './ui/IosPrimitives.tsx';
import {
  Sparkles,
  ArrowRight,
  ChevronRight,
  MessageSquare,
  Wallet,
  Camera,
  Save,
  CheckCircle2,
  Star,
  AlertTriangle,
  SlidersHorizontal,
  RefreshCw,
  ShieldCheck,
  Lock,
  Compass,
  Award,
  History,
  Share2,
  X as XIcon,
  Calculator,
} from 'lucide-react';
import { formatNaira, PORT_HARCOURT_AREAS, NIGERIAN_BANKS } from '../lib/currency.ts';
import { UpcomingBookingToast } from './UpcomingBookingToast.tsx';
import { ThemeToggle } from '../lib/theme.tsx';
import { PriceEstimatorTool, EstimateResult } from './PriceEstimatorTool.tsx';
import { SmartRecommendationSection } from './SmartRecommendationSection.tsx';
import { triggerHaptic } from '../lib/deviceDetection.ts';
import { recordCategoryView } from '../lib/personalizedPushEngine.ts';
import {
  findUpcomingBookingWithin24Hours,
  dismissUpcomingBookingToast,
  resetUpcomingToastTesting,
  saveConfirmedBookingToStorage,
} from '../lib/upcomingBookings.ts';

interface CustomerViewProps {
  currentUser: User | null;
  categories: Category[];
  providers: ProviderProfile[];
  isLoadingProviders?: boolean;
  isOnline?: boolean;
  unreadMessagesCount?: number;
  onUnreadTotalChange?: (total: number) => void;
  onUserProfileUpdated?: (user: User, provider?: ProviderProfile | null) => void;
  onOpenAiAssistant: () => void;
  onSelectProvider: (provider: ProviderProfile) => void;
  onBookProvider: (provider: ProviderProfile, serviceId?: number) => void;
  onOpenChat: (bookingId: number, recipientName: string) => void;
  onOpenReview: (booking: any) => void;
  onOpenDispute: (booking: any) => void;
  onOpenPayment: (booking: any) => void;
  onOpenFinanceTab?: () => void;
  onOpenShareApp?: () => void;
  onRefreshProviders?: () => Promise<void> | void;
  activeSubTab: 'home' | 'explore' | 'requests' | 'messages' | 'profile';
  setActiveSubTab: (tab: 'home' | 'explore' | 'requests' | 'messages' | 'profile') => void;
  selectedCity: string;
  setSelectedCity: (city: string) => void;
  navSearchQuery?: string;
  navSelectedCategory?: string;
}

export const CustomerView: React.FC<CustomerViewProps> = ({
  currentUser,
  categories,
  providers,
  isLoadingProviders = false,
  isOnline = true,
  unreadMessagesCount = 0,
  onUnreadTotalChange,
  onUserProfileUpdated,
  onOpenAiAssistant,
  onSelectProvider,
  onBookProvider,
  onOpenChat,
  onOpenReview,
  onOpenDispute,
  onOpenPayment,
  onOpenFinanceTab,
  onOpenShareApp,
  onRefreshProviders,
  activeSubTab,
  setActiveSubTab,
  selectedCity,
  setSelectedCity,
  navSearchQuery,
  navSelectedCategory,
}) => {
  const [searchQuery, setSearchQuery] = useState(navSearchQuery || '');
  const [selectedCategory, setSelectedCategory] = useState<string>(navSelectedCategory || 'all');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);

  // Sync external search/category changes from navbar
  useEffect(() => {
    if (navSearchQuery !== undefined) {
      setSearchQuery(navSearchQuery);
    }
  }, [navSearchQuery]);

  useEffect(() => {
    if (navSelectedCategory !== undefined) {
      setSelectedCategory(navSelectedCategory);
    }
  }, [navSelectedCategory]);

  // Local storage-based 'Upcoming Booking' toast notification within next 24 hours
  const [upcomingBookingData, setUpcomingBookingData] = useState(() => {
    return findUpcomingBookingWithin24Hours();
  });

  const handleDismissUpcomingToast = (bookingId: number) => {
    dismissUpcomingBookingToast(bookingId);
    setUpcomingBookingData(null);
  };

  const handleSimulateUpcomingToast = () => {
    resetUpcomingToastTesting();
    const data = findUpcomingBookingWithin24Hours();
    setUpcomingBookingData(data);
  };

  // Recent Searches state (persisted in localStorage, max 5 items)
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('nairahelp_recent_searches');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.slice(0, 5);
      }
    } catch {
      // fallback
    }
    return ['Electrician', 'Plumber', 'Generator Repair', 'GRA Phase 2', 'Solar Inverter'];
  });
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  // Save query to recent searches
  const recordRecentSearch = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 2) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, 5);
      try {
        localStorage.setItem('nairahelp_recent_searches', JSON.stringify(updated));
      } catch (e) {
        console.error('Failed to save recent search:', e);
      }
      return updated;
    });
  };

  const removeRecentSearch = (e: React.MouseEvent, itemToRemove: string) => {
    e.stopPropagation();
    setRecentSearches((prev) => {
      const updated = prev.filter((item) => item !== itemToRemove);
      try {
        localStorage.setItem('nairahelp_recent_searches', JSON.stringify(updated));
      } catch (err) {
        console.error('Failed to update recent searches:', err);
      }
      return updated;
    });
  };

  const clearAllRecentSearches = (e: React.MouseEvent) => {
    e.stopPropagation();
    setRecentSearches([]);
    try {
      localStorage.removeItem('nairahelp_recent_searches');
    } catch (err) {
      console.error('Failed to clear recent searches:', err);
    }
  };

  const handleSelectRecentSearch = (query: string) => {
    setSearchQuery(query);
    recordRecentSearch(query);
    setIsSearchFocused(false);
    if (activeSubTab !== 'explore') {
      setActiveSubTab('explore');
    }
  };

  // Price Estimator Modal & Interaction State
  const [priceEstimatorModalOpen, setPriceEstimatorModalOpen] = useState(false);

  const handleBookWithEstimate = (est: EstimateResult) => {
    triggerHaptic('success');
    setPriceEstimatorModalOpen(false);

    // Find provider matching category
    const matchingProvider =
      providers.find((p) => {
        const spec = (p.specialty || '').toLowerCase();
        const catSlug = est.categorySlug.toLowerCase();
        const catName = est.categoryName.toLowerCase();
        return (
          spec.includes(catSlug) ||
          catName.includes(spec) ||
          spec.includes(catName.split(' ')[0].toLowerCase())
        );
      }) || providers[0];

    if (matchingProvider) {
      const matchingService =
        matchingProvider.services?.find((s) => {
          const sName = (s.name || '').toLowerCase();
          return sName.includes(est.categorySlug) || est.categoryName.toLowerCase().includes(sName);
        }) || matchingProvider.services?.[0];

      onBookProvider(matchingProvider, matchingService?.id);
    } else {
      setSelectedCategory(est.categorySlug);
      setActiveSubTab('explore');
    }
  };

  const handleBrowseWithEstimate = (categorySlug: string) => {
    triggerHaptic('light');
    setPriceEstimatorModalOpen(false);
    setSelectedCategory(categorySlug);
    setActiveSubTab('explore');
  };

  // Close recent searches dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Editable Profile & Wallet Sync State
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [ninNumber, setNinNumber] = useState(currentUser?.ninNumber || '');
  const [streetAddress, setStreetAddress] = useState(currentUser?.streetAddress || '');
  const [postalCode, setPostalCode] = useState(currentUser?.postalCode || '500102');
  const [neighborhood, setNeighborhood] = useState(
    currentUser?.neighborhood || PORT_HARCOURT_AREAS[0] || 'GRA Phase 2'
  );
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatarUrl || '');
  const [faceVerified, setFaceVerified] = useState(Boolean(currentUser?.faceVerified));
  const [bankName, setBankName] = useState(currentUser?.bankName || NIGERIAN_BANKS[0]);
  const [accountNumber, setAccountNumber] = useState(currentUser?.accountNumber || '');
  const [atmCardNumber, setAtmCardNumber] = useState(
    currentUser?.atmCardLast4 ? `**** **** **** ${currentUser.atmCardLast4}` : ''
  );
  const [atmCardExpiry, setAtmCardExpiry] = useState(currentUser?.atmCardExpiry || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedToast, setProfileSavedToast] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setFullName(currentUser.fullName || '');
      setEmail(currentUser.email || '');
      setPhone(currentUser.phone || '');
      setNinNumber(currentUser.ninNumber || '');
      setStreetAddress(currentUser.streetAddress || '');
      setPostalCode(currentUser.postalCode || '500102');
      setNeighborhood(currentUser.neighborhood || PORT_HARCOURT_AREAS[0] || 'GRA Phase 2');
      setAvatarUrl(currentUser.avatarUrl || '');
      setFaceVerified(Boolean(currentUser.faceVerified));
      setBankName(currentUser.bankName || NIGERIAN_BANKS[0]);
      setAccountNumber(currentUser.accountNumber || '');
      if (currentUser.atmCardLast4) {
        setAtmCardNumber(`**** **** **** ${currentUser.atmCardLast4}`);
      }
      setAtmCardExpiry(currentUser.atmCardExpiry || '');
    }
  }, [currentUser]);

  const authHeader =
    localStorage.getItem('nairahelp_session_token')
      ? `Bearer ${localStorage.getItem('nairahelp_session_token')}`
      : currentUser?.id
      ? `Bearer user-${currentUser.id}`
      : 'Bearer demo-customer';

  const fetchBookings = async () => {
    setLoadingBookings(true);
    try {
      const res = await fetch('/api/bookings?mode=customer', {
        headers: { Authorization: authHeader },
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setBookings(data);
        // Sync any confirmed bookings into localStorage
        data.forEach((b: any) => {
          if (['confirmed', 'accepted', 'provider_en_route', 'in_progress'].includes(b.status)) {
            saveConfirmedBookingToStorage({
              id: b.id,
              providerId: b.providerId,
              providerName: b.provider?.user?.fullName || b.provider?.businessName || 'Verified Artisan',
              providerAvatar: b.provider?.user?.avatarUrl,
              serviceName: b.service?.name || 'Local Service',
              scheduledDate: b.scheduledDate,
              scheduledTime: b.scheduledTime,
              totalAmount: b.totalAmount,
              status: b.status,
              address: b.address || `${currentUser?.streetAddress || ''}, ${currentUser?.neighborhood || ''}`,
            });
          }
        });
        const upcoming = findUpcomingBookingWithin24Hours();
        setUpcomingBookingData(upcoming);
      }
    } catch (err) {
      console.error('Error fetching customer bookings:', err);
    } finally {
      setLoadingBookings(false);
    }
  };

  useEffect(() => {
    fetchBookings();
    const upcoming = findUpcomingBookingWithin24Hours();
    setUpcomingBookingData(upcoming);
  }, [activeSubTab, currentUser?.id]);

  // -------------------------------------------------------------------------
  // iOS Native Pull-to-Refresh Physics & Gesture State
  // -------------------------------------------------------------------------
  const PULL_THRESHOLD = 68;
  const MAX_PULL_DISTANCE = 115;
  const [pullOffset, setPullOffset] = useState<number>(0);
  const [isRefreshingPull, setIsRefreshingPull] = useState<boolean>(false);
  const [lastRefreshedTime, setLastRefreshedTime] = useState<string>('Just now');
  const touchStartYRef = useRef<number | null>(null);
  const isDraggingPullRef = useRef<boolean>(false);

  const executePullRefresh = async () => {
    if (isRefreshingPull) return;
    setIsRefreshingPull(true);
    setPullOffset(56);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(10);
    }
    try {
      await Promise.all([
        onRefreshProviders ? Promise.resolve(onRefreshProviders()) : Promise.resolve(),
        fetchBookings(),
        new Promise((resolve) => setTimeout(resolve, 650)),
      ]);
      const now = new Date();
      setLastRefreshedTime(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
    } finally {
      setIsRefreshingPull(false);
      setPullOffset(0);
    }
  };

  const handleTouchStartPull = (e: React.TouchEvent<HTMLDivElement>) => {
    if (isRefreshingPull) return;
    if (window.scrollY <= 4) {
      touchStartYRef.current = e.touches[0].clientY;
      isDraggingPullRef.current = true;
    } else {
      touchStartYRef.current = null;
      isDraggingPullRef.current = false;
    }
  };

  const handleTouchMovePull = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isDraggingPullRef.current || touchStartYRef.current === null || isRefreshingPull) {
      return;
    }
    if (window.scrollY > 4) {
      isDraggingPullRef.current = false;
      setPullOffset(0);
      return;
    }
    const deltaY = e.touches[0].clientY - touchStartYRef.current;
    if (deltaY > 0) {
      // Apple rubber-band logarithmic resistance
      const damped = Math.min(MAX_PULL_DISTANCE, Math.pow(deltaY, 0.8) * 1.65);
      setPullOffset(damped);
    } else {
      setPullOffset(0);
    }
  };

  const handleTouchEndPull = () => {
    if (!isDraggingPullRef.current) return;
    isDraggingPullRef.current = false;
    touchStartYRef.current = null;
    if (pullOffset >= PULL_THRESHOLD) {
      executePullRefresh();
    } else {
      setPullOffset(0);
    }
  };

  const pullProgress = Math.min(1, pullOffset / PULL_THRESHOLD);

  const handleConfirmCompletion = async (bookingId: number) => {
    try {
      const res = await fetch(`/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
        body: JSON.stringify({ status: 'customer_confirmed' }),
      });
      if (res.ok) {
        fetchBookings();
      }
    } catch (err) {
      console.error('Error confirming booking completion:', err);
    }
  };

  const handleSaveCustomerProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setSavingProfile(true);
    setProfileSavedToast(false);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
        body: JSON.stringify({
          userId: currentUser.id,
          fullName,
          email,
          phone,
          ninNumber,
          streetAddress,
          postalCode,
          city: selectedCity,
          neighborhood,
          avatarUrl,
          faceVerified,
          bankName,
          accountNumber,
          atmCardNumber: atmCardNumber.includes('*') ? undefined : atmCardNumber,
          atmCardExpiry,
          atmCardHolderName: fullName,
        }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setProfileSavedToast(true);
        if (onUserProfileUpdated) {
          onUserProfileUpdated(data.user, data.provider);
        }
        setTimeout(() => setProfileSavedToast(false), 3500);
      }
    } catch (err) {
      console.error('Error updating customer profile:', err);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarUrl(reader.result as string);
      setFaceVerified(true);
    };
    reader.readAsDataURL(file);
  };

  // Real-time Filter of Providers by Service Name, Specialty, or Location
  const filteredProviders = providers.filter((p) => {
    if (verifiedOnly && p.verificationStatus !== 'verified') return false;
    if (selectedCategory !== 'all') {
      const inCat = p.services?.some((s) => {
        const cat = categories.find((c) => c.id === s.categoryId);
        return cat?.slug === selectedCategory;
      });
      if (!inCat) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchBusiness = p.businessName?.toLowerCase().includes(q);
      const matchUserFullName = p.user?.fullName?.toLowerCase().includes(q);
      const matchSpecialty = p.specialty?.toLowerCase().includes(q);
      const matchBio = p.bio?.toLowerCase().includes(q);
      const matchService = p.services?.some(
        (s) => s.name.toLowerCase().includes(q) || s.description?.toLowerCase().includes(q)
      );
      const matchLocation =
        p.user?.neighborhood?.toLowerCase().includes(q) ||
        p.user?.city?.toLowerCase().includes(q) ||
        p.user?.streetAddress?.toLowerCase().includes(q) ||
        p.user?.postalCode?.toLowerCase().includes(q);

      if (
        !matchBusiness &&
        !matchUserFullName &&
        !matchSpecialty &&
        !matchBio &&
        !matchService &&
        !matchLocation
      ) {
        return false;
      }
    }
    return true;
  });

  // Escrow summary metrics
  const activeEscrowSum = bookings
    .filter((b) => b.paymentStatus === 'paid_in_escrow' && b.status !== 'customer_confirmed')
    .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);

  const completedJobsCount = bookings.filter((b) => b.status === 'customer_confirmed').length;
  const firstName = (currentUser?.fullName || 'Member').split(' ')[0];

  const getReadableStatus = (status: string) => {
    switch (status) {
      case 'pending_payment':
        return 'Awaiting Escrow Deposit';
      case 'accepted':
        return 'Provider Assigned';
      case 'provider_en_route':
        return 'On the Way to You';
      case 'in_progress':
        return 'Work in Progress';
      case 'completed_by_provider':
        return 'Ready for Your Approval';
      case 'customer_confirmed':
        return 'Completed & Released';
      default:
        return status.replace(/_/g, ' ');
    }
  };

  return (
    <div
      onTouchStart={handleTouchStartPull}
      onTouchMove={handleTouchMovePull}
      onTouchEnd={handleTouchEndPull}
      onTouchCancel={handleTouchEndPull}
      className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-24"
    >
      {/* iOS Native Pull-to-Refresh Reveal Tray */}
      <div
        aria-live="polite"
        style={{
          height: pullOffset > 0 || isRefreshingPull ? `${Math.max(pullOffset, isRefreshingPull ? 56 : 0)}px` : '0px',
          opacity: pullOffset > 8 || isRefreshingPull ? Math.min(1, (pullOffset + 15) / 56) : 0,
        }}
        className={`overflow-hidden flex flex-col items-center justify-center transition-all ${
          isDraggingPullRef.current ? 'duration-0' : 'duration-200 ease-out'
        }`}
      >
        <div className="flex items-center gap-2.5 py-1.5">
          <IosActivitySpinner progress={pullProgress} spinning={isRefreshingPull} size={22} />
          <span className="text-xs font-semibold text-slate-600 tracking-tight">
            {isRefreshingPull
              ? 'Refreshing verified providers...'
              : pullOffset >= PULL_THRESHOLD
              ? 'Release to refresh providers'
              : 'Pull down to refresh'}
          </span>
        </div>
      </div>

      {/* Main Content Container with Compositor-Only Rubber-Band Transform */}
      <div
        style={{
          transform:
            pullOffset > 0 && !isRefreshingPull
              ? `translate3d(0, ${Math.round(pullOffset * 0.15)}px, 0)`
              : 'translate3d(0, 0, 0)',
        }}
        className={`space-y-6 transition-transform ${
          isDraggingPullRef.current ? 'duration-0' : 'duration-200 ease-out'
        }`}
      >
        {/* Persistent Top iOS Header + Real-Time Search Bar */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <IosSegmentedControl
              ariaLabel="Customer Sections"
              value={activeSubTab}
              onChange={(val) => setActiveSubTab(val)}
              options={[
                { value: 'home', label: 'Home' },
                { value: 'explore', label: 'Services', count: filteredProviders.length },
                { value: 'requests', label: 'Activity', count: bookings.length },
                { value: 'messages', label: 'Messages', count: unreadMessagesCount },
                { value: 'profile', label: 'Profile' },
              ]}
            />

            {/* iOS Tactile Refresh Trigger & Sync Timestamp */}
            <div className="flex items-center justify-between sm:justify-end gap-2 px-1 flex-wrap">
              <span className="text-[11px] text-slate-400 font-mono tabular-nums hidden sm:inline">
                Updated {lastRefreshedTime}
              </span>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setPriceEstimatorModalOpen(true);
                }}
                title="Calculate fair artisan rates before booking"
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 flex items-center gap-1.5 cursor-pointer transition-colors ios-press whitespace-nowrap shadow-xs"
              >
                <Calculator className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Price Estimator</span>
              </button>

              <button
                type="button"
                onClick={executePullRefresh}
                disabled={isRefreshingPull}
                title="Pull down on mobile or tap to refresh latest provider data"
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#0F1420] border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 cursor-pointer transition-colors ios-press whitespace-nowrap"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-emerald-700 ${
                    isRefreshingPull ? 'animate-spin' : ''
                  }`}
                />
                <span>{isRefreshingPull ? 'Refreshing...' : 'Refresh'}</span>
              </button>
            </div>
          </div>

        {/* Real-time Search Bar with Recent Searches in CustomerView Header */}
        {(activeSubTab === 'home' || activeSubTab === 'explore') && (
          <div ref={searchContainerRef} className="relative z-30">
            <IosSearchBar
              value={searchQuery}
              onChange={(val) => {
                setSearchQuery(val);
                if (val.trim() && activeSubTab === 'home') {
                  setActiveSubTab('explore');
                }
              }}
              onFocus={() => setIsSearchFocused(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  recordRecentSearch(searchQuery);
                  setIsSearchFocused(false);
                }
              }}
              placeholder="Search service name, specialty, or neighborhood (e.g. GRA, Electrician, 500102)..."
              rightSlot={
                <button
                  type="button"
                  onClick={() => setVerifiedOnly(!verifiedOnly)}
                  className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                    verifiedOnly
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white dark:bg-[#0F1420] text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Verified Only</span>
                </button>
              }
            />

            {/* iOS Floating Recent Searches Panel (Last 5 Queries + Common Service Navigation) */}
            {isSearchFocused && recentSearches.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white/95 backdrop-blur-xl rounded-2xl border border-stone-200/90 shadow-xl overflow-hidden z-40 animate-in fade-in zoom-in-95 duration-150">
                <div className="p-3 border-b border-stone-100 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-600">
                    <History className="w-3.5 h-3.5 text-stone-500" />
                    <span>Recent Searches</span>
                    <span className="text-[10px] text-stone-400 font-normal">
                      (Last {recentSearches.length})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={clearAllRecentSearches}
                    className="text-[11px] font-medium text-stone-500 hover:text-stone-800 cursor-pointer"
                  >
                    Clear All
                  </button>
                </div>

                <div className="divide-y divide-stone-100">
                  {recentSearches.map((item, index) => (
                    <div
                      key={index}
                      onClick={() => handleSelectRecentSearch(item)}
                      className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-stone-50/90 cursor-pointer transition-colors group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <History className="w-3.5 h-3.5 text-stone-400 group-hover:text-emerald-700 shrink-0 transition-colors" />
                        <span className="text-xs text-stone-800 group-hover:text-emerald-900 font-medium truncate">
                          {item}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] text-stone-400 group-hover:text-stone-600">
                          Search
                        </span>
                        <button
                          type="button"
                          onClick={(e) => removeRecentSearch(e, item)}
                          className="p-1 text-stone-300 hover:text-rose-500 rounded-md cursor-pointer transition-colors"
                          title="Remove from history"
                        >
                          <XIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quick Navigation to Common Nigerian Service Categories */}
                <div className="p-3 bg-stone-50/80 border-t border-stone-100">
                  <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider block mb-2">
                    Popular Quick Filters
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {['Electrician', 'Plumber', 'Generator', 'AC Technician', 'Solar Inverter'].map(
                      (catName) => (
                        <button
                          key={catName}
                          type="button"
                          onClick={() => handleSelectRecentSearch(catName)}
                          className="px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-[11px] font-medium text-stone-700 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-300 transition-colors cursor-pointer"
                        >
                          {catName}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* TAB 1: HOME (7-STEP APPLE iOS HOME HIERARCHY)                     */}
      {/* ================================================================= */}
      {activeSubTab === 'home' && (
        <div className="space-y-6">
          {/* 1. Personalized Greeting with Quick Share Action */}
          <IosLargeHeader
            kicker={`📍 ${currentUser?.neighborhood || 'GRA Phase 2'}, ${selectedCity} · Wallet Synced`}
            title={`Hello, ${firstName} 👋`}
            subtitle="Book verified local professionals or manage your monthly Naira budget."
            rightAction={
              <button
                type="button"
                onClick={onOpenShareApp}
                title="Share NairaHelp functioning link with friends"
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#0F1420] hover:bg-stone-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-stone-200/90 dark:border-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs ios-press shrink-0"
              >
                <Share2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Share App</span>
              </button>
            }
          />

          {/* Local Storage-Based 'Upcoming Booking' Toast Notification (Within Next 24 Hours) */}
          {upcomingBookingData && (
            <UpcomingBookingToast
              upcomingData={upcomingBookingData}
              onDismiss={() => handleDismissUpcomingToast(upcomingBookingData.booking.id)}
              onOpenChat={(bId, name) => onOpenChat(bId, name)}
              onViewActivity={() => setActiveSubTab('requests')}
            />
          )}

          {/* 2. Important Financial / Escrow Summary & 3. Primary NairaHelp Action (Matured Sovereign Pine & Terracotta Bronze Card) */}
          <div className="bg-[#0F261F] text-white rounded-3xl border border-[#1E4236] p-5 sm:p-6 space-y-5 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#1E4236]">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#E5B869]">
                  🔒 Protected in Escrow Vault · {currentUser?.accountName || currentUser?.fullName}
                </p>
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#FAF9F5] font-mono tabular-nums">
                    {formatNaira(activeEscrowSum)}
                  </span>
                  <span className="text-xs text-stone-300 font-semibold">
                    {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'} ·{' '}
                    {completedJobsCount} completed
                  </span>
                </div>
              </div>

              {/* 3. Primary NairaHelp Action (Matured Terracotta Bronze CTA) */}
              <button
                type="button"
                onClick={onOpenAiAssistant}
                className="min-h-[48px] px-5 py-3 bg-[#C87D3B] hover:bg-[#B56D2E] text-white rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors ios-press whitespace-nowrap shadow-md"
              >
                <Sparkles className="w-4 h-4" />
                <span>Get Matched with a Pro</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* 4. Quick Actions (4-Column iOS Tinted Icon Grid) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => setActiveSubTab('explore')}
                className="min-h-[64px] p-3.5 rounded-2xl bg-[#18382E] hover:bg-[#20463A] border border-white/10 text-left transition-colors cursor-pointer ios-press flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-[#1F513F] text-white flex items-center justify-center shrink-0">
                  <Compass className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">🧰 Book Service</p>
                  <p className="text-[11px] text-stone-300 truncate">
                    {providers.length} verified pros
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onOpenFinanceTab?.()}
                className="min-h-[64px] p-3.5 rounded-2xl bg-[#18382E] hover:bg-[#20463A] border border-white/10 text-left transition-colors cursor-pointer ios-press flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-[#B86B2B] text-white flex items-center justify-center shrink-0">
                  <Wallet className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">📊 Naira Budget</p>
                  <p className="text-[11px] text-stone-300 truncate">
                    Income & expenses
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onOpenFinanceTab?.()}
                className="min-h-[64px] p-3.5 rounded-2xl bg-[#18382E] hover:bg-[#20463A] border border-white/10 text-left transition-colors cursor-pointer ios-press flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-[#1E4E68] text-white flex items-center justify-center shrink-0">
                  <Award className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">🎓 Grants & Loans</p>
                  <p className="text-[11px] text-stone-300 truncate">
                    3MTT, SMEDAN, TEF
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveSubTab('messages')}
                className="min-h-[64px] p-3.5 rounded-2xl bg-[#18382E] hover:bg-[#20463A] border border-white/10 text-left transition-colors cursor-pointer ios-press flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-[#3B3854] text-white flex items-center justify-center shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">💬 Messages</p>
                  <p className="text-[11px] text-stone-300 truncate">
                    {unreadMessagesCount > 0 ? `${unreadMessagesCount} unread` : 'Live chat'}
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Collapsible "How NairaHelp Works" Cards in Warm Tinted Container */}
          <div className="bg-[#E4E0D5] dark:bg-[#0F1420] rounded-3xl p-4 sm:p-5 border border-stone-300/90 dark:border-slate-800 space-y-3">
            <div className="px-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9A5B25] dark:text-[#E5B869]">
                🛡️ Simple & Protected
              </p>
              <h2 className="text-base font-extrabold text-[#122B23] dark:text-emerald-400">
                How NairaHelp Works
              </h2>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                What NairaHelp does, what you can do, and how every Naira is safeguarded.
              </p>
            </div>

            <IosDisclosureGroup
              defaultOpenId={null}
              variant="cards"
              items={[
                {
                  id: 'cust-how-01',
                  index: '01',
                  emoji: '🪪',
                  icon: <ShieldCheck className="w-4 h-4" />,
                  iconBg: 'bg-[#1F513F]',
                  title: 'Verify Identity & Wallet',
                  subheading: 'Sign up with NIN, Address & Face ID',
                  description:
                    'Your real full name automatically syncs with your NairaHelp profile, escrow wallet, and settlement bank account.',
                  details: ['11-Digit NIN', 'Biometric Face ID', 'Synced Wallet Holder'],
                  actionLabel: 'View My Profile & Wallet',
                  onAction: () => setActiveSubTab('profile'),
                },
                {
                  id: 'cust-how-02',
                  index: '02',
                  emoji: '🔒',
                  icon: <Lock className="w-4 h-4" />,
                  iconBg: 'bg-[#B86B2B]',
                  title: 'Escrow-Protected Booking',
                  subheading: 'Book a provider and fund Escrow safely',
                  description:
                    'Your payment is held securely in NairaHelp Escrow while the verified professional travels to your address and completes the job.',
                  details: ['100% Paystack Escrow', 'Verified Local Pros', 'Safe Arrival'],
                  actionLabel: 'Browse Verified Pros',
                  onAction: () => setActiveSubTab('explore'),
                },
                {
                  id: 'cust-how-03',
                  index: '03',
                  emoji: '💸',
                  icon: <CheckCircle2 className="w-4 h-4" />,
                  iconBg: 'bg-[#1E4E68]',
                  title: 'Approve Work & Track Naira',
                  subheading: 'Release payout and plan your monthly budget',
                  description:
                    'Confirm job completion to release payment, chat with read receipts, and use the Financial Hub to track income, savings, and grants.',
                  details: ['Completion Code', 'Read Receipts (✓✓)', 'Financial Hub & Grants'],
                  actionLabel: 'Open Financial Hub',
                  onAction: () => onOpenFinanceTab?.(),
                },
              ]}
            />
          </div>

          {/* Price Estimator Tool Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Calculator className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Price Estimator & Artisan Rate Benchmark</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Input job duration and complexity to see estimated budget ranges before booking
                </p>
              </div>
            </div>

            <PriceEstimatorTool
              categories={categories}
              providers={providers}
              onBookWithEstimate={handleBookWithEstimate}
              onBrowseProviders={handleBrowseWithEstimate}
            />
          </div>

          {/* 4B. Personalized Push Recommendation & Habit Engine */}
          <SmartRecommendationSection
            onSelectCategory={(slug) => {
              setSelectedCategory(slug);
              setActiveSubTab('explore');
            }}
            onBookService={(provId, _title) => {
              const matched = providers.find((p) => p.id === provId) || providers[0];
              if (matched) onBookProvider(matched);
            }}
            onViewProvider={(provId) => {
              const matched = providers.find((p) => p.id === provId) || providers[0];
              if (matched) onSelectProvider(matched);
            }}
          />

          {/* 5. Useful Insights / Categories Scroller */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-semibold text-slate-500 tracking-tight">
                Popular Service Categories
              </h2>
              <button
                type="button"
                onClick={() => setActiveSubTab('explore')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-0.5 cursor-pointer"
              >
                <span>See All</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setActiveSubTab('explore');
                }}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedCategory === 'all'
                    ? 'bg-slate-900 text-white dark:bg-emerald-700 dark:text-white'
                    : 'bg-white dark:bg-[#0F1420] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    recordCategoryView({ slug: cat.slug, name: cat.name });
                    setSelectedCategory(cat.slug);
                    setActiveSubTab('explore');
                  }}
                  className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedCategory === cat.slug
                      ? 'bg-emerald-700 text-white'
                      : 'bg-white dark:bg-[#0F1420] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* 6. Recent Activity / Active Bookings (iOS Inset Grouped List) */}
          <IosGroupedSection
            header="Recent Activity & Escrow Bookings"
            rightHeaderAction={
              <button
                type="button"
                onClick={() => setActiveSubTab('requests')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
              >
                View All ({bookings.length})
              </button>
            }
          >
            {loadingBookings ? (
              <div className="p-5 space-y-3 animate-pulse">
                <div className="h-4 bg-slate-200 rounded w-1/2" />
                <div className="h-3 bg-slate-100 rounded w-1/3" />
              </div>
            ) : bookings.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-xs font-semibold text-slate-800">No service bookings yet</p>
                <p className="text-xs text-slate-500">
                  Book a verified professional below and your escrow activity will appear here.
                </p>
              </div>
            ) : (
              bookings.slice(0, 3).map((b) => (
                <div
                  key={b.id}
                  onClick={() => setActiveSubTab('requests')}
                  className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {b.service?.name || 'Professional Service'}
                    </p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {b.provider?.businessName || 'Verified Provider'} · {b.scheduledDate} at{' '}
                      {b.scheduledTime}
                    </p>
                    <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                      {getReadableStatus(b.status)} · Code: {b.completionCode}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                      {formatNaira(b.totalAmount)}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {b.paymentStatus === 'paid_in_escrow' ? 'In Escrow' : 'Released'}
                    </p>
                  </div>
                </div>
              ))
            )}
          </IosGroupedSection>

          {/* 7. Helpful Recommendations: Verified Professionals Near You */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Recommended Professionals Near You
                </h2>
                <p className="text-xs text-slate-500">
                  Real signed-in providers verified with NIN, address, and Face ID
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSubTab('explore')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
              >
                <span>All Pros</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {isLoadingProviders ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ProviderCardSkeleton count={2} />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredProviders.slice(0, 4).map((provider) => (
                  <ProviderCard
                    key={provider.id}
                    provider={provider}
                    onSelect={onSelectProvider}
                    onBookNow={onBookProvider}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: EXPLORE / SERVICES DIRECTORY                               */}
      {/* ================================================================= */}
      {activeSubTab === 'explore' && (
        <div className="space-y-5">
          <IosLargeHeader
            kicker="NIN & Face Verified Directory"
            title="Browse Professionals"
            subtitle={`Showing ${filteredProviders.length} active ${
              filteredProviders.length === 1 ? 'provider' : 'providers'
            } in ${selectedCity}`}
          />

          {/* Quick Price Estimator Banner */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950 via-[#0F261F] to-emerald-900 text-white border border-[#1E4236] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600/30 border border-emerald-400/30 text-[#E5B869] flex items-center justify-center shrink-0">
                <Calculator className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">
                  Want to know what your service will cost before booking?
                </h4>
                <p className="text-[11px] text-stone-300">
                  Calculate artisan labor by duration, technical complexity, and materials with 5% escrow protection.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setPriceEstimatorModalOpen(true);
              }}
              className="px-3.5 py-2 bg-[#C87D3B] hover:bg-[#B56D2E] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap self-start sm:self-auto shadow-xs"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Open Price Estimator</span>
            </button>
          </div>

          {/* Category Filter Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-slate-900 text-white dark:bg-emerald-700 dark:text-white'
                  : 'bg-white dark:bg-[#0F1420] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              All ({providers.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  recordCategoryView({ slug: cat.slug, name: cat.name });
                  setSelectedCategory(cat.slug);
                }}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedCategory === cat.slug
                    ? 'bg-emerald-700 text-white'
                    : 'bg-white dark:bg-[#0F1420] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Skeleton Loading State vs Populated vs Empty */}
          {isLoadingProviders ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ProviderCardSkeleton count={4} />
            </div>
          ) : filteredProviders.length === 0 ? (
            <IosEmptyState
              title="No matching providers found"
              description={`No verified provider matched "${searchQuery || selectedCategory}". Try clearing your filter or use Smart Match.`}
              actionLabel="Reset Filters"
              onAction={() => {
                setSearchQuery('');
                setSelectedCategory('all');
                setVerifiedOnly(false);
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredProviders.map((provider) => (
                <ProviderCard
                  key={provider.id}
                  provider={provider}
                  onSelect={onSelectProvider}
                  onBookNow={onBookProvider}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: ACTIVITY & ESCROW REQUESTS                                 */}
      {/* ================================================================= */}
      {activeSubTab === 'requests' && (
        <div className="space-y-5">
          <IosLargeHeader
            kicker="Escrow Ledger & Dispatch"
            title="My Bookings & Activity"
            subtitle="Every payment is held in Paystack Escrow until you confirm the job is completed."
            rightAction={
              <button
                type="button"
                onClick={onOpenAiAssistant}
                className="min-h-[40px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ios-press"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>New Request</span>
              </button>
            }
          />

          {loadingBookings ? (
            <div className="space-y-3">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 animate-pulse"
                >
                  <div className="h-4 bg-slate-200 rounded w-1/2" />
                  <div className="h-3 bg-slate-100 rounded w-1/3" />
                  <div className="h-9 bg-slate-200 rounded-xl w-full" />
                </div>
              ))}
            </div>
          ) : bookings.length === 0 ? (
            <IosEmptyState
              title="No active bookings yet"
              description="Browse verified professionals and book with 100% Paystack Escrow protection."
              actionLabel="Browse Services"
              onAction={() => setActiveSubTab('explore')}
            />
          ) : (
            <div className="space-y-4">
              {bookings.map((booking) => (
                <div
                  key={booking.id}
                  className="bg-white dark:bg-[#0F1420] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4"
                >
                  {/* Top Metadata Line (Zero-Pill Discipline) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {getReadableStatus(booking.status)}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>Booking #{booking.id}</span>
                      <span aria-hidden="true"> · </span>
                      <span>
                        {booking.scheduledDate} at {booking.scheduledTime}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                      Completion Code: {booking.completionCode}
                    </span>
                  </div>

                  {/* Main Booking Summary */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {booking.service?.name || 'Verified Service Booking'}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Provider:{' '}
                        <strong className="text-slate-900 dark:text-slate-100">
                          {booking.provider?.businessName || 'Assigned Professional'}
                        </strong>{' '}
                        · {booking.address}, {booking.neighborhood}
                      </p>
                      {booking.notes && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 italic">“{booking.notes}”</p>
                      )}
                    </div>

                    <div className="sm:text-right shrink-0">
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 block">Escrow Total</span>
                      <span className="text-lg font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                        {formatNaira(booking.totalAmount)}
                      </span>
                      <span className="block text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                        {booking.paymentStatus === 'paid_in_escrow'
                          ? 'Held in Escrow'
                          : booking.paymentStatus === 'released'
                          ? 'Payout Released'
                          : 'Unpaid'}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenChat(
                            booking.id,
                            booking.provider?.businessName || 'Service Provider'
                          )
                        }
                        className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Message</span>
                      </button>

                      {booking.status !== 'customer_confirmed' && (
                        <button
                          type="button"
                          onClick={() => onOpenDispute(booking)}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Report Issue</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {booking.paymentStatus === 'unpaid' && (
                        <button
                          type="button"
                          onClick={() => onOpenPayment(booking)}
                          className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer ios-press"
                        >
                          Fund Escrow ({formatNaira(booking.totalAmount)})
                        </button>
                      )}

                      {booking.paymentStatus === 'paid_in_escrow' &&
                        booking.status !== 'customer_confirmed' && (
                          <button
                            type="button"
                            onClick={() => handleConfirmCompletion(booking.id)}
                            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer ios-press"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve Work & Release Payout</span>
                          </button>
                        )}

                      {booking.status === 'customer_confirmed' && (
                        <button
                          type="button"
                          onClick={() => onOpenReview(booking)}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-500/15 text-amber-900 hover:bg-amber-500/25 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5 text-amber-600 fill-amber-600" />
                          <span>Leave Review</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: DEDICATED WHATSAPP-STYLE MESSAGES SCREEN                   */}
      {/* ================================================================= */}
      {activeSubTab === 'messages' && (
        <div className="space-y-4">
          <IosLargeHeader
            kicker="End-to-End Escrow Messenger"
            title="Messages"
            subtitle="Direct communication with your verified providers (Sent ✓, Delivered & Read ✓✓)"
          />
          <MessagesScreen
            currentUser={currentUser}
            authRole="customer"
            isOnline={isOnline}
            onUnreadTotalChange={onUnreadTotalChange}
          />
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 5: iOS GROUPED PROFILE, NIN, ADDRESS & WALLET SYNC            */}
      {/* ================================================================= */}
      {activeSubTab === 'profile' && (
        <div className="space-y-6">
          <IosLargeHeader
            kicker="Verified Identity & Settlement"
            title="Profile & Wallet"
            subtitle="Changes to your name, email, or phone automatically sync across your profile and escrow wallet."
          />

          <form onSubmit={handleSaveCustomerProfile} className="space-y-6">
            {/* Group 1: Biometric Avatar & Wallet Summary */}
            <div className="bg-white dark:bg-[#0F1420] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <img
                    src={
                      avatarUrl ||
                      `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                        fullName || 'User'
                      )}`
                    }
                    alt={fullName}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800"
                  />
                  <label className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-700 text-white flex items-center justify-center cursor-pointer shadow-sm">
                    <Camera className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {fullName || 'Verified Customer'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{email}</p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold mt-0.5">
                    {faceVerified ? 'Biometric Face ID Verified' : 'Upload Photo to Verify Face ID'} ·
                    Wallet Holder: {fullName || 'Synced'}
                  </p>
                </div>
              </div>

              <div className="sm:text-right">
                <span className="text-[11px] text-slate-400 dark:text-slate-500 block">Escrow Wallet Holder</span>
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center sm:justify-end gap-1.5">
                  <Wallet className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>{fullName || currentUser?.fullName}</span>
                </span>
              </div>
            </div>

            {/* Group 2: Personal Identity & NIN */}
            <IosGroupedSection
              header="Identity & Contact Information"
              footer="Your 11-digit National Identity Number (NIN) is encrypted and used strictly for escrow identity verification."
            >
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Full Legal Name (Syncs with Wallet)
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Nigerian Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    11-Digit NIN (National Identity Number)
                  </label>
                  <input
                    type="text"
                    maxLength={11}
                    value={ninNumber}
                    onChange={(e) => setNinNumber(e.target.value.replace(/\D/g, '').slice(0, 11))}
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-900"
                  />
                </div>
              </div>
            </IosGroupedSection>

            {/* Group 3: Street Address & Postal Code */}
            <IosGroupedSection header="Verified Residential Address & Postal Code">
              <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Street Address / House Number
                  </label>
                  <input
                    type="text"
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    placeholder="No. 24 Olu Obasanjo Road"
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="500102"
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Neighborhood / Area
                  </label>
                  <select
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                  >
                    {PORT_HARCOURT_AREAS.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </IosGroupedSection>

            {/* Group 4: Bank & ATM Card Settlement */}
            <IosGroupedSection
              header="Escrow Refund Bank & ATM Card"
              footer="Wallet and settlement holder name is automatically synchronized with your verified full name."
            >
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Nigerian Bank
                  </label>
                  <select
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                  >
                    {NIGERIAN_BANKS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    10-Digit NUBAN Account Number
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    value={accountNumber}
                    onChange={(e) =>
                      setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10))
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    ATM Card Number (16 Digits)
                  </label>
                  <input
                    type="text"
                    value={atmCardNumber}
                    onChange={(e) => setAtmCardNumber(e.target.value)}
                    placeholder="5399 **** **** 4321"
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Card Expiry (MM/YY)
                  </label>
                  <input
                    type="text"
                    maxLength={5}
                    value={atmCardExpiry}
                    onChange={(e) => setAtmCardExpiry(e.target.value)}
                    placeholder="08/28"
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-900"
                  />
                </div>
              </div>
            </IosGroupedSection>

            {/* Group 5: Share NairaHelp & Live Notification Controls */}
            <IosGroupedSection
              header="App Sharing & Live Notification Tools"
              footer="Invite friends with a 100% working live link or test the next-24-hour upcoming service notification banner."
            >
              <div className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-slate-900">
                    Share NairaHelp with a Friend
                  </p>
                  <p className="text-xs text-slate-500">
                    Generate an instant functioning share link, WhatsApp text, or camera QR code.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenShareApp}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#16382D] hover:bg-[#1f4a3d] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs ios-press shrink-0"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Open Share Sheet</span>
                </button>
              </div>

              <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-stone-50/50">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-slate-900">
                    Test 24h Upcoming Service Toast
                  </p>
                  <p className="text-xs text-slate-500">
                    Simulates a newly confirmed service within 24 hours to preview the iOS banner.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    handleSimulateUpcomingToast();
                    setActiveSubTab('home');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-white hover:bg-stone-100 text-emerald-800 border border-emerald-300 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs ios-press shrink-0"
                >
                  <span>Simulate & View on Home</span>
                </button>
              </div>
            </IosGroupedSection>

            {/* Group 6: Appearance & Display Theme */}
            <IosGroupedSection
              header="Appearance & Display Theme"
              footer="Switch between light and dark backgrounds, or automatically sync with your device's system settings."
            >
              <div className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Interface Color Theme
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Obsidian dark mode ensures low glare, high contrast, and battery efficiency.
                  </p>
                </div>
                <div className="shrink-0">
                  <ThemeToggle variant="segmented" />
                </div>
              </div>
            </IosGroupedSection>

            {profileSavedToast && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  Profile, address, and Wallet Holder Name ({fullName}) updated and synced!
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full sm:w-auto min-h-[46px] px-6 py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer ios-press"
            >
              <Save className="w-4 h-4" />
              <span>{savingProfile ? 'Syncing Profile & Wallet...' : 'Save Profile & Sync Wallet'}</span>
            </button>
          </form>
        </div>
      )}
      </div>

      {/* Price Estimator Modal */}
      {priceEstimatorModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl my-auto animate-in zoom-in-95 duration-150">
            <PriceEstimatorTool
              categories={categories}
              providers={providers}
              onBookWithEstimate={handleBookWithEstimate}
              onBrowseProviders={handleBrowseWithEstimate}
              onClose={() => setPriceEstimatorModalOpen(false)}
              isModal={true}
            />
          </div>
        </div>
      )}
    </div>
  );
};
