import React from 'react';
import {
  ArrowRight,
  Star,
  ChevronRight,
  ShieldCheck,
  Lock,
  CheckCircle2,
  Wallet,
  Calculator,
  Award,
  Wrench,
  Zap,
  Droplets,
  Sparkles,
  Home,
  Truck,
  Share2,
  Layers,
} from 'lucide-react';
import { Category, ProviderProfile, UserRole } from '../types/index.ts';
import { formatNaira } from '../lib/currency.ts';
import { IosDisclosureGroup, IosAccordionEntry } from './ui/IosPrimitives.tsx';
import { ProviderCardSkeleton } from './ProviderCardSkeleton.tsx';
import { ThemeToggle } from '../lib/theme.tsx';
import { NavSearchDropdown } from './NavSearchDropdown.tsx';

interface WelcomePageProps {
  categories: Category[];
  providers: ProviderProfile[];
  isLoadingProviders?: boolean;
  isOnline: boolean;
  offlineQueueCount?: number;
  onOpenOfflineQueue?: () => void;
  onToggleOnlineSimulation?: () => void;
  onOpenAuthWithRole: (role: UserRole) => void;
  onOpenShareApp?: () => void;
}

const getCategoryVisual = (slug: string, index: number) => {
  const s = slug.toLowerCase();
  if (s.includes('electr') || s.includes('power') || s.includes('solar')) {
    return { icon: <Zap className="w-4 h-4" />, emoji: '⚡', bg: 'bg-[#B86B2B]' };
  }
  if (s.includes('plumb') || s.includes('water')) {
    return { icon: <Droplets className="w-4 h-4" />, emoji: '🚰', bg: 'bg-[#1E4E68]' };
  }
  if (s.includes('clean') || s.includes('laundry')) {
    return { icon: <Sparkles className="w-4 h-4" />, emoji: '✨', bg: 'bg-[#16382D]' };
  }
  if (s.includes('move') || s.includes('haul') || s.includes('deliv')) {
    return { icon: <Truck className="w-4 h-4" />, emoji: '🚚', bg: 'bg-[#3B3854]' };
  }
  if (s.includes('home') || s.includes('paint') || s.includes('carpent')) {
    return { icon: <Home className="w-4 h-4" />, emoji: '🏠', bg: 'bg-[#254D42]' };
  }
  const palette = ['bg-[#16382D]', 'bg-[#B86B2B]', 'bg-[#1E4E68]', 'bg-[#3B3854]', 'bg-[#254D42]', 'bg-[#2C3539]'];
  return {
    icon: <Wrench className="w-4 h-4" />,
    emoji: '🛠️',
    bg: palette[index % palette.length],
  };
};

