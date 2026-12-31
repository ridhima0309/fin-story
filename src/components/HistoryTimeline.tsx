import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  FileWarning,
  Info,
  TrendingDown,
  Users,
} from 'lucide-react';
import { Reveal } from './Reveal';
import { SectionHeader } from './SectionHeader';
import type { AnalysisBasis, YearRecord } from '../data/financialData';
import {
  formatIsoDateDisplay,
  formatMoney,
  formatPercent,
  formatRawUnitValue,
  type DisplayUnit,
} from '../lib/format';

interface HistoryTimelineProps {
  years: YearRecord[];
  unit: DisplayUnit;
  basis: AnalysisBasis;
}

type TimelineFilter = 'all' | 'profitable' | 'loss' | 'flagged';

const FLAG_META: Record<
  YearRecord['flags'][number],
  { label: string; tone: string }
> = {
  duplicate_removed: { label: 'Duplicate Removed', tone: 'bg-blue-50 text-blue-700 border-blue-200' },
  date_format_fixed: { label: 'Date Standardized', tone: 'bg-slate-100 text-slate-700 border-slate-200' },
  unit_converted: { label: 'Unit Normalized', tone: 'bg-blue-50 text-blue-700 border-blue-200' },
  revised_filing: { label: 'Revised Filing Used', tone: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  delayed_filing: { label: 'Delayed Filing', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
  missing_fy: { label: 'Missing FY', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
  suspected_unit_mislabel: { label: 'Suspected Unit Error', tone: 'bg-amber-50 text-amber-800 border-amber-300' },
  missing_annual_return: { label: 'No Annual Return', tone: 'bg-slate-100 text-slate-600 border-slate-200' },
  loan_date_anomaly: { label: 'Loan Date Conflict', tone: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export function HistoryTimeline({ years, unit, basis }: HistoryTimelineProps) {
  const [selectedFy, setSelectedFy] = useState<string>('2024-25');
  const [filter, setFilter] = useState<TimelineFilter>('all');

  const filteredYears = years.filter((y) => {
    if (filter === 'profitable') return y.profitLakhs !== null && y.profitLakhs > 0;
    if (filter === 'loss') return y.profitLakhs !== null && y.profitLakhs < 0;
    if (filter === 'flagged') {
      return (
        y.flags.includes('missing_fy') ||
        y.flags.includes('suspected_unit_mislabel') ||
        y.flags.includes('loan_date_anomaly') ||
        y.flags.includes('revised_filing') ||
        y.flags.includes('duplicate_removed')
      );
    }
    return true;
  });

  const activeYear =
    years.find((y) => y.fy === selectedFy) ?? filteredYears[0] ?? years[0];

  const handleFilterChange = (next: TimelineFilter) => {
    setFilter(next);
    const nextList = years.filter((y) => {
      if (next === 'profitable') return y.profitLakhs !== null && y.profitLakhs > 0;
      if (next === 'loss') return y.profitLakhs !== null && y.profitLakhs < 0;
      if (next === 'flagged') {
        return (
          y.flags.includes('missing_fy') ||
          y.flags.includes('suspected_unit_mislabel') ||
          y.flags.includes('loan_date_anomaly') ||
          y.flags.includes('revised_filing') ||
          y.flags.includes('duplicate_removed')
        );
      }
      return true;
    });
    if (nextList.length && !nextList.some((y) => y.fy === selectedFy)) {
      setSelectedFy(nextList[0].fy);
    }
  };

  return (
    <section id="history" className="py-16 sm:py-20 bg-white border-y border-slate-200/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Company History"
          title="Year-by-Year Financial Story"
          description="Select any financial year from FY 2016-17 through FY 2024-25 — including missing FY 2020-21 — to read what happened in plain English alongside verified source filings."
          rightSlot={
            <div
              role="tablist"
              aria-label="Filter timeline years"
              className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 border border-slate-200"
            >
              {(
                [
                  { id: 'all', label: 'All (9)' },
                  { id: 'profitable', label: 'Profitable (6)' },
                  { id: 'loss', label: 'Losses (2)' },
                  { id: 'flagged', label: 'Flagged (5)' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={filter === tab.id}
                  type="button"
                  onClick={() => handleFilterChange(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    filter === tab.id
                      ? 'bg-white text-[#0B1F3A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          }
        />

        <Reveal>
          {/* Horizontal Interactive Timeline Selector */}
          <div className="subtle-scroll overflow-x-auto pb-3 -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="flex sm:grid sm:grid-cols-9 gap-2.5 min-w-[740px] sm:min-w-0">
              {years.map((yr) => {
                const isIncluded = filteredYears.some((f) => f.fy === yr.fy);
                const isSelected = activeYear.fy === yr.fy;
                const isLoss = yr.profitLakhs !== null && yr.profitLakhs < 0;
                const isMissing = !yr.hasAccounts;
                const isSuspect = yr.fy === '2023-24' && basis === 'strict';

                const dotColor = isMissing
                  ? 'bg-amber-400'
                  : isSuspect
                    ? 'bg-amber-500'
                    : isLoss
                      ? 'bg-rose-500'
                      : 'bg-emerald-500';

                return (
                  <button
                    key={yr.fy}
                    type="button"
                    disabled={!isIncluded}
                    onClick={() => setSelectedFy(yr.fy)}
                    aria-pressed={isSelected}
                    className={`group relative rounded-xl border p-3 text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      !isIncluded
                        ? 'opacity-30 cursor-not-allowed bg-slate-50 border-slate-200'
                        : isSelected
                          ? 'bg-[#0B1F3A] text-white border-[#0B1F3A] shadow-md -translate-y-0.5'
                          : 'bg-slate-50/70 hover:bg-white border-slate-200 hover:border-blue-300 text-[#0B1F3A]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-[11px] font-bold tracking-tight ${
                          isSelected ? 'text-blue-200' : 'text-slate-500'
                        }`}
                      >
                        {yr.shortFy}
                      </span>
                      <span className={`h-2 w-2 rounded-full ${dotColor}`} />
                    </div>
                    <p
                      className={`mt-2 text-xs font-semibold tabular-nums truncate ${
                        isSelected ? 'text-white' : 'text-[#0B1F3A]'
                      }`}
                    >
                      {yr.revenueLakhs !== null
                        ? formatMoney(yr.revenueLakhs, unit, { decimals: unit === 'crores' ? 2 : 0 })
                        : 'Missing'}
                    </p>
                    <p
                      className={`mt-0.5 text-[11px] tabular-nums truncate ${
                        isMissing
                          ? isSelected
                            ? 'text-amber-300'
                            : 'text-amber-700'
                          : isLoss
                            ? isSelected
                              ? 'text-rose-300'
                              : 'text-rose-600'
                            : isSelected
                              ? 'text-emerald-300'
                              : 'text-emerald-700'
                      }`}
                    >
                      {isMissing
                        ? 'No Filing'
                        : isSuspect
                          ? 'Verify Unit'
                          : isLoss
                            ? 'Loss'
                            : formatPercent(yr.profitMarginPct)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail Story Panel */}
          <div className="mt-6 rounded-2xl bg-[#F6F8FB] border border-slate-200/90 p-5 sm:p-7 lg:p-8 transition-all">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
              {/* Left Narrative */}
              <div className="lg:col-span-7 space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] text-white px-2.5 py-1 text-xs font-semibold">
                    <Calendar className="h-3.5 w-3.5 text-blue-300" />
                    FY {activeYear.fy}
                  </span>
                  {activeYear.filingId ? (
                    <span className="inline-flex items-center rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600">
                      Filing {activeYear.filingId} · {formatIsoDateDisplay(activeYear.filedDate ?? '')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-semibold text-amber-800">
                      <FileWarning className="h-3.5 w-3.5" />
                      Accounts Filing Not Available
                    </span>
                  )}
                  {activeYear.isHypotheticalAdjusted && (
                    <span className="inline-flex items-center rounded-lg bg-amber-100 border border-amber-300 px-2.5 py-1 text-xs font-semibold text-amber-900">
                      Hypothetical Sensitivity View
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0B1F3A]">
                    {activeYear.headline}
                  </h3>
                  <p className="mt-2.5 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                    {activeYear.storySummary}
                  </p>
                </div>

                {/* Key Takeaway Callout */}
                <div
                  className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-start gap-2.5 ${
                    activeYear.fy === '2023-24' || !activeYear.hasAccounts || activeYear.fy === '2019-20'
                      ? 'bg-amber-50/80 border-amber-200 text-amber-950'
                      : 'bg-blue-50/70 border-blue-200/80 text-[#0B1F3A]'
                  }`}
                >
                  {activeYear.fy === '2023-24' || !activeYear.hasAccounts ? (
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  ) : activeYear.profitLakhs !== null && activeYear.profitLakhs < 0 ? (
                    <TrendingDown className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  ) : (
                    <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                  )}
                  <p className="leading-relaxed">
                    <strong className="font-semibold">Key takeaway:</strong>{' '}
                    {activeYear.keyTakeaway}
                  </p>
                </div>

                {/* Superseded Revision Comparison for FY 2021-22 */}
                {activeYear.supersededFiling && (
                  <div className="rounded-xl bg-white border border-indigo-200/80 p-4 text-xs sm:text-sm">
                    <p className="font-semibold text-indigo-900 mb-2">
                      Restatement Comparison: Original {activeYear.supersededFiling.id} vs Revised {activeYear.filingId}
                    </p>
                    <div className="grid grid-cols-3 gap-2 text-slate-600">
                      <div>
                        <p className="text-[11px] uppercase text-slate-400">Original Rev</p>
                        <p className="font-semibold tabular-nums text-slate-700">
                          {formatMoney(activeYear.supersededFiling.revenueLakhs, unit)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase text-slate-400">Revised Rev</p>
                        <p className="font-semibold tabular-nums text-[#0B1F3A]">
                          {formatMoney(activeYear.revenueLakhs, unit)} (+₹10.0 L)
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase text-slate-400">Profit Change</p>
                        <p className="font-semibold tabular-nums text-rose-600">
                          -₹1.7 L (7.8% → 7.2%)
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Flags */}
                {activeYear.flags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeYear.flags.map((fl) => (
                      <span
                        key={fl}
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${FLAG_META[fl].tone}`}
                      >
                        {FLAG_META[fl].label}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Metrics & Corporate Events */}
              <div className="lg:col-span-5 space-y-4">
                {/* 4 Metric Mini-Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white border border-slate-200 p-3.5">
                    <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                      Revenue
                    </p>
                    <p className="font-display text-lg font-bold text-[#0B1F3A] mt-1 tabular-nums">
                      {formatMoney(activeYear.revenueLakhs, unit)}
                    </p>
                    {activeYear.originalRevenue !== null && activeYear.originalUnit && (
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Raw: {formatRawUnitValue(activeYear.originalRevenue, activeYear.originalUnit)}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl bg-white border border-slate-200 p-3.5">
                    <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                      Net Profit / Loss
                    </p>
                    <p
                      className={`font-display text-lg font-bold mt-1 tabular-nums ${
                        activeYear.profitLakhs === null
                          ? 'text-slate-400'
                          : activeYear.profitLakhs < 0
                            ? 'text-rose-600'
                            : 'text-emerald-600'
                      }`}
                    >
                      {formatMoney(activeYear.profitLakhs, unit, { signed: true })}
                    </p>
                    {activeYear.originalProfit !== null && activeYear.originalUnit && (
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Raw: {formatRawUnitValue(activeYear.originalProfit, activeYear.originalUnit)}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl bg-white border border-slate-200 p-3.5">
                    <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                      Profit Margin
                    </p>
                    <p
                      className={`font-display text-lg font-bold mt-1 tabular-nums ${
                        activeYear.profitMarginPct === null
                          ? 'text-slate-400'
                          : activeYear.profitMarginPct < 0
                            ? 'text-rose-600'
                            : 'text-[#0B1F3A]'
                      }`}
                    >
                      {formatPercent(activeYear.profitMarginPct, { decimals: 2 })}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {activeYear.hasAccounts ? 'Profit ÷ Revenue' : 'Not Available'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white border border-slate-200 p-3.5">
                    <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                      YoY Revenue Change
                    </p>
                    <p
                      className={`font-display text-lg font-bold mt-1 tabular-nums ${
                        activeYear.yoyStatus === 'distorted_unit_suspect'
                          ? 'text-amber-700'
                          : activeYear.yoyRevenuePct === null
                            ? 'text-slate-400 text-sm'
                            : activeYear.yoyRevenuePct < 0
                              ? 'text-rose-600'
                              : 'text-emerald-600'
                      }`}
                    >
                      {activeYear.yoyStatus === 'first_year'
                        ? 'Base Year'
                        : activeYear.yoyStatus === 'missing_prior_year'
                          ? 'Not Valid'
                          : activeYear.yoyStatus === 'missing_current_year'
                            ? 'N/A'
                            : formatPercent(activeYear.yoyRevenuePct, { signed: true })}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-tight line-clamp-2">
                      {activeYear.yoyStatus === 'distorted_unit_suspect'
                        ? 'Flagged unit label'
                        : activeYear.yoyStatus === 'missing_prior_year'
                          ? 'FY 2020-21 missing'
                          : activeYear.shareholders !== null
                            ? `${activeYear.shareholders} shareholders`
                            : 'Shareholders: N/A'}
                    </p>
                  </div>
                </div>

                {/* Corporate Events List for Selected FY */}
                <div className="rounded-xl bg-white border border-slate-200 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-blue-600" />
                      Governance &amp; Capital Events ({activeYear.events.length})
                    </h4>
                  </div>
                  {activeYear.events.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">
                      No additional governance, loan, or share-allotment filings recorded in this FY.
                    </p>
                  ) : (
                    <ul className="space-y-2.5">
                      {activeYear.events.map((ev) => (
                        <li
                          key={`${ev.id}-${ev.filed}`}
                          className={`rounded-lg border px-3 py-2.5 text-xs ${
                            ev.isAnomaly
                              ? 'bg-rose-50/70 border-rose-200'
                              : 'bg-slate-50/70 border-slate-200/80'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#0B1F3A] flex items-center gap-1">
                              {ev.isAnomaly ? (
                                <AlertTriangle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                              )}
                              {ev.summary}
                            </span>
                            <span className="text-[10px] font-mono text-slate-500 shrink-0">
                              {ev.id}
                            </span>
                          </div>
                          <p className="text-slate-600 mt-1 leading-relaxed">{ev.detail}</p>
                          <p className="text-[10px] text-slate-400 mt-1">
                            Filed: {formatIsoDateDisplay(ev.filed)}
                            {ev.originalFY === null && ' · source financial_year was null (mapped by date)'}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Prev / Next navigation buttons */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  {(() => {
                    const idx = years.findIndex((y) => y.fy === activeYear.fy);
                    const prev = idx > 0 ? years[idx - 1] : null;
                    const next = idx < years.length - 1 ? years[idx + 1] : null;
                    return (
                      <>
                        <button
                          type="button"
                          disabled={!prev}
                          onClick={() => prev && setSelectedFy(prev.fy)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        >
                          ← {prev ? prev.shortFy : 'Start'}
                        </button>
                        <button
                          type="button"
                          disabled={!next}
                          onClick={() => next && setSelectedFy(next.fy)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        >
                          {next ? next.shortFy : 'Latest'} <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>

          {/* Note linking to Data Issues */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <p>
              Note: Missing FY 2020-21 accounts are shown transparently as gaps — never estimated or replaced with zero.
            </p>
            <a
              href="#performance"
              className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
            >
              Jump to Interactive Charts
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
