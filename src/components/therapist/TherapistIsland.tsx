import * as React from 'react';
import { RotateCcw } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { INITIAL_DEMO_STATE } from '@/data/mock-patients';
import { translate } from '@/i18n';
import {
  generateUniqueCohortCode,
  loadDemoState,
  resetDemoState,
  saveDemoState,
} from '@/lib/demo-store';
import { cn } from '@/lib/utils';
import type { ClassCohort, DemoState, DialectId, Locale, PatientRecord, TrendPoint } from '@/types/kotha-boli';
import { ClassStudio } from './ClassStudio';
import { ExceptionQueue } from './ExceptionQueue';
import { KpiStrip } from './KpiStrip';

const PatientDetailSheet = React.lazy(() =>
  import('./PatientDetailSheet').then((m) => ({ default: m.PatientDetailSheet }))
);

function OnsetSparkline({ trends }: { trends: TrendPoint[] }) {
  if (trends.length < 2) {
    return (
      <span className="text-xs text-muted-foreground tabular-nums">
        Baseline
      </span>
    );
  }
  const width = 68;
  const height = 22;
  const values = trends.map((t) => t.wordLatencySec);
  const min = Math.min(...values, 2);
  const max = Math.max(...values, 9);
  const range = Math.max(max - min, 1);

  const points = values
    .map((val, idx) => {
      const x = 4 + (idx / (values.length - 1)) * (width - 8);
      const y = height - 4 - ((val - min) / range) * (height - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const improving = values[values.length - 1]! < values[0]! - 0.5;
  const strokeColor = improving ? '#166534' : '#92400E';

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      aria-hidden="true"
      className="shrink-0"
    >
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export function TherapistIsland() {
  const [locale, setLocale] = React.useState<Locale>('en');
  const [demoState, setDemoState] = React.useState<DemoState>(INITIAL_DEMO_STATE);
  const [selectedPatient, setSelectedPatient] = React.useState<PatientRecord | null>(null);
  const [activeTab, setActiveTab] = React.useState<string>('queue');
  const [onlyExceptions, setOnlyExceptions] = React.useState(false);

  React.useEffect(() => {
    const win = window as Window & {
      __kothaTherapistHydrated?: boolean;
      __kothaPendingTab?: string;
    };
    win.__kothaTherapistHydrated = true;
    if (win.__kothaPendingTab === 'queue' || win.__kothaPendingTab === 'roster' || win.__kothaPendingTab === 'studio') {
      setActiveTab(win.__kothaPendingTab);
      delete win.__kothaPendingTab;
    }

    const sync = () => setDemoState(loadDemoState());
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);

  function updatePatients(updater: (prev: PatientRecord[]) => PatientRecord[]) {
    const next: DemoState = {
      ...demoState,
      patients: updater(demoState.patients),
    };
    setDemoState(next);
    saveDemoState(next);
  }

  function handleApproveDay1(patientId: string) {
    updatePatients((prev) =>
      prev.map((p) => (p.id === patientId ? { ...p, day1Approved: true } : p))
    );
    toast.success(locale === 'bn' ? 'অনুশীলন স্তর অনুমোদিত হয়েছে' : 'Day-1 drill tier approved & active');
  }

  function handlePivotSilent(patientId: string) {
    updatePatients((prev) =>
      prev.map((p) => (p.id === patientId ? { ...p, mode: 'repetition-yes-no' } : p))
    );
    toast.success(
      locale === 'bn' ? 'রোগীকে পুনরাবৃত্তি মোডে নেওয়া হয়েছে' : 'Pivoted patient to repetition / yes-no mode'
    );
  }

  function handleClearSwallowing(patientId: string) {
    updatePatients((prev) =>
      prev.map((p) =>
        p.id === patientId ? { ...p, swallowingFlag: false, swallowingReason: undefined } : p
      )
    );
    toast.success(locale === 'bn' ? 'সতর্কতা সম্পন্ন চিহ্নিত হয়েছে' : 'Safety alert marked reviewed');
  }

  function handleCreateCohort(input: {
    name: string;
    dialect: DialectId;
    pauseWindowSec: 8 | 10;
    packId: ClassCohort['packId'];
    hasCustomReferenceClip: boolean;
  }): ClassCohort {
    const code = generateUniqueCohortCode(demoState.cohorts);
    const created: ClassCohort = {
      code,
      name: input.name,
      nameBn: input.name,
      dialect: input.dialect,
      pauseWindowSec: input.pauseWindowSec,
      packId: input.packId,
      therapistName: 'Farhana Rahman, SLT (CRP)',
      hasCustomReferenceClip: input.hasCustomReferenceClip,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const next: DemoState = {
      ...demoState,
      cohorts: [created, ...demoState.cohorts],
      activeCohortCode: code,
    };
    setDemoState(next);
    saveDemoState(next);
    toast.success(`Cohort code ${code} ready for Caregiver Join`);
    return created;
  }

  function handleReset() {
    const fresh = resetDemoState();
    setDemoState(fresh);
    toast.success('Demo state reset');
  }

  const visibleRoster = onlyExceptions
    ? demoState.patients.filter(
        (p) => p.swallowingFlag || p.silentStreak >= 3 || p.stalledWeek1 || !p.day1Approved
      )
    : demoState.patients;

  return (
    <div className="mx-auto max-w-6xl min-w-0 overflow-x-hidden px-4 py-6 sm:px-6 sm:py-8 flex flex-col gap-6">
      <Toaster position="bottom-right" />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1 min-w-0">
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
            {translate(locale, 'therapist.title')}
          </h1>
          <p className="text-sm text-muted-foreground">
            {translate(locale, 'therapist.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5">
            <button
              type="button"
              onClick={() => setLocale('en')}
              className={cn(
                'min-h-9 rounded-md px-3 py-1 text-xs font-semibold transition-colors',
                locale === 'en' ? 'bg-card text-foreground' : 'text-muted-foreground'
              )}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLocale('bn')}
              className={cn(
                'min-h-9 rounded-md px-3 py-1 text-xs font-semibold transition-colors',
                locale === 'bn' ? 'bg-card text-foreground' : 'text-muted-foreground'
              )}
            >
              বাংলা
            </button>
          </div>
          <Button type="button" variant="outline" size="lg" className="min-h-10" onClick={handleReset}>
            <RotateCcw data-icon="inline-start" aria-hidden="true" />
            {translate(locale, 'common.resetDemo')}
          </Button>
        </div>
      </div>

      <KpiStrip locale={locale} patients={demoState.patients} />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex min-w-0 flex-col gap-4">
        <TabsList className="grid h-auto w-full grid-cols-3 sm:inline-flex sm:w-fit">
          <TabsTrigger value="queue" data-tab-target="queue" onClick={() => setActiveTab('queue')} className="whitespace-normal py-2 text-center text-xs leading-tight sm:whitespace-nowrap sm:text-sm">
            {translate(locale, 'therapist.tab.queue')}
          </TabsTrigger>
          <TabsTrigger value="roster" data-tab-target="roster" onClick={() => setActiveTab('roster')} className="whitespace-normal py-2 text-center text-xs leading-tight sm:whitespace-nowrap sm:text-sm">
            {translate(locale, 'therapist.tab.roster')}
          </TabsTrigger>
          <TabsTrigger value="studio" data-tab-target="studio" onClick={() => setActiveTab('studio')} className="whitespace-normal py-2 text-center text-xs leading-tight sm:whitespace-nowrap sm:text-sm">
            {translate(locale, 'therapist.tab.studio')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="queue" className="min-w-0">
          <ExceptionQueue
            locale={locale}
            patients={demoState.patients}
            onApproveDay1={handleApproveDay1}
            onPivotSilent={handlePivotSilent}
            onClearSwallowing={handleClearSwallowing}
            onInspectPatient={setSelectedPatient}
          />
        </TabsContent>

        <TabsContent value="roster" className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              Showing 5 representative records from the 42-patient cohort. Select Trends to open full acoustic curves.
            </p>
            <Button
              type="button"
              size="sm"
              variant={onlyExceptions ? 'default' : 'outline'}
              onClick={() => setOnlyExceptions((v) => !v)}
            >
              {onlyExceptions ? 'Showing Exceptions Only' : 'Filter: Exceptions Only'}
            </Button>
          </div>

          <div className="w-full min-w-0 overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Cohort</TableHead>
                  <TableHead>Dialect</TableHead>
                  <TableHead>Onset (W1 → Now)</TableHead>
                  <TableHead>Trend</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleRoster.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">
                      {locale === 'bn' ? p.displayNameBn : p.displayName}
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">{p.cohortCode}</TableCell>
                    <TableCell className="capitalize">{p.dialect}</TableCell>
                    <TableCell className="tabular-nums">
                      {p.week1LatencySec}s → {p.currentLatencySec}s
                    </TableCell>
                    <TableCell>
                      <OnsetSparkline trends={p.trends} />
                    </TableCell>
                    <TableCell>
                      {p.swallowingFlag ? (
                        <Badge variant="destructive">Safety Stop</Badge>
                      ) : !p.day1Approved ? (
                        <Badge>Day-1 Due</Badge>
                      ) : p.silentStreak >= 3 ? (
                        <Badge variant="secondary">3x Silent</Badge>
                      ) : p.stalledWeek1 ? (
                        <Badge variant="outline">Stalled</Badge>
                      ) : (
                        <Badge variant="secondary">On Track</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedPatient(p)}
                      >
                        Trends
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="studio">
          <ClassStudio
            locale={locale}
            cohorts={demoState.cohorts}
            onCreateCohort={handleCreateCohort}
          />
        </TabsContent>
      </Tabs>

      {selectedPatient ? (
        <React.Suspense fallback={null}>
          <PatientDetailSheet
            locale={locale}
            patient={selectedPatient}
            onClose={() => setSelectedPatient(null)}
          />
        </React.Suspense>
      ) : null}
    </div>
  );
}
