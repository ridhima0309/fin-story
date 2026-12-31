import rawSource from './filings.raw.json';

export type MonetaryUnit = 'rupees' | 'lakhs' | 'crores';
export type AnalysisBasis = 'strict' | 'sensitivity_s1239_crores';

export interface RawFilingRecord {
  id: string;
  form: string;
  filed: string;
  financial_year: string | null;
  unit?: MonetaryUnit;
  revenue?: number;
  profit?: number;
  directors?: string[];
  capital_inr?: number;
  shareholders?: number;
  shares?: number;
  raised_inr?: number;
  lender?: string;
  amount_inr?: number;
  name?: string;
  note?: string;
}

export interface RawDataset {
  note: string;
  company: string;
  filings: RawFilingRecord[];
}

export const RAW_DATASET = rawSource as RawDataset;

const UNIT_TO_LAKHS: Record<MonetaryUnit, number> = {
  rupees: 1e-5,
  lakhs: 1,
  crores: 100,
};

/** Normalize DD/MM/YYYY to ISO YYYY-MM-DD while preserving the original string separately. */
function normalizeDate(dateStr: string): { normalized: string; wasReformatted: boolean } {
  const ddmmyyyy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dateStr);
  if (ddmmyyyy) {
    const [, dd, mm, yyyy] = ddmmyyyy;
    return { normalized: `${yyyy}-${mm}-${dd}`, wasReformatted: true };
  }
  return { normalized: dateStr, wasReformatted: false };
}

