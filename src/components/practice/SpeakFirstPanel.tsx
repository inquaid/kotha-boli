import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Wand2,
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
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { AudioCueButton } from '@/components/practice/AudioCueButton';
import {
  DEFAULT_PROMPT_SENTENCES,
  SAMPLE_SPEECH_PRESETS,
} from '@/data/speech-demo-data';
import { translate } from '@/i18n';
import type {
  Locale,
  MispronouncedWordItem,
  SpeechInputMode,
  SpeechRecordingSummary,
} from '@/types/kotha-boli';

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult {
  0: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionEvent extends Event {
  results: ArrayLike<SpeechRecognitionResult>;
}

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeakFirstPanelProps {
  locale: Locale;
  latestRecording?: SpeechRecordingSummary;
  patientWords: MispronouncedWordItem[];
  onAnalyzeSpeech: (payload: {
    mode: SpeechInputMode;
    spokenText: string;
    promptText?: string;
  }) => void;
  onSelectWord: (wordId: string) => void;
  onResetDemo: () => void;
}

export function SpeakFirstPanel({
  locale,
  latestRecording,
  patientWords,
  onAnalyzeSpeech,
  onSelectWord,
  onResetDemo,
}: SpeakFirstPanelProps) {
  const [mode, setMode] = useState<SpeechInputMode>('free');
  const [promptIndex, setPromptIndex] = useState(0);
  const [spokenText, setSpokenText] = useState(
    SAMPLE_SPEECH_PRESETS[0]?.spokenText ?? '',
  );
  const [intendedText, setIntendedText] = useState(
    SAMPLE_SPEECH_PRESETS[0]?.intendedText ?? '',
  );
  const [isListening, setIsListening] = useState(false);
  const [micWarning, setMicWarning] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const activePrompt =
    DEFAULT_PROMPT_SENTENCES[promptIndex % DEFAULT_PROMPT_SENTENCES.length]!;

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
    };
  }, []);

  const handleModeSwitch = (nextMode: SpeechInputMode) => {
    setMode(nextMode);
    if (nextMode === 'prompted') {
      setIntendedText(activePrompt.text);
    }
  };

  const handleNextPrompt = () => {
    const nextIdx = (promptIndex + 1) % DEFAULT_PROMPT_SENTENCES.length;
    setPromptIndex(nextIdx);
    const nextPrompt = DEFAULT_PROMPT_SENTENCES[nextIdx]!;
    if (mode === 'prompted') {
      setIntendedText(nextPrompt.text);
    }
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = SAMPLE_SPEECH_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    setMode(preset.mode);
    setSpokenText(preset.spokenText);
    setIntendedText(preset.intendedText);
    if (preset.promptText) {
      const matchedPromptIdx = DEFAULT_PROMPT_SENTENCES.findIndex(
        (p) => p.text === preset.promptText,
      );
      if (matchedPromptIdx >= 0) {
        setPromptIndex(matchedPromptIdx);
      }
    }
  };

  const handleToggleMic = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition ?? win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setMicWarning(translate(locale, 'speak.micUnsupported'));
      return;
    }

    setMicWarning(null);
    const rec = new SpeechRec();
    rec.lang = 'bn-BD';
    rec.continuous = false;
    rec.interimResults = true;
    rec.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i]?.[0]?.transcript ?? '';
      }
      if (transcript.trim()) {
        setSpokenText(transcript.trim());
      }
    };
    rec.onerror = () => {
      setIsListening(false);
      setMicWarning(translate(locale, 'speak.micUnsupported'));
    };
    rec.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const handleAnalyze = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanedSpoken = spokenText.trim();
    if (!cleanedSpoken) return;
    const effectiveIntended =
      mode === 'prompted'
        ? activePrompt.text
        : intendedText.trim() || undefined;
    onAnalyzeSpeech({
      mode,
      spokenText: cleanedSpoken,
      promptText: effectiveIntended,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-1">
            <CardTitle className="text-xl">{translate(locale, 'speak.title')}</CardTitle>
            <CardDescription>{translate(locale, 'speak.subtitle')}</CardDescription>
          </div>
          <div
            role="group"
            aria-label="Speech input mode"
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-muted/40 p-1"
          >
            <Button
              type="button"
              size="sm"
              variant={mode === 'free' ? 'default' : 'ghost'}
              onClick={() => handleModeSwitch('free')}
              aria-pressed={mode === 'free'}
            >
              {translate(locale, 'speak.mode.free')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === 'prompted' ? 'default' : 'ghost'}
              onClick={() => handleModeSwitch('prompted')}
              aria-pressed={mode === 'prompted'}
            >
              {translate(locale, 'speak.mode.prompted')}
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleAnalyze} className="flex flex-col gap-5">
            {mode === 'prompted' ? (
              <div className="flex flex-col gap-3 rounded-xl border border-primary/25 bg-primary/5 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-primary">
                    {translate(locale, 'speak.promptLabel')}
                  </span>
                  <div className="flex items-center gap-2">
                    <AudioCueButton
                      speechText={activePrompt.text}
                      label={translate(locale, 'session.listenCue')}
                      stopLabel={translate(locale, 'session.stopCue')}
                      size="xs"
                    />
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={handleNextPrompt}
                    >
                      {translate(locale, 'speak.promptNext')}
                    </Button>
                  </div>
                </div>
                <p className="font-bengali text-lg leading-relaxed font-medium text-foreground">
                  {activePrompt.text}
                </p>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="lg"
                variant={isListening ? 'destructive' : 'secondary'}
                onClick={handleToggleMic}
                className={isListening ? 'hero-wave-active' : undefined}
              >
                {isListening ? (
                  <MicOff data-icon="inline-start" aria-hidden="true" />
                ) : (
                  <Mic data-icon="inline-start" aria-hidden="true" />
                )}
                <span>
                  {isListening
                    ? translate(locale, 'speak.micListening')
                    : translate(locale, 'speak.micIdle')}
                </span>
              </Button>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground">
                  {translate(locale, 'speak.presetsLabel')}:
                </span>
                {SAMPLE_SPEECH_PRESETS.map((preset) => (
                  <Button
                    key={preset.id}
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => handleApplyPreset(preset.id)}
                  >
                    {locale === 'bn' ? preset.labelBn : preset.labelEn}
                  </Button>
                ))}
              </div>
            </div>

            {micWarning ? (
              <p
                role="status"
                className="rounded-lg border border-cue/30 bg-cue-surface px-3 py-2 text-xs text-cue-foreground"
              >
                {micWarning}
              </p>
            ) : null}

            <div className="flex flex-col gap-4">
              <Field>
                <FieldLabel htmlFor="spoken-transcript-input">
                  {translate(locale, 'speak.spokenLabel')}
                </FieldLabel>
                <textarea
                  id="spoken-transcript-input"
                  rows={3}
                  value={spokenText}
                  onChange={(e) => setSpokenText(e.target.value)}
                  placeholder={translate(locale, 'speak.spokenPlaceholder')}
                  className="font-bengali w-full rounded-lg border border-input bg-card px-3 py-2.5 text-base leading-relaxed text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              </Field>

              {mode === 'free' ? (
                <Field>
                  <FieldLabel htmlFor="intended-transcript-input">
                    {translate(locale, 'speak.intendedLabel')}
                  </FieldLabel>
                  <Input
                    id="intended-transcript-input"
                    value={intendedText}
                    onChange={(e) => setIntendedText(e.target.value)}
                    placeholder={translate(locale, 'speak.intendedPlaceholder')}
                    className="font-bengali h-10"
                  />
                </Field>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button type="submit" size="lg" className="btn-tactile">
                <Wand2 data-icon="inline-start" aria-hidden="true" />
                <span>{translate(locale, 'speak.analyzeBtn')}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onResetDemo}
              >
                <RotateCcw data-icon="inline-start" aria-hidden="true" />
                <span>{translate(locale, 'speak.resetDemoBtn')}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {latestRecording ? (
        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <CardTitle className="text-lg">
                {latestRecording.wrongCount > 0
                  ? translate(locale, 'scan.summary', {
                      total: latestRecording.totalWords,
                      wrong: latestRecording.wrongCount,
                    })
                  : translate(locale, 'scan.summaryClean', {
                      total: latestRecording.totalWords,
                    })}
              </CardTitle>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground">
                  {translate(locale, 'scan.easySoundsLabel')}:
                </span>
                {latestRecording.easySounds.map((sound) => (
                  <Badge
                    key={sound}
                    variant="secondary"
                    className="font-bengali bg-positive-surface text-positive-foreground"
                  >
                    {sound}
                  </Badge>
                ))}
              </div>
            </div>
            <Badge variant="outline">
              {latestRecording.mode === 'free'
                ? translate(locale, 'speak.mode.free')
                : translate(locale, 'speak.mode.prompted')}
            </Badge>
          </CardHeader>

          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/30 p-3.5">
              {latestRecording.tokens.map((token) =>
                token.isWrong ? (
                  <span
                    key={`${token.index}-${token.spoken}`}
                    className="font-bengali inline-flex items-center gap-1.5 rounded-lg border border-cue/35 bg-cue-surface px-2.5 py-1 text-sm font-medium text-cue-foreground"
                  >
                    <span>{token.spoken}</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                    <span className="font-semibold text-foreground">
                      {token.expected}
                    </span>
                  </span>
                ) : (
                  <span
                    key={`${token.index}-${token.spoken}`}
                    className="font-bengali rounded-lg px-2 py-1 text-sm text-foreground/85"
                  >
                    {token.spoken}
                  </span>
                ),
              )}
            </div>

            <div className="flex flex-col gap-3">
              <h2 className="text-base font-semibold text-foreground">
                {translate(locale, 'scan.wordArrayTitle')}
              </h2>

              {patientWords.length === 0 ? (
                <p className="rounded-xl border border-border bg-muted/20 p-4 text-sm text-muted-foreground">
                  {translate(locale, 'scan.wordArrayEmpty')}
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {patientWords.map((word) => {
                    const statusLabel = word.mastered
                      ? translate(locale, 'scan.practiceAgainBtn')
                      : word.repsCompleted > 0
                        ? translate(locale, 'scan.continueSessionBtn')
                        : translate(locale, 'scan.startSessionBtn');

                    return (
                      <div
                        key={word.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
                      >
                        <div className="flex flex-col gap-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bengali rounded-md bg-cue-surface px-2 py-0.5 text-sm font-medium text-cue-foreground">
                                {translate(locale, 'scan.spokenTag')}:{' '}
                                {word.spokenWord}
                              </span>
                              <ArrowRight
                                className="size-3.5 text-muted-foreground"
                                aria-hidden="true"
                              />
                              <span className="font-bengali text-lg font-bold text-foreground">
                                {word.expectedWord}
                              </span>
                            </div>

                            {word.mastered ? (
                              <Badge className="bg-positive-surface text-positive-foreground">
                                <CheckCircle2 aria-hidden="true" />
                                <span>{translate(locale, 'scan.masteredTag')}</span>
                              </Badge>
                            ) : word.therapistAdjusted ? (
                              <Badge variant="secondary">
                                <Sparkles aria-hidden="true" />
                                <span>
                                  {translate(locale, 'scan.therapistNoteTag')}
                                </span>
                              </Badge>
                            ) : null}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <span className="font-bengali rounded-md bg-positive-surface/70 px-2 py-0.5 text-positive-foreground">
                              {translate(locale, 'scan.easyAnchor', {
                                sound: word.easySoundAnchor,
                              })}
                            </span>
                            <span className="tabular-nums">
                              {translate(locale, 'scan.repsCount', {
                                done: word.repsCompleted,
                                target: word.repsTarget,
                              })}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {word.practices.slice(0, 5).map((step) => (
                              <span
                                key={step.id}
                                className="font-bengali rounded-md border border-border bg-muted/40 px-2 py-0.5 text-xs text-foreground"
                              >
                                {step.syllable}
                              </span>
                            ))}
                            {word.practices.length > 5 ? (
                              <span className="px-1 py-0.5 text-xs text-muted-foreground tabular-nums">
                                +{word.practices.length - 5}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <Button
                          type="button"
                          size="sm"
                          variant={word.mastered ? 'outline' : 'default'}
                          onClick={() => onSelectWord(word.id)}
                          className="w-full"
                        >
                          <span>{statusLabel}</span>
                          <ArrowRight data-icon="inline-end" aria-hidden="true" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
