import React, { useState, useMemo, useEffect } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Area,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Target,
  Sparkles,
  Sliders,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Wrench,
  ChevronRight,
  Zap,
} from 'lucide-react';
import { formatNaira } from '../lib/currency.ts';
import { triggerHaptic } from '../lib/deviceDetection.ts';
import { getConfirmedBookingsFromStorage, ConfirmedUpcomingBooking } from '../lib/upcomingBookings.ts';

export interface MonthlySpendingData {
  monthKey: string; // "2026-05"
  monthLabel: string; // "May"
  fullLabel: string; // "May 2026"
  actualSpent: number; // in Naira
  budgetGoal: number; // in Naira
  isCurrentMonth?: boolean;
  isProjected?: boolean;
  servicesBreakdown: {
    serviceName: string;
    category: string;
    cost: number;
    provider: string;
    date: string;
  }[];
}

interface ServiceSpendingGraphProps {
  currentMonthlyBudget?: number;
  onBudgetUpdated?: (newBudget: number) => void;
  className?: string;
}

const BUDGET_STORAGE_KEY = 'nairahelp_services_monthly_budget_goal';

// Baseline realistic Port Harcourt local services spending history
const BASE_MONTHLY_HISTORY: MonthlySpendingData[] = [
  {
    monthKey: '2026-05',
    monthLabel: 'May',
    fullLabel: 'May 2026',
    budgetGoal: 50000,
    actualSpent: 32500,
    servicesBreakdown: [
      {
        serviceName: 'Lister Generator Routine Servicing & Oil Flush',
        category: 'Generator Overhaul',
        cost: 18000,
        provider: 'Engr. Kenneth Amadi',
        date: 'May 12, 2026',
      },
      {
        serviceName: 'Kitchen Sink Waste Pipe & Bibcock Seal',
        category: 'Plumbing',
        cost: 14500,
        provider: 'Bright Uche',
        date: 'May 24, 2026',
      },
    ],
  },
  {
    monthKey: '2026-06',
    monthLabel: 'Jun',
    fullLabel: 'Jun 2026',
    budgetGoal: 50000,
    actualSpent: 47000,
    servicesBreakdown: [
      {
        serviceName: 'Split AC Chemical Wash & Gas Top-up (R410A)',
        category: 'AC & Cooling',
        cost: 32000,
        provider: 'Tamuno Briggs',
        date: 'Jun 08, 2026',
      },
      {
        serviceName: 'Distribution Board Circuit Breaker Swap',
        category: 'Electrical',
        cost: 15000,
        provider: 'Engr. Emeka Okafor',
        date: 'Jun 19, 2026',
      },
    ],
  },
  {
    monthKey: '2026-07',
    monthLabel: 'Jul',
    fullLabel: 'Jul 2026',
    budgetGoal: 50000,
    actualSpent: 58500, // Slightly over budget due to borehole emergency
    servicesBreakdown: [
      {
        serviceName: 'Submersible Borehole Pump Control Box Rewiring',
        category: 'Plumbing & Borehole',
        cost: 45000,
        provider: 'Precious Hart',
        date: 'Jul 04, 2026',
      },
      {
        serviceName: 'Security Floodlight Sensor Calibration',
        category: 'Electrical',
        cost: 13500,
        provider: 'Engr. Emeka Okafor',
        date: 'Jul 22, 2026',
      },
    ],
  },
  {
    monthKey: '2026-08',
    monthLabel: 'Aug',
    fullLabel: 'Aug 2026',
    budgetGoal: 55000,
    actualSpent: 36000,
    servicesBreakdown: [
      {
        serviceName: 'Whole-Apartment Fumigation & Termite Barrier',
        category: 'Cleaning & Pest',
        cost: 24000,
        provider: 'CleanCare Niger Delta',
        date: 'Aug 14, 2026',
      },
      {
        serviceName: 'Solid Hardwood Door Alignment & Mortise Lock',
        category: 'Carpentry',
        cost: 12000,
        provider: 'Sunday Woodworks',
        date: 'Aug 27, 2026',
      },
    ],
  },
  {
    monthKey: '2026-09',
    monthLabel: 'Sep',
    fullLabel: 'Sep 2026',
    budgetGoal: 55000,
    actualSpent: 42000,
    servicesBreakdown: [
      {
        serviceName: 'Tubular Inverter Battery Desulfation & Terminal Clean',
        category: 'Electrical & Solar',
        cost: 28000,
        provider: 'Engr. Emeka Okafor',
        date: 'Sep 09, 2026',
      },
      {
        serviceName: 'Pressure Relief Valve & Dual Water Mixer Swap',
        category: 'Plumbing',
        cost: 14000,
        provider: 'Bright Uche',
        date: 'Sep 23, 2026',
      },
    ],
  },
  {
    monthKey: '2026-10',
    monthLabel: 'Oct (Now)',
    fullLabel: 'October 2026 (Current)',
    isCurrentMonth: true,
    budgetGoal: 55000,
    actualSpent: 29400,
    servicesBreakdown: [
      {
        serviceName: 'Solar Inverter Diagnostic & Battery Equalization',
        category: 'Electrical & Solar',
        cost: 29400,
        provider: 'Engr. Emeka Okafor',
        date: 'Oct 06, 2026',
      },
    ],
  },
  {
    monthKey: '2026-11',
    monthLabel: 'Nov (Est)',
    fullLabel: 'November 2026 (Projected)',
    isProjected: true,
    budgetGoal: 55000,
    actualSpent: 18000,
    servicesBreakdown: [
      {
        serviceName: 'Preventive Dry-Season Generator Oil & Filter Service',
        category: 'Generator Overhaul',
        cost: 18000,
        provider: 'Engr. Kenneth Amadi',
        date: 'Nov 15, 2026',
      },
    ],
  },
];

