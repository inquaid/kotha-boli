import * as React from 'react';
import { AlertTriangle, CheckCircle2, Mic, ShieldAlert, Volume2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { AudioCueButton } from './AudioCueButton';
import { translate } from '@/i18n';
import { cn } from '@/lib/utils';
import type { ClassCohort, DialectId, Locale } from '@/types/kotha-boli';

interface JoinStepProps {
  locale: Locale;
  cohorts: ClassCohort[];
  activeCode: string;
  onSelectPreset: (cohort: ClassCohort) => void;
  onJoin: (cohort: ClassCohort) => void;
}

export function JoinStep({ locale, cohorts, activeCode, onSelectPreset, onJoin }: JoinStepProps) {
  const [code, setCode] = React.useState(activeCode);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setCode(activeCode);
  }, [activeCode]);

  function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = code.replace(/\D/g, '').trim();
    const found = cohorts.find((c) => c.code === cleaned);
    if (!found) {
      setError(translate(locale, 'practice.join.invalidCode'));
      return;
    }
    setError(null);
    onJoin(found);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-1.5 text-center">
        <h2 className="font-bengali text-2xl font-bold text-foreground">
          {translate(locale, 'practice.join.title')}
        </h2>
        <p className="text-sm text-muted-foreground">
          {translate(locale, 'practice.join.subtitle')}
        </p>
      </div>

      <FieldGroup>
        <Field data-invalid={!!error || undefined}>
          <FieldLabel htmlFor="cohort-code" className="text-sm font-semibold">
            {translate(locale, 'practice.join.codeLabel')}
          </FieldLabel>
          <Input
            id="cohort-code"
            name="cohortCode"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            maxLength={6}
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              if (error) setError(null);
            }}
            aria-invalid={!!error}
            aria-describedby={error ? 'cohort-code-error' : undefined}
            placeholder={translate(locale, 'practice.join.codePlaceholder')}
            className="h-14 text-center text-2xl font-bold tracking-[0.25em] tabular-nums"
          />
          {error ? (
            <FieldDescription id="cohort-code-error" role="alert" className="text-destructive">
              {error}
            </FieldDescription>
          ) : null}
        </Field>
      </FieldGroup>

      <Button type="submit" className="btn-tactile h-14 w-full text-lg font-semibold">
        {translate(locale, 'practice.join.submit')}
      </Button>

      <div className="flex flex-col gap-2 border-t border-border pt-4">
        <p className="text-xs font-medium text-muted-foreground">
          {translate(locale, 'practice.join.demoHeading')}
        </p>
        <div className="flex flex-wrap gap-2">
          {cohorts.map((cohort) => (
            <Button
              key={cohort.code}
              type="button"
              variant={code === cohort.code ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => {
                setCode(cohort.code);
                setError(null);
                onSelectPreset(cohort);
              }}
              className="tabular-nums"
            >
              {cohort.code} · {locale === 'bn' ? cohort.nameBn : cohort.name}
            </Button>
          ))}
        </div>
      </div>
    </form>
  );
}

interface SetupStepProps {
  locale: Locale;
  dialect: DialectId;
  onDialectChange: (d: DialectId) => void;
  onNext: () => void;
}

