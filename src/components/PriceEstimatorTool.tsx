import React, { useState, useMemo } from 'react';
import {
  Calculator,
  Clock,
  Wrench,
  ShieldCheck,
  Check,
  Sparkles,
  ArrowRight,
  Info,
  Copy,
  Zap,
  Flame,
  Layers,
  ChevronDown,
  X,
  Share2,
} from 'lucide-react';
import { formatNaira } from '../lib/currency.ts';
import { triggerHaptic } from '../lib/deviceDetection.ts';
import { Category, ProviderProfile } from '../types/index.ts';

export interface EstimateResult {
  categorySlug: string;
  categoryName: string;
  durationHours: number;
  complexity: 'minor' | 'standard' | 'complex';
  isEmergency: boolean;
  includeMaterials: boolean;
  minLabor: number;
  maxLabor: number;
  materialsEst: number;
  escrowFee: number;
  minTotal: number;
  maxTotal: number;
}

interface PriceEstimatorToolProps {
  categories?: Category[];
  providers?: ProviderProfile[];
  onBookWithEstimate?: (estimate: EstimateResult) => void;
  onBrowseProviders?: (categorySlug: string) => void;
  onClose?: () => void;
  isModal?: boolean;
}

interface ServicePricingConfig {
  slug: string;
  name: string;
  baseHourly: number;
  minCallout: number;
  typicalMaterials: number;
  iconName: string;
  description: string;
}

const SERVICE_CONFIGS: ServicePricingConfig[] = [
  {
    slug: 'electrical',
    name: 'Electrical & Power Systems',
    baseHourly: 5500,
    minCallout: 9000,
    typicalMaterials: 4500,
    iconName: 'Zap',
    description: 'Sockets, lighting, distribution boards, conduit wiring & fault tracing',
  },
  {
    slug: 'plumbing',
    name: 'Plumbing & Water Flow',
    baseHourly: 5000,
    minCallout: 8500,
    typicalMaterials: 5000,
    iconName: 'Wrench',
    description: 'Pumping machines, water heaters, burst pipes, taps & sewer traps',
  },
  {
    slug: 'ac-refrigeration',
    name: 'AC & Cold Room Repair',
    baseHourly: 7000,
    minCallout: 12000,
    typicalMaterials: 8500,
    iconName: 'Flame',
    description: 'Gas refill, capacitor swap, compressor troubleshooting & deep cleaning',
  },
  {
    slug: 'generator-repair',
    name: 'Generator Diagnostics & Overhaul',
    baseHourly: 6500,
    minCallout: 10000,
    typicalMaterials: 7000,
    iconName: 'Wrench',
    description: 'Mikano diesel sets, petrol generators, carburettor service & AVR fix',
  },
  {
    slug: 'solar-inverter',
    name: 'Solar & Inverter Systems',
    baseHourly: 8000,
    minCallout: 15000,
    typicalMaterials: 9500,
    iconName: 'Zap',
    description: 'Battery bank maintenance, solar panel racking, inverter bypass',
  },
  {
    slug: 'carpentry',
    name: 'Carpentry & Furniture Works',
    baseHourly: 5000,
    minCallout: 8000,
    typicalMaterials: 6000,
    iconName: 'Layers',
    description: 'Cabinetry, door hinges, roof trusses, furniture restoration & locks',
  },
  {
    slug: 'painting',
    name: 'Painting & Wall Screeding',
    baseHourly: 4500,
    minCallout: 8000,
    typicalMaterials: 10000,
    iconName: 'Layers',
    description: 'Interior/exterior coats, damp proofing, POP ceiling touch-ups',
  },
  {
    slug: 'cleaning',
    name: 'Deep Cleaning & Sanitation',
    baseHourly: 3500,
    minCallout: 7000,
    typicalMaterials: 4000,
    iconName: 'Sparkles',
    description: 'Post-construction wash, fumigation, upholstery & water tank scrubbing',
  },
  {
    slug: 'general-handyman',
    name: 'General Handyman / Repairs',
    baseHourly: 4200,
    minCallout: 7500,
    typicalMaterials: 3500,
    iconName: 'Wrench',
    description: 'Curtain brackets, wall drilling, TV mounting, general home fixes',
  },
];

