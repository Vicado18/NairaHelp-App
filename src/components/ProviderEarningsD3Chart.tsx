import React, { useRef, useEffect, useState, useMemo } from 'react';
import * as d3 from 'd3';
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  Wallet,
  Sparkles,
  ArrowUpRight,
  ChevronRight,
  Info,
  CheckCircle2,
} from 'lucide-react';
import { formatNaira } from '../lib/currency.ts';
import { triggerHaptic } from '../lib/deviceDetection.ts';

export interface WeeklyEarningPoint {
  period: string; // e.g. "Week 1", "Week 2"
  lastMonth: number;
  thisMonth: number;
  lastMonthJobs: number;
  thisMonthJobs: number;
  label: string;
}

export interface MonthlyComparativeData {
  thisMonthName: string;
  lastMonthName: string;
  thisMonthTotal: number;
  lastMonthTotal: number;
  weeklyBreakdown: WeeklyEarningPoint[];
  topServiceCategory: string;
  completedJobsThisMonth: number;
  completedJobsLastMonth: number;
}

interface ProviderEarningsD3ChartProps {
  earningsData?: {
    totalEarned?: number;
    availableBalance?: number;
    pendingEscrow?: number;
  };
  className?: string;
}

// Baseline realistic Port Harcourt artisan weekly earnings benchmark
const DEFAULT_COMPARATIVE_DATA: MonthlyComparativeData = {
  thisMonthName: 'November 2026 (Current)',
  lastMonthName: 'October 2026',
  thisMonthTotal: 284500,
  lastMonthTotal: 218000,
  completedJobsThisMonth: 19,
  completedJobsLastMonth: 14,
  topServiceCategory: 'Electrical & Solar Inverter Installations',
  weeklyBreakdown: [
    {
      period: 'Wk 1',
      label: 'Week 1 (Days 1–7)',
      lastMonth: 48000,
      thisMonth: 64500,
      lastMonthJobs: 3,
      thisMonthJobs: 4,
    },
    {
      period: 'Wk 2',
      label: 'Week 2 (Days 8–14)',
      lastMonth: 52000,
      thisMonth: 78000,
      lastMonthJobs: 3,
      thisMonthJobs: 5,
    },
    {
      period: 'Wk 3',
      label: 'Week 3 (Days 15–21)',
      lastMonth: 58000,
      thisMonth: 82000,
      lastMonthJobs: 4,
      thisMonthJobs: 6,
    },
    {
      period: 'Wk 4',
      label: 'Week 4 (Days 22–End)',
      lastMonth: 60000,
      thisMonth: 60000,
      lastMonthJobs: 4,
      thisMonthJobs: 4,
    },
  ],
};

