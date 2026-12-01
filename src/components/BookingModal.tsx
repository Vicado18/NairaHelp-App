import React, { useState, useMemo, useEffect } from 'react';
import { ProviderProfile, Service, User } from '../types/index.ts';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  ArrowRight,
  Info,
  Sliders,
  CheckCircle2,
  Wrench,
  AlertCircle,
  Sparkles,
  Bell,
  BellRing,
  Volume2,
  Smartphone,
  Check,
} from 'lucide-react';
import { formatNaira, PORT_HARCOURT_AREAS } from '../lib/currency.ts';
import { triggerHaptic } from '../lib/deviceDetection.ts';
import {
  getNotificationPermissionStatus,
  requestNotificationPermission,
  scheduleAppointmentOneHourReminder,
  simulateOneHourReminderNow,
  parseAppointmentDateTime,
  calculateOneHourBefore,
  formatReminderTime,
  NotificationPermissionState,
} from '../lib/localNotifications.ts';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  provider: ProviderProfile | null;
  service: Service | null;
  currentUser: User | null;
  onBookingConfirmed: (bookingData: any) => void;
}

type ComplexityLevel = 'routine' | 'standard' | 'complex';

interface ComplexityOption {
  id: ComplexityLevel;
  label: string;
  badge: string;
  multiplier: number;
  durationLabel: string;
  scopeSummary: string;
}

interface CategoryPricingProfile {
  categoryName: string;
  materialsNote: string;
  marketTariffNote: string;
  tiers: ComplexityOption[];
}