export const PriceEstimatorTool: React.FC<PriceEstimatorToolProps> = ({
  onBookWithEstimate,
  onBrowseProviders,
  onClose,
  isModal = false,
}) => {
  const [selectedSlug, setSelectedSlug] = useState<string>('electrical');
  const [durationHours, setDurationHours] = useState<number>(2);
  const [complexity, setComplexity] = useState<'minor' | 'standard' | 'complex'>('standard');
  const [includeMaterials, setIncludeMaterials] = useState<boolean>(true);
  const [isEmergency, setIsEmergency] = useState<boolean>(false);
  const [copiedToast, setCopiedToast] = useState<boolean>(false);

  const selectedConfig = useMemo(() => {
    return (
      SERVICE_CONFIGS.find((c) => c.slug === selectedSlug) ||
      SERVICE_CONFIGS[0]
    );
  }, [selectedSlug]);

  // Pricing formula calibrated for Port Harcourt artisan labor market
  const estimate = useMemo<EstimateResult>(() => {
    const complexityMultipliers = {
      minor: { min: 0.9, max: 1.15, label: 'Minor / Routine' },
      standard: { min: 1.25, max: 1.6, label: 'Standard Troubleshooting' },
      complex: { min: 1.85, max: 2.4, label: 'Complex / Overhaul' },
    };

    const mult = complexityMultipliers[complexity];
    const emergencyFactor = isEmergency ? 1.25 : 1.0;

    // Base labor calculate: (hourly * duration) constrained by minimum callout
    const rawMinLabor = Math.max(
      selectedConfig.minCallout,
      selectedConfig.baseHourly * durationHours * mult.min * emergencyFactor
    );
    const rawMaxLabor = Math.max(
      selectedConfig.minCallout * 1.3,
      selectedConfig.baseHourly * durationHours * mult.max * emergencyFactor
    );

    // Round to nearest 500 Naira
    const minLabor = Math.round(rawMinLabor / 500) * 500;
    const maxLabor = Math.round(rawMaxLabor / 500) * 500;

    let materialsEst = 0;
    if (includeMaterials) {
      const matMult = complexity === 'minor' ? 0.6 : complexity === 'standard' ? 1.0 : 1.8;
      materialsEst = Math.round((selectedConfig.typicalMaterials * matMult) / 500) * 500;
    }

    const minSubtotal = minLabor + materialsEst;
    const maxSubtotal = maxLabor + materialsEst;

    // 5% Escrow platform fee
    const escrowFee = Math.round((((minSubtotal + maxSubtotal) / 2) * 0.05) / 50) * 50;

    return {
      categorySlug: selectedConfig.slug,
      categoryName: selectedConfig.name,
      durationHours,
      complexity,
      isEmergency,
      includeMaterials,
      minLabor,
      maxLabor,
      materialsEst,
      escrowFee,
      minTotal: minSubtotal + escrowFee,
      maxTotal: maxSubtotal + escrowFee,
    };
  }, [selectedConfig, durationHours, complexity, includeMaterials, isEmergency]);

  const handleCopyEstimate = () => {
    triggerHaptic('light');
    const summary = `NairaHelp Verified Price Estimate:
Service: ${estimate.categoryName}
Estimated Time: ${estimate.durationHours} hr(s)
Complexity: ${estimate.complexity.toUpperCase()}
Labor Range: ${formatNaira(estimate.minLabor)} – ${formatNaira(estimate.maxLabor)}
Materials & Buffer: ${estimate.includeMaterials ? formatNaira(estimate.materialsEst) : 'Excluded'}
5% Escrow Protection: ${formatNaira(estimate.escrowFee)}
---------------------------
Total Budget Range: ${formatNaira(estimate.minTotal)} – ${formatNaira(estimate.maxTotal)}
Guaranteed Port Harcourt Artisan Benchmark.`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(summary);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2400);
    }
  };

  const handleDurationClick = (h: number) => {
    triggerHaptic('light');
    setDurationHours(h);
  };

  const handleComplexityClick = (c: 'minor' | 'standard' | 'complex') => {
    triggerHaptic('light');
    setComplexity(c);
  };

  return (
    <div className={`bg-white dark:bg-[#0F1420] text-slate-900 dark:text-slate-100 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xl overflow-hidden ${isModal ? 'max-w-2xl w-full mx-auto' : ''}`}>
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-[#0F261F] to-emerald-900 text-white p-5 sm:p-6 relative">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-[#E5B869] text-[11px] font-bold tracking-wide uppercase">
              <Calculator className="w-3.5 h-3.5" />
              <span>Real-Time Artisan Rate Benchmark</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Port Harcourt Service Price Estimator
            </h3>
            <p className="text-xs sm:text-sm text-stone-300">
              Calculate fair market pricing before booking. Prevents artisan overcharging with built-in 5% Escrow protection.
            </p>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-full text-stone-300 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
              title="Close estimator"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-6">
        {/* 1. Service Category Selection */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>1. Select Service Category</span>
            <span className="text-[11px] font-normal text-emerald-700 dark:text-emerald-400 font-mono">
              Base ~{formatNaira(selectedConfig.baseHourly)}/hr
            </span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {SERVICE_CONFIGS.map((cfg) => {
              const active = selectedSlug === cfg.slug;
              return (
                <button
                  key={cfg.slug}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setSelectedSlug(cfg.slug);
                  }}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[70px] ${
                    active
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-600 dark:border-emerald-500 ring-2 ring-emerald-500/20 text-emerald-950 dark:text-emerald-200'
                      : 'bg-slate-50/70 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <span className="text-xs font-bold line-clamp-1">{cfg.name}</span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                    Callout min: {formatNaira(cfg.minCallout)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Duration (Hours) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>2. Estimated Job Duration</span>
            </label>
            <span className="text-sm font-extrabold font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-lg border border-emerald-200 dark:border-emerald-800">
              {durationHours} {durationHours === 1 ? 'Hour' : durationHours >= 8 ? 'Full Day (8h+)' : 'Hours'}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {[1, 2, 3, 4, 6, 8].map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => handleDurationClick(h)}
                className={`flex-1 min-w-[50px] py-2 px-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer text-center ${
                  durationHours === h
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                    : 'bg-white dark:bg-[#151B2B] text-slate-700 dark:text-slate-300 border-slate-200/90 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {h === 8 ? '8h+' : `${h}h`}
              </button>
            ))}
          </div>

          <input
            type="range"
            min={1}
            max={8}
            step={1}
            value={durationHours}
            onChange={(e) => {
              triggerHaptic('light');
              setDurationHours(Number(e.target.value));
            }}
            className="w-full accent-emerald-600 cursor-pointer h-2 bg-slate-200 dark:bg-slate-800 rounded-lg"
          />
        </div>

        {/* 3. Job Complexity Level */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>3. Technical Complexity</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => handleComplexityClick('minor')}
              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                complexity === 'minor'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-600 dark:border-emerald-500 ring-2 ring-emerald-500/20 text-emerald-950 dark:text-emerald-100'
                  : 'bg-white dark:bg-[#151B2B] border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold">Minor / Routine</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500">1.0x</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                Single fixture, routine servicing, quick inspection or minor filter swap.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleComplexityClick('standard')}
              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                complexity === 'standard'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-600 dark:border-emerald-500 ring-2 ring-emerald-500/20 text-emerald-950 dark:text-emerald-100'
                  : 'bg-white dark:bg-[#151B2B] border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold">Standard Fix</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 font-bold">Recommended</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                Troubleshooting, rewiring, component replacement or medium pipe repair.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleComplexityClick('complex')}
              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                complexity === 'complex'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-600 dark:border-emerald-500 ring-2 ring-emerald-500/20 text-emerald-950 dark:text-emerald-100'
                  : 'bg-white dark:bg-[#151B2B] border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold">Heavy Overhaul</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 font-bold">2.1x</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                Major engine rebuild, full distribution box, structural or whole-building overhaul.
              </p>
            </button>
          </div>
        </div>

        {/* 4. Add-ons & Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-[#151B2B] border border-slate-200/80 dark:border-slate-800 cursor-pointer select-none">
            <div className="space-y-0.5 pr-2">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                Include Materials Buffer
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block leading-tight">
                Consumables, sealants, basic fittings (~{formatNaira(estimate.materialsEst)})
              </span>
            </div>
            <input
              type="checkbox"
              checked={includeMaterials}
              onChange={(e) => {
                triggerHaptic('light');
                setIncludeMaterials(e.target.checked);
              }}
              className="w-4 h-4 rounded-md accent-emerald-700 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-[#151B2B] border border-slate-200/80 dark:border-slate-800 cursor-pointer select-none">
            <div className="space-y-0.5 pr-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Emergency / Same-Hour Call
                </span>
                <span className="text-[9px] font-bold px-1 py-0.2 bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 rounded">+25%</span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block leading-tight">
                Priority dispatch within 45 mins in Port Harcourt
              </span>
            </div>
            <input
              type="checkbox"
              checked={isEmergency}
              onChange={(e) => {
                triggerHaptic('light');
                setIsEmergency(e.target.checked);
              }}
              className="w-4 h-4 rounded-md accent-rose-600 cursor-pointer"
            />
          </label>
        </div>

        {/* ESTIMATION SUMMARY CARD */}
        <div className="bg-[#0F261F] text-white rounded-3xl p-5 sm:p-6 border border-[#1E4236] shadow-lg space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1E4236]">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#E5B869] block">
                Estimated Total Budget Range
              </span>
              <div className="text-3xl sm:text-4xl font-extrabold font-mono tracking-tight text-[#FAF9F5] mt-0.5">
                {formatNaira(estimate.minTotal)} – {formatNaira(estimate.maxTotal)}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyEstimate}
              className="self-start sm:self-auto min-h-[36px] px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-stone-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              {copiedToast ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 font-bold">Copied to Clipboard!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Estimate Breakdown</span>
                </>
              )}
            </button>
          </div>

          {/* Breakdown Items */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1">
              <span className="text-stone-400 block text-[10px] uppercase font-bold">Verified Artisan Labor</span>
              <span className="font-mono font-bold text-white text-sm">
                {formatNaira(estimate.minLabor)} – {formatNaira(estimate.maxLabor)}
              </span>
              <span className="text-[10px] text-stone-400 block">{estimate.durationHours}h × {complexity} rate</span>
            </div>

            <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1">
              <span className="text-stone-400 block text-[10px] uppercase font-bold">Materials & Parts Buffer</span>
              <span className="font-mono font-bold text-white text-sm">
                {estimate.includeMaterials ? formatNaira(estimate.materialsEst) : 'Excluded (By Customer)'}
              </span>
              <span className="text-[10px] text-stone-400 block">
                {estimate.includeMaterials ? 'Estimated standard parts' : 'Provide your own parts'}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1">
              <div className="flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-[#E5B869]" />
                <span className="text-stone-400 block text-[10px] uppercase font-bold">5% Escrow Protection</span>
              </div>
              <span className="font-mono font-bold text-[#FAF9F5] text-sm">
                {formatNaira(estimate.escrowFee)}
              </span>
              <span className="text-[10px] text-stone-400 block">Held safely until verified done</span>
            </div>
          </div>

          <div className="pt-1 flex items-start gap-2 text-[11px] text-stone-300 bg-white/5 p-3 rounded-xl">
            <Info className="w-4 h-4 text-[#E5B869] shrink-0 mt-0.5" />
            <span>
              <strong>Price Cap Commitment:</strong> NairaHelp verified artisans agree not to exceed the high estimate without prior in-app written customer re-authorization.
            </span>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-2">
            {onBookWithEstimate && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('success');
                  onBookWithEstimate(estimate);
                }}
                className="flex-1 min-h-[46px] px-5 py-2.5 bg-[#C87D3B] hover:bg-[#B56D2E] text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-md ios-press"
              >
                <span>Book Service with this Estimate</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {onBrowseProviders && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onBrowseProviders(selectedSlug);
                  if (onClose) onClose();
                }}
                className="min-h-[46px] px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <span>View {selectedConfig.name.split(' ')[0]} Pros</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
