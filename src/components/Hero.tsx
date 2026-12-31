import { ArrowDownRight, ArrowRight, AlertTriangle, Calendar, CheckCircle2, FileSpreadsheet, TrendingUp } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { RAW_DATASET, type AnalysisBasis, type KpiSummary, type YearRecord } from '../data/financialData';
import { convertFromLakhs, formatMoney, type DisplayUnit } from '../lib/format';

interface HeroProps {
  years: YearRecord[];
  kpis: KpiSummary;
  unit: DisplayUnit;
  basis: AnalysisBasis;
}

export function Hero({ years, kpis, unit, basis }: HeroProps) {
  const sparkData = years.map((y) => ({
    label: y.shortFy,
    rev: y.revenueLakhs !== null ? convertFromLakhs(y.revenueLakhs, unit) : null,
    rawLakhs: y.revenueLakhs,
    flagged: y.fy === '2023-24',
  }));

  return (
    <section
      id="overview"
      className="relative overflow-hidden bg-[#0B1F3A] text-white"
    >
      {/* Subtle architectural grid & soft radial accent */}
      <div className="hero-grid absolute inset-0 pointer-events-none" />
      <div
        aria-hidden="true"
        className="absolute -top-28 -right-24 h-96 w-96 rounded-full bg-blue-500/12 blur-3xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-1/4 h-72 w-72 rounded-full bg-sky-400/8 blur-3xl pointer-events-none"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Narrative Column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-medium text-blue-100">
                <Calendar className="h-3.5 w-3.5 text-blue-300" />
                Filing Period: Jul 2016 – FY 2024-25
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 px-3 py-1 text-xs font-medium text-amber-200">
                <FileSpreadsheet className="h-3.5 w-3.5" />
                19 Raw Filings · Fictional Sample Dataset
              </span>
            </div>

            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-blue-300 mb-2">
                {RAW_DATASET.company}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight leading-[1.12] text-white">
                Scaled from ₹18.4 Lakh to ₹11.25 Crore — while leaving a trail of filing anomalies.
              </h1>
            </div>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              Incorporated on 11 July 2016 with ₹1.0 L initial capital, Tarangini Packaging grew revenue{' '}
              <strong className="text-white font-semibold">
                {kpis.firstToLatestMultiple.toFixed(1)}×
              </strong>{' '}
              and turned profitable in{' '}
              <strong className="text-white font-semibold">
                {kpis.profitableYearsCount} of {kpis.reportedYearsCount}
              </strong>{' '}
              reported years. Reading the filings closely also uncovered a missing year (FY 2020-21), a duplicate filing, a revised restatement, a reversed loan date, and a likely unit mislabel in FY 2023-24.
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2">
              <a
                href="#history"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#0B1F3A] shadow-sm hover:bg-blue-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                Explore Company Story
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#data-issues"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 border border-white/15 px-5 py-3 text-sm font-semibold text-white hover:bg-white/16 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                <AlertTriangle className="h-4 w-4 text-amber-300" />
                Review 14 Data Findings
              </a>
            </div>
          </div>

          {/* Right Executive Snapshot Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-white/[0.06] backdrop-blur-sm border border-white/12 p-5 sm:p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-200/80">
                    One-Minute Snapshot
                  </p>
                  <p className="font-display text-2xl font-bold text-white mt-0.5 tabular-nums">
                    {formatMoney(kpis.latestRevenueLakhs, unit)}
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    FY 2024-25 Revenue ({basis === 'strict' ? 'Strict as-filed' : 'Sensitivity view'})
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-1 text-xs font-semibold text-emerald-200 tabular-nums shrink-0">
                  <TrendingUp className="h-3.5 w-3.5" />
                  +{kpis.latestVsFY2223Pct.toFixed(1)}% vs FY22-23
                </span>
              </div>

              {/* Mini Revenue Trajectory */}
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sparkData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="heroRevGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#60A5FA" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#60A5FA" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#94A3B8', fontSize: 10 }}
                      interval={1}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const row = payload[0].payload as (typeof sparkData)[number];
                        return (
                          <div className="rounded-lg bg-[#071529] border border-white/15 px-3 py-2 text-xs shadow-xl">
                            <p className="font-semibold text-white">{row.label}</p>
                            <p className="text-blue-200 tabular-nums mt-0.5">
                              {row.rawLakhs === null
                                ? 'Missing Filing (FY 2020-21)'
                                : formatMoney(row.rawLakhs, unit)}
                            </p>
                            {row.flagged && basis === 'strict' && (
                              <p className="text-amber-300 mt-0.5">Flagged unit anomaly</p>
                            )}
                          </div>
                        );
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="rev"
                      stroke="#60A5FA"
                      strokeWidth={2.25}
                      fill="url(#heroRevGrad)"
                      connectNulls={false}
                      dot={(props) => {
                        const { cx, cy, index, payload } = props as {
                          cx?: number;
                          cy?: number;
                          index?: number;
                          payload?: (typeof sparkData)[number];
                        };
                        if (cx === undefined || cy === undefined || payload?.rev === null) {
                          return <g key={`empty-${index ?? 'x'}`} />;
                        }
                        const isFlag = payload?.flagged && basis === 'strict';
                        return (
                          <circle
                            key={payload?.label ?? index}
                            cx={cx}
                            cy={cy}
                            r={isFlag ? 4.5 : 2.8}
                            fill={isFlag ? '#F59E0B' : '#FFFFFF'}
                            stroke={isFlag ? '#78350F' : '#2563EB'}
                            strokeWidth={1.5}
                          />
                        );
                      }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Health Status Chips */}
              <div className="grid grid-cols-3 gap-2 pt-4 mt-3 border-t border-white/10">
                <div className="rounded-lg bg-white/5 px-2.5 py-2">
                  <div className="flex items-center gap-1 text-[11px] text-emerald-300 font-medium">
                    <CheckCircle2 className="h-3 w-3 shrink-0" />
                    Trend
                  </div>
                  <p className="text-xs font-semibold text-white mt-0.5">Growing</p>
                </div>
                <div className="rounded-lg bg-white/5 px-2.5 py-2">
                  <div className="flex items-center gap-1 text-[11px] text-emerald-300 font-medium">
                    <CheckCircle2 className="h-3 w-3 shrink-0" />
                    Profitability
                  </div>
                  <p className="text-xs font-semibold text-white mt-0.5 tabular-nums">
                    {kpis.latestMarginPct.toFixed(1)}% Margin
                  </p>
                </div>
                <div className="rounded-lg bg-white/5 px-2.5 py-2">
                  <div className="flex items-center gap-1 text-[11px] text-amber-300 font-medium">
                    <ArrowDownRight className="h-3 w-3 shrink-0" />
                    Data Quality
                  </div>
                  <p className="text-xs font-semibold text-white mt-0.5">Verify S1239</p>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 mt-3 leading-snug">
                Source gap shown at FY 2020-21 (no filing). Amber dot indicates flagged FY 2023-24 unit label.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
