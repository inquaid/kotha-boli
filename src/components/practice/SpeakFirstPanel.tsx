import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PaymentStatusNotice } from '@/components/billing/PaymentStatusNotice';
import { AudioCueButton } from '@/components/practice/AudioCueButton';
import {
  DEFAULT_PROMPT_SENTENCES,
  SAMPLE_SPEECH_PRESETS,
} from '@/data/speech-demo-data';
import { translate } from '@/i18n';
import { ASR_API_BASE } from '@/lib/api-client';
import type {
  Locale,
  MispronouncedWordItem,
  PaymentRequestItem,
  SpeechInputMode,
  SpeechRecordingSummary,
} from '@/types/kotha-boli';

interface TranscribeApiResponse {
  spoken_text: string;
  model_id: string;
  device: string;
  audio_ms: number;
  latency_ms: number;
}

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? '';
}

interface SpeakFirstPanelProps {
  locale: Locale;
  latestRecording?: SpeechRecordingSummary;
  scanWords: MispronouncedWordItem[];
  diagnosisPaid: boolean;
  diagnosisPayment?: PaymentRequestItem | null;
  refreshingBilling?: boolean;
  onOpenDiagnosisBilling: () => void;
  onRefreshBillingStatus?: () => void;
  onAnalyzeSpeech: (payload: {
    mode: SpeechInputMode;
    spokenText: string;
    promptText?: string;
  }) => void | Promise<void>;
  onSelectWord: (wordId: string) => void;
  onResetDemo: () => void;
}

