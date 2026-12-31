import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  FileJson,
  Layers,
  AlertCircle,
} from 'lucide-react';
import { Reveal } from './Reveal';
import { SectionHeader } from './SectionHeader';
import {
  METHODOLOGY_ITEMS,
  RAW_DATASET,
  buildAuditedRawRecords,
  type AuditRowStatus,
} from '../data/financialData';
import { formatRawUnitValue } from '../lib/format';

type AuditFilter = 'all' | 'accounts' | 'issues';

const STATUS_BADGE: Record<AuditRowStatus, string> = {
  canonical: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  duplicate_removed: 'bg-rose-50 text-rose-700 border-rose-200',
  superseded: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  unit_flag: 'bg-amber-50 text-amber-800 border-amber-300',
  date_anomaly: 'bg-rose-50 text-rose-700 border-rose-200',
  delayed_filing: 'bg-amber-50 text-amber-800 border-amber-200',
  context_event: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function MethodologySection() {
  const [auditFilter, setAuditFilter] = useState<AuditFilter>('all');
  const [showTable, setShowTable] = useState(true);

  const auditedRows = useMemo(() => buildAuditedRawRecords(), []);

  const visibleRows = useMemo(() => {
    if (auditFilter === 'accounts') return auditedRows.filter((r) => r.raw.form === 'Accounts');
    if (auditFilter === 'issues') {
      return auditedRows.filter(
        (r) =>
          r.status === 'duplicate_removed' ||
          r.status === 'superseded' ||
          r.status === 'unit_flag' ||
          r.status === 'date_anomaly' ||
          r.status === 'delayed_filing' ||
          r.fyWasNull
      );
    }
    return auditedRows;
  }, [auditedRows, auditFilter]);

  const handleDownloadRaw = () => {
    const blob = new Blob([JSON.stringify(RAW_DATASET, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'filings.raw.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section id="methodology" className="py-16 sm:py-20 bg-white border-y border-slate-200/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Transparency & Rigor"
          title="Data Cleaning & Methodology"
          description="The original raw JSON file is preserved untouched. Every normalization, deduplication, revision override, and flag applied to produce the cleaned analysis is documented below."
          rightSlot={
            <button
              type="button"
              onClick={handleDownloadRaw}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-4 py-2.5 text-xs font-semibold text-[#0B1F3A] transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download Raw JSON
            </button>
          }
        />

        {/* Pipeline Summary Strip */}
        <Reveal>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[
              {
                label: 'Raw Records',
                value: '19 rows',
                sub: '10 Accounts · 3 Returns · 6 Events',
                icon: FileJson,
              },
              {
                label: 'Deduplicated & Restated',
                value: '8 canonical FYs',
                sub: '1 dup removed · 1 superseded kept',
                icon: Layers,
              },
              {
                label: 'Units Standardized',
                value: '3 → 1 unit',
                sub: 'Rupees, Lakhs & Crores → INR Lakhs',
                icon: Database,
              },
              {
                label: 'Unresolved Limitations',
                value: '4 open items',
                sub: 'S1239, FY20-21 gap, S1190, expenses',
                icon: AlertCircle,
              },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-[#F6F8FB] border border-slate-200 p-4"
                >
                  <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
                    <Icon className="h-4 w-4 text-blue-600" />
                    {stat.label}
                  </div>
                  <p className="font-display text-xl font-bold text-[#0B1F3A] mt-1.5">
                    {stat.value}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{stat.sub}</p>
                </div>
              );
            })}
          </div>
        </Reveal>

        {/* Formulas & Rules */}
        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div className="rounded-2xl bg-[#F6F8FB] border border-slate-200 p-5 sm:p-6">
              <h3 className="font-display text-base font-bold text-[#0B1F3A] mb-4">
                Calculation Methods &amp; Rules
              </h3>
              <dl className="space-y-3 text-xs sm:text-[13px]">
                {METHODOLOGY_ITEMS.map((item) => (
                  <div key={item.label} className="pb-2.5 border-b border-slate-200/70 last:border-0 last:pb-0">
                    <dt className="font-semibold text-[#0B1F3A]">{item.label}</dt>
                    <dd className="text-slate-600 mt-0.5 leading-relaxed">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="rounded-2xl bg-[#F6F8FB] border border-slate-200 p-5 sm:p-6">
              <h3 className="font-display text-base font-bold text-[#0B1F3A] mb-4">
                Data-Integrity Guarantees &amp; Open Limitations
              </h3>
              <ul className="space-y-2.5 text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                {[
                  'Missing values (like FY 2020-21) are never converted to zero or interpolated across chart lines.',
                  'Duplicate filings (S1081) and superseded revisions (S1166) are never summed together.',
                  'YoY growth is suppressed whenever the prior fiscal year is absent or negative.',
                  'Source filing S1239 ("lakhs") is never silently altered in default views — alternative crores scaling lives only behind an explicit, labeled Sensitivity toggle.',
                  'Unresolved: Confirm primary-source unit for S1239 (FY 2023-24), actual repayment date for loan S1190, missing FY 2020-21 statements, and itemized expense / balance-sheet schedules.',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>

        {/* Full Raw-vs-Cleaned Record Audit Log */}
        <Reveal>
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-[0_2px_10px_rgba(11,31,58,0.03)]">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-b border-slate-200 bg-slate-50/70">
              <div>
                <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                  Complete Raw Filing Audit Log (All 19 Source Rows)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Every record from <code className="font-mono text-[11px]">filings.raw.json</code> with its cleaning disposition
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-xs font-semibold">
                  {(
                    [
                      { id: 'all', label: 'All (19)' },
                      { id: 'accounts', label: 'Accounts (10)' },
                      { id: 'issues', label: 'Flagged' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setAuditFilter(tab.id);
                        setShowTable(true);
                      }}
                      className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                        auditFilter === tab.id
                          ? 'bg-white text-[#0B1F3A] shadow-xs'
                          : 'text-slate-600 hover:text-[#0B1F3A]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setShowTable((s) => !s)}
                  className="text-xs font-semibold text-blue-700 hover:underline px-2 cursor-pointer"
                >
                  {showTable ? 'Collapse' : 'Expand'}
                </button>
              </div>
            </div>

            {showTable && (
              <div className="subtle-scroll overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs min-w-[820px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] uppercase tracking-wider font-semibold">
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">ID</th>
                      <th className="py-2.5 px-3">Form</th>
                      <th className="py-2.5 px-3">Filed (Raw)</th>
                      <th className="py-2.5 px-3">FY</th>
                      <th className="py-2.5 px-3">Reported Figure</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Audit Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleRows.map((row) => (
                      <tr
                        key={`${row.rowIndex}-${row.raw.id}`}
                        className={`hover:bg-slate-50/80 ${
                          row.status === 'duplicate_removed' || row.status === 'date_anomaly'
                            ? 'bg-rose-50/35'
                            : row.status === 'unit_flag' || row.status === 'delayed_filing'
                              ? 'bg-amber-50/35'
                              : row.status === 'superseded'
                                ? 'bg-indigo-50/30'
                                : ''
                        }`}
                      >
                        <td className="py-2.5 px-3 text-slate-400 tabular-nums">{row.rowIndex}</td>
                        <td className="py-2.5 px-3 font-mono font-semibold text-[#0B1F3A]">
                          {row.raw.id}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                          {row.raw.form}
                        </td>
                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                          <span className={row.dateReformatted ? 'text-amber-800 font-semibold' : 'text-slate-600'}>
                            {row.raw.filed}
                          </span>
                          {row.dateReformatted && (
                            <span className="block text-[10px] text-slate-400">
                              → {row.normalizedDate}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {row.raw.financial_year ? (
                            <span className="font-medium text-[#0B1F3A]">{row.raw.financial_year}</span>
                          ) : (
                            <span className="text-slate-400 italic">
                              null ({row.mappedFY})
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap tabular-nums text-slate-700">
                          {row.raw.form === 'Accounts' && row.raw.revenue !== undefined && row.raw.profit !== undefined && row.raw.unit ? (
                            <span>
                              Rev {formatRawUnitValue(row.raw.revenue, row.raw.unit)} / P {formatRawUnitValue(row.raw.profit, row.raw.unit)}
                            </span>
                          ) : row.raw.raised_inr !== undefined ? (
                            <span>Raised ₹{row.raw.raised_inr.toLocaleString('en-IN')}</span>
                          ) : row.raw.amount_inr !== undefined ? (
                            <span>₹{row.raw.amount_inr.toLocaleString('en-IN')}</span>
                          ) : row.raw.capital_inr !== undefined ? (
                            <span>Capital ₹{row.raw.capital_inr.toLocaleString('en-IN')}</span>
                          ) : row.raw.shareholders !== undefined ? (
                            <span>{row.raw.shareholders} shareholders</span>
                          ) : row.raw.name ? (
                            <span>{row.raw.name}</span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_BADGE[row.status]}`}
                          >
                            {row.statusLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 max-w-xs leading-snug">
                          {row.auditNote}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
