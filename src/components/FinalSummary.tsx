import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { Reveal } from './Reveal';
import { RAW_DATASET, type KpiSummary } from '../data/financialData';
import { formatMoney, type DisplayUnit } from '../lib/format';

interface FinalSummaryProps {
  kpis: KpiSummary;
  unit: DisplayUnit;
}

export function FinalSummary({ kpis, unit }: FinalSummaryProps) {
  const answers = [
    {
      q: 'Is the company growing or declining?',
      verdict: 'Strongly Growing',
      tone: 'text-emerald-300',
      text: `Yes — growing decisively. From FY 2016-17 to FY 2024-25, revenue expanded ${kpis.firstToLatestMultiple.toFixed(1)}× (67.2% CAGR). Even ignoring the flagged FY 2023-24 unit anomaly, sales climbed +76.3% over the two years from FY 2022-23 to FY 2024-25.`,
      icon: TrendingUp,
    },
    {
      q: 'Is it profitable or making losses?',
      verdict: 'Consistently Profitable',
      tone: 'text-emerald-300',
      text: `Profitable in ${kpis.profitableYearsCount} of ${kpis.reportedYearsCount} reported years, generating ${formatMoney(kpis.totalProfitLakhs, unit)} cumulative net profit. Its two loss years (FY 2016-17 and FY 2019-20) are both well behind it.`,
      icon: CheckCircle2,
    },
    {
      q: 'What are its strongest financial indicators?',
      verdict: 'Scale & Margin Expansion',
      tone: 'text-blue-300',
      text: `Record FY 2024-25 revenue (${formatMoney(kpis.latestRevenueLakhs, unit)}), record net profit (${formatMoney(kpis.latestProfitLakhs, unit)}), and a steadily expanding profit margin (7.22% → 8.46% → 8.64% → 9.10%) that held firm even through the filing anomaly.`,
      icon: ShieldCheck,
    },
    {
      q: 'What are its biggest concerns?',
      verdict: 'Filing Integrity & Blind Spots',
      tone: 'text-amber-300',
      text: `Data governance lags behind business growth: missing FY 2020-21 accounts, suspected FY 2023-24 unit mislabel (S1239), reversed loan repayment date (S1190), no itemized expense/balance-sheet visibility, and historical sensitivity to cost spikes (FY 2019-20).`,
      icon: AlertTriangle,
    },
    {
      q: 'Overall financial position from available data?',
      verdict: 'Healthy Trajectory · Verify Gaps',
      tone: 'text-blue-200',
      text: `Operationally, Tarangini Packaging shows the profile of a scaling, profitable business with improving margins. However, because assets, liabilities, cash flows, and debt balances are Not Available — and key filings need verification — a complete credit or investment decision still requires audited full statements.`,
      icon: Compass,
    },
  ];

  return (
    <>
      <section className="py-16 sm:py-20 bg-[#0B1F3A] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-300 mb-2">
                Final Company Summary
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Bottom Line for Non-Technical Readers
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-300 leading-relaxed">
                Five clear answers based strictly on the verified annual filings provided in this project.
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {answers.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Reveal
                  key={item.q}
                  delayMs={idx * 45}
                  className={idx === 4 ? 'md:col-span-2 lg:col-span-2' : ''}
                >
                  <article className="h-full rounded-2xl bg-white/[0.06] border border-white/12 p-5 sm:p-6 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${item.tone}`}>
                          <Icon className="h-4 w-4" />
                          {item.verdict}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-white leading-snug">
                        {item.q}
                      </h3>
                      <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                        {item.text}
                      </p>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="bg-[#071529] border-t border-white/10 text-slate-400">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4 text-xs">
          <div className="space-y-1">
            <p className="font-semibold text-slate-200">
              {RAW_DATASET.company} — Financial Storytelling Report
            </p>
            <p className="text-slate-400">
              Source disclosure: <span className="italic">&ldquo;{RAW_DATASET.note}&rdquo;</span> · Built strictly from <code className="font-mono text-slate-300">filings.json</code> (19 records).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-slate-300">
            <a href="#overview" className="hover:text-white transition-colors">Overview</a>
            <a href="#history" className="hover:text-white transition-colors">History</a>
            <a href="#performance" className="hover:text-white transition-colors">Charts</a>
            <a href="#data-issues" className="hover:text-white transition-colors">Data Issues</a>
            <a href="#methodology" className="hover:text-white transition-colors">Methodology</a>
          </div>
        </div>
      </footer>
    </>
  );
}
