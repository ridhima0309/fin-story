import { useState } from 'react';
import {
  AlertTriangle,
  Bug,
  CheckCircle2,
  ShieldAlert,
  TrendingDown,
} from 'lucide-react';
import { Reveal } from './Reveal';
import { SectionHeader } from './SectionHeader';
import { DATA_FINDINGS, type IssueCategory } from '../data/financialData';

type FilterTab = 'all' | IssueCategory;

const CATEGORY_META: Record<
  IssueCategory,
  { label: string; shortLabel: string; badge: string; border: string; icon: typeof Bug }
> = {
  data_quality: {
    label: 'Data-Quality Error',
    shortLabel: 'Data Errors',
    badge: 'bg-blue-50 text-blue-800 border-blue-200',
    border: 'border-l-blue-600',
    icon: Bug,
  },
  needs_verification: {
    label: 'Needs Verification',
    shortLabel: 'Verify / Gaps',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    border: 'border-l-amber-500',
    icon: AlertTriangle,
  },
  financial_warning: {
    label: 'Financial Warning Sign',
    shortLabel: 'Financial Risks',
    badge: 'bg-rose-50 text-rose-800 border-rose-200',
    border: 'border-l-rose-500',
    icon: TrendingDown,
  },
};

export function DataIssues() {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');

  const counts = {
    all: DATA_FINDINGS.length,
    data_quality: DATA_FINDINGS.filter((d) => d.category === 'data_quality').length,
    needs_verification: DATA_FINDINGS.filter((d) => d.category === 'needs_verification').length,
    financial_warning: DATA_FINDINGS.filter((d) => d.category === 'financial_warning').length,
  };

  const visible =
    activeTab === 'all'
      ? DATA_FINDINGS
      : DATA_FINDINGS.filter((d) => d.category === activeTab);

  return (
    <section id="data-issues" className="py-16 sm:py-20 bg-white border-y border-slate-200/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Forensic Review"
          title="What We Found in the Data"
          description="Raw corporate filings rarely arrive clean. Below we separate actual data-quality errors, unusual values needing verification, and genuine business warning signs — without confusing a real loss for a spreadsheet bug."
        />

        {/* Clear 3-Bucket Explainer Cards */}
        <Reveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {(
              [
                {
                  id: 'data_quality',
                  title: `${counts.data_quality} Data-Quality Errors`,
                  desc: 'Duplicates, mixed units, superseded revisions, date formats, and impossible date sequences.',
                  tone: 'bg-blue-50/70 border-blue-200/80 text-blue-900',
                  iconColor: 'text-blue-700',
                  icon: Bug,
                },
                {
                  id: 'needs_verification',
                  title: `${counts.needs_verification} Items Needing Verification`,
                  desc: 'Suspected FY 2023-24 unit mislabel, missing FY 2020-21, missing returns, and unavailable balance sheets.',
                  tone: 'bg-amber-50/70 border-amber-200/80 text-amber-950',
                  iconColor: 'text-amber-700',
                  icon: AlertTriangle,
                },
                {
                  id: 'financial_warning',
                  title: `${counts.financial_warning} Genuine Financial Warnings`,
                  desc: 'Real operating losses (FY 2016-17, FY 2019-20) and elevated loan-to-equity leverage — NOT data errors.',
                  tone: 'bg-rose-50/70 border-rose-200/80 text-rose-950',
                  iconColor: 'text-rose-700',
                  icon: ShieldAlert,
                },
              ] as const
            ).map((bucket) => {
              const Icon = bucket.icon;
              const isSelected = activeTab === bucket.id;
              return (
                <button
                  key={bucket.id}
                  type="button"
                  onClick={() => setActiveTab(isSelected ? 'all' : bucket.id)}
                  className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${bucket.tone} ${
                    isSelected ? 'ring-2 ring-offset-1 ring-[#0B1F3A] shadow-sm' : 'hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-display font-bold text-sm">
                      <Icon className={`h-4 w-4 ${bucket.iconColor}`} />
                      {bucket.title}
                    </span>
                    <span className="text-[11px] font-semibold underline opacity-75">
                      {isSelected ? 'Showing' : 'Filter'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed opacity-90">{bucket.desc}</p>
                </button>
              );
            })}
          </div>
        </Reveal>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          {(
            [
              { id: 'all', label: `All Findings (${counts.all})` },
              { id: 'data_quality', label: `Data-Quality Errors (${counts.data_quality})` },
              { id: 'needs_verification', label: `Needs Verification (${counts.needs_verification})` },
              { id: 'financial_warning', label: `Financial Warnings (${counts.financial_warning})` },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setActiveTab(pill.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                activeTab === pill.id
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-[#0B1F3A]'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* Finding Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visible.map((item, idx) => {
            const meta = CATEGORY_META[item.category];
            const Icon = meta.icon;
            return (
              <Reveal key={item.id} delayMs={Math.min(idx * 35, 210)}>
                <article
                  className={`h-full rounded-2xl bg-[#F8FAFC] border border-slate-200 border-l-4 ${meta.border} p-5 flex flex-col justify-between transition-shadow hover:shadow-md`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                      >
                        <Icon className="h-3 w-3" />
                        {meta.label}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {item.id} · {item.severity.toUpperCase()}
                      </span>
                    </div>

                    <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                      {item.title}
                    </h3>
                    <p className="text-xs font-medium text-slate-500 mt-1">
                      Affected: <span className="text-slate-700">{item.affected}</span>
                    </p>

                    <dl className="mt-4 space-y-2.5 text-xs sm:text-[13px] leading-relaxed">
                      <div>
                        <dt className="font-semibold text-[#0B1F3A]">What the problem is:</dt>
                        <dd className="text-slate-600 mt-0.5">{item.whatHappened}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#0B1F3A]">Why it matters:</dt>
                        <dd className="text-slate-600 mt-0.5">{item.whyItMatters}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/80 space-y-2">
                    <div className="flex items-start gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>
                        <strong className="font-semibold text-[#0B1F3A]">How handled:</strong>{' '}
                        {item.howHandled}
                      </span>
                    </div>
                    {item.verifiedFact && (
                      <p className="rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-[11px] font-medium text-slate-700">
                        {item.verifiedFact}
                      </p>
                    )}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
