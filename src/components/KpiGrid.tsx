import {
  BarChart3,
  CalendarCheck2,
  Percent,
  TrendingUp,
  Wallet,
  AlertCircle,
} from 'lucide-react';
import { CountUp } from './CountUp';
import { Reveal } from './Reveal';
import type { AnalysisBasis, KpiSummary } from '../data/financialData';
import { convertFromLakhs, unitLabel, type DisplayUnit } from '../lib/format';

interface KpiGridProps {
  kpis: KpiSummary;
  unit: DisplayUnit;
  basis: AnalysisBasis;
}

export function KpiGrid({ kpis, unit, basis }: KpiGridProps) {
  const shortU = unitLabel(unit, true);
  const decimals = unit === 'crores' ? 2 : 1;

  const cards = [
    {
      label: 'Total Cumulative Revenue',
      value: convertFromLakhs(kpis.totalRevenueLakhs, unit),
      prefix: '₹',
      suffix: ` ${shortU}`,
      decimals,
      period: '8 reported FYs (FY 2020-21 missing)',
      note:
        basis === 'strict'
          ? 'Includes as-filed FY 2023-24 (₹8.91 L)'
          : 'Hypothetical: FY 2023-24 scaled as Crores',
      badge: basis === 'strict' ? 'As Filed' : 'Sensitivity',
      badgeTone: basis === 'strict' ? 'slate' : 'amber',
      icon: BarChart3,
    },
    {
      label: 'Latest Revenue',
      value: convertFromLakhs(kpis.latestRevenueLakhs, unit),
      prefix: '₹',
      suffix: ` ${shortU}`,
      decimals,
      period: 'FY 2024-25 · Filing S1266',
      note:
        basis === 'strict'
          ? `+${kpis.latestVsFY2223Pct.toFixed(1)}% vs FY 2022-23 (2-yr clean)`
          : `+26.2% vs hypothetical FY 2023-24`,
      badge: 'All-Time High',
      badgeTone: 'emerald',
      icon: Wallet,
    },
    {
      label: 'Latest Net Profit',
      value: convertFromLakhs(kpis.latestProfitLakhs, unit),
      prefix: '₹',
      suffix: ` ${shortU}`,
      decimals,
      period: 'FY 2024-25 · Filing S1266',
      note: `${kpis.profitableYearsCount} profitable FYs · ${kpis.lossYearsCount} loss FYs`,
      badge: 'Profitable',
      badgeTone: 'emerald',
      icon: TrendingUp,
    },
    {
      label: 'Long-Term Revenue Growth',
      value: kpis.cagrPct,
      prefix: '',
      suffix: '% CAGR',
      decimals: 1,
      period: 'FY 2016-17 → FY 2024-25 (8 yrs)',
      note: `${kpis.firstToLatestMultiple.toFixed(1)}× scale-up from ₹18.4 L start`,
      badge: `+${Math.round(kpis.firstToLatestGrowthPct).toLocaleString('en-IN')}%`,
      badgeTone: 'blue',
      icon: TrendingUp,
    },
    {
      label: 'Latest Profit Margin',
      value: kpis.latestMarginPct,
      prefix: '',
      suffix: '%',
      decimals: 2,
      period: 'FY 2024-25 (Profit ÷ Revenue)',
      note: `Cumulative 8-FY avg: ${kpis.cumulativeMarginPct.toFixed(2)}%`,
      badge: 'Peak Margin',
      badgeTone: 'emerald',
      icon: Percent,
    },
    {
      label: 'Filing Years Covered',
      value: kpis.reportedYearsCount,
      prefix: '',
      suffix: ` / ${kpis.expectedYearsCount} FYs`,
      decimals: 0,
      period: 'FY 2016-17 to FY 2024-25',
      note: 'FY 2020-21 Accounts Not Available',
      badge: '1 Gap',
      badgeTone: 'amber',
      icon: CalendarCheck2,
    },
  ] as const;

  const badgeStyles: Record<string, string> = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    blue: 'bg-blue-50 text-blue-700 border-blue-200/80',
    amber: 'bg-amber-50 text-amber-800 border-amber-200/80',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <section
      aria-label="Company at a Glance KPIs"
      className="relative -mt-8 z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-12"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {cards.map((card, i) => {
          const Icon = card.icon;
          return (
            <Reveal key={card.label} delayMs={i * 45}>
              <article className="h-full rounded-2xl bg-white border border-slate-200/90 p-5 shadow-[0_2px_12px_rgba(11,31,58,0.04)] hover:shadow-[0_8px_24px_rgba(11,31,58,0.08)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 border border-slate-200/80 text-[#0B1F3A]">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <h3 className="text-xs sm:text-[13px] font-semibold text-slate-600 leading-snug">
                      {card.label}
                    </h3>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badgeStyles[card.badgeTone]}`}
                  >
                    {card.badge}
                  </span>
                </div>

                <div className="mt-4">
                  <p className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight text-[#0B1F3A]">
                    <CountUp
                      value={card.value}
                      prefix={card.prefix}
                      suffix={card.suffix}
                      decimals={card.decimals}
                    />
                  </p>
                  <p className="text-xs font-medium text-slate-500 mt-1">
                    {card.period}
                  </p>
                </div>

                <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 flex items-center gap-1.5">
                  {card.badgeTone === 'amber' && (
                    <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                  )}
                  <span>{card.note}</span>
                </p>
              </article>
            </Reveal>
          );
        })}
      </div>

      {/* Concise Data Caveat Strip */}
      <div className="mt-5 rounded-xl bg-blue-50/70 border border-blue-200/70 px-4 py-3 text-xs sm:text-[13px] text-slate-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <p>
          <strong className="font-semibold text-[#0B1F3A]">Key context:</strong>{' '}
          Raw uncleaned sum of all 10 Accounts rows (without deduplication or keeping revised S1171) is{' '}
          <span className="font-semibold tabular-nums">
            ₹{convertFromLakhs(kpis.rawSumUncleanedRevLakhs, unit).toFixed(decimals)} {shortU}
          </span>
          . Itemized expenses, taxes, assets, and cash flows are{' '}
          <span className="font-semibold">Not Available</span> in the provided filings.
        </p>
        <a
          href="#methodology"
          className="text-blue-700 font-semibold hover:underline shrink-0"
        >
          See cleaning audit →
        </a>
      </div>
    </section>
  );
}