function resolveCategoryPricingProfile(serviceName: string, specialty?: string | null): CategoryPricingProfile {
  const query = `${serviceName} ${specialty || ''}`.toLowerCase();

  if (query.includes('electr') || query.includes('solar') || query.includes('power') || query.includes('inverter')) {
    return {
      categoryName: 'Electrical, Inverters & Solar',
      materialsNote: 'Heavy cables, breakers, inverter accessories, or conduits are agreed before installation with store receipts in chat.',
      marketTariffNote: 'Calibrated to Rivers State Licensed Electrical Artisans standard rates.',
      tiers: [
        {
          id: 'routine',
          label: 'Routine Diagnostic & Light Fix',
          badge: 'Minor',
          multiplier: 1.0,
          durationLabel: '1 – 2 hours',
          scopeSummary: 'Single socket/switch repair, circuit breaker trip diagnostic, lighting fix, or battery terminal test.',
        },
        {
          id: 'standard',
          label: 'Standard Overhaul & Line Tracing',
          badge: 'Recommended',
          multiplier: 1.5,
          durationLabel: '2 – 4 hours',
          scopeSummary: 'Multi-room phase balancing, burnt breaker box rewiring, inverter failure diagnosis, or solar isolator overhaul.',
        },
        {
          id: 'complex',
          label: 'Complex Rewiring / Heavy Solar Setup',
          badge: 'Extensive',
          multiplier: 2.2,
          durationLabel: '5 – 8 hours / Full Day',
          scopeSummary: 'Complete conduit cable pull, 3-phase changeover setup, heavy solar array mounting, or distribution board rebuild.',
        },
      ],
    };
  }

  if (query.includes('plumb') || query.includes('pipe') || query.includes('water') || query.includes('tank')) {
    return {
      categoryName: 'Plumbing & Water Systems',
      materialsNote: 'PPR/PVC pipes, union valves, float switches, and brass taps are purchased with store receipts uploaded.',
      marketTariffNote: 'Fair Port Harcourt plumbing tariff with guaranteed pressure leak test.',
      tiers: [
        {
          id: 'routine',
          label: 'Routine Tap / Drain Unblock',
          badge: 'Minor',
          multiplier: 1.0,
          durationLabel: '1 – 2 hours',
          scopeSummary: 'Fixing leaking bibcock tap, toilet cistern flush valve seal, or clearing blocked kitchen trap.',
        },
        {
          id: 'standard',
          label: 'Piping Overhaul & Booster Pump',
          badge: 'Recommended',
          multiplier: 1.45,
          durationLabel: '2 – 4 hours',
          scopeSummary: 'Water booster pump setup, PPR hot/cold concealed leak repair, or shower mixer alignment.',
        },
        {
          id: 'complex',
          label: 'Overhead Tank Stand & Main Rerouting',
          badge: 'Extensive',
          multiplier: 2.1,
          durationLabel: '5 – 7 hours',
          scopeSummary: 'Full overhead scaffolding pipe run, borehole feed connection, or major drainage manifold replacement.',
        },
      ],
    };
  }

  if (query.includes('ac') || query.includes('cool') || query.includes('fridge') || query.includes('refriger')) {
    return {
      categoryName: 'AC & Refrigeration',
      materialsNote: 'Refrigerant gas (R22/R410A/R32), run capacitors, and copper flare nuts are logged transparently in escrow.',
      marketTariffNote: 'Vacuum pump pressure test and cooling efficiency verification included.',
      tiers: [
        {
          id: 'routine',
          label: 'Chemical Wash & Coil Clean',
          badge: 'Minor',
          multiplier: 1.0,
          durationLabel: '1 – 2 hours',
          scopeSummary: 'Deep chemical wash of indoor blower, condenser fin blowout, condensate drain pipe flush, and terminal tightening.',
        },
        {
          id: 'standard',
          label: 'Gas Refill & Flare Leak Fix',
          badge: 'Recommended',
          multiplier: 1.5,
          durationLabel: '2 – 4 hours',
          scopeSummary: 'Nitrogen leak test, copper flare joint re-brazing, capacitor replacement, and precise refrigerant replenishment.',
        },
        {
          id: 'complex',
          label: 'Compressor Swap & Relocation',
          badge: 'Extensive',
          multiplier: 2.2,
          durationLabel: '4 – 6 hours',
          scopeSummary: 'Full outdoor unit replacement, compressor welding & flushing, dual-split relocation, or PCB board electronic repair.',
        },
      ],
    };
  }

  if (query.includes('gen') || query.includes('engine') || query.includes('diesel')) {
    return {
      categoryName: 'Generator Maintenance & Overhaul',
      materialsNote: 'Synthetic oil, AVR modules, spark plugs, filters, and gaskets are verified with merchant invoices.',
      marketTariffNote: 'Load-tested performance benchmarked across Petrol and Soundproof Diesel units.',
      tiers: [
        {
          id: 'routine',
          label: 'Routine Service & Oil Change',
          badge: 'Minor',
          multiplier: 1.0,
          durationLabel: '1 – 2 hours',
          scopeSummary: 'Engine oil drain and refill, spark plug de-carbonization, carburetor tune, and air filter maintenance.',
        },
        {
          id: 'standard',
          label: 'AVR, Starter & Carburetor Fix',
          badge: 'Recommended',
          multiplier: 1.55,
          durationLabel: '2 – 4 hours',
          scopeSummary: 'AVR voltage regulator calibration, starter motor brush fix, fuel pump overhaul, or governor adjustment.',
        },
        {
          id: 'complex',
          label: 'Full Engine Block Overhaul',
          badge: 'Extensive',
          multiplier: 2.3,
          durationLabel: '6 – 8 hours / Full Day',
          scopeSummary: 'Piston ring replacement, valve seating, crank bearing check, soundproof diesel gasket set rebuild.',
        },
      ],
    };
  }

  if (query.includes('clean') || query.includes('fumigat') || query.includes('pest')) {
    return {
      categoryName: 'Deep Cleaning & Fumigation',
      materialsNote: 'Professional eco-grade detergents, steam extraction units, and safe NAFDAC-approved fumigants supplied.',
      marketTariffNote: 'Health-grade sanitization and pest eradication protocols.',
      tiers: [
        {
          id: 'routine',
          label: 'Express Area / Single Room',
          badge: 'Minor',
          multiplier: 1.0,
          durationLabel: '2 – 3 hours',
          scopeSummary: 'Targeted room touchup, basic kitchen degrease, tile scrub, and surface sanitization.',
        },
        {
          id: 'standard',
          label: 'Full Apartment Deep Clean',
          badge: 'Recommended',
          multiplier: 1.5,
          durationLabel: '4 – 6 hours',
          scopeSummary: 'Complete flat deep steam wash, window tracks, internal kitchen cabinetry, and bathroom scaling removal.',
        },
        {
          id: 'complex',
          label: 'Post-Construction & Full Fumigation',
          badge: 'Extensive',
          multiplier: 2.2,
          durationLabel: '6 – 8 hours',
          scopeSummary: 'Paint spatter scrubbing, deep cement haze stripping, whole-building fumigation, and insect barrier barrier treatment.',
        },
      ],
    };
  }

  // Default Artisan Profile
  return {
    categoryName: 'Skilled Trade Services',
    materialsNote: 'Consumables, specialized fittings, and hardware are verified with merchant receipts uploaded to the chat.',
    marketTariffNote: 'Transparent pricing matching verified Port Harcourt artisan benchmarks.',
    tiers: [
      {
        id: 'routine',
        label: 'Routine Single-Point Service',
        badge: 'Minor',
        multiplier: 1.0,
        durationLabel: '1 – 2 hours',
        scopeSummary: 'Inspection, standard diagnostic evaluation, single-point fix, calibration, and operational test.',
      },
      {
        id: 'standard',
        label: 'Standard Multi-Point Repair',
        badge: 'Recommended',
        multiplier: 1.45,
        durationLabel: '2 – 4 hours',
        scopeSummary: 'Comprehensive troubleshooting, component replacement, multi-area fitting, and quality assurance check.',
      },
      {
        id: 'complex',
        label: 'Heavy-Duty / Extensive Scope',
        badge: 'Extensive',
        multiplier: 2.15,
        durationLabel: '5 – 7 hours',
        scopeSummary: 'Major installation, structural adjustment, heavy refurbishment, or emergency after-hours overhaul.',
      },
    ],
  };
}

