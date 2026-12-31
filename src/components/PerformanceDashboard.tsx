import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  Download,
  Filter,
  Info,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Reveal } from './Reveal';
import { SectionHeader } from './SectionHeader';
import type { AnalysisBasis, YearRecord } from '../data/financialData';
import {
  convertFromLakhs,
  formatAxisValue,
  formatMoney,
  formatPercent,
  formatRawUnitValue,
  unitLabel,
  type DisplayUnit,
} from '../lib/format';

interface PerformanceDashboardProps {
  years: YearRecord[];
  unit: DisplayUnit;
  onUnitChange: (unit: DisplayUnit) => void;
  basis: AnalysisBasis;
  onBasisChange: (basis: AnalysisBasis) => void;
}

type RangePreset = 'all' | 'early' | 'growth';
type SortField = 'fy' | 'revenue' | 'profit' | 'margin';

export function PerformanceDashboard({
  years,
  unit,
  onUnitChange,
  basis,
  onBasisChange,
}: PerformanceDashboardProps) {
  const [rangePreset, setRangePreset] = useState<RangePreset>('all');
  const [sortField, setSortField] = useState<SortField>('fy');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const shortU = unitLabel(unit, true);

  const filteredYears = useMemo(() => {
    if (rangePreset === 'early') return years.filter((y) => y.startYear <= 2019);
    if (rangePreset === 'growth') return years.filter((y) => y.startYear >= 2021);
    return years;
  }, [years, rangePreset]);

  const chartData = useMemo(
    () =>
      filteredYears.map((y) => ({
        fy: y.fy,
        label: y.shortFy,
        revenue: y.revenueLakhs !== null ? convertFromLakhs(y.revenueLakhs, unit) : null,
        profit: y.profitLakhs !== null ? convertFromLakhs(y.profitLakhs, unit) : null,
        costs: y.impliedCostsLakhs !== null ? convertFromLakhs(y.impliedCostsLakhs, unit) : null,
        margin: y.profitMarginPct,
        rawRevenueLakhs: y.revenueLakhs,
        rawProfitLakhs: y.profitLakhs,
        rawCostsLakhs: y.impliedCostsLakhs,
        hasAccounts: y.hasAccounts,
        flagged: y.fy === '2023-24' && basis === 'strict',
        yoyNote: y.yoyNote,
      })),
    [filteredYears, unit, basis]
  );

  const sortedTableRows = useMemo(() => {
    const copy = [...filteredYears];
    copy.sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      if (sortField === 'fy') return (a.startYear - b.startYear) * dir;
      const getVal = (row: YearRecord): number => {
        if (sortField === 'revenue') return row.revenueLakhs ?? -Infinity;
        if (sortField === 'profit') return row.profitLakhs ?? -Infinity;
        return row.profitMarginPct ?? -Infinity;
      };
      return (getVal(a) - getVal(b)) * dir;
    });
    return copy;
  }, [filteredYears, sortField, sortDir]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'fy' ? 'asc' : 'desc');
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Financial Year',
      'Filing ID',
      'Filed Date',
      'Original Unit',
      'Original Revenue',
      'Original Profit',
      'Normalized Revenue (INR Lakhs)',
      'Normalized Profit (INR Lakhs)',
      'Implied Total Costs (INR Lakhs)',
      'Profit Margin (%)',
      'YoY Revenue Growth (%)',
      'Shareholders',
      'Basis Note',
    ];
    const lines = years.map((y) => [
      y.fy,
      y.filingId ?? 'MISSING',
      y.filedDate ?? 'MISSING',
      y.originalUnit ?? 'MISSING',
      y.originalRevenue ?? '',
      y.originalProfit ?? '',
      y.revenueLakhs ?? '',
      y.profitLakhs ?? '',
      y.impliedCostsLakhs ?? '',
      y.profitMarginPct ?? '',
      y.yoyStatus === 'valid' || y.yoyStatus === 'distorted_unit_suspect'
        ? y.yoyRevenuePct ?? ''
        : 'N/A',
      y.shareholders ?? 'N/A',
      `"${(y.isHypotheticalAdjusted ? 'HYPOTHETICAL_S1239_CRORES: ' : '') + y.yoyNote.replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...lines.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tarangini_packaging_cleaned_${basis}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section id="performance" className="py-16 sm:py-20 bg-[#F6F8FB]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Financial Performance"
          title="Interactive Financial Dashboard"
          description="Every chart reads from the same validated dataset. Hover any point for exact figures, filter by era, switch currency units, or test the flagged FY 2023-24 unit hypothesis."
        />

        {/* Control Bar */}
        <div className="mb-6 rounded-2xl bg-white border border-slate-200 p-4 shadow-[0_1px_6px_rgba(11,31,58,0.03)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Period Filter */}
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-400" />
              <div
                role="group"
                aria-label="Filter chart timeframe"
                className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs font-semibold"
              >
                {(
                  [
                    { id: 'all', label: 'All Years' },
                    { id: 'early', label: 'FY16–FY20' },
                    { id: 'growth', label: 'FY21–FY25' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRangePreset(item.id)}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      rangePreset === item.id
                        ? 'bg-white text-[#0B1F3A] shadow-xs'
                        : 'text-slate-600 hover:text-[#0B1F3A]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Unit Switch */}
            <div
              role="group"
              aria-label="Chart currency unit"
              className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs font-semibold"
            >
              {(['lakhs', 'crores'] as DisplayUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => onUnitChange(u)}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    unit === u
                      ? 'bg-[#0B1F3A] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  ₹ {u === 'lakhs' ? 'Lakhs' : 'Crores'}
                </button>
              ))}
            </div>
          </div>

          {/* Data Basis Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-slate-400 hidden sm:block" />
            <div
              role="group"
              aria-label="FY 2023-24 unit basis comparison"
              className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs font-semibold"
            >
              <button
                type="button"
                onClick={() => onBasisChange('strict')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  basis === 'strict'
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                Strict As-Filed
              </button>
              <button
                type="button"
                onClick={() => onBasisChange('sensitivity_s1239_crores')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  basis === 'sensitivity_s1239_crores'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                Test: FY23-24 in Crores
              </button>
            </div>
          </div>
        </div>

        {/* Sensitivity Mode Disclosure Banner */}
        {basis === 'sensitivity_s1239_crores' && (
          <div className="mb-6 rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-xs sm:text-sm text-amber-950 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <p>
              <strong className="font-semibold">Unverified Sensitivity View Active:</strong>{' '}
              Showing FY 2023-24 (S1239) scaled ×100 as <strong>Crores</strong> (₹891.0 L / ₹8.91 Cr revenue, ₹77.0 L / ₹0.77 Cr profit) to demonstrate how a single unit-label typo alters the trend. The original file still lists <code className="font-mono text-xs bg-amber-100 px-1 rounded">&quot;unit&quot;: &quot;lakhs&quot;</code> — switch back to <strong>Strict As-Filed</strong> for verified reporting figures.
            </p>
          </div>
        )}

        {/* 2x2 Interactive Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart 1: Revenue Over the Years */}
          <Reveal>
            <div className="h-full rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-[0_2px_10px_rgba(11,31,58,0.03)] flex flex-col">
              <div className="flex items-start justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#0B1F3A]">
                    Revenue Over the Years
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Annual sales in INR {shortU} · Broken line marks missing FY 2020-21
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                  Line Chart
                </span>
              </div>

              <div className="h-64 sm:h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#475569', fontSize: 11 }}
                      axisLine={{ stroke: '#CBD5E1' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#475569', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v: number) => formatAxisValue(v, unit)}
                      width={62}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload as (typeof chartData)[number];
                        return (
                          <div className="rounded-xl bg-[#0B1F3A] text-white px-3.5 py-2.5 text-xs shadow-xl max-w-[230px]">
                            <p className="font-semibold text-blue-200">FY {d.fy}</p>
                            <p className="mt-1 font-bold text-sm tabular-nums">
                              {d.hasAccounts
                                ? formatMoney(d.rawRevenueLakhs, unit)
                                : 'Missing Filing'}
                            </p>
                            {d.flagged && (
                              <p className="mt-1 text-amber-300 leading-snug">
                                Flagged: listed as &quot;lakhs&quot; — verify if crores.
                              </p>
                            )}
                            {!d.hasAccounts && (
                              <p className="mt-1 text-slate-300">No Accounts submitted.</p>
                            )}
                          </div>
                        );
                      }}
                    />
                    <Legend
                      formatter={() => `Revenue (₹ ${shortU})`}
                      wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue"
                      stroke="#2563EB"
                      strokeWidth={2.6}
                      connectNulls={false}
                      dot={(props) => {
                        const { cx, cy, index, payload } = props as {
                          cx?: number;
                          cy?: number;
                          index?: number;
                          payload?: (typeof chartData)[number];
                        };
                        if (cx === undefined || cy === undefined || payload?.revenue === null) {
                          return <g key={`rev-empty-${index ?? 'x'}`} />;
                        }
                        const isFlag = payload?.flagged;
                        return (
                          <circle
                            key={payload?.fy ?? index}
                            cx={cx}
                            cy={cy}
                            r={isFlag ? 6 : 4}
                            fill={isFlag ? '#F59E0B' : '#2563EB'}
                            stroke="#FFFFFF"
                            strokeWidth={2}
                          />
                        );
                      }}
                      activeDot={{ r: 6, strokeWidth: 2, stroke: '#FFFFFF' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                <strong className="text-[#0B1F3A]">What this means:</strong>{' '}
                {basis === 'strict'
                  ? 'Revenue climbed strongly from ₹18.4 L (FY 2016-17) to ₹1,124.6 L (FY 2024-25). The sharp V-shaped plunge in FY 2023-24 (amber dot) is almost certainly caused by a unit-label error rather than a real collapse.'
                  : 'With FY 2023-24 hypothetically scaled to crores (₹891.0 L), revenue traces a smooth upward trajectory across every single recovery year since FY 2019-20.'}
              </p>
            </div>
          </Reveal>

          {/* Chart 2: Profit and Loss Over the Years */}
          <Reveal delayMs={60}>
            <div className="h-full rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-[0_2px_10px_rgba(11,31,58,0.03)] flex flex-col">
              <div className="flex items-start justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#0B1F3A]">
                    Profit &amp; Loss Over the Years
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Net profit (green) vs net loss (red) in INR {shortU}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  Bar Chart
                </span>
              </div>

              <div className="h-64 sm:h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#475569', fontSize: 11 }}
                      axisLine={{ stroke: '#CBD5E1' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#475569', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v: number) => formatAxisValue(v, unit)}
                      width={62}
                    />
                    <ReferenceLine y={0} stroke="#0F172A" strokeWidth={1} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload as (typeof chartData)[number];
                        const isNeg = (d.rawProfitLakhs ?? 0) < 0;
                        return (
                          <div className="rounded-xl bg-[#0B1F3A] text-white px-3.5 py-2.5 text-xs shadow-xl">
                            <p className="font-semibold text-blue-200">FY {d.fy}</p>
                            <p
                              className={`mt-1 font-bold text-sm tabular-nums ${
                                !d.hasAccounts
                                  ? 'text-slate-300'
                                  : isNeg
                                    ? 'text-rose-300'
                                    : 'text-emerald-300'
                              }`}
                            >
                              {d.hasAccounts
                                ? formatMoney(d.rawProfitLakhs, unit, { signed: true })
                                : 'Missing Filing'}
                            </p>
                            {d.hasAccounts && (
                              <p className="mt-0.5 text-slate-300 tabular-nums">
                                Margin: {formatPercent(d.margin, { decimals: 2 })}
                              </p>
                            )}
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="profit" radius={[4, 4, 0, 0]} maxBarSize={42}>
                      {chartData.map((entry) => (
                        <Cell
                          key={entry.fy}
                          fill={
                            entry.profit === null
                              ? 'transparent'
                              : entry.profit < 0
                                ? '#DC2626'
                                : entry.flagged
                                  ? '#F59E0B'
                                  : '#059669'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed space-y-1.5">
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-medium text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" /> Profit
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-rose-600" /> Genuine Loss
                  </span>
                  {basis === 'strict' && (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" /> Flagged Unit
                    </span>
                  )}
                </div>
                <p>
                  <strong className="text-[#0B1F3A]">What this means:</strong>{' '}
                  The company recorded real losses in FY 2016-17 (-₹3.1 L) and FY 2019-20 (-₹22.6 L), then rebounded decisively to earn ₹102.3 L (₹1.02 Cr) in FY 2024-25.
                </p>
              </div>
            </div>
          </Reveal>

          {/* Chart 3: Revenue vs Implied Total Costs */}
          <Reveal>
            <div className="h-full rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-[0_2px_10px_rgba(11,31,58,0.03)] flex flex-col">
              <div className="flex items-start justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#0B1F3A]">
                    Revenue vs Implied Total Costs
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Derived: Costs = Revenue − Profit (itemized expenses Not Available)
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                  Derived
                </span>
              </div>

              <div className="h-64 sm:h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#475569', fontSize: 11 }}
                      axisLine={{ stroke: '#CBD5E1' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#475569', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v: number) => formatAxisValue(v, unit)}
                      width={62}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload as (typeof chartData)[number];
                        const exceeds =
                          d.rawCostsLakhs !== null &&
                          d.rawRevenueLakhs !== null &&
                          d.rawCostsLakhs > d.rawRevenueLakhs;
                        return (
                          <div className="rounded-xl bg-[#0B1F3A] text-white px-3.5 py-2.5 text-xs shadow-xl">
                            <p className="font-semibold text-blue-200">FY {d.fy}</p>
                            {d.hasAccounts ? (
                              <div className="mt-1 space-y-0.5 tabular-nums">
                                <p>Revenue: {formatMoney(d.rawRevenueLakhs, unit)}</p>
                                <p className="text-slate-300">
                                  Implied Costs: {formatMoney(d.rawCostsLakhs, unit)}
                                </p>
                                {exceeds && (
                                  <p className="text-rose-300 font-semibold pt-0.5">
                                    Costs exceeded revenue (loss year)
                                  </p>
                                )}
                              </div>
                            ) : (
                              <p className="mt-1 text-slate-300">Missing Filing</p>
                            )}
                          </div>
                        );
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                    <Bar
                      dataKey="revenue"
                      name={`Revenue (₹ ${shortU})`}
                      fill="#0B1F3A"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={24}
                    />
                    <Bar
                      dataKey="costs"
                      name={`Implied Costs (₹ ${shortU})`}
                      fill="#94A3B8"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={24}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed flex items-start gap-1.5">
                <Info className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#0B1F3A]">What this means:</strong>{' '}
                  Implied costs exceeded revenue only in FY 2016-17 (₹21.5 L vs ₹18.4 L) and FY 2019-20 (₹220.9 L vs ₹198.3 L). Because itemized operating expenses, interest, and taxes are not in the JSON file, this figure represents the net gap between revenue and reported profit.
                </span>
              </p>
            </div>
          </Reveal>

          {/* Chart 4: Profit Margin Trend (%) */}
          <Reveal delayMs={60}>
            <div className="h-full rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-[0_2px_10px_rgba(11,31,58,0.03)] flex flex-col">
              <div className="flex items-start justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#0B1F3A]">
                    Profit Margin Trend (%)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Unit-invariant ratio (Profit ÷ Revenue × 100)
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                  Unit-Invariant
                </span>
              </div>

              <div className="h-64 sm:h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#475569', fontSize: 11 }}
                      axisLine={{ stroke: '#CBD5E1' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#475569', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v: number) => `${v}%`}
                      domain={[-22, 14]}
                      width={48}
                    />
                    <ReferenceLine y={0} stroke="#0F172A" strokeDasharray="4 4" />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload as (typeof chartData)[number];
                        return (
                          <div className="rounded-xl bg-[#0B1F3A] text-white px-3.5 py-2.5 text-xs shadow-xl">
                            <p className="font-semibold text-blue-200">FY {d.fy}</p>
                            <p
                              className={`mt-1 font-bold text-sm tabular-nums ${
                                !d.hasAccounts
                                  ? 'text-slate-300'
                                  : (d.margin ?? 0) < 0
                                    ? 'text-rose-300'
                                    : 'text-emerald-300'
                              }`}
                            >
                              {d.hasAccounts
                                ? formatPercent(d.margin, { signed: true, decimals: 2 })
                                : 'Missing Filing'}
                            </p>
                            {d.fy === '2023-24' && (
                              <p className="mt-0.5 text-blue-200">
                                Same 8.64% whether lakhs or crores.
                              </p>
                            )}
                          </div>
                        );
                      }}
                    />
                    <Legend
                      formatter={() => 'Profit Margin (%)'}
                      wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="margin"
                      stroke="#059669"
                      strokeWidth={2.6}
                      connectNulls={false}
                      dot={(props) => {
                        const { cx, cy, index, payload } = props as {
                          cx?: number;
                          cy?: number;
                          index?: number;
                          payload?: (typeof chartData)[number];
                        };
                        if (cx === undefined || cy === undefined || payload?.margin === null) {
                          return <g key={`mgn-empty-${index ?? 'x'}`} />;
                        }
                        const isNeg = (payload?.margin ?? 0) < 0;
                        return (
                          <circle
                            key={payload?.fy ?? index}
                            cx={cx}
                            cy={cy}
                            r={4.5}
                            fill={isNeg ? '#DC2626' : '#059669'}
                            stroke="#FFFFFF"
                            strokeWidth={2}
                          />
                        );
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                <strong className="text-[#0B1F3A]">Why this chart is crucial:</strong>{' '}
                Notice how smoothly FY 2023-24 sits at <strong>8.64%</strong> between FY 2022-23 (8.46%) and FY 2024-25 (9.10%)! Because margin divides profit by revenue, unit mistakes cancel out — giving the clearest evidence that the underlying business kept improving.
              </p>
            </div>
          </Reveal>
        </div>

        {/* 5. Year-by-Year Financial Comparison Table */}
        <Reveal delayMs={90}>
          <div className="mt-6 rounded-2xl bg-white border border-slate-200/90 shadow-[0_2px_10px_rgba(11,31,58,0.03)] overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-200">
              <div>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#0B1F3A]">
                  Year-by-Year Financial Comparison
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Normalized INR {shortU} alongside original as-filed values and validation flags
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] transition-colors cursor-pointer shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Export Cleaned CSV
              </button>
            </div>

            <div className="subtle-scroll overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-[13px] min-w-[820px]">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-500 font-semibold text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => toggleSort('fy')}
                        className="inline-flex items-center gap-1 hover:text-[#0B1F3A] cursor-pointer"
                      >
                        FY <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">Original As-Filed</th>
                    <th className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('revenue')}
                        className="inline-flex items-center gap-1 hover:text-[#0B1F3A] cursor-pointer ml-auto"
                      >
                        Revenue (₹ {shortU}) <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4 text-right">YoY %</th>
                    <th className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('profit')}
                        className="inline-flex items-center gap-1 hover:text-[#0B1F3A] cursor-pointer ml-auto"
                      >
                        Profit / Loss <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4 text-right">Implied Costs</th>
                    <th className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('margin')}
                        className="inline-flex items-center gap-1 hover:text-[#0B1F3A] cursor-pointer ml-auto"
                      >
                        Margin <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">Status / Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedTableRows.map((row) => {
                    const isMissing = !row.hasAccounts;
                    const isLoss = row.profitLakhs !== null && row.profitLakhs < 0;
                    const isSuspect = row.fy === '2023-24' && basis === 'strict';
                    return (
                      <tr
                        key={row.fy}
                        className={`transition-colors hover:bg-slate-50/80 ${
                          isMissing
                            ? 'bg-amber-50/35'
                            : isSuspect
                              ? 'bg-amber-50/30'
                              : ''
                        }`}
                      >
                        <td className="py-3 px-4 font-semibold text-[#0B1F3A] whitespace-nowrap">
                          {row.fy}
                          {row.filingId && (
                            <span className="ml-1.5 text-[11px] font-mono font-normal text-slate-400">
                              {row.filingId}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                          {row.originalRevenue !== null && row.originalUnit ? (
                            <>
                              {formatRawUnitValue(row.originalRevenue, row.originalUnit)}{' '}
                              <span className="text-[11px] text-slate-400">({row.originalUnit})</span>
                            </>
                          ) : (
                            <span className="text-amber-700 font-medium">Not Available</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold tabular-nums text-[#0B1F3A] whitespace-nowrap">
                          {formatMoney(row.revenueLakhs, unit)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right tabular-nums whitespace-nowrap font-medium ${
                            row.yoyStatus === 'distorted_unit_suspect'
                              ? 'text-amber-700'
                              : row.yoyRevenuePct === null
                                ? 'text-slate-400'
                                : row.yoyRevenuePct < 0
                                  ? 'text-rose-600'
                                  : 'text-emerald-700'
                          }`}
                        >
                          {row.yoyStatus === 'first_year'
                            ? 'Base'
                            : row.yoyStatus === 'missing_prior_year'
                              ? 'N/A (Gap)'
                              : row.yoyStatus === 'missing_current_year'
                                ? '—'
                                : row.yoyStatus === 'distorted_unit_suspect'
                                  ? `${formatPercent(row.yoyRevenuePct, { signed: true })}*`
                                  : formatPercent(row.yoyRevenuePct, { signed: true })}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap ${
                            isMissing
                              ? 'text-slate-400'
                              : isLoss
                                ? 'text-rose-600'
                                : 'text-emerald-700'
                          }`}
                        >
                          {formatMoney(row.profitLakhs, unit, { signed: true })}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-slate-600 whitespace-nowrap">
                          {formatMoney(row.impliedCostsLakhs, unit)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right tabular-nums font-medium whitespace-nowrap ${
                            isMissing
                              ? 'text-slate-400'
                              : isLoss
                                ? 'text-rose-600'
                                : 'text-[#0B1F3A]'
                          }`}
                        >
                          {formatPercent(row.profitMarginPct, { decimals: 2 })}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {isMissing ? (
                            <span className="inline-flex rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[11px] font-semibold">
                              Missing Filing
                            </span>
                          ) : row.isHypotheticalAdjusted ? (
                            <span className="inline-flex rounded-full bg-amber-100 text-amber-900 px-2 py-0.5 text-[11px] font-semibold">
                              Hypothetical (×100)
                            </span>
                          ) : isSuspect ? (
                            <span className="inline-flex rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[11px] font-semibold">
                              Verify Unit Label
                            </span>
                          ) : row.fy === '2021-22' ? (
                            <span className="inline-flex rounded-full bg-indigo-50 text-indigo-700 px-2 py-0.5 text-[11px] font-semibold">
                              Revised S1171
                            </span>
                          ) : row.fy === '2018-19' ? (
                            <span className="inline-flex rounded-full bg-blue-50 text-blue-700 px-2 py-0.5 text-[11px] font-semibold">
                              Deduped S1081
                            </span>
                          ) : isLoss ? (
                            <span className="inline-flex rounded-full bg-rose-50 text-rose-700 px-2 py-0.5 text-[11px] font-semibold">
                              Genuine Loss
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[11px] font-semibold">
                              Verified
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="px-5 py-3 bg-slate-50/60 border-t border-slate-100 text-[11px] text-slate-500">
              * YoY % figures flagged with an asterisk are distorted by the suspected FY 2023-24 unit label (&quot;lakhs&quot;). Itemized operating expenses are Not Available; Implied Costs = Revenue − Profit.
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