export const WelcomePage: React.FC<WelcomePageProps> = ({
  categories,
  providers,
  isLoadingProviders = false,
  isOnline,
  offlineQueueCount = 0,
  onOpenOfflineQueue,
  onToggleOnlineSimulation,
  onOpenAuthWithRole,
  onOpenShareApp,
}) => {
  // Interactive Collapsible Cards for "How NairaHelp Works"
  const howItWorksItems: IosAccordionEntry[] = [
    {
      id: 'step-01',
      index: '01',
      emoji: '🪪',
      icon: <ShieldCheck className="w-5 h-5" />,
      iconBg: 'bg-[#1F513F]',
      title: 'Verify Identity & Wallet',
      subheading: 'Sign up with NIN, Address & Face ID',
      description:
        'Your real full name automatically syncs with your NairaHelp profile, escrow wallet, and settlement bank account.',
      details: [
        '✓ 11-Digit NIN Verification',
        '✓ Biometric Face ID Check',
        '✓ Automatic NUBAN & Wallet Name Sync',
      ],
      actionLabel: 'Verify Identity & Open Wallet',
      onAction: () => onOpenAuthWithRole('customer'),
    },
    {
      id: 'step-02',
      index: '02',
      emoji: '🔒',
      icon: <Lock className="w-5 h-5" />,
      iconBg: 'bg-[#B86B2B]',
      title: 'Escrow-Protected Booking',
      subheading: 'Book a provider and fund Escrow safely',
      description:
        'Your payment is held securely in NairaHelp Escrow while the verified professional travels to your address and completes the job.',
      details: [
        '✓ 100% Paystack Escrow Vault',
        '✓ Real-Time Arrival & Dispatch Tracking',
        '✓ Zero Upfront Cash Risk',
      ],
      actionLabel: 'Book with Escrow Protection',
      onAction: () => onOpenAuthWithRole('customer'),
    },
    {
      id: 'step-03',
      index: '03',
      emoji: '💸',
      icon: <CheckCircle2 className="w-5 h-5" />,
      iconBg: 'bg-[#1E4E68]',
      title: 'Approve Work & Track Naira',
      subheading: 'Release payout and plan your monthly budget',
      description:
        'Confirm job completion to release payment, chat with read receipts, and use the Financial Hub to track income, savings, and grants.',
      details: [
        '✓ 6-Digit Job Completion Code',
        '✓ WhatsApp-Style Read Receipts (✓✓)',
        '✓ Monthly Naira Budget & Verified Grants',
      ],
      actionLabel: 'Explore Financial Hub',
      onAction: () => onOpenAuthWithRole('customer'),
    },
  ];

  // Interactive Collapsible Cards for "Naira Budgeting, Target Savings & Verified Grants"
  const financialHubItems: IosAccordionEntry[] = [
    {
      id: 'fin-01',
      index: '01 · Monthly Naira Ledger',
      emoji: '📊',
      icon: <Wallet className="w-5 h-5" />,
      iconBg: 'bg-[#1F513F]',
      title: 'Income, Fuel/NEPA & Family Support',
      subheading: 'Track every Naira inflow and essential living cost',
      description:
        'Track multiple income streams and daily expenses with category limits and 50/30/20 Naira allocation tools.',
      details: ['Salary & Side Hustles', 'Generator/Fuel & Utilities', '80% Category Spend Alerts'],
      actionLabel: 'Start Monthly Budget',
      onAction: () => onOpenAuthWithRole('customer'),
    },
    {
      id: 'fin-02',
      index: '02 · Smart Calculators',
      emoji: '🧮',
      icon: <Calculator className="w-5 h-5" />,
      iconBg: 'bg-[#B86B2B]',
      title: 'Emergency Fund, Rent & Debt Payoff',
      subheading: 'Plan ahead for annual rent and unexpected bills',
      description:
        'Calculate your 3–6 month survival buffer, plan annual rent savings, and estimate debt repayment schedules in Naira.',
      details: ['3–6 Month Survival Reserve', 'Annual House Rent Target', 'Debt Payoff Timeline'],
      actionLabel: 'Try Naira Calculators',
      onAction: () => onOpenAuthWithRole('customer'),
    },
    {
      id: 'fin-03',
      index: '03 · Verified Opportunities',
      emoji: '🎓',
      icon: <Award className="w-5 h-5" />,
      iconBg: 'bg-[#1E4E68]',
      title: 'Official Grants, Loans & Fellowships',
      subheading: 'Scam-free federal, state, and private opportunities',
      description:
        'Curated access to verified federal and private programs (3MTT, SMEDAN, Tony Elumelu Foundation, BOI, NELFUND).',
      details: ['3MTT & TEF Grants', 'SMEDAN & BOI SME Loans', 'NELFUND Student Support'],
      actionLabel: 'View Verified Grants',
      onAction: () => onOpenAuthWithRole('customer'),
    },
  ];

  return (
    <div className="flex-1 flex flex-col bg-[#ECEBE6] dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Bar Contract: Zone 1 Brand · Zone 2 Clean Links · Zone 3 Primary Actions */}
      <header className="sticky top-0 z-40 bg-[#FAF9F5]/90 dark:bg-[#0F1420]/95 backdrop-blur-xl border-b border-stone-300/80 dark:border-slate-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          {/* Zone 1: Single Wordmark */}
          <a
            href="#top"
            className="text-lg font-extrabold tracking-tight text-[#122B23] dark:text-[#34D399] whitespace-nowrap shrink-0"
          >
            NairaHelp
          </a>

          {/* Real-time Search Suggestion Dropdown */}
          <div className="hidden sm:block flex-1 max-w-xs md:max-w-sm lg:max-w-md mx-3">
            <NavSearchDropdown
              categories={categories}
              providers={providers}
              onSelectCategory={() => onOpenAuthWithRole('customer')}
              onSelectService={() => onOpenAuthWithRole('customer')}
              onSelectProvider={() => onOpenAuthWithRole('customer')}
            />
          </div>

          {/* Zone 2: Clean Text Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold text-slate-600 dark:text-slate-400 shrink-0">
            <a href="#how-it-works" className="hover:text-[#122B23] dark:hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#services" className="hover:text-[#122B23] dark:hover:text-white transition-colors">
              Services
            </a>
            <a href="#financial-hub" className="hover:text-[#122B23] dark:hover:text-white transition-colors">
              Financial Hub & Grants
            </a>
            <a href="#featured-pros" className="hover:text-[#122B23] dark:hover:text-white transition-colors">
              Verified Providers
            </a>
          </nav>

          {/* Zone 3: Network Indicator + Theme Toggle + Primary CTA */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleOnlineSimulation}
              title="Tap to test Online / Offline mode"
              className="min-h-[36px] flex items-center gap-1.5 px-2.5 py-1 rounded-xl hover:bg-stone-200/70 dark:hover:bg-slate-800 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isOnline ? 'bg-emerald-600' : 'bg-rose-500'
                }`}
              />
              <span className={isOnline ? 'text-slate-700 dark:text-slate-300' : 'text-rose-600'}>
                {isOnline ? 'Online' : 'Offline'}
              </span>
            </button>

            {/* Offline Visual Queue Counter Button in Welcome Page */}
            {!isOnline && (
              <button
                type="button"
                onClick={onOpenOfflineQueue}
                title="View pending offline actions waiting to sync"
                className="min-h-[36px] flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-950 dark:text-amber-200 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shadow-2xs"
              >
                <Layers className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 animate-pulse" />
                <span className="hidden sm:inline">Queue:</span>
                <span className="min-w-[18px] h-[18px] px-1 bg-amber-600 text-white rounded-full text-[10px] font-black flex items-center justify-center tabular-nums">
                  {offlineQueueCount}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenShareApp}
              title="Share NairaHelp with friends"
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-stone-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-stone-200/90 dark:border-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ios-press shadow-2xs flex items-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span className="hidden sm:inline">Share</span>
            </button>

            {/* Global Theme Toggle */}
            <ThemeToggle />

            <button
              type="button"
              onClick={() => onOpenAuthWithRole('customer')}
              className="min-h-[38px] px-4 py-2 rounded-xl bg-[#16382D] hover:bg-[#0F2920] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-[#F7F4EB] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ios-press shadow-2xs"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section — Matured Sovereign Pine (#0F261F) with Terracotta Bronze CTA */}
      <section
        id="top"
        className="bg-[#0F261F] text-white py-14 sm:py-20 px-4 sm:px-6 lg:px-8 border-b border-[#1E4236]"
      >
        <div className="max-w-4xl mx-auto text-center space-y-5">
          <p className="text-xs font-semibold text-[#E5B869] tracking-tight">
            🇳🇬 Nigeria's Verified Service Marketplace & Naira Utility · Port Harcourt
          </p>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#FAF9F5] max-w-3xl mx-auto leading-[1.1] text-balance">
            Hire verified professionals and manage your Naira safely.
          </h1>

          <p className="text-sm sm:text-base text-stone-300 max-w-xl mx-auto leading-relaxed">
            Every member signs up with NIN, street address, and Face ID. Payments stay protected in Paystack Escrow until work is approved.
          </p>

          {/* Primary & Secondary Role Entry CTAs with Matured Creative Accent */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3 max-w-lg mx-auto">
            <button
              type="button"
              onClick={() => onOpenAuthWithRole('customer')}
              className="w-full sm:w-auto min-h-[48px] px-6 py-3 bg-[#C87D3B] hover:bg-[#B56D2E] text-white rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer ios-press whitespace-nowrap shadow-md"
            >
              <span>Continue as Customer</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onOpenAuthWithRole('provider')}
              className="w-full sm:w-auto min-h-[48px] px-6 py-3 bg-[#1A3B30] hover:bg-[#22493C] border border-[#315E4E] text-[#F7F4EB] rounded-2xl font-semibold text-sm transition-all cursor-pointer ios-press whitespace-nowrap"
            >
              🛠️ Join as Service Provider
            </button>
          </div>

          {/* Quantitative Trust Proof Strip */}
          <div className="pt-7 grid grid-cols-3 gap-4 max-w-xl mx-auto border-t border-[#1F4438] text-left sm:text-center">
            <div>
              <span className="block text-base sm:text-xl font-extrabold text-[#FAF9F5] font-mono tabular-nums">
                🔒 100% Escrow
              </span>
              <span className="text-[11px] sm:text-xs text-[#E5B869]">Paystack Protected</span>
            </div>
            <div>
              <span className="block text-base sm:text-xl font-extrabold text-[#FAF9F5] font-mono tabular-nums">
                🪪 11-Digit NIN
              </span>
              <span className="text-[11px] sm:text-xs text-[#E5B869]">Face ID Verified</span>
            </div>
            <div>
              <span className="block text-base sm:text-xl font-extrabold text-[#FAF9F5] font-mono tabular-nums">
                💳 Instant Sync
              </span>
              <span className="text-[11px] sm:text-xs text-[#E5B869]">Wallet & NUBAN</span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: How NairaHelp Works — Interactive Collapsible Cards in a Warm Tinted Container */}
      <section id="how-it-works" className="max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-[#E4E0D5] dark:bg-[#0F1420] rounded-3xl p-5 sm:p-7 border border-stone-300/90 dark:border-slate-800 space-y-5 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#9A5B25] dark:text-amber-400">
                🛡️ Simple & Protected
              </p>
              <h2 className="text-2xl font-extrabold text-[#122B23] dark:text-slate-100 tracking-tight mt-0.5">
                How NairaHelp Works
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1">
                What NairaHelp does, what you can do, and how every Naira is safeguarded. Tap any card header below to expand:
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuthWithRole('customer')}
              className="self-start sm:self-auto min-h-[40px] px-4 py-2 rounded-xl bg-[#16382D] hover:bg-[#0F2920] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-[#F7F4EB] text-xs font-semibold cursor-pointer ios-press whitespace-nowrap"
            >
              Create Verified Account →
            </button>
          </div>

          <IosDisclosureGroup items={howItWorksItems} defaultOpenId="step-01" variant="cards" />
        </div>
      </section>

      {/* Section 2: Service Categories — iOS App-Icon Tile Grid on Warm Alabaster Cards */}
      <section id="services" className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-12">
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#9A5B25] dark:text-amber-400">
              🧰 Local Marketplace
            </p>
            <h2 className="text-2xl font-extrabold text-[#122B23] dark:text-slate-100 tracking-tight mt-0.5">
              Service Categories
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onOpenAuthWithRole('customer')}
            className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#16382D] dark:bg-emerald-600 hover:dark:bg-emerald-500 text-[#F7F4EB] text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ios-press"
          >
            <span>Browse All</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#E5B869]" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {categories.slice(0, 6).map((cat, idx) => {
            const visual = getCategoryVisual(cat.slug, idx);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onOpenAuthWithRole('customer')}
                className="bg-[#FAF9F5] hover:bg-[#F3EFE4] dark:bg-[#0F1420] dark:hover:bg-[#161F30] rounded-2xl border border-stone-300/80 dark:border-slate-800 hover:border-[#16382D] dark:hover:border-emerald-600 p-4 text-left flex flex-col justify-between min-h-[116px] transition-all cursor-pointer group ios-press shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`w-10 h-10 rounded-xl ${visual.bg} text-white flex items-center justify-center shadow-xs`}
                  >
                    {visual.icon}
                  </div>
                  <span className="text-sm" aria-hidden="true">
                    {visual.emoji}
                  </span>
                </div>
                <div className="mt-3">
                  <h3 className="font-bold text-xs sm:text-sm text-slate-900 group-hover:text-[#122B23] dark:text-slate-100 dark:group-hover:text-emerald-400 truncate">
                    {cat.name}
                  </h3>
                  <p className="text-[11px] text-[#9A5B25] dark:text-amber-400 font-medium mt-0.5">
                    🔒 Book with Escrow
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Nigerian Financial Hub & Verified Grants — Matured Pine & Bronze CTA Container */}
      <section id="financial-hub" className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-12">
        <div className="rounded-3xl overflow-hidden border border-[#1E4236] bg-[#122B23] p-5 sm:p-7 space-y-5 shadow-md">
          {/* Highlighted Call-to-Action Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div className="space-y-1 max-w-xl">
              <p className="text-xs font-semibold text-[#E5B869]">
                💰 Financial Clarity for Everyday Nigerians
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#FAF9F5]">
                Naira Budgeting, Target Savings & Verified Grants
              </h2>
              <p className="text-xs sm:text-sm text-stone-300">
                Tap any card below to see how NairaHelp helps you budget, save for rent, and apply to verified grants.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuthWithRole('customer')}
              className="min-h-[44px] px-5 py-2.5 bg-[#C87D3B] hover:bg-[#B56D2E] text-white rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start md:self-auto whitespace-nowrap ios-press shadow-sm"
            >
              <span>Open Financial Hub</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Collapsible Cards Inside the Container */}
          <IosDisclosureGroup items={financialHubItems} defaultOpenId="fin-01" variant="grouped" />
        </div>
      </section>

      {/* Section 4: Active Registered Service Providers */}
      <section id="featured-pros" className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-16">
        <div className="flex items-end justify-between mb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#9A5B25] dark:text-amber-400">
              🪪 Live Directory
            </p>
            <h2 className="text-2xl font-extrabold text-[#122B23] dark:text-slate-100 tracking-tight mt-0.5">
              Registered Service Providers
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Real signed-in professionals verified with NIN and Face ID
            </p>
          </div>
        </div>

        {isLoadingProviders ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <ProviderCardSkeleton count={3} />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {providers.map((prov) => (
              <div
                key={prov.id}
                className="bg-[#FAF9F5] dark:bg-[#0F1420] rounded-2xl border border-stone-300/80 dark:border-slate-800 p-5 flex flex-col justify-between space-y-4 shadow-2xs transition-colors"
              >
                <div className="space-y-3">
                  {/* Quiet Unboxed Kicker */}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#16382D]/10 dark:bg-emerald-950/40 text-[#16382D] dark:text-emerald-400 text-[11px] font-semibold border border-[#16382D]/20 dark:border-emerald-800/40 animate-subtle-badge-pulse shrink-0">
                      <span className="relative flex h-2 w-2 shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#16382D] dark:bg-emerald-400" />
                      </span>
                      <span>✓ Verified Provider</span>
                    </span>

                    {/* Star-Rating System next to Verified Provider Badge */}
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 text-[11px] text-amber-950 dark:text-amber-200 shrink-0">
                      <div className="flex items-center gap-0.5 text-[#C87D3B]">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3 h-3 ${
                              s <= Math.round(Number(prov.rating || 5))
                                ? 'fill-[#C87D3B] text-[#C87D3B]'
                                : 'text-stone-300 dark:text-slate-600 fill-stone-100 dark:fill-slate-800'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {Number(prov.rating || 5).toFixed(1)}
                      </span>
                      <span className="text-stone-500 dark:text-slate-400 font-normal">
                        ({prov.completedJobs ?? 0} {prov.completedJobs === 1 ? 'job' : 'jobs'})
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <img
                      src={
                        prov.user?.avatarUrl ||
                        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                          prov.user?.fullName || prov.businessName
                        )}`
                      }
                      alt={prov.businessName}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-2xl object-cover border border-stone-300 dark:border-slate-700 bg-stone-100 dark:bg-slate-800"
                    />
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {prov.businessName}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                        {prov.user?.fullName} · {prov.specialty || 'Specialist'}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        📍 {prov.user?.neighborhood || 'GRA Phase 2'}, {prov.user?.city || 'Port Harcourt'}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                    {prov.bio}
                  </p>
                </div>

                <div className="pt-3 border-t border-stone-200/80 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Starting from</span>
                    <strong className="text-sm text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                      {formatNaira(prov.services?.[0]?.priceFrom || 10000)}
                    </strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenAuthWithRole('customer')}
                    className="min-h-[38px] px-4 py-2 bg-[#16382D] hover:bg-[#0F2920] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-[#F7F4EB] rounded-xl text-xs font-semibold cursor-pointer transition-colors ios-press"
                  >
                    Sign In to Book
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