/** Map an ISO filing date into the Indian Financial Year (April 1 – March 31). */
export function dateToIndianFY(isoDate: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const startYear = month >= 4 ? year : year - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

export type AuditRowStatus =
  | 'canonical'
  | 'duplicate_removed'
  | 'superseded'
  | 'unit_flag'
  | 'date_anomaly'
  | 'delayed_filing'
  | 'context_event';

export interface AuditedRawRecord {
  rowIndex: number;
  raw: RawFilingRecord;
  normalizedDate: string;
  dateReformatted: boolean;
  mappedFY: string | null;
  fyWasNull: boolean;
  revenueLakhs: number | null;
  profitLakhs: number | null;
  status: AuditRowStatus;
  statusLabel: string;
  auditNote: string;
}

export interface CorporateEvent {
  id: string;
  form: string;
  filed: string;
  originalFY: string | null;
  mappedFY: string | null;
  summary: string;
  detail: string;
  isAnomaly?: boolean;
}

export interface YearRecord {
  fy: string;
  shortFy: string;
  startYear: number;
  hasAccounts: boolean;
  filingId: string | null;
  filedDate: string | null;
  originalUnit: MonetaryUnit | null;
  originalRevenue: number | null;
  originalProfit: number | null;
  revenueLakhs: number | null;
  profitLakhs: number | null;
  /** Revenue − Profit (implied total expenses, taxes & other net items). Not an itemized expense report. */
  impliedCostsLakhs: number | null;
  profitMarginPct: number | null;
  yoyRevenuePct: number | null;
  yoyRevenueLakhsDiff: number | null;
  yoyProfitLakhsDiff: number | null;
  yoyCostPct: number | null;
  yoyStatus: 'valid' | 'first_year' | 'missing_prior_year' | 'missing_current_year' | 'distorted_unit_suspect';
  yoyNote: string;
  shareholders: number | null;
  annualReturnFilingId: string | null;
  supersededFiling: {
    id: string;
    filed: string;
    revenueLakhs: number;
    profitLakhs: number;
    marginPct: number;
  } | null;
  events: CorporateEvent[];
  flags: Array<'duplicate_removed' | 'date_format_fixed' | 'unit_converted' | 'revised_filing' | 'delayed_filing' | 'missing_fy' | 'suspected_unit_mislabel' | 'missing_annual_return' | 'loan_date_anomaly'>;
  headline: string;
  storySummary: string;
  keyTakeaway: string;
  isHypotheticalAdjusted: boolean;
}

export type IssueCategory = 'data_quality' | 'needs_verification' | 'financial_warning';
export type IssueSeverity = 'high' | 'medium' | 'info';

export interface DataFinding {
  id: string;
  category: IssueCategory;
  severity: IssueSeverity;
  title: string;
  affected: string;
  whatHappened: string;
  whyItMatters: string;
  howHandled: string;
  verifiedFact?: string;
}

export const ALL_TIMELINE_FYS = [
  '2016-17',
  '2017-18',
  '2018-19',
  '2019-20',
  '2020-21',
  '2021-22',
  '2022-23',
  '2023-24',
  '2024-25',
] as const;

/** Builds a full row-by-row forensic audit of the untouched raw JSON records. */
export function buildAuditedRawRecords(): AuditedRawRecord[] {
  const seenS1081 = { count: 0 };

  return RAW_DATASET.filings.map((raw, idx) => {
    const { normalized, wasReformatted } = normalizeDate(raw.filed);
    const fyWasNull = raw.financial_year === null;
    const mappedFY = raw.financial_year ?? dateToIndianFY(normalized);

    let revenueLakhs: number | null = null;
    let profitLakhs: number | null = null;
    if (raw.form === 'Accounts' && raw.unit && raw.revenue !== undefined && raw.profit !== undefined) {
      const factor = UNIT_TO_LAKHS[raw.unit];
      revenueLakhs = Number((raw.revenue * factor).toFixed(4));
      profitLakhs = Number((raw.profit * factor).toFixed(4));
    }

    let status: AuditRowStatus = 'canonical';
    let statusLabel = 'Canonical';
    let auditNote = 'Valid source record retained.';

    if (raw.id === 'S1081' && wasReformatted) {
      seenS1081.count += 1;
      status = 'duplicate_removed';
      statusLabel = 'Duplicate Removed';
      auditNote = 'Exact duplicate of S1081 (FY 2018-19) with DD/MM/YYYY date format. Standardized date and deduplicated.';
    } else if (raw.id === 'S1081' && !wasReformatted) {
      status = 'canonical';
      statusLabel = 'Canonical (Deduped)';
      auditNote = 'Retained ISO-dated copy of S1081 for FY 2018-19 after removing the duplicate row above.';
    } else if (raw.id === 'S1166') {
      status = 'superseded';
      statusLabel = 'Superseded';
      auditNote = 'Original FY 2021-22 accounts replaced by revised filing S1171 (filed 2022-12-15). Preserved for audit trail.';
    } else if (raw.id === 'S1171') {
      status = 'canonical';
      statusLabel = 'Canonical (Revised)';
      auditNote = 'Revised FY 2021-22 accounts (+₹10.0 L revenue, -₹1.7 L profit vs S1166). Used as official FY 2021-22 figure.';
    } else if (raw.id === 'S1239') {
      status = 'unit_flag';
      statusLabel = 'Unit Flag';
      auditNote = 'Marked "lakhs" (8.91 / 0.77), causing a -98.6% drop vs FY 2022-23 while margin holds steady at 8.64%. Retained as reported; flagged for verification.';
    } else if (raw.id === 'S1190') {
      status = 'date_anomaly';
      statusLabel = 'Date Anomaly';
      auditNote = 'Loan repayment dated 2019-06-30 — 204 days BEFORE loan S1102 was registered (2020-01-20). Exact date preserved pending verification.';
    } else if (raw.id === 'S1129') {
      status = 'delayed_filing';
      statusLabel = 'Delayed Filing';
      auditNote = 'Filed 2021-01-12 (~74 days after the usual late-October cycle). Genuine loss year (-₹22.6 L).';
    } else if (raw.id === 'S1014') {
      auditNote = 'Normalized from raw rupees (₹18,40,000 / -₹3,10,000) to INR Lakhs.';
    } else if (raw.id === 'S1204') {
      auditNote = 'Normalized from crores (6.38 Cr / 0.54 Cr) to INR Lakhs.';
    } else if (raw.form !== 'Accounts') {
      status = 'context_event';
      statusLabel = fyWasNull ? 'Event (FY Null)' : 'Annual Return';
      auditNote = fyWasNull
        ? `Source financial_year is null; mapped to ${mappedFY} from filing date.`
        : 'Shareholder count recorded in Annual Return.';
    }

    return {
      rowIndex: idx + 1,
      raw,
      normalizedDate: normalized,
      dateReformatted: wasReformatted,
      mappedFY,
      fyWasNull,
      revenueLakhs,
      profitLakhs,
      status,
      statusLabel,
      auditNote,
    };
  });
}

function describeEvent(r: RawFilingRecord): { summary: string; detail: string; isAnomaly?: boolean } {
  switch (r.form) {
    case 'Incorporation':
      return {
        summary: `Incorporated with ₹${((r.capital_inr ?? 0) / 100000).toFixed(1)} L capital`,
        detail: `Founding directors: ${r.directors?.join(' & ') ?? 'Not Available'}. Initial paid-up/authorized capital recorded as ₹${(r.capital_inr ?? 0).toLocaleString('en-IN')}.`,
      };
    case 'Annual return':
      return {
        summary: `Annual return filed (${r.shareholders ?? 'N/A'} shareholders)`,
        detail: `Confirmed ${r.shareholders ?? 'Not Available'} registered shareholders for FY ${r.financial_year}.`,
      };
    case 'Share allotment': {
      const sharePrice = r.shares && r.raised_inr ? r.raised_inr / r.shares : null;
      return {
        summary: `Raised ₹${((r.raised_inr ?? 0) / 100000).toFixed(1)} L equity (${(r.shares ?? 0).toLocaleString('en-IN')} shares)`,
        detail: sharePrice
          ? `Allotted ${(r.shares ?? 0).toLocaleString('en-IN')} shares at an implied ₹${sharePrice.toLocaleString('en-IN')} per share. Total recorded equity capital rose to ₹46.0 L.`
          : `New share allotment recorded (filing ${r.id}).`,
      };
    }
    case 'Loan registered':
      return {
        summary: `Loan registered: ₹${((r.amount_inr ?? 0) / 10000000).toFixed(2)} Cr (${r.lender ?? 'Lender N/A'})`,
        detail: `Facility of ₹${((r.amount_inr ?? 0) / 100000).toFixed(1)} L registered with ${r.lender ?? 'Not Available'} — 2.61× recorded equity capital (₹46.0 L).`,
      };
    case 'Loan repaid':
      return {
        summary: `Loan repaid: ₹${((r.amount_inr ?? 0) / 10000000).toFixed(2)} Cr (Date Conflict)`,
        detail: `Recorded filing date is 2019-06-30 — 204 days BEFORE loan S1102 was registered (2020-01-20). Note that ID S1190 sits numerically between Dec 2022 and Oct 2023 filings; verification required.`,
        isAnomaly: true,
      };
    case 'Director left':
      return {
        summary: `Director exited: ${r.name ?? 'Not Available'}`,
        detail: `Co-founder ${r.name ?? 'Not Available'} resigned on the same day a new director joined (${r.filed}).`,
      };
    case 'Director joined':
      return {
        summary: `Director appointed: ${r.name ?? 'Not Available'}`,
        detail: `${r.name ?? 'Not Available'} joined the board on ${r.filed}, replacing exiting director Arvind Rao.`,
      };
    default:
      return { summary: r.form, detail: `Filing ${r.id} on ${r.filed}.` };
  }
}

export function buildYearTimeline(basis: AnalysisBasis = 'strict'): YearRecord[] {
  // Build canonical accounts lookup
  const canonicalAccounts = new Map<string, RawFilingRecord>();
  let superseded2122: RawFilingRecord | null = null;
  const annualReturns = new Map<string, RawFilingRecord>();
  const eventsByFY = new Map<string, CorporateEvent[]>();

  const pushEvent = (fy: string, ev: CorporateEvent) => {
    const list = eventsByFY.get(fy) ?? [];
    list.push(ev);
    eventsByFY.set(fy, list);
  };

  for (const r of RAW_DATASET.filings) {
    if (r.form === 'Accounts') {
      const { wasReformatted } = normalizeDate(r.filed);
      if (r.id === 'S1081' && wasReformatted) continue; // duplicate removed
      if (r.id === 'S1166') {
        superseded2122 = r;
        continue; // superseded by revised S1171
      }
      if (r.financial_year) {
        canonicalAccounts.set(r.financial_year, r);
      }
    } else if (r.form === 'Annual return' && r.financial_year) {
      annualReturns.set(r.financial_year, r);
      const desc = describeEvent(r);
      pushEvent(r.financial_year, {
        id: r.id,
        form: r.form,
        filed: r.filed,
        originalFY: r.financial_year,
        mappedFY: r.financial_year,
        ...desc,
      });
    } else {
      const { normalized } = normalizeDate(r.filed);
      const mappedFY = r.financial_year ?? dateToIndianFY(normalized) ?? '2016-17';
      const desc = describeEvent(r);
      pushEvent(mappedFY, {
        id: r.id,
        form: r.form,
        filed: normalized,
        originalFY: r.financial_year,
        mappedFY,
        ...desc,
      });
    }
  }

  // First pass: normalized base numbers
  const baseRows = ALL_TIMELINE_FYS.map((fy) => {
    const acc = canonicalAccounts.get(fy) ?? null;
    const ar = annualReturns.get(fy) ?? null;
    const startYear = Number(fy.split('-')[0]);
    const shortFy = `FY${fy.slice(2, 4)}-${fy.slice(5, 7)}`;

    let revenueLakhs: number | null = null;
    let profitLakhs: number | null = null;
    let isHypotheticalAdjusted = false;

    if (acc && acc.unit && acc.revenue !== undefined && acc.profit !== undefined) {
      if (fy === '2023-24' && basis === 'sensitivity_s1239_crores') {
        revenueLakhs = Number((acc.revenue * 100).toFixed(4));
        profitLakhs = Number((acc.profit * 100).toFixed(4));
        isHypotheticalAdjusted = true;
      } else {
        const factor = UNIT_TO_LAKHS[acc.unit];
        revenueLakhs = Number((acc.revenue * factor).toFixed(4));
        profitLakhs = Number((acc.profit * factor).toFixed(4));
      }
    }

    const impliedCostsLakhs =
      revenueLakhs !== null && profitLakhs !== null
        ? Number((revenueLakhs - profitLakhs).toFixed(4))
        : null;

    const profitMarginPct =
      revenueLakhs !== null && profitLakhs !== null && revenueLakhs !== 0
        ? Number(((profitLakhs / revenueLakhs) * 100).toFixed(2))
        : null;

    const flags: YearRecord['flags'] = [];
    if (!acc) flags.push('missing_fy');
    if (acc && !ar) flags.push('missing_annual_return');
    if (fy === '2016-17' || fy === '2022-23') flags.push('unit_converted');
    if (fy === '2018-19') {
      flags.push('duplicate_removed');
      flags.push('date_format_fixed');
    }
    if (fy === '2019-20') {
      flags.push('delayed_filing');
      flags.push('loan_date_anomaly');
    }
    if (fy === '2021-22') flags.push('revised_filing');
    if (fy === '2023-24') flags.push('suspected_unit_mislabel');

    const supersededFiling =
      fy === '2021-22' && superseded2122 && superseded2122.revenue !== undefined && superseded2122.profit !== undefined
        ? {
            id: superseded2122.id,
            filed: superseded2122.filed,
            revenueLakhs: superseded2122.revenue,
            profitLakhs: superseded2122.profit,
            marginPct: Number(((superseded2122.profit / superseded2122.revenue) * 100).toFixed(2)),
          }
        : null;

    return {
      fy,
      shortFy,
      startYear,
      hasAccounts: Boolean(acc),
      filingId: acc?.id ?? null,
      filedDate: acc?.filed ?? null,
      originalUnit: acc?.unit ?? null,
      originalRevenue: acc?.revenue ?? null,
      originalProfit: acc?.profit ?? null,
      revenueLakhs,
      profitLakhs,
      impliedCostsLakhs,
      profitMarginPct,
      shareholders: ar?.shareholders ?? null,
      annualReturnFilingId: ar?.id ?? null,
      supersededFiling,
      events: eventsByFY.get(fy) ?? [],
      flags,
      isHypotheticalAdjusted,
    };
  });

  // Second pass: valid YoY calculations + plain-English storytelling
  return baseRows.map((row, idx) => {
    const prev = idx > 0 ? baseRows[idx - 1] : null;
    let yoyRevenuePct: number | null = null;
    let yoyRevenueLakhsDiff: number | null = null;
    let yoyProfitLakhsDiff: number | null = null;
    let yoyCostPct: number | null = null;
    let yoyStatus: YearRecord['yoyStatus'] = 'valid';
    let yoyNote = '';

    if (!row.hasAccounts || row.revenueLakhs === null || row.profitLakhs === null) {
      yoyStatus = 'missing_current_year';
      yoyNote = 'No Accounts filing available for this year.';
    } else if (!prev) {
      yoyStatus = 'first_year';
      yoyNote = 'First reported financial year — no prior year baseline.';
    } else if (!prev.hasAccounts || prev.revenueLakhs === null || prev.profitLakhs === null) {
      yoyStatus = 'missing_prior_year';
      yoyNote = 'FY 2020-21 accounts are missing, so 1-year YoY growth cannot be calculated. Compared to FY 2019-20 (2-year gap): revenue rose +108.2% (+₹214.6 L).';
    } else if (prev.revenueLakhs <= 0) {
      yoyStatus = 'missing_prior_year';
      yoyNote = 'Prior year revenue is zero or negative — YoY percentage not meaningful.';
    } else {
      yoyRevenueLakhsDiff = Number((row.revenueLakhs - prev.revenueLakhs).toFixed(4));
      yoyRevenuePct = Number((((row.revenueLakhs - prev.revenueLakhs) / prev.revenueLakhs) * 100).toFixed(2));
      yoyProfitLakhsDiff = Number((row.profitLakhs - prev.profitLakhs).toFixed(4));
      if (row.impliedCostsLakhs !== null && prev.impliedCostsLakhs !== null && prev.impliedCostsLakhs > 0) {
        yoyCostPct = Number((((row.impliedCostsLakhs - prev.impliedCostsLakhs) / prev.impliedCostsLakhs) * 100).toFixed(2));
      }
      if (basis === 'strict' && (row.fy === '2023-24' || row.fy === '2024-25')) {
        yoyStatus = 'distorted_unit_suspect';
        yoyNote =
          row.fy === '2023-24'
            ? 'As-filed unit "lakhs" creates an apparent -98.6% drop vs FY 2022-23 while margin holds at 8.64%. Likely a unit label error (crores mislabeled as lakhs).'
            : 'Raw YoY (+12,521.8%) is distorted by the flagged FY 2023-24 unit label. Over 2 years (vs FY 2022-23), revenue grew +76.3% (+₹486.6 L).';
      } else {
        yoyNote = `${yoyRevenuePct >= 0 ? 'Grew' : 'Declined'} ${Math.abs(yoyRevenuePct).toFixed(1)}% year-over-year.`;
      }
    }

    const story = getYearStory(row.fy, basis);

    return {
      ...row,
      yoyRevenuePct,
      yoyRevenueLakhsDiff,
      yoyProfitLakhsDiff,
      yoyCostPct,
      yoyStatus,
      yoyNote,
      ...story,
    };
  });
}

function getYearStory(
  fy: string,
  basis: AnalysisBasis
): { headline: string; storySummary: string; keyTakeaway: string } {
  switch (fy) {
    case '2016-17':
      return {
        headline: 'Launch Year & Early Setup Loss',
        storySummary:
          'Tarangini Packaging was incorporated on 11 July 2016 by Meera Joshi and Arvind Rao with ₹1.0 L initial capital. In its first reported year, the business generated ₹18.4 L in sales (originally filed in rupees) and recorded a loss of ₹3.1 L as early operating costs exceeded revenue.',
        keyTakeaway: 'A genuine startup-phase loss — NOT a data error. Converted from rupees to INR Lakhs for fair comparison.',
      };
    case '2017-18':
      return {
        headline: 'First Profitable Year & Rapid Scale-Up',
        storySummary:
          'Revenue surged more than 5× from ₹18.4 L to ₹96.4 L (+423.9%), turning the company profitable with a ₹4.1 L net profit (4.25% margin). Shareholder count stayed at 2 in the annual return.',
        keyTakeaway: 'Fastest verified percentage growth year in the dataset, marking the shift to profitability.',
      };
    case '2018-19':
      return {
        headline: 'Momentum Builds & Equity Capital Raised',
        storySummary:
          'Sales more than doubled again to ₹214.7 L (+122.7%), while profit jumped over 4× to ₹18.2 L — doubling profit margin from 4.25% to 8.48%. In February 2019, the company raised ₹45.0 L by allotting 15,000 shares (₹300/share).',
        keyTakeaway: 'Duplicate filing S1081 (with DD/MM/YYYY date) was removed so this year is counted exactly once.',
      };
    case '2019-20':
      return {
        headline: 'Sharp Profit Swing & Cost Squeeze',
        storySummary:
          'Revenue dipped modestly by -7.6% to ₹198.3 L, yet profit swung sharply from +₹18.2 L to a loss of -₹22.6 L (-₹40.8 L swing; -11.40% margin). Implied total costs rose +12.4% (₹196.5 L → ₹220.9 L) even while sales fell. The company also registered a ₹1.20 Cr loan with Sample Bank in Jan 2020 and filed these accounts ~74 days late (Jan 2021).',
        keyTakeaway: 'Worst profitability year on record. Also holds the anomalous S1190 loan repayment dated 2019-06-30.',
      };
    case '2020-21':
      return {
        headline: 'Missing Financial Filing & Board Transition',
        storySummary:
          'No Accounts filing or Annual Return exists for FY 2020-21 in the provided dataset. However, governance records show a leadership change on 2 December 2020: co-founder Arvind Rao departed and Farah Khan joined as director.',
        keyTakeaway: 'Never assumed as zero. Because this year is absent, FY 2021-22 has no valid 1-year YoY percentage.',
      };
    case '2021-22':
      return {
        headline: 'Strong Rebound (Revised Accounts)',
        storySummary:
          'Returning to the filings, revenue reached ₹412.9 L — more than double FY 2019-20 (+108.2% over two years) — and profit recovered to ₹29.8 L (7.22% margin). An updated "Revised" filing (S1171) replaced the earlier Oct 2022 filing (S1166: ₹402.9 L revenue, ₹31.5 L profit).',
        keyTakeaway: 'Used official revised filing S1171 (+₹10.0 L revenue, -₹1.7 L profit vs superseded S1166).',
      };
    case '2022-23':
      return {
        headline: 'Crosses ₹6 Crore Revenue Mark',
        storySummary:
          'Revenue expanded +54.5% to ₹6.38 Cr (₹638.0 L) and profit jumped +81.2% to ₹54.0 L, lifting margin back up to 8.46%. The annual return shows the shareholder base expanded from 2 (in FY 2017-18) to 5 shareholders.',
        keyTakeaway: 'Originally reported in crores — converted to lakhs (×100) so charts compare apples to apples.',
      };
    case '2023-24':
      return basis === 'sensitivity_s1239_crores'
        ? {
            headline: 'Steady Expansion (Hypothetical Crores View)',
            storySummary:
              'Under the unverified hypothesis that filing S1239 was meant to be in crores instead of lakhs, revenue would be ₹891.0 L (+39.7% YoY) and profit ₹77.0 L — keeping margin seamlessly at 8.64% between FY 2022-23 (8.46%) and FY 2024-25 (9.10%).',
            keyTakeaway: 'HYPOTHETICAL SENSITIVITY VIEW ONLY — not verified source data. Original file still states "lakhs".',
          }
        : {
            headline: 'Flagged Unit Anomaly — Verify Before Concluding',
            storySummary:
              'Filing S1239 records revenue of 8.91 and profit of 0.77 with unit listed as "lakhs". Taken literally, sales appear to collapse -98.6% from ₹638.0 L to ₹8.91 L — yet the profit margin remains a remarkably steady 8.64% (between 8.46% in FY 2022-23 and 9.10% in FY 2024-25).',
            keyTakeaway: 'Strong signal of a mislabeled unit (crores typed as lakhs), kept as-filed pending primary-source verification.',
          };
    case '2024-25':
      return {
        headline: 'Record Revenue & Highest Profit Margin',
        storySummary:
          basis === 'sensitivity_s1239_crores'
            ? 'Revenue climbed to ₹1,124.6 L (₹11.25 Cr), +26.2% over hypothetical FY 2023-24, while profit hit an all-time high of ₹102.3 L (₹1.02 Cr) with a peak 9.10% margin.'
            : 'Revenue reached a record ₹1,124.6 L (₹11.25 Cr) — +76.3% higher than FY 2022-23 two years prior — and profit crossed ₹1 Crore for the first time (₹102.3 L), delivering a company-best 9.10% margin. Raw YoY (+12,521.8%) is distorted by FY 2023-24’s flagged unit label.',
        keyTakeaway: 'Best-performing year by revenue, profit, and profit margin across the entire filing history.',
      };
    default:
      return { headline: fy, storySummary: '', keyTakeaway: '' };
  }
}

export interface KpiSummary {
  totalRevenueLakhs: number;
  totalProfitLakhs: number;
  cumulativeMarginPct: number;
  latestRevenueLakhs: number;
  latestProfitLakhs: number;
  latestMarginPct: number;
  latestVsFY2223Pct: number;
  latestRawYoYPct: number | null;
  firstToLatestMultiple: number;
  firstToLatestGrowthPct: number;
  cagrPct: number;
  reportedYearsCount: number;
  expectedYearsCount: number;
  profitableYearsCount: number;
  lossYearsCount: number;
  totalLossesLakhs: number;
  rawAccountRowsCount: number;
  rawSumUncleanedRevLakhs: number;
  naiveUnitBugSum: number;
  equityRecordedLakhs: number;
  loanRegisteredLakhs: number;
  loanToEquityRatio: number;
}

export function computeKpis(years: YearRecord[]): KpiSummary {
  const withAccounts = years.filter(
    (y) => y.hasAccounts && y.revenueLakhs !== null && y.profitLakhs !== null
  );
  const totalRevenueLakhs = withAccounts.reduce((acc, y) => acc + (y.revenueLakhs ?? 0), 0);
  const totalProfitLakhs = withAccounts.reduce((acc, y) => acc + (y.profitLakhs ?? 0), 0);
  const cumulativeMarginPct =
    totalRevenueLakhs > 0 ? (totalProfitLakhs / totalRevenueLakhs) * 100 : 0;

  const first = withAccounts[0];
  const latest = withAccounts[withAccounts.length - 1];
  const fy2223 = withAccounts.find((y) => y.fy === '2022-23');

  const firstRev = first?.revenueLakhs ?? 0;
  const latestRev = latest?.revenueLakhs ?? 0;
  const firstToLatestMultiple = firstRev > 0 ? latestRev / firstRev : 0;
  const firstToLatestGrowthPct = firstRev > 0 ? ((latestRev - firstRev) / firstRev) * 100 : 0;
  const cagrPct = firstRev > 0 ? (Math.pow(latestRev / firstRev, 1 / 8) - 1) * 100 : 0;
  const latestVsFY2223Pct =
    fy2223?.revenueLakhs && fy2223.revenueLakhs > 0
      ? ((latestRev - fy2223.revenueLakhs) / fy2223.revenueLakhs) * 100
      : 0;

  const rawAccounts = RAW_DATASET.filings.filter((r) => r.form === 'Accounts');
  const rawSumUncleanedRevLakhs = rawAccounts.reduce((acc, r) => {
    const f = r.unit ? UNIT_TO_LAKHS[r.unit] : 1;
    return acc + (r.revenue ?? 0) * f;
  }, 0);
  const naiveUnitBugSum = rawAccounts.reduce((acc, r) => acc + (r.revenue ?? 0), 0);

  const equityRecordedLakhs = (100000 + 4500000) / 1e5; // S1001 + S1077 = 46.0 L
  const loanRegisteredLakhs = 12000000 / 1e5; // S1102 = 120.0 L

  return {
    totalRevenueLakhs,
    totalProfitLakhs,
    cumulativeMarginPct,
    latestRevenueLakhs: latestRev,
    latestProfitLakhs: latest?.profitLakhs ?? 0,
    latestMarginPct: latest?.profitMarginPct ?? 0,
    latestVsFY2223Pct,
    latestRawYoYPct: latest?.yoyRevenuePct ?? null,
    firstToLatestMultiple,
    firstToLatestGrowthPct,
    cagrPct,
    reportedYearsCount: withAccounts.length,
    expectedYearsCount: ALL_TIMELINE_FYS.length,
    profitableYearsCount: withAccounts.filter((y) => (y.profitLakhs ?? 0) > 0).length,
    lossYearsCount: withAccounts.filter((y) => (y.profitLakhs ?? 0) < 0).length,
    totalLossesLakhs: withAccounts
      .filter((y) => (y.profitLakhs ?? 0) < 0)
      .reduce((acc, y) => acc + (y.profitLakhs ?? 0), 0),
    rawAccountRowsCount: rawAccounts.length,
    rawSumUncleanedRevLakhs,
    naiveUnitBugSum,
    equityRecordedLakhs,
    loanRegisteredLakhs,
    loanToEquityRatio: loanRegisteredLakhs / equityRecordedLakhs,
  };
}

export const DATA_FINDINGS: DataFinding[] = [
  // DATA-QUALITY ERRORS
  {
    id: 'DQ-01',
    category: 'data_quality',
    severity: 'high',
    title: 'Exact Duplicate Annual Accounts Filing',
    affected: 'FY 2018-19 · Filing S1081 (appears twice)',
    whatHappened:
      'Filing ID S1081 appears twice with identical financial figures (₹214.7 L revenue, ₹18.2 L profit) and the same filing date formatted two ways: "29/10/2019" and "2019-10-29".',
    whyItMatters:
      'Summing the raw file without deduplicating would double-count FY 2018-19 — falsely inflating cumulative revenue by ₹214.7 L (₹2.15 Cr) and profit by ₹18.2 L.',
    howHandled:
      'Retained one canonical record (ISO date 2019-10-29) for all charts and KPIs, and preserved the duplicate row inside the Raw vs Cleaned audit table.',
  },
  {
    id: 'DQ-02',
    category: 'data_quality',
    severity: 'high',
    title: 'Mixed Currency Units Across Filing Years',
    affected: 'FY 2016-17 (rupees), FY 2022-23 (crores), other years (lakhs)',
    whatHappened:
      'The dataset switches between three different units: "rupees" in S1014 (1,840,000), "crores" in S1204 (6.38), and "lakhs" in the remaining six filings.',
    whyItMatters:
      'Plotting raw numbers without conversion makes FY 2016-17 look 1600× larger than FY 2024-25 and produces a meaningless raw sum of 1,842,679.79.',
    howHandled:
      'Standardized all monetary calculations to INR Lakhs (rupees ÷ 1,00,000; crores × 100) with a live Lakh/Crore display switcher while showing original units in tables.',
  },
  {
    id: 'DQ-03',
    category: 'data_quality',
    severity: 'medium',
    title: 'Superseded FY 2021-22 Accounts (Revised Filing Exists)',
    affected: 'FY 2021-22 · S1166 (Oct 2022) vs S1171 (Dec 2022)',
    whatHappened:
      'Two different Accounts filings exist for FY 2021-22. The later filing S1171 (note: "Revised") reports ₹412.9 L revenue and ₹29.8 L profit, updating S1166 (₹402.9 L revenue, ₹31.5 L profit).',
    whyItMatters:
      'This is a restatement, not a duplicate. Adding both doubles FY 2021-22 revenue, while using S1166 understates revenue by ₹10.0 L and overstates profit by ₹1.7 L.',
    howHandled:
      'Selected revised filing S1171 as the canonical FY 2021-22 record and documented superseded S1166 inside the timeline and audit log.',
  },
  {
    id: 'DQ-04',
    category: 'data_quality',
    severity: 'high',
    title: 'Loan Repaid Before It Was Registered (Impossible Date Order)',
    affected: 'Filing S1102 (2020-01-20) vs Filing S1190 (2019-06-30)',
    whatHappened:
      'The ₹1.20 Cr loan repayment from Sample Bank (S1190) is dated 30 June 2019 — 204 days BEFORE the same ₹1.20 Cr loan was registered (S1102 on 20 January 2020). Notice filing ID S1190 sits numerically between Dec 2022 (S1171) and Oct 2023 (S1204).',
    whyItMatters:
      'It is impossible to repay a loan before borrowing it. Until resolved, readers cannot know for certain whether the loan is cleared or still outstanding.',
    howHandled:
      'Preserved exact source date 2019-06-30 without guessing a corrected year, and flagged S1190 clearly for registrar/bank-statement verification.',
  },
  {
    id: 'DQ-05',
    category: 'data_quality',
    severity: 'info',
    title: 'Inconsistent Date Format (DD/MM/YYYY)',
    affected: 'Filing S1081 (duplicate row) · "29/10/2019"',
    whatHappened:
      'Eighteen of nineteen records use ISO format (YYYY-MM-DD), while one copy of S1081 uses DD/MM/YYYY ("29/10/2019").',
    whyItMatters:
      'Mixed date formats break chronological sorting, automated date parsing, and duplicate-detection scripts.',
    howHandled:
      'Standardized to ISO YYYY-MM-DD (2019-10-29) during ingestion while documenting the raw string in the audit table.',
  },

  // NEEDS VERIFICATION (UNUSUAL VALUES / GAPS)
  {
    id: 'NV-01',
    category: 'needs_verification',
    severity: 'high',
    title: 'Suspected Unit Mislabel in FY 2023-24 Accounts',
    affected: 'FY 2023-24 · Filing S1239 ("lakhs": 8.91 rev / 0.77 profit)',
    whatHappened:
      'Filing S1239 lists unit as "lakhs", reporting ₹8.91 L revenue and ₹0.77 L profit — a 98.6% drop from FY 2022-23 (₹638.0 L) followed by a +12,521.8% rebound to FY 2024-25 (₹1,124.6 L). Yet profit margin stays remarkably flat at 8.64% (between 8.46% and 9.10%).',
    whyItMatters:
      'A real 99% collapse almost never preserves an identical operating margin. If S1239 was actually in crores (₹891.0 L / ₹77.0 L), cumulative revenue jumps from ₹27.12 Cr to ₹35.94 Cr and growth becomes a smooth +39.7% → +26.2%.',
    howHandled:
      'Kept exact reported values (₹8.91 L / ₹0.77 L) in default Strict mode to obey data integrity rules, and added an optional clearly labeled "Sensitivity View" toggle so reviewers can compare both scenarios.',
    verifiedFact: 'Margin invariant: 0.77 ÷ 8.91 = 8.64% regardless of whether the unit is lakhs or crores.',
  },
  {
    id: 'NV-02',
    category: 'needs_verification',
    severity: 'high',
    title: 'Entire Financial Year Missing (FY 2020-21)',
    affected: 'FY 2020-21 · No Accounts & No Annual Return',
    whatHappened:
      'Financial filings jump directly from FY 2019-20 (S1129) to FY 2021-22 (S1166/S1171). Only director transition filings (S1130, S1131 on 2020-12-02) fall inside that period.',
    whyItMatters:
      'We cannot know whether the company stayed loss-making or began recovering in FY 2020-21. Computing 1-year YoY growth for FY 2021-22 against FY 2019-20 would be misleading.',
    howHandled:
      'Displayed FY 2020-21 explicitly as "Not Available" (never zero), broke chart lines across the gap, and labeled FY 2021-22 1-year YoY growth invalid while separately noting the 2-year change (+108.2%).',
  },
  {
    id: 'NV-03',
    category: 'needs_verification',
    severity: 'medium',
    title: 'Missing Annual Returns for 5 of 8 Reported Years',
    affected: 'FY 2018-19, 2019-20, 2021-22, 2023-24, 2024-25',
    whatHappened:
      'Annual Returns exist only for FY 2016-17 (2 shareholders), FY 2017-18 (2 shareholders), and FY 2022-23 (5 shareholders).',
    whyItMatters:
      'Shareholder count increased from 2 to 5, but only one equity allotment (S1077 in Feb 2019) is recorded, leaving ownership dilution history incomplete.',
    howHandled:
      'Shown shareholder counts only where filed and marked unavailable years explicitly as "Not Available".',
  },
  {
    id: 'NV-04',
    category: 'needs_verification',
    severity: 'info',
    title: 'Delayed Filing Cycle for FY 2019-20',
    affected: 'FY 2019-20 · Filing S1129 (filed 2021-01-12)',
    whatHappened:
      'Every other Accounts filing was submitted between October 27 and October 30. FY 2019-20 was filed on 12 January 2021 — roughly 74 days later than usual.',
    whyItMatters:
      'Late filings can reflect audit delays, operational strain, or regulatory extensions; no reason is stated in the dataset.',
    howHandled:
      'Logged the exact filing date and noted the delay factually without speculating on the cause.',
  },
  {
    id: 'NV-05',
    category: 'needs_verification',
    severity: 'info',
    title: 'No Itemized Expenses, Tax, Assets, or Cash Flow Data',
    affected: 'All 8 canonical Accounts filings',
    whatHappened:
      'Accounts records contain only two numeric metrics: revenue and profit. Operating expenses, taxes, interest, assets, liabilities, and cash flows are absent.',
    whyItMatters:
      'We cannot verify solvency, liquidity, debt service coverage, or whether profit swings came from operating costs, interest, taxes, or one-time items.',
    howHandled:
      'Marked missing balance-sheet items as "Not Available" and clearly labeled derived "Revenue − Profit" as Implied Total Costs & Taxes (not itemized expenses).',
  },
  {
    id: 'NV-06',
    category: 'needs_verification',
    severity: 'info',
    title: 'Missing financial_year Field on 6 Event Filings',
    affected: 'S1001, S1077, S1102, S1130, S1131, S1190',
    whatHappened:
      'Six governance, capital, and loan records have financial_year set to null in the raw JSON.',
    whyItMatters:
      'Without explicit FY tags, events must be assigned using filing dates (Indian FY Apr–Mar), which could differ from transaction dates if filed late (as suspected for S1190).',
    howHandled:
      'Mapped events chronologically by filing date and tagged them "FY mapped from date (source null)" in the audit view.',
  },

  // GENUINE FINANCIAL WARNING SIGNS (NOT DATA ERRORS!)
  {
    id: 'FW-01',
    category: 'financial_warning',
    severity: 'medium',
    title: 'FY 2019-20 Cost Squeeze & Sharp Profit Reversal',
    affected: 'FY 2019-20 · Filing S1129 (-₹22.6 L loss)',
    whatHappened:
      'Revenue fell only -7.6% (-₹16.4 L, from ₹214.7 L to ₹198.3 L), yet profit dropped by -₹40.8 L (from +₹18.2 L to -₹22.6 L). Implied total costs increased +12.4% (+₹24.4 L) despite lower sales.',
    whyItMatters:
      'This is a genuine financial warning sign — NOT a data error. When expenses rise during a revenue dip, thin-margin manufacturing/packaging businesses quickly swing into loss.',
    howHandled:
      'Retained and highlighted as a real historical loss in red on all charts, timelines, and profitability metrics.',
  },
  {
    id: 'FW-02',
    category: 'financial_warning',
    severity: 'info',
    title: 'First-Year Operating Loss (Startup Phase)',
    affected: 'FY 2016-17 · Filing S1014 (-₹3.1 L loss)',
    whatHappened:
      'First-year revenue was ₹18.4 L while implied total costs were ₹21.5 L, resulting in a -₹3.1 L loss (-16.85% margin).',
    whyItMatters:
      'This is a genuine business loss consistent with early launch expenses — NOT a data-quality error — and represents 12.1% of cumulative losses recorded.',
    howHandled:
      'Displayed accurately as negative profit in red and included in cumulative profit calculations.',
  },
  {
    id: 'FW-03',
    category: 'financial_warning',
    severity: 'medium',
    title: 'Substantial Leverage Relative to Recorded Equity',
    affected: 'Jan 2020 · Loan S1102 (₹1.20 Cr) vs Recorded Equity (₹46.0 L)',
    whatHappened:
      'Registered debt of ₹120.0 L (₹1.20 Cr) from Sample Bank equaled 2.61× the total recorded equity capital (₹1.0 L incorporation + ₹45.0 L Feb 2019 share allotment).',
    whyItMatters:
      'High borrowing increases fixed interest obligations — especially risky in a loss year like FY 2019-20. Repayment status remains unclear because of the S1190 date conflict.',
    howHandled:
      'Presented as a capital-structure observation while noting retained earnings and unrecorded equity changes are unavailable.',
  },
];

export const METHODOLOGY_ITEMS = [
  {
    label: 'Original Source File',
    value: 'filings.json (19 raw records, preserved unmodified in src/data/filings.raw.json)',
  },
  {
    label: 'Unit Normalization',
    value: 'rupees ÷ 1,00,000 → Lakhs · lakhs × 1 → Lakhs · crores × 100 → Lakhs',
  },
  {
    label: 'Revenue Growth (%)',
    value: '((Current Year Revenue − Previous Year Revenue) ÷ Previous Year Revenue) × 100 — calculated only for consecutive reported FYs with positive prior revenue.',
  },
  {
    label: 'Profit Margin (%)',
    value: '(Profit ÷ Revenue) × 100 — unit-invariant ratio (unaffected by lakh/crore label scale).',
  },
  {
    label: 'Compound Annual Growth (CAGR)',
    value: '(FY 2024-25 Revenue ÷ FY 2016-17 Revenue)^(1 ÷ 8) − 1 = 67.2% over the 8-year interval.',
  },
  {
    label: 'Implied Total Costs & Taxes',
    value: 'Derived as Revenue − Profit strictly for directional comparison; itemized operating expenses and taxes are Not Available in the filings.',
  },
];
