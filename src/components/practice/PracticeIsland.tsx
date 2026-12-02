import * as React from 'react';
import { RotateCcw, Smartphone } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { INITIAL_DEMO_STATE } from '@/data/mock-patients';
import { translate } from '@/i18n';
import { loadDemoState, resetDemoState, saveDemoState } from '@/lib/demo-store';
import { cn } from '@/lib/utils';
import type { ClassCohort, DemoState, DialectId, Locale, PracticeStep } from '@/types/kotha-boli';
import { PracticeCompleteView } from './PracticeCompleteView';
import { PracticeSessionView } from './PracticeSessionView';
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

  function handleSafetyAlert(reason: string) {
    const updatedPatients = demoState.patients.map((p) =>
      p.id === 'p-karim'
        ? { ...p, swallowingFlag: true, swallowingReason: `${reason} (Triggered from /practice)` }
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

  function handleReset() {
    const fresh = resetDemoState();
    setDemoState(fresh);
    setDialect(fresh.cohorts[0]!.dialect);
    setStep('join');
    toast.success(locale === 'bn' ? 'ডেমো রিসেট করা হয়েছে' : 'Demo reset');
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <Toaster position="bottom-center" />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,410px)_1fr]">
        {/* Mobile Patient & Caregiver Viewport */}
        <section
          aria-label={translate(locale, 'practice.frame.title')}
          className="mx-auto w-full max-w-[400px] rounded-3xl border border-border bg-background p-4 shadow-sm sm:p-5"
        >
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex items-center gap-2 min-w-0">
              <Smartphone className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate text-xs font-semibold text-foreground">
                {activeCohort.code} · {locale === 'bn' ? activeCohort.nameBn : activeCohort.name}
              </span>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setLocale('bn')}
                className={cn(
                  'min-h-9 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                  locale === 'bn' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                )}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={cn(
                  'min-h-9 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                  locale === 'en' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                )}
              >
                EN
              </button>
            </div>
          </div>

          {step === 'join' ? (
            <JoinStep locale={locale} cohorts={demoState.cohorts} onJoin={handleJoin} />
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
              dialect={dialect}
              pauseWindowSec={activeCohort.pauseWindowSec}
              showSafeZone={showSafeZone}
              onFinish={() => setStep('complete')}
            />
          ) : null}

          {step === 'complete' ? (
            <PracticeCompleteView locale={locale} onRestart={() => setStep('join')} />
          ) : null}
        </section>

        {/* Quiet Judge Walkthrough Companion */}
        <aside className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold text-foreground">
                {translate(locale, 'practice.frame.title')}
              </h1>
              <p className="text-sm text-muted-foreground">
                {locale === 'bn'
                  ? 'ল্যাপটপ থেকে সরাসরি সব ধাপ ও অ্যাক্সেসিবিলিটি যাচাই করুন।'
                  : 'Walk through every home-care step from a laptop or jump straight to active drills.'}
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
            <div className="flex flex-wrap gap-2">
              {STEP_LABELS.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  size="default"
                  aria-current={step === item.id ? 'step' : undefined}
                  variant={step === item.id ? 'default' : 'outline'}
                  className="min-h-10 px-3 text-xs sm:text-sm"
                  onClick={() => setStep(item.id)}
                >
                  {locale === 'bn' ? item.bn : item.en}
                </Button>
              ))}
            </div>
          </div>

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
              <Badge variant="secondary">Live Cross-Route Sync</Badge>
            </div>
            <p>
              Creating a new cohort code in <a href="/therapist" className="font-medium text-primary underline underline-offset-4">/therapist Class Studio</a> makes that 6-digit code work immediately here, and triggering a swallowing check alert updates the Therapist Exception Queue.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
