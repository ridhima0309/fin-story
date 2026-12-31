import { useMemo, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { KpiGrid } from './components/KpiGrid';
import { HistoryTimeline } from './components/HistoryTimeline';
import { PerformanceDashboard } from './components/PerformanceDashboard';
import { DataIssues } from './components/DataIssues';
import { InsightsSection } from './components/InsightsSection';
import { MethodologySection } from './components/MethodologySection';
import { FinalSummary } from './components/FinalSummary';
import {
  buildYearTimeline,
  computeKpis,
  type AnalysisBasis,
} from './data/financialData';
import type { DisplayUnit } from './lib/format';

export default function App() {
  const [unit, setUnit] = useState<DisplayUnit>('lakhs');
  const [basis, setBasis] = useState<AnalysisBasis>('strict');

  const years = useMemo(() => buildYearTimeline(basis), [basis]);
  const kpis = useMemo(() => computeKpis(years), [years]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FB] text-[#0F172A]">
      <Navbar unit={unit} onUnitChange={setUnit} />
      <main className="flex-1">
        <Hero years={years} kpis={kpis} unit={unit} basis={basis} />
        <KpiGrid kpis={kpis} unit={unit} basis={basis} />
        <HistoryTimeline years={years} unit={unit} basis={basis} />
        <PerformanceDashboard
          years={years}
          unit={unit}
          onUnitChange={setUnit}
          basis={basis}
          onBasisChange={setBasis}
        />
        <DataIssues />
        <InsightsSection years={years} kpis={kpis} unit={unit} basis={basis} />
        <MethodologySection />
        <FinalSummary kpis={kpis} unit={unit} />
      </main>
    </div>
  );
}