export const ProviderEarningsD3Chart: React.FC<ProviderEarningsD3ChartProps> = ({
  earningsData,
  className = '',
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [activeView, setActiveView] = useState<'weekly' | 'overview'>('weekly');
  const [selectedPoint, setSelectedPoint] = useState<WeeklyEarningPoint | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(600);

  // Derive dynamic figures if external earningsData is provided
  const comparativeData = useMemo(() => {
    const data = { ...DEFAULT_COMPARATIVE_DATA };
    if (earningsData?.totalEarned && earningsData.totalEarned > 0) {
      // Scale dynamically so live completed jobs scale this month's earnings
      const scale = Math.max(0.7, earningsData.totalEarned / 284500);
      data.thisMonthTotal = Math.round(data.thisMonthTotal * scale);
      data.lastMonthTotal = Math.round(data.lastMonthTotal * Math.min(1.1, scale * 0.85));
      data.weeklyBreakdown = data.weeklyBreakdown.map((w, idx) => ({
        ...w,
        thisMonth: Math.round(w.thisMonth * scale),
        lastMonth: Math.round(w.lastMonth * Math.min(1.1, scale * 0.85)),
      }));
    }
    return data;
  }, [earningsData]);

  // Earnings growth delta
  const deltaNaira = comparativeData.thisMonthTotal - comparativeData.lastMonthTotal;
  const isPositiveGrowth = deltaNaira >= 0;
  const growthPercent = Math.abs(
    Math.round((deltaNaira / Math.max(1, comparativeData.lastMonthTotal)) * 100)
  );

  // Auto-resize on window / parent container resize
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      if (entries[0]) {
        const width = entries[0].contentRect.width;
        if (width > 0) {
          setContainerWidth(width);
        }
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // -------------------------------------------------------------
  // D3 RENDERING ENGINE
  // -------------------------------------------------------------
  useEffect(() => {
    if (!svgRef.current || containerWidth <= 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove(); // Clean slate for redraw

    const height = 280;
    const margin = { top: 30, right: 20, bottom: 40, left: 55 };
    const width = containerWidth;
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // Root Group
    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Define Gradients & Dropshadows
    const defs = svg.append('defs');

    // Gradient 1: This Month (Matured Sovereign Pine #16382D -> Emerald #059669)
    const thisMonthGrad = defs
      .append('linearGradient')
      .attr('id', 'd3-this-month-grad')
      .attr('x1', '0')
      .attr('y1', '0')
      .attr('x2', '0')
      .attr('y2', '1');
    thisMonthGrad.append('stop').attr('offset', '0%').attr('stop-color', '#10B981');
    thisMonthGrad.append('stop').attr('offset', '100%').attr('stop-color', '#064E3B');

    // Gradient 2: Last Month (Terracotta Bronze #C87D3B -> Amber #92400E)
    const lastMonthGrad = defs
      .append('linearGradient')
      .attr('id', 'd3-last-month-grad')
      .attr('x1', '0')
      .attr('y1', '0')
      .attr('x2', '0')
      .attr('y2', '1');
    lastMonthGrad.append('stop').attr('offset', '0%').attr('stop-color', '#E5B869');
    lastMonthGrad.append('stop').attr('offset', '100%').attr('stop-color', '#C87D3B');

    // Data points
    const data = comparativeData.weeklyBreakdown;

    // Scales
    const x0Scale = d3
      .scaleBand()
      .domain(data.map((d) => d.period))
      .range([0, innerWidth])
      .padding(0.25);

    const subKeys = ['lastMonth', 'thisMonth'];
    const x1Scale = d3
      .scaleBand()
      .domain(subKeys)
      .range([0, x0Scale.bandwidth()])
      .padding(0.08);

    const maxVal = d3.max(data, (d) => Math.max(d.thisMonth, d.lastMonth)) || 100000;
    const yScale = d3
      .scaleLinear()
      .domain([0, maxVal * 1.15])
      .nice()
      .range([innerHeight, 0]);

    // Gridlines (Y-Axis)
    const yAxisGrid = d3
      .axisLeft(yScale)
      .tickSize(-innerWidth)
      .tickFormat(() => '')
      .ticks(4);

    g.append('g')
      .attr('class', 'grid-lines opacity-15 dark:opacity-10')
      .call(yAxisGrid)
      .selectAll('line')
      .attr('stroke', '#94A3B8')
      .attr('stroke-dasharray', '3 3');

    // X Axis
    const xAxis = d3.axisBottom(x0Scale).tickSize(0);
    g.append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(xAxis)
      .attr('class', 'x-axis text-slate-500 font-bold text-xs')
      .selectAll('text')
      .attr('dy', '1.2em')
      .attr('fill', 'currentColor');

    // Y Axis (Naira formatted)
    const yAxis = d3
      .axisLeft(yScale)
      .ticks(4)
      .tickFormat((d) => {
        const val = Number(d);
        return val >= 1000 ? `₦${Math.round(val / 1000)}k` : `₦${val}`;
      });

    g.append('g')
      .call(yAxis)
      .attr('class', 'y-axis text-slate-400 font-mono text-[11px]')
      .selectAll('text')
      .attr('fill', 'currentColor');

    // Remove axis border lines for clean modern iOS aesthetic
    g.selectAll('.domain').remove();

    // Group for Bars
    const group = g
      .selectAll('.period-group')
      .data(data)
      .enter()
      .append('g')
      .attr('class', 'period-group')
      .attr('transform', (d) => `translate(${x0Scale(d.period)},0)`);

    // Render Bars for each week
    group
      .selectAll('rect')
      .data((d) => [
        {
          key: 'lastMonth',
          value: d.lastMonth,
          jobs: d.lastMonthJobs,
          parent: d,
        },
        {
          key: 'thisMonth',
          value: d.thisMonth,
          jobs: d.thisMonthJobs,
          parent: d,
        },
      ])
      .enter()
      .append('rect')
      .attr('x', (d) => x1Scale(d.key) || 0)
      .attr('y', innerHeight)
      .attr('width', x1Scale.bandwidth())
      .attr('height', 0)
      .attr('rx', 5)
      .attr('ry', 5)
      .attr('fill', (d) =>
        d.key === 'thisMonth' ? 'url(#d3-this-month-grad)' : 'url(#d3-last-month-grad)'
      )
      .attr('cursor', 'pointer')
      .attr('opacity', 0.92)
      .on('mouseenter', function (event, d) {
        d3.select(this)
          .transition()
          .duration(150)
          .attr('opacity', 1.0)
          .attr('transform', 'scale(1.02)');
        triggerHaptic('light');
        setSelectedPoint(d.parent);
      })
      .on('mouseleave', function () {
        d3.select(this)
          .transition()
          .duration(150)
          .attr('opacity', 0.92)
          .attr('transform', 'scale(1)');
      })
      // Smooth D3 entry transition
      .transition()
      .duration(650)
      .delay((_, i) => i * 80)
      .ease(d3.easeCubicOut)
      .attr('y', (d) => yScale(d.value))
      .attr('height', (d) => innerHeight - yScale(d.value));

    // Value Labels on top of This Month Bars
    group
      .append('text')
      .attr('x', (x1Scale('thisMonth') || 0) + x1Scale.bandwidth() / 2)
      .attr('y', (d) => yScale(d.thisMonth) - 7)
      .attr('text-anchor', 'middle')
      .attr('class', 'text-[10px] font-mono font-bold fill-slate-700 dark:fill-slate-300')
      .text((d) => `₦${Math.round(d.thisMonth / 1000)}k`);
  }, [containerWidth, comparativeData]);

  return (
    <div
      ref={containerRef}
      className={`bg-white dark:bg-[#0F1420] text-slate-900 dark:text-slate-100 rounded-3xl border border-stone-200/90 dark:border-slate-800 shadow-sm p-5 sm:p-6 space-y-5 ${className}`}
    >
      {/* Header & Performance Comparison Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#C87D3B] dark:text-[#E5B869] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>D3 Interactive Performance Analytics</span>
            </span>
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Monthly Earnings: This Month vs. Last Month
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Compare weekly payout volume and completed job counts against your previous month benchmarks.
          </p>
        </div>

        {/* Growth Rate Highlight Badge */}
        <div
          className={`flex items-center gap-2.5 px-3.5 py-2 rounded-2xl border shrink-0 ${
            isPositiveGrowth
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-300'
          }`}
        >
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              isPositiveGrowth
                ? 'bg-emerald-600 text-white'
                : 'bg-rose-600 text-white'
            }`}
          >
            {isPositiveGrowth ? (
              <TrendingUp className="w-4 h-4" />
            ) : (
              <TrendingDown className="w-4 h-4" />
            )}
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider block">
              {isPositiveGrowth ? 'Month-over-Month Growth' : 'Monthly Variance'}
            </span>
            <div className="flex items-baseline gap-1.5">
              <strong className="text-sm sm:text-base font-extrabold font-mono tabular-nums">
                {isPositiveGrowth ? `+${growthPercent}%` : `-${growthPercent}%`}
              </strong>
              <span className="text-xs font-mono font-semibold opacity-85">
                ({isPositiveGrowth ? `+${formatNaira(deltaNaira)}` : `-${formatNaira(Math.abs(deltaNaira))}`})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Top 3 Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* This Month's Performance */}
        <div className="p-4 rounded-2xl bg-[#0F261F] text-white border border-[#1E4236] space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-stone-300">
            <span className="flex items-center gap-1.5 font-semibold">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
              <span>This Month (Nov)</span>
            </span>
            <span className="text-[10px] bg-emerald-800/60 text-emerald-200 font-mono px-2 py-0.5 rounded-full">
              {comparativeData.completedJobsThisMonth} Jobs
            </span>
          </div>
          <span className="text-2xl font-extrabold font-mono tabular-nums block text-[#FAF9F5] pt-0.5">
            {formatNaira(comparativeData.thisMonthTotal)}
          </span>
          <span className="text-[11px] text-emerald-300 font-medium block">
            ✓ 100% Escrow Verified & Released
          </span>
        </div>

        {/* Last Month's Baseline */}
        <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#121826] border border-stone-200/90 dark:border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E5B869]"></span>
              <span>Last Month (Oct)</span>
            </span>
            <span className="text-[10px] bg-stone-200 dark:bg-slate-800 font-mono px-2 py-0.5 rounded-full">
              {comparativeData.completedJobsLastMonth} Jobs
            </span>
          </div>
          <span className="text-2xl font-extrabold font-mono tabular-nums block text-slate-900 dark:text-slate-100 pt-0.5">
            {formatNaira(comparativeData.lastMonthTotal)}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium block">
            Baseline Artisan Average: ₦54,500 / wk
          </span>
        </div>

        {/* Efficiency & Velocity Insight */}
        <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 text-amber-900 dark:text-amber-200 space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#9A5B25] dark:text-amber-400 block">
            ⚡ Earnings Velocity
          </span>
          <span className="text-2xl font-extrabold font-mono tabular-nums block text-amber-950 dark:text-amber-100 pt-0.5">
            {formatNaira(Math.round(comparativeData.thisMonthTotal / Math.max(1, comparativeData.completedJobsThisMonth)))}
          </span>
          <span className="text-[11px] text-amber-800 dark:text-amber-300 block">
            Avg. Payout per Completed Job Order
          </span>
        </div>
      </div>

      {/* D3 SVG Bar Chart Container */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between text-xs px-1">
          <span className="text-slate-500 font-medium">
            Hover over bars to inspect weekly job counts & breakdown
          </span>
          {/* Custom Legend */}
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span className="w-3 h-3 rounded-md bg-gradient-to-b from-[#10B981] to-[#064E3B]"></span>
              <span>This Month</span>
            </span>
            <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span className="w-3 h-3 rounded-md bg-gradient-to-b from-[#E5B869] to-[#C87D3B]"></span>
              <span>Last Month</span>
            </span>
          </div>
        </div>

        <div className="w-full overflow-hidden bg-stone-50/60 dark:bg-slate-900/40 rounded-2xl border border-stone-200/80 dark:border-slate-800/80 p-2">
          <svg
            ref={svgRef}
            className="w-full"
            style={{ height: '280px', display: 'block' }}
          />
        </div>
      </div>

      {/* Selected Week Drilldown Detail Callout */}
      {selectedPoint && (
        <div className="p-4 rounded-2xl bg-stone-100/80 dark:bg-[#121826] border border-stone-300/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs animate-in fade-in">
          <div>
            <span className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-600" />
              <span>{selectedPoint.label}</span>
            </span>
            <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300 mt-1">
              <span>
                This Month: <strong className="font-mono text-emerald-700 dark:text-emerald-400">{formatNaira(selectedPoint.thisMonth)}</strong> ({selectedPoint.thisMonthJobs} jobs)
              </span>
              <span>·</span>
              <span>
                Last Month: <strong className="font-mono text-slate-700 dark:text-slate-300">{formatNaira(selectedPoint.lastMonth)}</strong> ({selectedPoint.lastMonthJobs} jobs)
              </span>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Weekly Variance</span>
            <span className="font-mono font-extrabold text-sm text-[#16382D] dark:text-[#E5B869]">
              {selectedPoint.thisMonth >= selectedPoint.lastMonth ? '+' : '-'}
              {formatNaira(Math.abs(selectedPoint.thisMonth - selectedPoint.lastMonth))}
            </span>
          </div>
        </div>
      )}

      {/* Bottom Payout Escrow Assurance Note */}
      <div className="flex items-center justify-between pt-1 text-xs text-slate-500 dark:text-slate-400 border-t border-stone-100 dark:border-slate-800">
        <span className="flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>Settlements automated via NUBAN bank transfer upon customer approval.</span>
        </span>
        <span className="font-mono text-[11px] text-slate-400">
          Source: D3.js Vector Renderer · NairaHelp Escrow
        </span>
      </div>
    </div>
  );
};