export function SetupStep({
  locale,
  dialect,
  onDialectChange,
  onNext,
}: SetupStepProps) {
  const dialects: { id: DialectId; labelKey: 'practice.setup.dialectStandard' | 'practice.setup.dialectSylheti' | 'practice.setup.dialectChatgaiya' }[] = [
    { id: 'standard', labelKey: 'practice.setup.dialectStandard' },
    { id: 'sylheti', labelKey: 'practice.setup.dialectSylheti' },
    { id: 'chatgaiya', labelKey: 'practice.setup.dialectChatgaiya' },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5 text-center">
        <h2 className="font-bengali text-2xl font-bold text-foreground">
          {translate(locale, 'practice.setup.title')}
        </h2>
      </div>

      <Alert className="border-primary/25 bg-secondary">
        <Volume2 className="text-primary" aria-hidden="true" />
        <AlertTitle className="font-semibold text-foreground">
          {locale === 'bn' ? 'দৃষ্টি ও হাতের সুবিধা' : 'Visual & Motor Positioning'}
        </AlertTitle>
        <AlertDescription className="text-foreground/90">
          {translate(locale, 'practice.setup.postureTip')}
        </AlertDescription>
      </Alert>

      <div className="flex justify-center">
        <AudioCueButton
          src="/audio/bn/setup-guide.mp3"
          label={translate(locale, 'practice.setup.voiceGuide')}
          playingLabel={translate(locale, 'common.playingAudio')}
          className="h-12 w-full font-bengali text-base"
        />
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-foreground">
          {translate(locale, 'practice.setup.dialectLabel')}
        </p>
        <div className="flex flex-col gap-2" role="radiogroup" aria-label={translate(locale, 'practice.setup.dialectLabel')}>
          {dialects.map((item) => {
            const active = dialect === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onDialectChange(item.id)}
                className={cn(
                  'btn-tactile flex min-h-12 w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors',
                  active
                    ? 'border-primary bg-secondary text-foreground'
                    : 'border-border bg-card text-muted-foreground hover:bg-muted'
                )}
              >
                <span className="font-bengali">{translate(locale, item.labelKey)}</span>
                {active ? <CheckCircle2 className="size-4 text-primary shrink-0" aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      </div>

      <Button type="button" onClick={onNext} className="btn-tactile h-14 w-full text-base font-semibold">
        {translate(locale, 'practice.setup.continue')}
      </Button>
    </div>
  );
}

interface SafetyStepProps {
  locale: Locale;
  onPass: () => void;
  onTriggerSafetyAlert: (reason: string) => void;
}

export function SafetyStep({ locale, onPass, onTriggerSafetyAlert }: SafetyStepProps) {
  const [answers, setAnswers] = React.useState<Record<'q1' | 'q2' | 'q3', boolean | null>>({
    q1: false,
    q2: false,
    q3: false,
  });

  const hasRisk = answers.q1 === true || answers.q2 === true || answers.q3 === true;

  const questions: { key: 'q1' | 'q2' | 'q3'; textKey: 'practice.safety.q1' | 'practice.safety.q2' | 'practice.safety.q3' }[] = [
    { key: 'q1', textKey: 'practice.safety.q1' },
    { key: 'q2', textKey: 'practice.safety.q2' },
    { key: 'q3', textKey: 'practice.safety.q3' },
  ];

  function handleAnswer(key: 'q1' | 'q2' | 'q3', value: boolean) {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    if (value) {
      onTriggerSafetyAlert(translate('en', `practice.safety.${key}`));
    }
  }

  if (hasRisk) {
    return (
      <div className="flex flex-col gap-5 text-center" role="alert" aria-live="assertive">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-cue-surface text-cue">
          <ShieldAlert className="size-7" aria-hidden="true" />
        </div>
        <h2 className="font-bengali text-2xl font-bold text-foreground">
          {translate(locale, 'practice.safety.blockedTitle')}
        </h2>
        <p className="font-bengali text-base leading-relaxed text-muted-foreground">
          {translate(locale, 'practice.safety.blockedBody')}
        </p>
        <Badge variant="outline" className="mx-auto border-cue text-cue-foreground">
          {locale === 'bn'
            ? 'থেরাপিস্ট ড্যাশবোর্ডে সতর্কবার্তা যুক্ত হয়েছে'
            : 'Safety alert synced to Therapist Dashboard'}
        </Badge>
        <Button
          type="button"
          variant="outline"
          onClick={() => setAnswers({ q1: false, q2: false, q3: false })}
          className="btn-tactile h-14 w-full text-base font-semibold"
        >
          {translate(locale, 'practice.safety.blockedAction')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1 text-center">
        <h2 className="font-bengali text-2xl font-bold text-foreground">
          {translate(locale, 'practice.safety.title')}
        </h2>
        <p className="text-sm text-muted-foreground">
          {translate(locale, 'practice.safety.subtitle')}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {questions.map((q) => {
          const val = answers[q.key];
          return (
            <div key={q.key} className="rounded-xl border border-border bg-background p-4 flex flex-col gap-3">
              <p className="font-bengali text-base font-medium leading-snug text-foreground">
                {translate(locale, q.textKey)}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={val === false ? 'default' : 'outline'}
                  aria-pressed={val === false}
                  onClick={() => handleAnswer(q.key, false)}
                  className="h-12 text-base font-semibold"
                >
                  {translate(locale, 'practice.safety.no')}
                </Button>
                <Button
                  type="button"
                  variant={val === true ? 'destructive' : 'outline'}
                  aria-pressed={val === true}
                  onClick={() => handleAnswer(q.key, true)}
                  className="h-12 text-base font-semibold"
                >
                  {translate(locale, 'practice.safety.yes')}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <Button type="button" onClick={onPass} className="btn-tactile h-14 w-full text-base font-semibold">
        {translate(locale, 'practice.safety.passAction')}
      </Button>
    </div>
  );
}

interface NoiseAndBaselineProps {
  locale: Locale;
  step: 'noise' | 'baseline';
  day1Approved: boolean;
  onContinueFromNoise: () => void;
  onStartSession: () => void;
}

export function NoiseAndBaselineStep({
  locale,
  step,
  day1Approved,
  onContinueFromNoise,
  onStartSession,
}: NoiseAndBaselineProps) {
  const [noiseState, setNoiseState] = React.useState<'idle' | 'checking' | 'quiet' | 'fan'>('quiet');

  function runCheck(target: 'quiet' | 'fan') {
    setNoiseState('checking');
    window.setTimeout(() => {
      setNoiseState(target);
    }, 900);
  }

  if (step === 'noise') {
    return (
      <div className="flex flex-col gap-5 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
          <Mic className="size-7" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1">
          <h2 className="font-bengali text-2xl font-bold text-foreground">
            {translate(locale, 'practice.noise.title')}
          </h2>
          <p className="text-sm text-muted-foreground">
            {translate(locale, 'practice.noise.subtitle')}
          </p>
        </div>

        <div
          role="status"
          aria-live="polite"
          className={cn(
            'rounded-xl border p-4 text-sm font-medium',
            noiseState === 'fan'
              ? 'border-cue/40 bg-cue-surface text-cue-foreground'
              : 'border-positive/30 bg-positive-surface text-positive-foreground'
          )}
        >
          {noiseState === 'checking' ? translate(locale, 'practice.noise.checking') : null}
          {noiseState === 'quiet' ? translate(locale, 'practice.noise.quietResult') : null}
          {noiseState === 'fan' ? translate(locale, 'practice.noise.fanWarning') : null}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => runCheck('quiet')}
            disabled={noiseState === 'checking'}
            className="h-11 text-xs"
          >
            {locale === 'bn' ? 'শান্ত ঘর (41 dB)' : 'Simulate Quiet (41 dB)'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => runCheck('fan')}
            disabled={noiseState === 'checking'}
            className="h-11 text-xs"
          >
            <AlertTriangle data-icon="inline-start" aria-hidden="true" />
            {locale === 'bn' ? 'ফ্যানের শব্দ (64 dB)' : 'Simulate Fan (64 dB)'}
          </Button>
        </div>

        <Button type="button" onClick={onContinueFromNoise} className="btn-tactile h-14 w-full text-base font-semibold">
          {translate(locale, 'practice.noise.continue')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1 text-center">
        <h2 className="font-bengali text-2xl font-bold text-foreground">
          {translate(locale, 'practice.baseline.title')}
        </h2>
        <p className="text-sm text-muted-foreground">
          {translate(locale, 'practice.baseline.subtitle')}
        </p>
      </div>

      <div className="rounded-xl border border-border bg-background p-4 flex flex-col gap-3">
        <div className="flex flex-col items-start gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            {locale === 'bn' ? '১ম দিনের অ্যাকোস্টিক বেসলাইন' : 'Day-1 Acoustic Baseline'}
          </span>
          <Badge
            variant={day1Approved ? 'default' : 'secondary'}
            className="h-auto w-full justify-start whitespace-normal px-2.5 py-1.5 text-left text-xs leading-snug"
          >
            {day1Approved
              ? translate(locale, 'practice.baseline.statusApproved')
              : translate(locale, 'practice.baseline.statusPending')}
          </Badge>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-card border border-border p-2.5">
            <p className="text-lg font-bold text-foreground tabular-nums">6.9s</p>
            <p className="text-xs text-muted-foreground">{locale === 'bn' ? 'শব্দ শুরু' : 'Word Onset'}</p>
          </div>
          <div className="rounded-lg bg-card border border-border p-2.5">
            <p className="text-lg font-bold text-foreground tabular-nums">11.2 dB</p>
            <p className="text-xs text-muted-foreground">CPP (/আ/)</p>
          </div>
          <div className="rounded-lg bg-card border border-border p-2.5">
            <p className="text-lg font-bold text-foreground tabular-nums">24 ms</p>
            <p className="text-xs text-muted-foreground">{locale === 'bn' ? 'VOT পার্থক্য' : 'VOT Gap'}</p>
          </div>
        </div>
      </div>

      <Button type="button" onClick={onStartSession} className="btn-tactile h-14 w-full text-base font-semibold">
        {translate(locale, 'practice.baseline.continue')}
      </Button>
    </div>
  );
}
