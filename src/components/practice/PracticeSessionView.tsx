import {
  ArrowRight,
  CheckCircle2,
  ListChecks,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { AudioCueButton } from '@/components/practice/AudioCueButton';
import { translate } from '@/i18n';
import type {
  AttemptOutcome,
  Locale,
  MispronouncedWordItem,
} from '@/types/kotha-boli';

interface PracticeSessionViewProps {
  locale: Locale;
  selectedWord?: MispronouncedWordItem;
  hasAnotherWord: boolean;
  onRecordAttempt: (outcome: AttemptOutcome) => void;
  onSwitchToNextWord: () => void;
  onGoToSpeak: () => void;
}

export function PracticeSessionView({
  locale,
  selectedWord,
  hasAnotherWord,
  onRecordAttempt,
  onSwitchToNextWord,
  onGoToSpeak,
}: PracticeSessionViewProps) {
  if (!selectedWord) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{translate(locale, 'session.emptyTitle')}</CardTitle>
          <CardDescription>{translate(locale, 'session.emptyDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" onClick={onGoToSpeak}>
            <ListChecks data-icon="inline-start" aria-hidden="true" />
            <span>{translate(locale, 'session.goToSpeakBtn')}</span>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const totalSteps = selectedWord.practices.length;
  const clampedStepIdx = Math.min(
    selectedWord.currentStepIndex,
    Math.max(0, totalSteps - 1),
  );
  const currentStep = selectedWord.practices[clampedStepIdx];
  const progressPercent = Math.min(
    100,
    Math.round(
      ((selectedWord.mastered ? totalSteps : selectedWord.repsCompleted) /
        Math.max(1, totalSteps)) *
        100,
    ),
  );
  const recalibrationNote =
    locale === 'bn'
      ? selectedWord.lastRecalibrationBn
      : selectedWord.lastRecalibrationEn;

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">
                {translate(locale, 'session.focusLabel')}
              </Badge>
              <Badge className="font-bengali bg-positive-surface text-positive-foreground">
                {translate(locale, 'session.easyAnchorChip', {
                  sound: selectedWord.easySoundAnchor,
                })}
              </Badge>
              {selectedWord.therapistAdjusted ? (
                <Badge variant="secondary">
                  <Sparkles aria-hidden="true" />
                  <span>{translate(locale, 'scan.therapistNoteTag')}</span>
                </Badge>
              ) : null}
            </div>
            <div className="flex flex-wrap items-baseline gap-3 pt-1">
              <CardTitle className="font-bengali text-3xl font-bold tracking-tight sm:text-4xl">
                {selectedWord.expectedWord}
              </CardTitle>
              <span className="font-bengali rounded-md bg-cue-surface px-2.5 py-0.5 text-sm font-medium text-cue-foreground">
                {selectedWord.mismatchType === 'omitted'
                  ? translate(locale, 'scan.omittedTag')
                  : translate(locale, 'session.youSaid', {
                      spoken: selectedWord.spokenWord,
                    })}
              </span>
            </div>
          </div>

          <AudioCueButton
            speechText={selectedWord.expectedWord}
            label={translate(locale, 'session.listenCue')}
            stopLabel={translate(locale, 'session.stopCue')}
            size="lg"
          />
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground tabular-nums">
              <span>
                {translate(locale, 'session.stepProgress', {
                  current: clampedStepIdx + 1,
                  total: totalSteps,
                })}
              </span>
              <span>{progressPercent}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {recalibrationNote ? (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-cue/35 bg-cue-surface/75 px-3.5 py-2.5 text-sm text-cue-foreground"
            >
              <RefreshCw className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-semibold">
                  {translate(locale, 'session.recalibratedBanner')}
                </span>
                <span className="font-bengali">{recalibrationNote}</span>
              </div>
            </div>
          ) : null}

          {selectedWord.mastered ? (
            <div className="flex flex-col gap-4 rounded-xl border border-positive/35 bg-positive-surface/40 p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 size-6 shrink-0 text-positive-foreground"
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-1">
                  <h3 className="text-lg font-semibold text-foreground">
                    {translate(locale, 'session.allDoneTitle')}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {translate(locale, 'session.allDoneDesc')}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {hasAnotherWord ? (
                  <Button type="button" onClick={onSwitchToNextWord}>
                    <span>{translate(locale, 'session.nextWordBtn')}</span>
                    <ArrowRight data-icon="inline-end" aria-hidden="true" />
                  </Button>
                ) : null}
                <Button type="button" variant="outline" onClick={onGoToSpeak}>
                  <span>{translate(locale, 'session.newSpeechBtn')}</span>
                </Button>
              </div>
            </div>
          ) : currentStep ? (
            <div className="flex flex-col gap-5 rounded-xl border border-border bg-muted/25 p-5">
              <div className="flex flex-col items-center gap-3 text-center">
                <span className="font-bengali text-5xl font-bold tracking-tight text-foreground sm:text-6xl">
                  {currentStep.syllable}
                </span>
                <p className="font-bengali max-w-md text-sm text-muted-foreground">
                  {locale === 'bn' ? currentStep.cueBn : currentStep.cueEn}
                </p>
                <AudioCueButton
                  src={currentStep.audioSrc}
                  speechText={currentStep.syllable}
                  label={translate(locale, 'session.listenCue')}
                  stopLabel={translate(locale, 'session.stopCue')}
                  variant="secondary"
                  size="default"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <Button
                  type="button"
                  size="lg"
                  onClick={() => onRecordAttempt('comfortable')}
                  className="btn-tactile h-12"
                >
                  <span>{translate(locale, 'session.outcome.comfortable')}</span>
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  onClick={() => onRecordAttempt('struggling')}
                  className="h-12 border-cue/45 text-foreground hover:bg-cue-surface/70"
                >
                  <span>{translate(locale, 'session.outcome.struggling')}</span>
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="secondary"
                  onClick={() => onRecordAttempt('mastered')}
                  className="h-12"
                >
                  <CheckCircle2 data-icon="inline-start" aria-hidden="true" />
                  <span>{translate(locale, 'session.outcome.mastered')}</span>
                </Button>
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {selectedWord.practices.map((step, idx) => {
              const isCurrent = !selectedWord.mastered && idx === clampedStepIdx;
              const chipTone =
                step.status === 'passed'
                  ? 'border-positive/35 bg-positive-surface/70 text-positive-foreground'
                  : isCurrent
                    ? 'border-primary bg-primary text-primary-foreground font-semibold'
                    : step.status === 'recalibrated'
                      ? 'border-cue/45 bg-cue-surface text-cue-foreground font-medium'
                      : 'border-border bg-card text-muted-foreground';

              return (
                <div
                  key={step.id}
                  className={`font-bengali flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm transition-colors ${chipTone}`}
                >
                  <span className="text-[11px] opacity-75 tabular-nums">
                    {idx + 1}.
                  </span>
                  <span>{step.syllable}</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
