import * as React from 'react';
import { Mic, RotateCcw, Smartphone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Toaster, toast } from 'sonner';
import { CLARITY_DRILLS, VOWEL_DRILL, WORD_DRILLS, simulateAcousticFeedback } from '@/data/drill-packs';
import { INITIAL_DEMO_STATE } from '@/data/mock-patients';
import { translate } from '@/i18n';
import { loadDemoState, resetDemoState, saveDemoState } from '@/lib/demo-store';
import { cn } from '@/lib/utils';
import type {
  AttemptSimulation,
  ClassCohort,
  DemoState,
  DialectId,
  LadderLevel,
  Locale,
  PracticeStep,
  SimulatedAcousticFeedback,
} from '@/types/kotha-boli';
import { PracticeCompleteView } from './PracticeCompleteView';
import { PracticeSessionView, type DrillStage } from './PracticeSessionView';
import { JoinStep, NoiseAndBaselineStep, SafetyStep, SetupStep } from './PracticeSetupSteps';

const STEP_LABELS: { id: PracticeStep; bn: string; en: string }[] = [
  { id: 'join', bn: '১. কোড', en: '1. Join' },
  { id: 'setup', bn: '২. প্রস্তুতি', en: '2. Setup' },
  { id: 'safety', bn: '৩. নিরাপত্তা', en: '3. Safety' },
  { id: 'noise', bn: '৪. শব্দ', en: '4. Noise' },
  { id: 'baseline', bn: '৫. বেসলাইন', en: '5. Day-1' },
  { id: 'session', bn: '৬. অনুশীলন', en: '6. Practice' },
  { id: 'complete', bn: '৭. সারসংক্ষেপ', en: '7. Summary' },
];

