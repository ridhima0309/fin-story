import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BookOpen,
  Building2,
  Gauge,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Reveal } from './Reveal';
import { SectionHeader } from './SectionHeader';
import type { AnalysisBasis, KpiSummary, YearRecord } from '../data/financialData';
import { formatMoney, formatPercent, type DisplayUnit } from '../lib/format';

interface InsightsSectionProps {
  years: YearRecord[];
  kpis: KpiSummary;
  unit: DisplayUnit;
  basis: AnalysisBasis;
}

export function InsightsSection({ years, kpis, unit, basis }: InsightsSectionProps) {
  const fy1718 = years.find((y) => y.fy === '2017-18');
  const fy1920 = years.find((y) => y.fy === '2019-20');
  const fy2223 = years.find((y) => y.fy === '2022-23');
  const fy2425 = years.find((y) => y.fy === '2024-25');

  const insightCards = [
    {
      icon: ArrowUpRight,
      accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      label: 'Biggest Revenue Increase',
      headline:
        basis === 'strict'
          ? 'FY 2017-18 (+423.9% verified) · FY 2022-23 (+₹225.1 L)'
          : 'FY 2017-18 (+423.9% rate) · FY 2023-24 (+₹253.0 L hyp.)',
      body:
        basis === 'strict'
          ? `In percentage terms, FY 2017-18 grew fastest (${formatMoney(fy1718?.yoyRevenueLakhsDiff ?? null, unit, { signed: true })}, +423.9%). In verified absolute rupees across consecutive clean years, FY 2022-23 jumped ${formatMoney(fy2223?.yoyRevenueLakhsDiff ?? null, unit, { signed: true })} (+54.5%). FY 2024-25’s raw +12,521.8% rate is excluded because FY 2023-24 is flagged as a likely unit error.`
          : `FY 2017-18 posted the fastest percentage surge (+423.9% off a small base), while under the hypothetical crores scaling FY 2023-24 added the largest single-year rupee jump (+₹253.0 L, +39.7%), closely followed by FY 2024-25 (+₹233.6 L, +26.2%).`,
    },
    {
      icon: ArrowDownRight,
      accent: 'text-rose-700 bg-rose-50 border-rose-200',
      label: 'Biggest Revenue Decline',
      headline: 'FY 2019-20 (−7.6% verified genuine drop)',
      body:
        basis === 'strict'
          ? `The only verified real revenue contraction occurred in FY 2019-20, dipping from ₹214.7 L to ₹198.3 L (${formatMoney(fy1920?.yoyRevenueLakhsDiff ?? null, unit, { signed: true })}). Although FY 2023-24 appears to drop −98.6% as filed, its unchanged 8.64% profit margin strongly signals a mislabeled unit rather than lost sales.`
          : `With FY 2023-24 scaled to crores, FY 2019-20 (−7.6%, from ₹214.7 L to ₹198.3 L) is the sole revenue contraction in the company’s entire 9-year history.`,
    },
    {
      icon: Award,
      accent: 'text-blue-700 bg-blue-50 border-blue-200',
      label: 'Best-Performing Year',
      headline: `FY 2024-25 (${formatMoney(fy2425?.revenueLakhs ?? null, unit)} rev)`,
      body: `Revenue crossed ₹11.24 Cr, net profit exceeded ₹1 Cr for the first time (${formatMoney(fy2425?.profitLakhs ?? null, unit)}), and profit margin hit a company record of ${formatPercent(fy2425?.profitMarginPct ?? null, { decimals: 2 })} — beating every prior year across all three headline metrics.`,
    },
    {
      icon: TrendingDown,
      accent: 'text-rose-700 bg-rose-50 border-rose-200',
      label: 'Worst-Performing Year',
      headline: `FY 2019-20 (${formatMoney(fy1920?.profitLakhs ?? null, unit, { signed: true })} loss)`,
      body: `While FY 2016-17 had a lower margin (−16.85% on startup revenue of ₹18.4 L), FY 2019-20 produced the largest financial loss (${formatMoney(fy1920?.profitLakhs ?? null, unit, { signed: true })}, −11.40% margin) — accounting for 87.9% of all cumulative losses in the dataset.`,
    },
    {
      icon: Gauge,
      accent: 'text-indigo-700 bg-indigo-50 border-indigo-200',
      label: 'Profitability & Cost Discipline',
      headline: 'Margins steadily improved after FY 2019-20',
      body: `In FY 2019-20, revenue fell 7.6% while implied costs rose 12.4% — showing how fast margins compress when expenses outgrow sales. Since returning in FY 2021-22, margins have climbed step by step: 7.22% → 8.46% → 8.64% → 9.10%.`,
    },
    {
      icon: Building2,
      accent: 'text-slate-700 bg-slate-100 border-slate-200',
      label: 'Capital & Leadership Shifts',
      headline: 'Equity raised, board refreshed, debt unclear',
      body: `Founded with ₹1.0 L by Meera Joshi & Arvind Rao, Tarangini raised ₹45.0 L in Feb 2019 (₹300/share) and registered a ₹1.20 Cr loan in Jan 2020 (2.61× recorded equity). In Dec 2020, Farah Khan replaced Arvind Rao, and shareholder count rose from 2 to 5 by FY 2022-23.`,
    },
  ];

  return (
    <section id="insights" className="py-16 sm:py-20 bg-[#F6F8FB]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Business Storytelling"
          title="Financial Insights in Plain English"
          description="Translating verified calculations into clear business lessons — written so anyone without an accounting background can understand what really happened."
        />

        {/* One-Minute Executive Story Card */}
        <Reveal>
          <div className="mb-8 rounded-2xl bg-[#0B1F3A] text-white p-6 sm:p-8 shadow-lg">
            <div className="flex items-center gap-2 text-blue-300 text-xs font-semibold uppercase tracking-[0.14em] mb-3">
              <BookOpen className="h-4 w-4" />
              The One-Minute Story
            </div>
            <p className="font-display text-lg sm:text-xl lg:text-[1.35rem] leading-relaxed font-medium text-slate-100 max-w-4xl">
              Between July 2016 and March 2025, Tarangini Packaging grew from a small startup generating{' '}
              <span className="text-white font-bold">₹18.4 Lakh</span> in annual sales into a profitable{' '}
              <span className="text-white font-bold">₹11.25 Crore</span> packaging business earning{' '}
              <span className="text-emerald-300 font-bold">₹1.02 Crore in net profit (9.10% margin)</span>.
              Its journey hit one clear bump in <span className="text-rose-300 font-semibold">FY 2019-20</span>, when rising costs turned a 7.6% sales dip into a ₹22.6 Lakh loss — followed by a missing filing year and a board refresh before four years of steady recovery.
            </p>
            <div className="mt-5 pt-4 border-t border-white/12 flex flex-wrap gap-x-6 gap-y-2 text-xs text-blue-100/90">
              <span className="inline-flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-300" />
                Cumulative profit: {formatMoney(kpis.totalProfitLakhs, unit)}
              </span>
              <span>
                Cumulative margin: {kpis.cumulativeMarginPct.toFixed(2)}%
              </span>
              <span>
                Total losses (2 FYs): {formatMoney(kpis.totalLossesLakhs, unit)}
              </span>
            </div>
          </div>
        </Reveal>

        {/* 6 Insight Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {insightCards.map((card, i) => {
            const Icon = card.icon;
            return (
              <Reveal key={card.label} delayMs={i * 45}>
                <article className="h-full rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-[0_2px_10px_rgba(11,31,58,0.03)] hover:shadow-[0_8px_22px_rgba(11,31,58,0.07)] transition-all">
                  <div className="flex items-center gap-2.5 mb-3">
                    <span className={`flex h-8 w-8 items-center justify-center rounded-lg border ${card.accent}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {card.label}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0B1F3A] leading-snug">
                    {card.headline}
                  </h3>
                  <p className="mt-2.5 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                    {card.body}
                  </p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
