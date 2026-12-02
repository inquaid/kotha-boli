import * as React from 'react';
import { Lightbulb, Mic, Sparkles, Timer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CLARITY_DRILLS, VOWEL_DRILL, WORD_DRILLS, simulateAcousticFeedback } from '@/data/drill-packs';
import { translate } from '@/i18n';
import { cn } from '@/lib/utils';
import type {
  AttemptSimulation,
  DialectId,
  HintLevel,
  Locale,
  SimulatedAcousticFeedback,
} from '@/types/kotha-boli';
import { AudioCueButton } from './AudioCueButton';
import { WordPictogram } from './WordPictogram';

interface PracticeSessionViewProps {
  locale: Locale;
  dialect: DialectId;
  pauseWindowSec: 8 | 10;
  showSafeZone: boolean;
  onFinish: () => void;
}

type DrillStage =
  | { kind: 'word'; index: number }
  | { kind: 'clarity'; index: number }
  | { kind: 'vowel' };

const TOTAL_STAGE_COUNT = 2 + 2 + 1;

export function PracticeSessionView({
  locale,
  dialect,
  pauseWindowSec,
  showSafeZone,
  onFinish,
}: PracticeSessionViewProps) {
  const [stage, setStage] = React.useState<DrillStage>({ kind: 'word', index: 0 });
  const [hintLevel, setHintLevel] = React.useState<HintLevel>(0);
  const [secondsLeft, setSecondsLeft] = React.useState<number>(pauseWindowSec);
  const [sessionRemainingSec, setSessionRemainingSec] = React.useState<number>(15 * 60);
  const [feedback, setFeedback] = React.useState<SimulatedAcousticFeedback | null>(null);

  // Reset per-item timer and feedback whenever drill stage changes
  React.useEffect(() => {
    setHintLevel(0);
    setSecondsLeft(pauseWindowSec);
    setFeedback(null);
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

  function handleSimulate(sim: AttemptSimulation) {
    if (stage.kind === 'word') {
      const item = WORD_DRILLS[stage.index]!;
      setFeedback(simulateAcousticFeedback(item.id, item.wordBn, dialect, sim));
    } else if (stage.kind === 'clarity') {
      const item = CLARITY_DRILLS[stage.index]!;
      setFeedback(simulateAcousticFeedback(item.id, item.sampleWordsBn[0], dialect, sim));
    } else {
      setFeedback(simulateAcousticFeedback(VOWEL_DRILL.id, 'আ', dialect, sim));
    }
  }

  function handleAdvance() {
    if (stage.kind === 'word') {
      if (stage.index < 1) {
        setStage({ kind: 'word', index: stage.index + 1 });
      } else {
        setStage({ kind: 'clarity', index: 0 });
      }
      return;
    }
    if (stage.kind === 'clarity') {
      if (stage.index < 1) {
        setStage({ kind: 'clarity', index: stage.index + 1 });
      } else {
        setStage({ kind: 'vowel' });
      }
      return;
    }
    onFinish();
  }

  const wordItem = stage.kind === 'word' ? WORD_DRILLS[stage.index]! : null;
  const clarityItem = stage.kind === 'clarity' ? CLARITY_DRILLS[stage.index]! : null;

  return (
    <div className="flex flex-col gap-4">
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
          'relative rounded-2xl border bg-card transition-colors',
          showSafeZone
            ? 'border-dashed border-primary/60 bg-secondary/40 px-8 py-6'
            : 'border-border px-6 py-6'
        )}
      >
        {showSafeZone ? (
          <span className="mb-3 block text-center text-xs font-medium text-primary">
            {locale === 'bn'
              ? 'দৃষ্টি ও হাতের সুবিধার জন্য মাঝের ৬০% নিরাপদ এলাকা'
              : 'Center-60% neglect-safe & one-handed reach zone'}
          </span>
        ) : null}

        <div className="mx-auto flex max-w-[260px] flex-col items-center gap-4 text-center">
          {wordItem ? (
            <>
              <WordPictogram
                iconId={wordItem.iconId}
                label={`${wordItem.wordBn} (${wordItem.wordEn})`}
              />
              <div className="flex flex-col items-center gap-1">
                <h2 className="font-bengali text-3xl font-bold text-foreground">
                  {wordItem.wordBn}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {wordItem.wordEn} · {locale === 'bn' ? 'স্বীকৃত:' : 'Accepted:'}{' '}
                  <span className="font-bengali font-medium text-foreground">
                    {wordItem.acceptedSynonyms.join(' / ')}
                  </span>
                </p>
              </div>
            </>
          ) : null}

          {clarityItem ? (
            <>
              <div className="flex items-center justify-center gap-4 rounded-2xl bg-secondary px-6 py-5">
                <span className="font-bengali text-4xl font-bold text-primary">
                  {clarityItem.pairBn[0]}
                </span>
                <span className="text-sm font-semibold text-muted-foreground">vs</span>
                <span className="font-bengali text-4xl font-bold text-primary">
                  {clarityItem.pairBn[1]}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <h2 className="font-bengali text-2xl font-bold text-foreground">
                  {clarityItem.sampleWordsBn.join(' — ')}
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {locale === 'bn' ? clarityItem.dialectNoteBn : clarityItem.dialectNoteEn}
                </p>
              </div>
            </>
          ) : null}

          {stage.kind === 'vowel' ? (
            <>
              <div className="flex size-28 items-center justify-center rounded-full border-4 border-primary/30 bg-secondary">
                <span className="font-bengali text-4xl font-bold text-primary">
                  {VOWEL_DRILL.vowelBn}
                </span>
              </div>
              <h2 className="font-bengali text-xl font-bold leading-snug text-foreground">
                {locale === 'bn' ? VOWEL_DRILL.instructionBn : VOWEL_DRILL.instructionEn}
              </h2>
            </>
          ) : null}

          <div
            role="status"
            aria-live="polite"
            className="w-full rounded-xl bg-muted px-3 py-2 text-xs font-medium text-foreground tabular-nums"
          >
            {translate(locale, 'practice.session.waitPrompt', { sec: secondsLeft })}
          </div>

          <div className="flex w-full flex-col gap-3 pt-1">
            {wordItem ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setHintLevel((prev) => (prev < 3 ? ((prev + 1) as HintLevel) : 3))
                }
                className="btn-tactile h-14 w-full font-bengali text-lg font-semibold"
              >
                <Lightbulb data-icon="inline-start" aria-hidden="true" />
                {hintLevel === 0
                  ? translate(locale, 'practice.session.nextHint')
                  : `${translate(locale, 'practice.session.hintStep', { step: hintLevel })}`}
              </Button>
            ) : null}

            <AudioCueButton
              src={
                wordItem?.audioSrc ?? clarityItem?.audioSrc ?? VOWEL_DRILL.audioSrc
              }
              label={
                wordItem
                  ? translate(locale, 'practice.session.hearWord')
                  : translate(locale, 'common.playAudio')
              }
              playingLabel={translate(locale, 'common.playingAudio')}
              className="btn-tactile h-14 w-full font-bengali text-lg font-semibold"
            />
          </div>

          {wordItem && hintLevel > 0 ? (
            <div
              role="status"
              aria-live="polite"
              className="w-full rounded-xl border border-cue/30 bg-cue-surface px-4 py-3 text-left font-bengali text-sm leading-relaxed text-cue-foreground"
            >
              {(locale === 'bn' ? wordItem.hintsBn : wordItem.hintsEn)[hintLevel - 1]}
            </div>
          ) : null}

          {feedback ? (
            <div
              role="status"
              aria-live="polite"
              className="w-full rounded-xl border border-positive/30 bg-positive-surface px-4 py-3 text-left flex flex-col gap-1.5"
            >
              <div className="flex items-center gap-1.5 text-sm font-semibold text-positive-foreground font-bengali">
                <Sparkles className="size-4 shrink-0" aria-hidden="true" />
                <span>{locale === 'bn' ? feedback.praiseBn : feedback.praiseEn}</span>
              </div>
              <p className="text-xs text-positive-foreground/90 tabular-nums">
                Onset {(feedback.onsetLatencyMs / 1000).toFixed(1)}s · CPP {feedback.cppDb} dB
                {feedback.votMs !== null ? ` · VOT ${feedback.votMs} ms` : ''}
              </p>
              <p className="text-[11px] text-muted-foreground">{feedback.trackNote}</p>
            </div>
          ) : null}
        </div>
      </div>

      {/* Judge simulation presets (clearly separated from patient center zone) */}
      <div className="rounded-xl border border-border bg-muted/40 p-3 flex flex-col gap-2">
        <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Mic className="size-3.5 text-primary" aria-hidden="true" />
          <span>{translate(locale, 'practice.session.simTitle')}</span>
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          <Button type="button" variant="outline" size="sm" onClick={() => handleSimulate('clear')}>
            {translate(locale, 'practice.session.simClear')}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => handleSimulate('hesitant')}>
            {translate(locale, 'practice.session.simHesitant')}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => handleSimulate('dialect')}>
            {translate(locale, 'practice.session.simDialect')}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => handleSimulate('low-volume')}>
            {translate(locale, 'practice.session.simLow')}
          </Button>
        </div>
      </div>

      <Button type="button" onClick={handleAdvance} className="btn-tactile h-14 w-full text-base font-semibold">
        {stage.kind === 'vowel'
          ? translate(locale, 'practice.session.finish')
          : translate(locale, 'practice.session.nextItem')}
      </Button>
    </div>
  );
}