export const BookingModal: React.FC<BookingModalProps> = ({
  isOpen,
  onClose,
  provider,
  service,
  currentUser,
  onBookingConfirmed,
}) => {
  if (!isOpen || !provider || !service) return null;

  const todayDateStr = useMemo(() => {
    try {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    } catch {
      return '2026-10-06';
    }
  }, []);

  const [date, setDate] = useState(todayDateStr);
  const [time, setTime] = useState('10:00 AM');
  const [neighborhood, setNeighborhood] = useState(currentUser?.neighborhood || 'GRA Phase 2');
  const [streetAddress, setStreetAddress] = useState(
    currentUser?.streetAddress || 'No. 24 Olu Obasanjo Road'
  );
  const [postalCode, setPostalCode] = useState(currentUser?.postalCode || '500102');
  const [landmark, setLandmark] = useState('Opposite First Bank');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  // Local Push Notification & 1-Hour Reminder State
  const [enableOneHourReminder, setEnableOneHourReminder] = useState<boolean>(true);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermissionState>(() =>
    getNotificationPermissionStatus()
  );
  const [testSimulated, setTestSimulated] = useState<boolean>(false);

  // Refresh permission status on mount
  useEffect(() => {
    setPermissionStatus(getNotificationPermissionStatus());
  }, []);

  // Compute calculated target appointment and 1-hour prior reminder timestamps
  const targetAppointmentTimestamp = useMemo(() => {
    return parseAppointmentDateTime(date, time);
  }, [date, time]);

  const reminderTimestamp = useMemo(() => {
    return calculateOneHourBefore(targetAppointmentTimestamp);
  }, [targetAppointmentTimestamp]);

  const formattedReminderPreview = useMemo(() => {
    return formatReminderTime(reminderTimestamp);
  }, [reminderTimestamp]);

  const handleRequestPushPermission = async () => {
    triggerHaptic('light');
    const result = await requestNotificationPermission();
    setPermissionStatus(result);
  };

  const handleTestSimulation = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    triggerHaptic('medium');
    setTestSimulated(true);

    simulateOneHourReminderNow({
      providerName: provider.businessName,
      providerAvatar: provider.user?.avatarUrl,
      serviceName: service.name,
      scheduledTime: time,
      location: `${streetAddress || 'Olu Obasanjo Rd'}, ${neighborhood}`,
      bookingId: Date.now(),
    });

    setTimeout(() => {
      setTestSimulated(false);
    }, 4000);
  };

  // Dynamic pricing profile based on category & service
  const pricingProfile = useMemo(() => {
    return resolveCategoryPricingProfile(service.name, provider.specialty);
  }, [service.name, provider.specialty]);

  const [complexity, setComplexity] = useState<ComplexityLevel>('standard');

  const activeTier = useMemo(() => {
    return pricingProfile.tiers.find((t) => t.id === complexity) || pricingProfile.tiers[1];
  }, [pricingProfile, complexity]);

  // Dynamic min and max budget calculations based on service rate & complexity
  const { minBudget, maxBudget, recommendedMidpoint, step } = useMemo(() => {
    const rawBase = Math.max(5000, service.priceFrom || 8000);
    const rawMax = service.priceTo && service.priceTo > rawBase ? service.priceTo : rawBase * 1.8;

    const computedMin = Math.round((rawBase * activeTier.multiplier) / 500) * 500;
    const computedMax = Math.max(
      computedMin + 5000,
      Math.round((rawMax * activeTier.multiplier * 1.3) / 1000) * 1000
    );
    const midpoint = Math.round((computedMin + (computedMax - computedMin) * 0.4) / 500) * 500;
    const calculatedStep = computedMax - computedMin > 30000 ? 1000 : 500;

    return {
      minBudget: computedMin,
      maxBudget: computedMax,
      recommendedMidpoint: midpoint,
      step: calculatedStep,
    };
  }, [service.priceFrom, service.priceTo, activeTier.multiplier]);

  // Current budget selected by user
  const [budgetAmount, setBudgetAmount] = useState<number>(recommendedMidpoint);

  // Keep budgetAmount clamped within [minBudget, maxBudget] when tier switches
  const effectiveBudget = Math.min(Math.max(budgetAmount, minBudget), maxBudget);

  const handleComplexityChange = (newComplexity: ComplexityLevel) => {
    setComplexity(newComplexity);
    const targetTier = pricingProfile.tiers.find((t) => t.id === newComplexity) || pricingProfile.tiers[1];
    const rawBase = Math.max(5000, service.priceFrom || 8000);
    const rawMax = service.priceTo && service.priceTo > rawBase ? service.priceTo : rawBase * 1.8;
    const computedMin = Math.round((rawBase * targetTier.multiplier) / 500) * 500;
    const computedMax = Math.max(
      computedMin + 5000,
      Math.round((rawMax * targetTier.multiplier * 1.3) / 1000) * 1000
    );
    const midpoint = Math.round((computedMin + (computedMax - computedMin) * 0.4) / 500) * 500;
    setBudgetAmount(midpoint);
  };

  // Escrow & fee calculations
  const platformFeePercentage = 5;
  const platformFee = Math.round((effectiveBudget * platformFeePercentage) / 100);
  const total = effectiveBudget + platformFee;

  // Percentage for the slider track visual fill
  const sliderPercentage = Math.round(
    ((effectiveBudget - minBudget) / Math.max(1, maxBudget - minBudget)) * 100
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    triggerHaptic('success');

    const fullLocation = `${streetAddress}, Landmark: ${landmark}, ${neighborhood}, Port Harcourt (${postalCode})`;
    const compositeNotes = `[Complexity: ${activeTier.label} (${activeTier.durationLabel})]${
      notes.trim() ? ` — Customer notes: ${notes.trim()}` : ''
    }`;

    // If 1-hour push reminder is active, schedule local browser push & in-app reminder
    if (enableOneHourReminder) {
      scheduleAppointmentOneHourReminder({
        providerName: provider.businessName,
        providerAvatar: provider.user?.avatarUrl,
        serviceName: service.name,
        scheduledDate: date,
        scheduledTime: time,
        location: fullLocation,
        enabled: true,
      });
    }

    const bookingPayload = {
      providerId: provider.id,
      serviceId: service.id,
      scheduledAt: `${date} at ${time}`,
      scheduledDate: date,
      scheduledTime: time,
      scheduledTimestamp: targetAppointmentTimestamp,
      oneHourReminderEnabled: enableOneHourReminder,
      reminderTimestamp,
      location: fullLocation,
      subtotal: effectiveBudget,
      platformFee,
      total,
      notes: compositeNotes,
      complexityLevel: complexity,
      categoryScope: pricingProfile.categoryName,
    };

    onBookingConfirmed(bookingPayload);
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div
        className="w-full max-w-xl bg-[#FAF9F5] dark:bg-[#0F1420] text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-stone-300/80 dark:border-slate-800 overflow-hidden max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Matured Sovereign Pine Header */}
        <div className="bg-[#0F261F] text-white p-5 sm:p-6 relative border-b border-[#1E4236] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full text-stone-300 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#E5B869] flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#E5B869]" />
              <span>Escrow-Protected Booking</span>
            </span>
            <span className="text-stone-400">·</span>
            <span className="text-[11px] text-stone-300 font-medium">
              {pricingProfile.categoryName}
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#FAF9F5]">
            {service.name}
          </h2>
          <div className="flex items-center gap-2 mt-1 text-xs text-stone-300">
            <span>Provider:</span>
            <strong className="text-white font-semibold">{provider.businessName}</strong>
            {provider.verificationStatus === 'verified' && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#A3E635] font-semibold">
                ✓ Verified Provider
              </span>
            )}
          </div>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
          {/* SECTION 1: INTERACTIVE COMPLEXITY SELECTION */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-[#16382D] dark:text-emerald-400" />
                <span>Job Complexity & Scope</span>
              </label>
              <span className="text-[11px] text-[#C87D3B] dark:text-[#E5B869] font-semibold">
                Sets dynamic budget bounds
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {pricingProfile.tiers.map((tier) => {
                const isSelected = complexity === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => handleComplexityChange(tier.id)}
                    className={`p-3 rounded-2xl text-left border transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-[#16382D] text-white border-[#0F261F] shadow-sm'
                        : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-stone-200/90 dark:border-slate-800 hover:border-stone-400 dark:hover:border-slate-700 hover:bg-stone-50 dark:hover:bg-slate-850'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md ${
                            isSelected
                              ? 'bg-white/20 text-[#E5B869]'
                              : 'bg-stone-100 dark:bg-slate-800 text-stone-600 dark:text-slate-300'
                          }`}
                        >
                          {tier.badge}
                        </span>
                        <span
                          className={`text-[10px] font-mono tabular-nums ${
                            isSelected ? 'text-stone-300' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {tier.durationLabel}
                        </span>
                      </div>
                      <h4
                        className={`text-xs font-bold leading-tight ${
                          isSelected ? 'text-white' : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {tier.label}
                      </h4>
                    </div>
                    <p
                      className={`text-[10px] mt-2 line-clamp-2 leading-relaxed ${
                        isSelected ? 'text-stone-200' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {tier.scopeSummary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* SECTION 2: INTERACTIVE BUDGET RANGE SLIDER */}
          <div className="bg-white rounded-2xl border border-stone-300/80 p-4 sm:p-5 shadow-2xs space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Sliders className="w-3.5 h-3.5 text-[#16382D]" />
                  <span>Target Labor & Service Budget</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Slide to select your scope budget within standard Port Harcourt rates
                </p>
              </div>

              {/* Highlighted Selected Amount */}
              <div className="text-right shrink-0">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold block">
                  Selected Allowance
                </span>
                <span className="text-lg sm:text-xl font-extrabold text-[#16382D] font-mono tabular-nums">
                  {formatNaira(effectiveBudget)}
                </span>
              </div>
            </div>

            {/* Slider Control */}
            <div className="space-y-2 pt-1">
              <div className="relative flex items-center">
                <input
                  type="range"
                  min={minBudget}
                  max={maxBudget}
                  step={step}
                  value={effectiveBudget}
                  onChange={(e) => setBudgetAmount(Number(e.target.value))}
                  className="w-full h-2.5 bg-stone-200 rounded-lg appearance-none cursor-pointer focus:outline-hidden"
                  style={{
                    background: `linear-gradient(to right, #16382D 0%, #16382D ${sliderPercentage}%, #E2E8F0 ${sliderPercentage}%, #E2E8F0 100%)`,
                  }}
                  aria-label="Target Service Budget Range"
                />
              </div>

              {/* Slider Bounds & Dynamic Markers */}
              <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-500">
                <div className="text-left">
                  <span className="text-[10px] text-slate-400 block font-sans">Min Base</span>
                  <span className="font-semibold text-slate-700">{formatNaira(minBudget)}</span>
                </div>
                <div className="text-center">
                  <span className="text-[10px] text-[#C87D3B] block font-sans font-semibold">
                    Recommended
                  </span>
                  <span className="font-semibold text-[#C87D3B]">
                    {formatNaira(recommendedMidpoint)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block font-sans">Max Cap</span>
                  <span className="font-semibold text-slate-700">{formatNaira(maxBudget)}</span>
                </div>
              </div>
            </div>

            {/* Quick Snap Preset Chips */}
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[11px] text-slate-400 font-medium">Quick Presets:</span>
              <button
                type="button"
                onClick={() => setBudgetAmount(minBudget)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
                  effectiveBudget === minBudget
                    ? 'bg-[#16382D] text-white'
                    : 'bg-stone-100 text-slate-700 hover:bg-stone-200'
                }`}
              >
                Minimum ({formatNaira(minBudget)})
              </button>
              <button
                type="button"
                onClick={() => setBudgetAmount(recommendedMidpoint)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
                  effectiveBudget === recommendedMidpoint
                    ? 'bg-[#16382D] text-white'
                    : 'bg-stone-100 text-slate-700 hover:bg-stone-200'
                }`}
              >
                Midpoint ({formatNaira(recommendedMidpoint)})
              </button>
              <button
                type="button"
                onClick={() => setBudgetAmount(maxBudget)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
                  effectiveBudget === maxBudget
                    ? 'bg-[#16382D] text-white'
                    : 'bg-stone-100 text-slate-700 hover:bg-stone-200'
                }`}
              >
                Full Scope ({formatNaira(maxBudget)})
              </button>
            </div>

            {/* Transparent Price Expectations Callout */}
            <div className="p-3.5 rounded-2xl bg-stone-100/80 border border-stone-200 text-xs text-slate-700 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#16382D] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#C87D3B]" />
                  <span>Transparent Price Expectation</span>
                </span>
                <span className="text-[11px] font-medium text-slate-500 font-mono">
                  ⏱️ {activeTier.durationLabel}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                <strong className="text-slate-800">Scope Covered: </strong>
                {activeTier.scopeSummary}
              </p>
              <div className="pt-1.5 border-t border-stone-200/60 flex items-start gap-1.5 text-[11px] text-slate-500">
                <Info className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                <p>
                  <strong className="text-slate-700">Parts Policy: </strong>
                  {pricingProfile.materialsNote}
                </p>
              </div>
              <p className="text-[10px] text-emerald-800 font-medium">
                ✓ {pricingProfile.marketTariffNote}
              </p>
            </div>
          </div>

          {/* SECTION 3: DATE & TIME SELECTION */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#16382D]" />
                <span>Preferred Date</span>
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-[#16382D] focus:outline-hidden"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#16382D]" />
                <span>Preferred Time</span>
              </label>
              <select
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-[#16382D] focus:outline-hidden"
              >
                <option value="08:00 AM">08:00 AM - 10:00 AM (Early)</option>
                <option value="10:00 AM">10:00 AM - 12:00 PM (Morning)</option>
                <option value="01:00 PM">01:00 PM - 03:00 PM (Afternoon)</option>
                <option value="03:00 PM">03:00 PM - 05:00 PM (Late Afternoon)</option>
                <option value="05:00 PM">05:00 PM - 07:00 PM (Evening)</option>
              </select>
            </div>
          </div>

          {/* SECTION 3B: LOCAL PUSH NOTIFICATION & 1-HOUR APPOINTMENT ALERT */}
          <div className="bg-emerald-50/70 dark:bg-[#121E1A] border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl p-4 sm:p-4.5 space-y-3.5 shadow-2xs">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#16382D] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                  <BellRing className="w-4 h-4 text-[#E5B869]" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <span>1-Hour Appointment Alert & Push Notification</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-md font-mono font-bold bg-emerald-200/60 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-300">
                      -60 Mins
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                    Receive a prompt local push alert and gentle chime on your device 1 hour before {provider.businessName} arrives.
                  </p>
                </div>
              </div>

              {/* Toggle Switch */}
              <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
                <input
                  type="checkbox"
                  checked={enableOneHourReminder}
                  onChange={(e) => {
                    triggerHaptic('light');
                    setEnableOneHourReminder(e.target.checked);
                  }}
                  className="sr-only peer"
                  aria-label="Toggle 1-hour appointment push reminder"
                />
                <div className="w-11 h-6 bg-stone-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#16382D]"></div>
              </label>
            </div>

            {enableOneHourReminder && (
              <div className="space-y-3 pt-1 border-t border-emerald-200/60 dark:border-emerald-900/50">
                {/* Dynamic Calculated Reminder Time Display */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 bg-white/80 dark:bg-slate-900/80 rounded-xl border border-emerald-100 dark:border-emerald-950 text-xs">
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-[#16382D] dark:text-emerald-400 shrink-0" />
                    <span className="text-slate-600 dark:text-slate-300">
                      Reminder fires at:
                    </span>
                    <strong className="font-mono text-[#16382D] dark:text-emerald-300 font-bold">
                      {formattedReminderPreview}
                    </strong>
                  </div>

                  <span className="text-[11px] text-stone-500 dark:text-stone-400 font-mono">
                    Target: {time}
                  </span>
                </div>

                {/* Browser Notification Permission Status & Action */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs">
                    {permissionStatus === 'granted' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>System Push & Audio Chime Active</span>
                      </span>
                    )}

                    {permissionStatus === 'default' && (
                      <button
                        type="button"
                        onClick={handleRequestPushPermission}
                        className="px-3 py-1.5 rounded-xl bg-[#16382D] hover:bg-[#0F261F] text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors ios-press"
                      >
                        <Bell className="w-3.5 h-3.5 text-[#E5B869]" />
                        <span>Enable System Push Notifications</span>
                      </button>
                    )}

                    {permissionStatus === 'denied' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                        <span>Push blocked in browser; In-app chime & banner active</span>
                      </span>
                    )}

                    {permissionStatus === 'unsupported' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        <Smartphone className="w-3.5 h-3.5 text-slate-500" />
                        <span>In-app visual banner & chime active</span>
                      </span>
                    )}
                  </div>

                  {/* Immediate Test Simulation Button */}
                  <button
                    type="button"
                    onClick={handleTestSimulation}
                    className="min-h-[34px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-stone-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-stone-200 dark:border-slate-700 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-2xs ios-press shrink-0"
                    title="Test immediate 1-hour push notification alert preview"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#16382D] dark:text-emerald-400" />
                    <span>{testSimulated ? '✓ Alert Dispatched!' : 'Test 1-Hour Alert Now'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#16382D]" />
                <span>Port Harcourt Neighborhood</span>
              </label>
              <select
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-[#16382D] focus:outline-hidden"
              >
                {PORT_HARCOURT_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Street Address / House #
                </label>
                <input
                  type="text"
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder="e.g. 14 Peter Odili Rd"
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs focus:ring-2 focus:ring-[#16382D] focus:outline-hidden"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nearest Landmark
                </label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. Opposite Market Square"
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs focus:ring-2 focus:ring-[#16382D] focus:outline-hidden"
                  required
                />
              </div>
            </div>
          </div>

          {/* SECTION 5: SPECIAL INSTRUCTIONS */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Job Instructions / Special Note (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="e.g. Please bring extra 2.5mm copper cable, test multimeter, and safety ladder..."
              className="w-full p-2.5 bg-white border border-stone-300 rounded-xl text-xs focus:ring-2 focus:ring-[#16382D] focus:outline-hidden"
            />
          </div>

          {/* SECTION 6: TRANSPARENT ESCROW BREAKDOWN */}
          <div className="p-4 bg-[#0F261F] text-white rounded-2xl border border-[#1E4236] space-y-2.5 text-xs shadow-sm">
            <div className="flex justify-between text-stone-300">
              <span>Agreed Service Work Allowance:</span>
              <span className="font-semibold text-white font-mono tabular-nums">
                {formatNaira(effectiveBudget)}
              </span>
            </div>
            <div className="flex justify-between text-stone-300">
              <span className="flex items-center gap-1">
                <span>NAIRAHELP Escrow & Dispute Protection (5%):</span>
                <span
                  title="Funds held safely in escrow; released only after you approve completion"
                  className="cursor-help"
                >
                  <Info className="w-3.5 h-3.5 text-[#E5B869]" />
                </span>
              </span>
              <span className="font-semibold text-white font-mono tabular-nums">
                {formatNaira(platformFee)}
              </span>
            </div>
            <div className="border-t border-white/10 pt-2 flex justify-between items-center text-sm font-extrabold text-white">
              <span>Total Payable to Escrow:</span>
              <span className="text-[#E5B869] text-base font-mono tabular-nums">
                {formatNaira(total)}
              </span>
            </div>
            <div className="pt-1 flex items-start gap-1.5 text-[11px] text-stone-300">
              <ShieldCheck className="w-3.5 h-3.5 text-[#A3E635] shrink-0 mt-0.5" />
              <p>
                🔒 <strong className="text-white">100% Escrow Protected:</strong> Funds are locked
                in NAIRAHELP Escrow and will NOT be released to {provider.businessName} until you
                inspect the finished job and tap "Confirm Completion".
              </p>
            </div>
          </div>

          {/* CTAs */}
          <div className="flex gap-2 pt-1 pb-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 border border-stone-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-2xl text-xs font-semibold hover:bg-stone-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-2 py-3 bg-[#16382D] hover:bg-[#0F261F] text-white rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm ios-press"
            >
              <span>Continue to Escrow Deposit</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#E5B869]" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