export const ServiceSpendingGraph: React.FC<ServiceSpendingGraphProps> = ({
  currentMonthlyBudget,
  onBudgetUpdated,
  className = '',
}) => {
  // User's adjustable monthly budget goal for local services
  const [budgetGoal, setBudgetGoal] = useState<number>(() => {
    if (currentMonthlyBudget && currentMonthlyBudget > 0) return currentMonthlyBudget;
    try {
      const saved = localStorage.getItem(BUDGET_STORAGE_KEY);
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed > 0) return parsed;
      }
    } catch {}
    return 55000;
  });

  const [timeframe, setTimeframe] = useState<'6m' | 'all'>('6m');
  const [showGoalEditor, setShowGoalEditor] = useState<boolean>(false);
  const [customGoalInput, setCustomGoalInput] = useState<string>(String(budgetGoal));
  const [selectedMonth, setSelectedMonth] = useState<MonthlySpendingData | null>(null);

  // Sync external prop if changed
  useEffect(() => {
    if (currentMonthlyBudget && currentMonthlyBudget !== budgetGoal) {
      setBudgetGoal(currentMonthlyBudget);
      setCustomGoalInput(String(currentMonthlyBudget));
    }
  }, [currentMonthlyBudget]);

  const handleUpdateGoal = (newGoal: number) => {
    triggerHaptic('medium');
    setBudgetGoal(newGoal);
    setCustomGoalInput(String(newGoal));
    try {
      localStorage.setItem(BUDGET_STORAGE_KEY, String(newGoal));
    } catch {}
    if (onBudgetUpdated) onBudgetUpdated(newGoal);
  };

  // Compile monthly data including dynamically saved confirmed bookings from localStorage
  const chartData = useMemo(() => {
    const confirmedBookings: ConfirmedUpcomingBooking[] = getConfirmedBookingsFromStorage();

    // Deep copy base history
    const clonedHistory: MonthlySpendingData[] = BASE_MONTHLY_HISTORY.map((item) => ({
      ...item,
      budgetGoal: budgetGoal, // apply current budget goal to benchmark
      servicesBreakdown: [...item.servicesBreakdown],
    }));

    // Find current month item (October 2026)
    const currentMonthItem = clonedHistory.find((item) => item.isCurrentMonth);

    if (currentMonthItem && confirmedBookings.length > 0) {
      // Calculate extra bookings made in October that aren't already listed in base breakdown
      confirmedBookings.forEach((b) => {
        const isDefaultMock = b.id === 101;
        if (!isDefaultMock) {
          const cost = b.totalAmount || b.subtotal || 15000;
          currentMonthItem.actualSpent += cost;
          currentMonthItem.servicesBreakdown.push({
            serviceName: b.serviceName,
            category: b.categoryName || 'Home Repair',
            cost,
            provider: b.providerName,
            date: b.scheduledDate || 'October 2026',
          });
        }
      });
    }

    if (timeframe === '6m') {
      // Return last 6 items (May through Oct)
      return clonedHistory.filter((item) => !item.isProjected);
    }
    return clonedHistory;
  }, [budgetGoal, timeframe]);

  // Aggregate stats across rendered period
  const stats = useMemo(() => {
    const historicalOnly = chartData.filter((d) => !d.isProjected);
    const totalSpent = historicalOnly.reduce((acc, d) => acc + d.actualSpent, 0);
    const avgMonthly = Math.round(totalSpent / Math.max(1, historicalOnly.length));
    const currentMonth = chartData.find((d) => d.isCurrentMonth) || chartData[chartData.length - 1];
    const currentSpent = currentMonth ? currentMonth.actualSpent : 0;
    const currentVariance = budgetGoal - currentSpent;
    const isUnderBudget = currentVariance >= 0;
    const variancePercent = Math.abs(Math.round((currentVariance / Math.max(1, budgetGoal)) * 100));

    return {
      totalSpent,
      avgMonthly,
      currentSpent,
      currentVariance,
      isUnderBudget,
      variancePercent,
      currentMonthLabel: currentMonth ? currentMonth.fullLabel : 'Current Month',
    };
  }, [chartData, budgetGoal]);

  // Custom Recharts Tooltip
  const CustomChartTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null;

    const data: MonthlySpendingData = payload[0]?.payload;
    if (!data) return null;

    const spent = data.actualSpent;
    const goal = data.budgetGoal;
    const diff = goal - spent;
    const isUnder = diff >= 0;
    const diffPercent = Math.round((Math.abs(diff) / goal) * 100);

    return (
      <div className="bg-[#0F261F] text-white p-4 rounded-2xl shadow-2xl border border-[#1E4236] text-xs space-y-2.5 min-w-[240px] backdrop-blur-xl animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between border-b border-white/10 pb-2">
          <span className="font-extrabold text-sm text-[#FAF9F5] flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#E5B869]" />
            <span>{data.fullLabel}</span>
          </span>
          {data.isCurrentMonth && (
            <span className="bg-[#E5B869] text-[#0F261F] text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
              Current
            </span>
          )}
          {data.isProjected && (
            <span className="bg-emerald-800 text-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
              Projected
            </span>
          )}
        </div>

        <div className="space-y-1.5 font-mono">
          <div className="flex items-center justify-between text-stone-300">
            <span className="flex items-center gap-1.5 font-sans">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E5B869]"></span>
              <span>Services Spent:</span>
            </span>
            <strong className="text-white text-sm tabular-nums font-bold">
              {formatNaira(spent)}
            </strong>
          </div>

          <div className="flex items-center justify-between text-stone-300">
            <span className="flex items-center gap-1.5 font-sans">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
              <span>Budget Goal:</span>
            </span>
            <strong className="text-emerald-300 text-xs tabular-nums">
              {formatNaira(goal)}
            </strong>
          </div>
        </div>

        {/* Variance Callout */}
        <div
          className={`p-2 rounded-xl flex items-center justify-between text-[11px] font-semibold ${
            isUnder
              ? 'bg-emerald-900/50 text-emerald-300 border border-emerald-700/50'
              : 'bg-rose-950/60 text-rose-300 border border-rose-800/50'
          }`}
        >
          <span className="flex items-center gap-1">
            {isUnder ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
            <span>{isUnder ? 'Under Budget' : 'Over Budget'}</span>
          </span>
          <span className="font-mono tabular-nums">
            {isUnder ? `+${formatNaira(diff)} (${diffPercent}%)` : `-${formatNaira(Math.abs(diff))} (${diffPercent}%)`}
          </span>
        </div>

        {/* Mini Services List preview */}
        {data.servicesBreakdown && data.servicesBreakdown.length > 0 && (
          <div className="pt-2 border-t border-white/10 space-y-1">
            <span className="text-[10px] text-stone-400 uppercase tracking-wider font-bold block font-sans">
              Booked Services ({data.servicesBreakdown.length})
            </span>
            {data.servicesBreakdown.slice(0, 2).map((srv, idx) => (
              <div key={idx} className="flex justify-between text-[11px] text-stone-300">
                <span className="truncate max-w-[150px]">{srv.serviceName}</span>
                <span className="font-mono text-white shrink-0 ml-2">{formatNaira(srv.cost)}</span>
              </div>
            ))}
            {data.servicesBreakdown.length > 2 && (
              <span className="text-[10px] text-[#E5B869] block font-sans">
                +{data.servicesBreakdown.length - 2} more services (click bar to view)
              </span>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={`bg-white dark:bg-[#0F1420] text-slate-900 dark:text-slate-100 rounded-3xl border border-stone-300/80 dark:border-slate-800 shadow-sm overflow-hidden p-5 sm:p-6 space-y-6 ${className}`}
    >
      {/* Header & Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#C87D3B] dark:text-[#E5B869] flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Service Spending Analytics · Recharts</span>
            </span>
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Monthly Local Services vs. Budget Goals
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Visualize your historical artisan spending against your monthly allocation limit.
          </p>
        </div>

        {/* Timeframe & Goal Adjuster Buttons */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="bg-stone-100 dark:bg-slate-800 p-1 rounded-2xl flex items-center text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setTimeframe('6m');
              }}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                timeframe === '6m'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Past 6 Months
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setTimeframe('all');
              }}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                timeframe === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Full Trajectory (+Est)
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setShowGoalEditor(!showGoalEditor);
            }}
            className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
              showGoalEditor
                ? 'bg-[#16382D] text-white border-[#16382D]'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-stone-300 dark:border-slate-700 hover:bg-stone-50'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 text-[#C87D3B] dark:text-[#E5B869]" />
            <span>Adjust Goal</span>
          </button>
        </div>
      </div>

      {/* Interactive Budget Goal Slider / Presets Drawer (Collapsible) */}
      {showGoalEditor && (
        <div className="p-4 rounded-2xl bg-stone-50 dark:bg-slate-900/90 border border-stone-200 dark:border-slate-800 space-y-3.5 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-[#16382D] dark:text-emerald-400" />
                <span>Monthly Local Services Budget Target</span>
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Set how much you intend to budget per month for AC, generator, plumbing, and electrical services.
              </p>
            </div>

            <div className="text-right">
              <span className="text-base sm:text-lg font-extrabold text-[#16382D] dark:text-[#E5B869] font-mono tabular-nums">
                {formatNaira(budgetGoal)} / month
              </span>
            </div>
          </div>

          {/* Quick preset chips */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Quick Benchmarks:</span>
            {[35000, 50000, 55000, 75000, 100000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleUpdateGoal(preset)}
                className={`px-3 py-1 rounded-xl text-xs font-mono font-semibold transition-colors cursor-pointer ${
                  budgetGoal === preset
                    ? 'bg-[#16382D] text-white shadow-2xs'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-stone-200 dark:border-slate-700 hover:bg-stone-100'
                }`}
              >
                {formatNaira(preset)}
              </button>
            ))}
          </div>

          {/* Range Slider */}
          <div className="space-y-1 pt-1">
            <input
              type="range"
              min={20000}
              max={150000}
              step={5000}
              value={budgetGoal}
              onChange={(e) => handleUpdateGoal(Number(e.target.value))}
              className="w-full h-2 bg-stone-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-[#16382D]"
              aria-label="Adjust Monthly Service Budget Goal"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>Min: {formatNaira(20000)}</span>
              <span>Mid: {formatNaira(85000)}</span>
              <span>Max: {formatNaira(150000)}</span>
            </div>
          </div>
        </div>
      )}

      {/* 4 Performance Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Total Spent in Period */}
        <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-[#121826] border border-stone-200/80 dark:border-slate-800">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
            Total Services Spent
          </span>
          <span className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums block mt-0.5">
            {formatNaira(stats.totalSpent)}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
            Across {chartData.filter((d) => !d.isProjected).length} tracked months
          </span>
        </div>

        {/* Monthly Average */}
        <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-[#121826] border border-stone-200/80 dark:border-slate-800">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
            Monthly Average
          </span>
          <span className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums block mt-0.5">
            {formatNaira(stats.avgMonthly)}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
            Baseline artisan spend
          </span>
        </div>

        {/* Current Month Spent */}
        <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-[#121826] border border-stone-200/80 dark:border-slate-800">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
            Current Month (Oct)
          </span>
          <span className="text-base sm:text-lg font-extrabold text-[#16382D] dark:text-[#E5B869] font-mono tabular-nums block mt-0.5">
            {formatNaira(stats.currentSpent)}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
            Of {formatNaira(budgetGoal)} goal
          </span>
        </div>

        {/* Current Month Discipline / Variance */}
        <div
          className={`p-3.5 rounded-2xl border ${
            stats.isUnderBudget
              ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50 text-emerald-900 dark:text-emerald-300'
              : 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/50 text-rose-900 dark:text-rose-300'
          }`}
        >
          <span className="text-[11px] font-semibold block flex items-center gap-1">
            {stats.isUnderBudget ? (
              <TrendingDown className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <TrendingUp className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            )}
            <span>{stats.isUnderBudget ? 'Under Budget' : 'Over Budget'}</span>
          </span>
          <span className="text-base sm:text-lg font-extrabold font-mono tabular-nums block mt-0.5">
            {stats.isUnderBudget ? `+${formatNaira(stats.currentVariance)}` : `-${formatNaira(Math.abs(stats.currentVariance))}`}
          </span>
          <span className="text-[10px] opacity-80 block mt-0.5">
            {stats.isUnderBudget ? `${stats.variancePercent}% headroom remaining` : `${stats.variancePercent}% over set cap`}
          </span>
        </div>
      </div>

      {/* Main Recharts Visual Graph Canvas */}
      <div className="relative pt-2">
        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{ top: 20, right: 15, left: 0, bottom: 5 }}
              onClick={(e: any) => {
                if (e && e.activePayload && e.activePayload.length) {
                  const clickedData: MonthlySpendingData = e.activePayload[0].payload;
                  triggerHaptic('light');
                  setSelectedMonth(clickedData);
                }
              }}
            >
              <defs>
                {/* Gradient for Actual Spend Bars */}
                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C87D3B" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#8A4A14" stopOpacity={0.85} />
                </linearGradient>

                {/* Subtle Area Glow under Budget Goal Line */}
                <linearGradient id="budgetGoalArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="#10B981" stopOpacity={0.0} />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E2E8F0"
                className="dark:opacity-15"
              />

              <XAxis
                dataKey="monthLabel"
                tickLine={false}
                axisLine={{ stroke: '#CBD5E1' }}
                tick={{ fill: '#64748B', fontSize: 11, fontWeight: 600 }}
              />

              <YAxis
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => `₦${val >= 1000 ? `${Math.round(val / 1000)}k` : val}`}
                tick={{ fill: '#64748B', fontSize: 11 }}
                domain={[0, (dataMax: number) => Math.max(budgetGoal * 1.3, dataMax * 1.2)]}
              />

              <Tooltip content={<CustomChartTooltip />} />

              <Legend
                verticalAlign="top"
                align="right"
                iconType="circle"
                wrapperStyle={{ paddingBottom: '12px', fontSize: '12px' }}
                formatter={(value) => {
                  if (value === 'actualSpent') return 'Actual Services Spent (₦)';
                  if (value === 'budgetGoal') return 'Set Budget Goal (₦)';
                  return value;
                }}
              />

              {/* Area fill for Budget Goal threshold */}
              <Area
                type="monotone"
                dataKey="budgetGoal"
                fill="url(#budgetGoalArea)"
                stroke="none"
              />

              {/* Monthly Service Spending Bars */}
              <Bar
                dataKey="actualSpent"
                name="actualSpent"
                fill="url(#barGradient)"
                radius={[8, 8, 0, 0]}
                maxBarSize={48}
              />

              {/* Set Budget Goal Reference Line */}
              <Line
                type="monotone"
                dataKey="budgetGoal"
                name="budgetGoal"
                stroke="#10B981"
                strokeWidth={2.5}
                strokeDasharray="4 4"
                dot={{ r: 4, fill: '#10B981', stroke: '#FAF9F5', strokeWidth: 1.5 }}
                activeDot={{ r: 6, fill: '#059669', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <p className="text-[11px] text-center text-slate-400 dark:text-slate-500 pt-2">
          💡 Tap any bar or data point on the chart to inspect itemized artisan job invoices and receipt details.
        </p>
      </div>

      {/* Selected Month Itemized Drilldown (if clicked) */}
      {selectedMonth && (
        <div className="p-4 sm:p-5 rounded-2xl bg-stone-50 dark:bg-[#121826] border border-stone-200 dark:border-slate-800 space-y-3 animate-in fade-in zoom-in-95">
          <div className="flex items-center justify-between border-b border-stone-200 dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-[#16382D] text-[#E5B869]">
                <Wrench className="w-4 h-4" />
              </span>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                  Itemized Service Jobs: {selectedMonth.fullLabel}
                </h4>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  Total Spent: {formatNaira(selectedMonth.actualSpent)} · Budget Cap:{' '}
                  {formatNaira(selectedMonth.budgetGoal)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedMonth(null)}
              className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="space-y-2">
            {selectedMonth.servicesBreakdown.map((item, idx) => (
              <div
                key={idx}
                className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-stone-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                      {item.serviceName}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-stone-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {item.category}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    <span>Artisan: <strong>{item.provider}</strong></span>
                    <span>·</span>
                    <span>Date: {item.date}</span>
                  </div>
                </div>

                <div className="sm:text-right shrink-0">
                  <span className="text-xs font-mono font-bold text-[#16382D] dark:text-[#E5B869] block">
                    {formatNaira(item.cost)}
                  </span>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-0.5 sm:justify-end">
                    <ShieldCheck className="w-3 h-3" />
                    <span>Paystack Escrow Protected</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Smart Escrow Savings & Rate Intelligence Callout */}
      <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-[#121E1A] border border-emerald-200/80 dark:border-emerald-900/40 flex items-start gap-3">
        <div className="w-8 h-8 rounded-xl bg-[#16382D] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
          <Sparkles className="w-4 h-4 text-[#E5B869]" />
        </div>
        <div className="space-y-1">
          <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <span>Verified Escrow Savings Benchmark</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-md font-bold bg-emerald-200 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-300">
              ~22% Market Savings
            </span>
          </h4>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            By booking verified Port Harcourt artisans with fixed escrow tariff multipliers on NairaHelp, you have avoided an estimated <strong>₦34,500</strong> in arbitrary street markup over the past 6 months while keeping labor funds 100% dispute-protected until job inspection.
          </p>
        </div>
      </div>
    </div>
  );
};
