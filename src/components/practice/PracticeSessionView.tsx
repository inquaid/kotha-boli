import * as React from 'react';
import { ArrowRight, Lightbulb, Sparkles, Timer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CLARITY_DRILLS, VOWEL_DRILL, WORD_DRILLS } from '@/data/drill-packs';
import { translate } from '@/i18n';
import { cn } from '@/lib/utils';
import type {
  HintLevel,
  LadderLevel,
  Locale,
  PronunciationLadderStep,
  SimulatedAcousticFeedback,
} from '@/types/kotha-boli';
import { AudioCueButton } from './AudioCueButton';
import { WordPictogram } from './WordPictogram';

export type DrillStage =
  | { kind: 'word'; index: number }
  | { kind: 'clarity'; index: number }
  | { kind: 'vowel' };

interface PracticeSessionViewProps {
  locale: Locale;
  stage: DrillStage;
  ladderLevel: LadderLevel;
  feedback: SimulatedAcousticFeedback | null;
  pauseWindowSec: 8 | 10;
  showSafeZone: boolean;
  onLadderLevelChange: (level: LadderLevel) => void;
  onStageChange: (stage: DrillStage) => void;
  onFinish: () => void;
}

const TOTAL_STAGE_COUNT = 2 + 2 + 1;

export function PracticeSessionView({
  locale,
  stage,
  ladderLevel,
  feedback,
  pauseWindowSec,
  showSafeZone,
  onLadderLevelChange,
  onStageChange,
  onFinish,
}: PracticeSessionViewProps) {
  const [hintLevel, setHintLevel] = React.useState<HintLevel>(0);
  const [secondsLeft, setSecondsLeft] = React.useState<number>(pauseWindowSec);
  const [sessionRemainingSec, setSessionRemainingSec] = React.useState<number>(15 * 60);

  // Reset per-item timer and clue state whenever drill stage changes
  React.useEffect(() => {
    setHintLevel(0);
    setSecondsLeft(pauseWindowSec);
  }, [stage, pauseWindowSec]);

  // Active 8-10s speech onset countdown + 15-min fatigue cap timer
  React.useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setSessionRemainingSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const currentStageNumber =
    stage.kind === 'word'
      ? stage.index + 1
      : stage.kind === 'clarity'
        ? 3 + stage.index
        : TOTAL_STAGE_COUNT;

  const sessionMin = String(Math.floor(sessionRemainingSec / 60)).padStart(2, '0');
  const sessionSec = String(sessionRemainingSec % 60).padStart(2, '0');

  function handleAdvance() {
    if (stage.kind === 'word') {
      if (stage.index < 1) {
        onStageChange({ kind: 'word', index: stage.index + 1 });
      } else {
        onStageChange({ kind: 'clarity', index: 0 });
      }
      return;
    }
    if (stage.kind === 'clarity') {
      if (stage.index < 1) {
        onStageChange({ kind: 'clarity', index: stage.index + 1 });
      } else {
        onStageChange({ kind: 'vowel' });
      }
      return;
    }
    onFinish();
  }

  const wordItem = stage.kind === 'word' ? WORD_DRILLS[stage.index]! : null;
  const clarityItem = stage.kind === 'clarity' ? CLARITY_DRILLS[stage.index]! : null;

  const ladderSteps: PronunciationLadderStep[] | null =
    wordItem?.ladder ?? clarityItem?.ladder ?? null;
  const activeRung = ladderSteps?.find((s) => s.level === ladderLevel) ?? ladderSteps?.[2] ?? null;

  function handleHintOrStepDown() {
    if (hintLevel < 2) {
      setHintLevel((prev) => (prev + 1) as HintLevel);
      return;
    }
    setHintLevel(3);
    onLadderLevelChange(1);
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
        <Badge variant="secondary">
          {stage.kind === 'word'
            ? translate(locale, 'practice.session.blockWord')
            : translate(locale, 'practice.session.blockClarity')}
        </Badge>
        <span className="inline-flex items-center gap-1 tabular-nums text-foreground">
          <Timer className="size-3.5 text-primary" aria-hidden="true" />
          {sessionMin}:{sessionSec} · {currentStageNumber}/{TOTAL_STAGE_COUNT}
        </span>
      </div>

      {/* Center-60% motor & visual-neglect safe corridor */}
      <div
        className={cn(
          'relative rounded-2xl border transition-colors',
          showSafeZone
            ? 'border-dashed border-primary/60 bg-secondary/40 px-5 py-3'
            : 'border-border bg-background px-5 py-3'
        )}
      >
        {showSafeZone ? (
          <span className="mb-2 block text-center text-xs font-medium text-primary">
            {locale === 'bn'
              ? 'দৃষ্টি ও হাতের সুবিধার জন্য মাঝের ৬০% নিরাপদ এলাকা'
              : 'Center-60% neglect-safe & one-handed reach zone'}
          </span>
        ) : null}

        <div className="mx-auto flex max-w-[260px] flex-col items-center gap-2 text-center">
          {wordItem ? (
            <>
              <WordPictogram
                iconId={wordItem.iconId}
                label={`${wordItem.wordBn} (${wordItem.wordEn})`}
              />
              <div className="flex flex-col items-center gap-0.5">
                <h2 className="font-bengali text-3xl font-bold text-foreground">
                  {activeRung ? activeRung.syllableBn : wordItem.wordBn}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {ladderLevel < 3 ? (
                    <>
                      {locale === 'bn' ? 'মূল শব্দ:' : 'Target:'}{' '}
                      <span className="font-bengali font-semibold text-foreground">{wordItem.wordBn}</span>
                    </>
                  ) : locale === 'bn' ? (
                    <>
                      স্বীকৃত:{' '}
                      <span className="font-bengali font-medium text-foreground">
                        {wordItem.acceptedSynonyms.join(' / ')}
                      </span>
                    </>
                  ) : (
                    <>
                      {wordItem.wordEn} · Accepted:{' '}
                      <span className="font-bengali font-medium text-foreground">
                        {wordItem.acceptedSynonyms.join(' / ')}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </>
          ) : null}

          {clarityItem ? (
            <>
              <div className="flex items-center justify-center gap-4 rounded-2xl bg-secondary px-5 py-3">
                <span className="font-bengali text-3xl font-bold text-primary">
                  {clarityItem.pairBn[0]}
                </span>
                <span className="text-sm font-semibold text-muted-foreground">vs</span>
                <span className="font-bengali text-3xl font-bold text-primary">
                  {clarityItem.pairBn[1]}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <h2 className="font-bengali text-2xl font-bold text-foreground">
                  {activeRung ? activeRung.syllableBn : clarityItem.sampleWordsBn.join(' · ')}
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {locale === 'bn' ? clarityItem.dialectNoteBn : clarityItem.dialectNoteEn}
                </p>
              </div>
            </>
          ) : null}

          {stage.kind === 'vowel' ? (
            <>
              <div className="flex size-24 items-center justify-center rounded-full border-4 border-primary/30 bg-secondary">
                <span className="font-bengali text-4xl font-bold text-primary">
                  {VOWEL_DRILL.vowelBn}
                </span>
              </div>
              <h2 className="font-bengali text-xl font-bold leading-snug text-foreground">
                {locale === 'bn' ? VOWEL_DRILL.instructionBn : VOWEL_DRILL.instructionEn}
              </h2>
            </>
          ) : null}

          {/* Compact 3-Rung Static Voice Ladder (replaces "dhire bolun") */}
          {ladderSteps && activeRung ? (
            <div className="w-full flex flex-col gap-2">
              <div
                role="group"
                aria-label={translate(locale, 'practice.session.ladderTitle')}
                className="grid w-full grid-cols-3 gap-1.5"
              >
                {ladderSteps.map((stepItem) => {
                  const isCurrent = stepItem.level === ladderLevel;
                  return (
                    <button
                      key={stepItem.level}
                      type="button"
                      aria-pressed={isCurrent}
                      onClick={() => onLadderLevelChange(stepItem.level)}
                      className={cn(
                        'btn-tactile flex min-h-11 flex-col items-center justify-center rounded-xl border px-1.5 py-1 text-center transition-colors',
                        isCurrent
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-foreground hover:bg-muted'
                      )}
                    >
                      <span
                        className={cn(
                          'text-xs font-semibold leading-tight',
                          isCurrent ? 'opacity-90' : 'text-muted-foreground'
                        )}
                      >
                        {locale === 'bn' ? stepItem.badgeBn : stepItem.badgeEn}
                      </span>
                      <span className="font-bengali text-xs font-bold leading-tight truncate max-w-full">
                        {stepItem.syllableBn}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                role="status"
                aria-live="polite"
                className="w-full rounded-xl border border-cue/30 bg-cue-surface px-3 py-2 text-left font-bengali text-xs leading-snug text-cue-foreground"
              >
                {locale === 'bn' ? activeRung.cueBn : activeRung.cueEn}
              </div>

              {ladderLevel < 3 ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onLadderLevelChange((ladderLevel + 1) as LadderLevel)}
                  className="btn-tactile h-10 w-full font-bengali text-xs font-semibold"
                >
                  <span>{translate(locale, 'practice.session.ladderComfort')}</span>
                  <ArrowRight data-icon="inline-end" aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          ) : null}

          <div
            role="status"
            aria-live="polite"
            className="w-full rounded-xl bg-muted px-3 py-1.5 text-xs font-medium text-foreground tabular-nums"
          >
            {translate(locale, 'practice.session.waitPrompt', { sec: secondsLeft })}
          </div>

          <div className="flex w-full flex-col gap-2">
            <AudioCueButton
              src={activeRung?.audioSrc ?? wordItem?.audioSrc ?? clarityItem?.audioSrc ?? VOWEL_DRILL.audioSrc}
              label={
                activeRung
                  ? translate(locale, 'practice.session.hearWord')
                  : translate(locale, 'common.playAudio')
              }
              playingLabel={translate(locale, 'common.playingAudio')}
              className="btn-tactile h-11 w-full font-bengali text-base font-semibold"
            />

            {wordItem ? (
              <Button
                type="button"
                variant="secondary"
                onClick={handleHintOrStepDown}
                className="btn-tactile h-11 w-full font-bengali text-sm font-semibold"
              >
                <Lightbulb data-icon="inline-start" aria-hidden="true" />
                {hintLevel === 0
                  ? translate(locale, 'practice.session.nextHint')
                  : `${translate(locale, 'practice.session.hintStep', { step: hintLevel })}`}
              </Button>
            ) : null}
          </div>

          {wordItem && hintLevel > 0 && hintLevel < 3 ? (
            <div
              role="status"
              aria-live="polite"
              className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-left font-bengali text-xs leading-relaxed text-foreground"
            >
              {(locale === 'bn' ? wordItem.hintsBn : wordItem.hintsEn)[hintLevel - 1]}
            </div>
          ) : null}

          {feedback ? (
            <div
              role="status"
              aria-live="polite"
              className={cn(
                'w-full rounded-xl border px-3.5 py-2.5 text-left flex flex-col gap-1',
                feedback.recommendedLevel && feedback.recommendedLevel < 3
                  ? 'border-cue/35 bg-cue-surface'
                  : 'border-positive/30 bg-positive-surface'
              )}
            >
              <div
                className={cn(
                  'flex items-center gap-1.5 text-xs font-semibold font-bengali',
                  feedback.recommendedLevel && feedback.recommendedLevel < 3
                    ? 'text-cue-foreground'
                    : 'text-positive-foreground'
                )}
              >
                <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{locale === 'bn' ? feedback.praiseBn : feedback.praiseEn}</span>
              </div>
              <p className="text-xs text-foreground/80 tabular-nums">
                Onset {(feedback.onsetLatencyMs / 1000).toFixed(1)}s · CPP {feedback.cppDb} dB
                {feedback.votMs !== null ? ` · VOT ${feedback.votMs} ms` : ''}
              </p>
              <p className="text-xs text-muted-foreground">{feedback.trackNote}</p>
            </div>
          ) : null}
        </div>
      </div>

      <Button type="button" onClick={handleAdvance} className="btn-tactile h-11 w-full text-base font-semibold">
        {stage.kind === 'vowel'
          ? translate(locale, 'practice.session.finish')
          : translate(locale, 'practice.session.nextItem')}
      </Button>
    </div>
  );
}