export function SpeakFirstPanel({
  locale,
  latestRecording,
  scanWords,
  diagnosisPaid,
  diagnosisPayment,
  refreshingBilling = false,
  onOpenDiagnosisBilling,
  onRefreshBillingStatus,
  onAnalyzeSpeech,
  onSelectWord,
  onResetDemo,
}: SpeakFirstPanelProps) {
  const [mode, setMode] = useState<SpeechInputMode>('prompted');
  const [promptIndex, setPromptIndex] = useState(0);
  const [desiredSentence, setDesiredSentence] = useState(
    DEFAULT_PROMPT_SENTENCES[0]?.text ?? '',
  );
  const [spokenText, setSpokenText] = useState(
    SAMPLE_SPEECH_PRESETS[0]?.spokenText ?? '',
  );
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [micWarning, setMicWarning] = useState<string | null>(null);
  const [asrMeta, setAsrMeta] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const desiredSentenceRef = useRef(desiredSentence);

  useEffect(() => {
    desiredSentenceRef.current = desiredSentence;
  }, [desiredSentence]);

  useEffect(() => {
    return () => {
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        mediaRecorderRef.current.stop();
      }
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaRecorderRef.current = null;
      mediaStreamRef.current = null;
    };
  }, []);

  const handleNextPrompt = () => {
    const nextIdx = (promptIndex + 1) % DEFAULT_PROMPT_SENTENCES.length;
    setPromptIndex(nextIdx);
    const nextPrompt = DEFAULT_PROMPT_SENTENCES[nextIdx]!;
    setDesiredSentence(nextPrompt.text);
  };

  const handleSelectPrompt = (sentenceId: string) => {
    const idx = DEFAULT_PROMPT_SENTENCES.findIndex((p) => p.id === sentenceId);
    if (idx < 0) return;
    setPromptIndex(idx);
    setDesiredSentence(DEFAULT_PROMPT_SENTENCES[idx]!.text);
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = SAMPLE_SPEECH_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    setMode('prompted');
    setDesiredSentence(preset.promptText);
    setSpokenText(preset.spokenText);
    const matchedPromptIdx = DEFAULT_PROMPT_SENTENCES.findIndex(
      (p) => p.text === preset.promptText,
    );
    if (matchedPromptIdx >= 0) {
      setPromptIndex(matchedPromptIdx);
    }
  };

  const uploadAndTranscribe = async (audioBlob: Blob, mimeType: string) => {
    setIsTranscribing(true);
    setMicWarning(null);

    try {
      const ext = mimeType.includes('mp4')
        ? 'mp4'
        : mimeType.includes('ogg')
          ? 'ogg'
          : 'webm';
      const formData = new FormData();
      formData.append('file', audioBlob, `recording.${ext}`);

      const response = await fetch(`${ASR_API_BASE}/api/transcribe`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errPayload = (await response.json().catch(() => null)) as {
          detail?: string;
        } | null;
        setMicWarning(
          errPayload?.detail || translate(locale, 'speak.micBackendOffline'),
        );
        return;
      }

      const data = (await response.json()) as TranscribeApiResponse;
      setSpokenText(data.spoken_text);
      setAsrMeta(`${data.device} · ${data.latency_ms} ms`);

      const currentDesired = desiredSentenceRef.current.trim();
      if (currentDesired) {
        await onAnalyzeSpeech({
          mode: 'prompted',
          spokenText: data.spoken_text.trim(),
          promptText: currentDesired,
        });
      }
    } catch {
      setMicWarning(translate(locale, 'speak.micBackendOffline'));
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleToggleMic = async () => {
    if (isTranscribing) return;

    if (isListening && mediaRecorderRef.current) {
      setIsListening(false);
      if (mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      return;
    }

    if (
      typeof window === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicWarning(translate(locale, 'speak.micUnsupported'));
      return;
    }

    setMicWarning(null);
    setAsrMeta(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
      });
      mediaStreamRef.current = stream;
      chunksRef.current = [];

      const mimeType = pickSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;

        const actualType = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: actualType });
        chunksRef.current = [];
        void uploadAndTranscribe(blob, actualType);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsListening(true);
    } catch {
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
      setIsListening(false);
      setMicWarning(translate(locale, 'speak.micPermissionDenied'));
    }
  };

  const handleAnalyze = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanedDesired = desiredSentence.trim();
    if (!cleanedDesired) return;
    void onAnalyzeSpeech({
      mode: 'prompted',
      spokenText: spokenText.trim(),
      promptText: cleanedDesired,
    });
  };

  const handleReset = () => {
    setMode('prompted');
    setPromptIndex(0);
    setDesiredSentence(DEFAULT_PROMPT_SENTENCES[0]?.text ?? '');
    setSpokenText(SAMPLE_SPEECH_PRESETS[0]?.spokenText ?? '');
    setMicWarning(null);
    setAsrMeta(null);
    onResetDemo();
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
            className="flex shrink-0 flex-wrap items-center gap-1.5 rounded-lg border border-border bg-muted/40 p-1"
          >
            <Button
              type="button"
              size="sm"
              variant={mode === 'prompted' ? 'default' : 'ghost'}
              onClick={() => setMode('prompted')}
              aria-pressed={mode === 'prompted'}
            >
              {translate(locale, 'speak.mode.prompted')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === 'free' ? 'secondary' : 'ghost'}
              onClick={() => setMode('free')}
              aria-pressed={mode === 'free'}
            >
              <span>{translate(locale, 'speak.mode.free')}</span>
              <Badge variant="outline" className="text-[10px]">
                {translate(locale, 'speak.comingSoonTag')}
              </Badge>
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {mode === 'free' ? (
            <div className="flex flex-col items-start gap-4 rounded-xl border border-border bg-muted/25 p-5">
              <div className="flex items-center gap-2">
                <Clock className="size-4 text-primary" aria-hidden="true" />
                <Badge variant="secondary">
                  {translate(locale, 'speak.comingSoonTag')}
                </Badge>
              </div>
              <div className="flex flex-col gap-1">
                <h2 className="text-base font-semibold text-foreground">
                  {translate(locale, 'speak.freeComingSoonTitle')}
                </h2>
                <p className="max-w-xl text-sm text-muted-foreground">
                  {translate(locale, 'speak.freeComingSoonDesc')}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => setMode('prompted')}
              >
                <span>{translate(locale, 'speak.switchToPromptBtn')}</span>
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Button>
            </div>
          ) : (
            <form onSubmit={handleAnalyze} className="flex flex-col gap-5">
              <div className="flex flex-col gap-3 rounded-xl border border-primary/25 bg-primary/5 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-primary">
                    {translate(locale, 'speak.promptLabel')}
                  </span>
                  <div className="flex items-center gap-2">
                    <AudioCueButton
                      speechText={desiredSentence}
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
                <p className="font-bengali text-lg leading-relaxed font-semibold text-foreground">
                  {desiredSentence}
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field>
                    <FieldLabel
                      htmlFor="prompt-sentence-select"
                      className="text-xs text-muted-foreground"
                    >
                      {translate(locale, 'speak.promptSelectLabel')}
                    </FieldLabel>
                    <Select
                      value={
                        DEFAULT_PROMPT_SENTENCES[
                          promptIndex % DEFAULT_PROMPT_SENTENCES.length
                        ]?.id ?? 'sent-01'
                      }
                      onValueChange={handleSelectPrompt}
                    >
                      <SelectTrigger
                        id="prompt-sentence-select"
                        className="font-bengali h-9 w-full bg-card"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="max-h-64">
                        {DEFAULT_PROMPT_SENTENCES.map((item, idx) => (
                          <SelectItem
                            key={item.id}
                            value={item.id}
                            className="font-bengali"
                          >
                            {idx + 1}. {item.text}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <div className="flex items-center justify-between gap-2">
                      <FieldLabel
                        htmlFor="desired-sentence-input"
                        className="text-xs text-muted-foreground"
                      >
                        {translate(locale, 'speak.promptInputLabel')}
                      </FieldLabel>
                      <Badge variant="outline" className="text-[10px]">
                        {translate(locale, 'speak.comingSoonTag')}
                      </Badge>
                    </div>
                    <Input
                      id="desired-sentence-input"
                      value=""
                      disabled
                      readOnly
                      placeholder={translate(locale, 'speak.promptPlaceholder')}
                      className="font-bengali h-9 bg-muted/40"
                    />
                  </Field>
                </div>
                <p className="text-xs text-muted-foreground">
                  {translate(locale, 'speak.customSentenceComingSoon')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="lg"
                  variant={isListening ? 'destructive' : 'secondary'}
                  disabled={isTranscribing}
                  onClick={handleToggleMic}
                  className={isListening ? 'hero-wave-active' : undefined}
                >
                  {isTranscribing ? (
                    <Loader2
                      data-icon="inline-start"
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  ) : isListening ? (
                    <MicOff data-icon="inline-start" aria-hidden="true" />
                  ) : (
                    <Mic data-icon="inline-start" aria-hidden="true" />
                  )}
                  <span>
                    {isTranscribing
                      ? translate(locale, 'speak.micTranscribing')
                      : isListening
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

              <Field>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <FieldLabel htmlFor="spoken-transcript-input">
                    {translate(locale, 'speak.spokenLabel')}
                  </FieldLabel>
                  {asrMeta ? (
                    <Badge
                      variant="secondary"
                      className="bg-positive-surface text-positive-foreground tabular-nums"
                    >
                      {asrMeta}
                    </Badge>
                  ) : null}
                </div>
                <textarea
                  id="spoken-transcript-input"
                  rows={3}
                  value={spokenText}
                  onChange={(e) => setSpokenText(e.target.value)}
                  placeholder={translate(locale, 'speak.spokenPlaceholder')}
                  className="font-bengali w-full rounded-lg border border-input bg-card px-3 py-2.5 text-base leading-relaxed text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              </Field>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button type="submit" size="lg" className="btn-tactile">
                  <Wand2 data-icon="inline-start" aria-hidden="true" />
                  <span>{translate(locale, 'speak.analyzeBtn')}</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleReset}
                >
                  <RotateCcw data-icon="inline-start" aria-hidden="true" />
                  <span>{translate(locale, 'speak.resetDemoBtn')}</span>
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {latestRecording ? (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex flex-col gap-1.5">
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

            <Badge
              variant="secondary"
              className={
                latestRecording.wrongCount === 0
                  ? 'bg-positive-surface text-positive-foreground tabular-nums'
                  : 'bg-cue-surface text-cue-foreground tabular-nums'
              }
            >
              {translate(locale, 'scan.accuracyBadge', {
                pct: latestRecording.accuracyPct,
                matched: latestRecording.matchedCount,
                total: latestRecording.totalWords,
              })}
            </Badge>
          </CardHeader>

          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                {translate(locale, 'scan.matchedWordsLabel')}
              </span>
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/30 p-3.5">
                {latestRecording.tokens.map((token) => {
                  if (token.status === 'substituted') {
                    return (
                      <span
                        key={`${token.index}-sub-${token.expected}`}
                        className="font-bengali inline-flex items-center gap-1.5 rounded-lg border border-cue/35 bg-cue-surface px-2.5 py-1 text-sm font-medium text-cue-foreground"
                      >
                        <span>{token.spoken}</span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                        <span className="font-semibold text-foreground">
                          {token.expected}
                        </span>
                      </span>
                    );
                  }

                  if (token.status === 'omitted') {
                    return (
                      <span
                        key={`${token.index}-omit-${token.expected}`}
                        className="font-bengali inline-flex items-center gap-1.5 rounded-lg border border-dashed border-cue/45 bg-cue-surface/65 px-2.5 py-1 text-sm font-medium text-cue-foreground"
                      >
                        <span className="text-xs">
                          {translate(locale, 'scan.omittedTag')}
                        </span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                        <span className="font-semibold text-foreground">
                          {token.expected}
                        </span>
                      </span>
                    );
                  }

                  if (token.status === 'extra') {
                    return (
                      <span
                        key={`${token.index}-extra-${token.spoken}`}
                        className="font-bengali inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-xs text-muted-foreground"
                      >
                        <span>+{translate(locale, 'scan.extraTag')}:</span>
                        <span>{token.spoken}</span>
                      </span>
                    );
                  }

                  return (
                    <span
                      key={`${token.index}-ok-${token.expected}`}
                      className="font-bengali inline-flex items-center gap-1 rounded-lg border border-positive/25 bg-positive-surface/55 px-2.5 py-1 text-sm font-medium text-positive-foreground"
                    >
                      <Check className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{token.expected}</span>
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-0.5">
                <h2 className="text-base font-semibold text-foreground">
                  {translate(locale, 'scan.wordArrayTitle')}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {translate(locale, 'scan.wordArraySubtitle')}
                </p>
              </div>

              {scanWords.length === 0 ? (
                <div className="flex items-center gap-2.5 rounded-xl border border-positive/30 bg-positive-surface/40 p-4 text-sm text-positive-foreground">
                  <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
                  <span>{translate(locale, 'scan.wordArrayEmpty')}</span>
                </div>
              ) : !diagnosisPaid ? (
                <div className="flex flex-col gap-4 rounded-xl border border-primary/30 bg-primary/5 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="secondary" className="bg-cue-surface text-cue-foreground">
                      <Lock aria-hidden="true" />
                      <span>{translate(locale, 'diagnosis.lockedBadge')}</span>
                    </Badge>
                    <span className="text-xs font-medium text-muted-foreground tabular-nums">
                      {translate(locale, 'diagnosis.previewSummary', {
                        pct: latestRecording.accuracyPct,
                        wrong: scanWords.length,
                      })}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <h3 className="font-display text-base font-bold text-foreground">
                      {translate(locale, 'diagnosis.unlockCardTitle')}
                    </h3>
                    <p className="max-w-2xl text-sm text-muted-foreground">
                      {translate(locale, 'diagnosis.unlockCardDesc')}
                    </p>
                  </div>
                  {diagnosisPayment &&
                  (diagnosisPayment.status === 'pending' ||
                    diagnosisPayment.status === 'rejected') ? (
                    <PaymentStatusNotice
                      payment={diagnosisPayment}
                      locale={locale}
                      refreshing={refreshingBilling}
                      onRetry={onOpenDiagnosisBilling}
                      onRefresh={() => onRefreshBillingStatus?.()}
                      retryLabel={translate(locale, 'diagnosis.unlockBtn')}
                    />
                  ) : (
                    <div>
                      <Button
                        type="button"
                        size="lg"
                        onClick={onOpenDiagnosisBilling}
                        className="btn-tactile"
                      >
                        <Lock data-icon="inline-start" aria-hidden="true" />
                        <span>{translate(locale, 'diagnosis.unlockBtn')}</span>
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {scanWords.map((word) => {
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
                                {word.mismatchType === 'omitted'
                                  ? translate(locale, 'scan.omittedTag')
                                  : `${translate(locale, 'scan.spokenTag')}: ${word.spokenWord}`}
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
                            <span className="font-bengali rounded-md border border-primary/25 bg-primary/8 px-2 py-0.5 font-medium text-primary">
                              {locale === 'bn'
                                ? word.articulationLabelBn
                                : word.articulationLabelEn}
                            </span>
                            <span className="font-bengali rounded-md border border-border bg-muted/40 px-2 py-0.5 text-foreground">
                              {word.errorPattern}
                            </span>
                            <span className="font-bengali rounded-md bg-positive-surface/70 px-2 py-0.5 text-positive-foreground">
                              {translate(locale, 'session.carrierBadge', {
                                phrase: word.carrierPhrase,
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
                                {translate(locale, `stage.${step.stageType}`)}
                              </span>
                            ))}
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
