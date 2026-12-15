import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ListChecks,
  Loader2,
  Lock,
  MessageSquarePlus,
  Mic,
  MicOff,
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
import { Progress } from '@/components/ui/progress';
import { PaymentStatusNotice } from '@/components/billing/PaymentStatusNotice';
import { AudioCueButton } from '@/components/practice/AudioCueButton';
import { MouthAnimationGuide } from '@/components/practice/MouthAnimationGuide';
import { normalizeBanglaWord } from '@/data/speech-demo-data';
import { translate } from '@/i18n';
import { ASR_API_BASE } from '@/lib/api-client';
import type {
  AttemptOutcome,
  Locale,
  MispronouncedWordItem,
  SubscriptionState,
} from '@/types/kotha-boli';

interface PracticeSessionViewProps {
  locale: Locale;
  selectedWord?: MispronouncedWordItem;
  hasAnotherWord: boolean;
  subscription: SubscriptionState;
  refreshingBilling?: boolean;
  onOpenSubscriptionBilling: () => void;
  onRefreshBillingStatus?: () => void;
  onOpenReviewModal: () => void;
  onRecordAttempt: (outcome: AttemptOutcome) => void;
  onSwitchToNextWord: () => void;
  onGoToSpeak: () => void;
}

export function PracticeSessionView({
  locale,
  selectedWord,
  hasAnotherWord,
  subscription,
  refreshingBilling = false,
  onOpenSubscriptionBilling,
  onRefreshBillingStatus,
  onOpenReviewModal,
  onRecordAttempt,
  onSwitchToNextWord,
  onGoToSpeak,
}: PracticeSessionViewProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [micFeedback, setMicFeedback] = useState<{
    matched: boolean;
    text: string;
  } | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  useEffect(() => {
    setMicFeedback(null);
  }, [selectedWord?.id, selectedWord?.currentStepIndex]);

  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const isSubActive = subscription.status === 'active';
  const hasSessionsLeft = isSubActive && subscription.sessionsRemaining > 0;

  if (!hasSessionsLeft) {
    const quotaExhausted =
      isSubActive && subscription.sessionsUsed >= subscription.sessionsLimit;

    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge
              variant="secondary"
              className="bg-cue-surface text-cue-foreground"
            >
              <Lock aria-hidden="true" />
              <span>
                {quotaExhausted
                  ? translate(locale, 'subscription.expiredBadge')
                  : translate(locale, 'subscription.inactiveBadge')}
              </span>
            </Badge>
          </div>
          <CardTitle className="pt-1 text-xl">
            {quotaExhausted
              ? translate(locale, 'subscription.quotaExhaustedTitle')
              : translate(locale, 'subscription.lockTitle')}
          </CardTitle>
          <CardDescription>
            {quotaExhausted
              ? translate(locale, 'subscription.quotaExhaustedDesc')
              : translate(locale, 'subscription.lockDesc')}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {subscription.latestPayment &&
          (subscription.latestPayment.status === 'pending' ||
            subscription.latestPayment.status === 'rejected') ? (
            <PaymentStatusNotice
              payment={subscription.latestPayment}
              locale={locale}
              refreshing={refreshingBilling}
              onRetry={onOpenSubscriptionBilling}
              onRefresh={() => onRefreshBillingStatus?.()}
              retryLabel={
                quotaExhausted
                  ? translate(locale, 'subscription.renewBtn')
                  : translate(locale, 'subscription.subscribeBtn')
              }
            />
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            {subscription.latestPayment?.status !== 'pending' ? (
              <Button
                type="button"
                size="lg"
                onClick={onOpenSubscriptionBilling}
                className="btn-tactile"
              >
                <Lock data-icon="inline-start" aria-hidden="true" />
                <span>
                  {quotaExhausted
                    ? translate(locale, 'subscription.renewBtn')
                    : translate(locale, 'subscription.subscribeBtn')}
                </span>
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={onGoToSpeak}>
              <ListChecks data-icon="inline-start" aria-hidden="true" />
              <span>{translate(locale, 'session.goToSpeakBtn')}</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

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

  const verifyRecordedSpeech = async (
    blob: Blob,
    mimeType: string,
    targetSpeakText: string,
  ) => {
    setIsChecking(true);
    try {
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      const formData = new FormData();
      formData.append('file', blob, `step.${ext}`);

      const res = await fetch(`${ASR_API_BASE}/api/transcribe`, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        setMicFeedback({
          matched: false,
          text: translate(locale, 'speak.micBackendOffline'),
        });
        return;
      }

      const data = (await res.json()) as { spoken_text: string };
      const heard = data.spoken_text.trim();
      const normHeard = normalizeBanglaWord(heard);
      const normTarget = normalizeBanglaWord(selectedWord.expectedWord);
      const matched = Boolean(normHeard && normHeard.includes(normTarget));

      setMicFeedback({
        matched,
        text: matched
          ? translate(locale, 'session.micCheckMatch', {
              word: targetSpeakText,
            })
          : translate(locale, 'session.micCheckRetry', {
              heard: heard || '...',
            }),
      });
    } catch {
      setMicFeedback({
        matched: false,
        text: translate(locale, 'speak.micBackendOffline'),
      });
    } finally {
      setIsChecking(false);
    }
  };

  const handleToggleStepMic = async () => {
    if (isChecking || !currentStep) return;

    if (isRecording && recorderRef.current) {
      setIsRecording(false);
      if (recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      return;
    }

    if (
      typeof window === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicFeedback({
        matched: false,
        text: translate(locale, 'speak.micUnsupported'),
      });
      return;
    }

    setMicFeedback(null);
    const speakTarget =
      currentStep.stageType === 'carrier_phrase'
        ? selectedWord.carrierPhrase
        : selectedWord.expectedWord;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
      });
      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        recorderRef.current = null;
        const type = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type });
        chunksRef.current = [];
        void verifyRecordedSpeech(blob, type, speakTarget);
      };

      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setIsRecording(false);
      setMicFeedback({
        matched: false,
        text: translate(locale, 'speak.micPermissionDenied'),
      });
    }
  };

  const showMouthAnimation =
    currentStep &&
    (currentStep.stageType === 'mouth_placement' ||
      currentStep.stageType === 'anchor_position' ||
      currentStep.stageType === 'target_word');

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">
                {translate(locale, 'session.focusLabel')}
              </Badge>
              <Badge className="font-bengali bg-primary/10 text-primary">
                {locale === 'bn'
                  ? selectedWord.articulationLabelBn
                  : selectedWord.articulationLabelEn}
              </Badge>
              <Badge className="font-bengali bg-positive-surface text-positive-foreground">
                {translate(locale, 'session.carrierBadge', {
                  phrase: selectedWord.carrierPhrase,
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

          <div className="flex flex-wrap items-center gap-2">
            <AudioCueButton
              speechText={selectedWord.expectedWord}
              speechRate="-10%"
              label={translate(locale, 'session.listenCue')}
              stopLabel={translate(locale, 'session.stopCue')}
              size="default"
            />
            <AudioCueButton
              speechText={selectedWord.expectedWord}
              speechRate="-25%"
              label={translate(locale, 'session.listenSlowCue')}
              stopLabel={translate(locale, 'session.stopCue')}
              variant="secondary"
              size="default"
            />
          </div>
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
            <Progress
              value={progressPercent}
              max={100}
              aria-label={translate(locale, 'session.stepProgress', {
                current: clampedStepIdx + 1,
                total: totalSteps,
              })}
            />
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
                <Button type="button" variant="secondary" onClick={onOpenReviewModal}>
                  <MessageSquarePlus data-icon="inline-start" aria-hidden="true" />
                  <span>{translate(locale, 'reviews.leaveBtn')}</span>
                </Button>
              </div>
            </div>
          ) : currentStep ? (
            <div className="flex flex-col gap-5 rounded-xl border border-border bg-muted/25 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="default">
                  {translate(locale, `stage.${currentStep.stageType}`)}
                </Badge>
                {currentStep.stageType === 'target_word' ||
                currentStep.stageType === 'carrier_phrase' ? (
                  <Button
                    type="button"
                    size="sm"
                    variant={isRecording ? 'destructive' : 'outline'}
                    disabled={isChecking}
                    onClick={handleToggleStepMic}
                  >
                    {isChecking ? (
                      <Loader2
                        data-icon="inline-start"
                        className="animate-spin"
                        aria-hidden="true"
                      />
                    ) : isRecording ? (
                      <MicOff data-icon="inline-start" aria-hidden="true" />
                    ) : (
                      <Mic data-icon="inline-start" aria-hidden="true" />
                    )}
                    <span>
                      {isChecking
                        ? translate(locale, 'speak.micTranscribing')
                        : isRecording
                          ? translate(locale, 'speak.micListening')
                          : translate(locale, 'session.micCheckIdle')}
                    </span>
                  </Button>
                ) : null}
              </div>

              {currentStep.stageType === 'minimal_pair' &&
              currentStep.contrastText ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex flex-col items-center gap-2.5 rounded-xl border border-cue/35 bg-cue-surface/55 p-4 text-center">
                    <span className="text-xs font-medium text-cue-foreground">
                      {translate(locale, 'session.contrastSpoken')}
                    </span>
                    <span className="font-bengali text-4xl font-bold text-foreground">
                      {currentStep.contrastText}
                    </span>
                    <AudioCueButton
                      speechText={currentStep.contrastText}
                      speechRate="-10%"
                      label={translate(locale, 'session.listenCue')}
                      stopLabel={translate(locale, 'session.stopCue')}
                      size="sm"
                    />
                  </div>
                  <div className="flex flex-col items-center gap-2.5 rounded-xl border border-primary/35 bg-card p-4 text-center">
                    <span className="text-xs font-medium text-primary">
                      {translate(locale, 'session.contrastTarget')}
                    </span>
                    <span className="font-bengali text-4xl font-bold text-foreground">
                      {currentStep.syllable}
                    </span>
                    <AudioCueButton
                      src={currentStep.audioSrc}
                      speechText={currentStep.syllable}
                      speechRate="-10%"
                      label={translate(locale, 'session.listenCue')}
                      stopLabel={translate(locale, 'session.stopCue')}
                      variant="default"
                      size="sm"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 text-center">
                  <span className="font-bengali text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
                    {currentStep.syllable}
                  </span>
                  <p className="font-bengali max-w-lg text-sm text-muted-foreground">
                    {locale === 'bn' ? currentStep.cueBn : currentStep.cueEn}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <AudioCueButton
                      src={currentStep.audioSrc}
                      speechText={currentStep.syllable.replaceAll('→', ', ')}
                      speechRate={currentStep.speechRate ?? '-10%'}
                      label={translate(locale, 'session.listenCue')}
                      stopLabel={translate(locale, 'session.stopCue')}
                      variant="secondary"
                      size="default"
                    />
                    <AudioCueButton
                      speechText={currentStep.syllable.replaceAll('→', ', ')}
                      speechRate="-25%"
                      label={translate(locale, 'session.listenSlowCue')}
                      stopLabel={translate(locale, 'session.stopCue')}
                      variant="outline"
                      size="default"
                    />
                  </div>
                </div>
              )}

              {currentStep.stageType === 'minimal_pair' ? (
                <p className="font-bengali text-center text-sm text-muted-foreground">
                  {locale === 'bn' ? currentStep.cueBn : currentStep.cueEn}
                </p>
              ) : null}

              {showMouthAnimation ? (
                <MouthAnimationGuide
                  locale={locale}
                  rig={selectedWord.articulationRig}
                  phonation={selectedWord.phonation}
                  labelBn={selectedWord.articulationLabelBn}
                  labelEn={selectedWord.articulationLabelEn}
                  cueBn={selectedWord.placementCueBn}
                  cueEn={selectedWord.placementCueEn}
                  targetText={selectedWord.expectedWord}
                  initialSlow={Boolean(selectedWord.slowModeSuggested)}
                />
              ) : null}

              {micFeedback ? (
                <p
                  role="status"
                  className={
                    micFeedback.matched
                      ? 'font-bengali rounded-lg border border-positive/35 bg-positive-surface px-3 py-2 text-sm text-positive-foreground'
                      : 'font-bengali rounded-lg border border-cue/35 bg-cue-surface px-3 py-2 text-sm text-cue-foreground'
                  }
                >
                  {micFeedback.text}
                </p>
              ) : null}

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
                  className={`font-bengali flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs sm:text-sm transition-colors ${chipTone}`}
                >
                  <span>{translate(locale, `stage.${step.stageType}`)}</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