export function PracticeIsland() {
  const [locale, setLocale] = React.useState<Locale>('bn');
  const [step, setStep] = React.useState<PracticeStep>('join');
  const [demoState, setDemoState] = React.useState<DemoState>(INITIAL_DEMO_STATE);
  const [showSafeZone, setShowSafeZone] = React.useState(false);

  // Active drill & adaptive voice ladder state shared between the phone frame and Judge Companion
  const [drillStage, setDrillStage] = React.useState<DrillStage>({ kind: 'word', index: 0 });
  const [ladderLevel, setLadderLevel] = React.useState<LadderLevel>(3);
  const [drillFeedback, setDrillFeedback] = React.useState<SimulatedAcousticFeedback | null>(null);

  const activeCohort: ClassCohort =
    demoState.cohorts.find((c) => c.code === demoState.activeCohortCode) ??
    demoState.cohorts[0]!;

  const [dialect, setDialect] = React.useState<DialectId>(activeCohort.dialect);

  // Sync localStorage updates on mount and when returning from /therapist
  React.useEffect(() => {
    const sync = () => {
      const loaded = loadDemoState();
      setDemoState(loaded);
      const cohort = loaded.cohorts.find((c) => c.code === loaded.activeCohortCode) ?? loaded.cohorts[0];
      if (cohort) setDialect(cohort.dialect);
    };
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);

  const day1Approved =
    demoState.patients.find((p) => p.id === 'p-rafiq')?.day1Approved ?? false;

  function handleJoin(cohort: ClassCohort) {
    const next: DemoState = { ...demoState, activeCohortCode: cohort.code };
    setDemoState(next);
    saveDemoState(next);
    setDialect(cohort.dialect);
    setStep('setup');
  }

  function handleSelectCohortPreset(cohort: ClassCohort) {
    const next: DemoState = { ...demoState, activeCohortCode: cohort.code };
    setDemoState(next);
    saveDemoState(next);
    setDialect(cohort.dialect);
  }

  function handleSafetyAlert(reason: string) {
    const updatedPatients = demoState.patients.map((p) =>
      p.id === 'p-karim'
        ? { ...p, swallowingFlag: true, swallowingReason: reason }
        : p
    );
    const next: DemoState = {
      ...demoState,
      patients: updatedPatients,
      lastSafetyAlertAt: new Date().toISOString(),
    };
    setDemoState(next);
    saveDemoState(next);
    toast.warning(
      locale === 'bn'
        ? 'নিরাপত্তা সতর্কবার্তা থেরাপিস্ট ড্যাশবোর্ডে পাঠানো হয়েছে'
        : 'Swallowing safety alert synced to Therapist Dashboard'
    );
  }

  function handleSimulateSpeech(sim: AttemptSimulation) {
    let fb: SimulatedAcousticFeedback;
    if (drillStage.kind === 'word') {
      const item = WORD_DRILLS[drillStage.index]!;
      fb = simulateAcousticFeedback(item.id, item.wordBn, dialect, sim);
    } else if (drillStage.kind === 'clarity') {
      const item = CLARITY_DRILLS[drillStage.index]!;
      fb = simulateAcousticFeedback(item.id, item.sampleWordsBn[0], dialect, sim);
    } else {
      fb = simulateAcousticFeedback(VOWEL_DRILL.id, 'আ', dialect, sim);
    }
    setDrillFeedback(fb);
    if (fb.recommendedLevel && drillStage.kind !== 'vowel') {
      setLadderLevel(fb.recommendedLevel);
    }
  }

  function handleReset() {
    const fresh = resetDemoState();
    setDemoState(fresh);
    setDialect(fresh.cohorts[0]!.dialect);
    setStep('join');
    setDrillStage({ kind: 'word', index: 0 });
    setLadderLevel(3);
    setDrillFeedback(null);
    toast.success(locale === 'bn' ? 'ডেমো রিসেট করা হয়েছে' : 'Demo reset');
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <Toaster position="bottom-center" />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,400px)_1fr]">
        {/* Mobile Patient & Caregiver Viewport */}
        <section
          aria-label={translate(locale, 'practice.frame.title')}
          className="mx-auto w-full max-w-[400px] rounded-3xl border border-border bg-card p-4 sm:p-5"
        >
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex items-center gap-2 min-w-0">
              <Smartphone className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate text-xs font-semibold text-foreground tabular-nums">
                {activeCohort.code} · {locale === 'bn' ? activeCohort.nameBn : activeCohort.name}
              </span>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setLocale('bn')}
                className={cn(
                  'min-h-9 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                  locale === 'bn' ? 'bg-card text-foreground' : 'text-muted-foreground'
                )}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={cn(
                  'min-h-9 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                  locale === 'en' ? 'bg-card text-foreground' : 'text-muted-foreground'
                )}
              >
                EN
              </button>
            </div>
          </div>

          {step === 'join' ? (
            <JoinStep
              locale={locale}
              cohorts={demoState.cohorts}
              activeCode={activeCohort.code}
              onSelectPreset={handleSelectCohortPreset}
              onJoin={handleJoin}
            />
          ) : null}

          {step === 'setup' ? (
            <SetupStep
              locale={locale}
              dialect={dialect}
              onDialectChange={setDialect}
              onNext={() => setStep('safety')}
            />
          ) : null}

          {step === 'safety' ? (
            <SafetyStep
              locale={locale}
              onPass={() => setStep('noise')}
              onTriggerSafetyAlert={handleSafetyAlert}
            />
          ) : null}

          {step === 'noise' || step === 'baseline' ? (
            <NoiseAndBaselineStep
              locale={locale}
              step={step}
              day1Approved={day1Approved}
              onContinueFromNoise={() => setStep('baseline')}
              onStartSession={() => setStep('session')}
            />
          ) : null}

          {step === 'session' ? (
            <PracticeSessionView
              locale={locale}
              stage={drillStage}
              ladderLevel={ladderLevel}
              feedback={drillFeedback}
              pauseWindowSec={activeCohort.pauseWindowSec}
              showSafeZone={showSafeZone}
              onLadderLevelChange={setLadderLevel}
              onStageChange={(nextStage) => {
                setDrillStage(nextStage);
                setLadderLevel(3);
                setDrillFeedback(null);
              }}
              onFinish={() => setStep('complete')}
            />
          ) : null}

          {step === 'complete' ? (
            <PracticeCompleteView locale={locale} onRestart={() => setStep('join')} />
          ) : null}
        </section>

        {/* Judge Walkthrough Companion */}
        <aside className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold text-foreground">
                {translate(locale, 'practice.frame.title')}
              </h1>
              <p className="text-sm text-muted-foreground">
                {translate(locale, 'practice.frame.companionSub')}
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={handleReset}>
              <RotateCcw data-icon="inline-start" aria-hidden="true" />
              {translate(locale, 'common.resetDemo')}
            </Button>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold text-muted-foreground">
              {translate(locale, 'practice.frame.jumpLabel')}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STEP_LABELS.map((item) => {
                const isActive = step === item.id;
                return (
                  <Button
                    key={item.id}
                    type="button"
                    size="default"
                    aria-current={isActive ? 'step' : undefined}
                    variant={isActive ? 'default' : 'outline'}
                    className={cn(
                      'min-h-10 justify-start px-3 text-xs sm:text-sm',
                      isActive ? 'font-semibold' : 'font-medium text-foreground'
                    )}
                    onClick={() => setStep(item.id)}
                  >
                    {locale === 'bn' ? item.bn : item.en}
                  </Button>
                );
              })}
            </div>
          </div>

          {step === 'session' ? (
            <div className="rounded-xl border border-primary/25 bg-secondary/45 p-4 flex flex-col gap-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Mic className="size-3.5 text-primary" aria-hidden="true" />
                <span>{translate(locale, 'practice.session.simTitle')}</span>
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant="outline" size="sm" className="h-auto min-h-10 bg-card px-2.5 py-2 text-xs leading-snug whitespace-normal" onClick={() => handleSimulateSpeech('clear')}>
                  {translate(locale, 'practice.session.simClear')}
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-auto min-h-10 bg-card px-2.5 py-2 text-xs leading-snug whitespace-normal" onClick={() => handleSimulateSpeech('weak-airflow')}>
                  {translate(locale, 'practice.session.simWeakAirflow')}
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-auto min-h-10 bg-card px-2.5 py-2 text-xs leading-snug whitespace-normal" onClick={() => handleSimulateSpeech('dropped-ending')}>
                  {translate(locale, 'practice.session.simDroppedEnding')}
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-auto min-h-10 bg-card px-2.5 py-2 text-xs leading-snug whitespace-normal" onClick={() => handleSimulateSpeech('dialect')}>
                  {translate(locale, 'practice.session.simDialect')}
                </Button>
              </div>
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3.5">
            <label htmlFor="safe-zone-toggle" className="cursor-pointer text-sm font-medium text-foreground">
              {translate(locale, 'practice.frame.safeZoneToggle')}
            </label>
            <Switch
              id="safe-zone-toggle"
              checked={showSafeZone}
              onCheckedChange={setShowSafeZone}
            />
          </div>

          <div className="rounded-xl border border-border bg-background p-4 flex flex-col gap-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{translate(locale, 'practice.frame.syncTitle')}</Badge>
            </div>
            <p className="leading-relaxed">
              {translate(locale, 'practice.frame.syncBody')}{' '}
              <a href="/therapist" className="font-semibold text-primary underline">
                /therapist
              </a>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
