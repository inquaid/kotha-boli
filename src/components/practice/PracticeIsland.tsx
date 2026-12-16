import { useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  KeyRound,
  Languages,
  Lock,
  Mic,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { LOCALE_CHANGE_EVENT } from '@/components/auth/HeaderAccountControl';
import { LoginModal } from '@/components/auth/LoginModal';
import {
  BillingModal,
  type BillingMode,
} from '@/components/billing/BillingModal';
import { PracticeSessionView } from '@/components/practice/PracticeSessionView';
import { ProgressPanel } from '@/components/practice/ProgressPanel';
import { SpeakFirstPanel } from '@/components/practice/SpeakFirstPanel';
import { ReviewModal } from '@/components/reviews/ReviewModal';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  analyzeUtterance,
  buildRecordingFromComparison,
  INITIAL_APP_STATE,
  recalibrateWordSession,
  type BackendTherapyPlanPayload,
} from '@/data/speech-demo-data';
import { translate } from '@/i18n';
import {
  ASR_API_BASE,
  consumeTherapySessionApi,
  fetchCurrentSession,
  fetchPracticeWorkspaceApi,
  savePracticeScanApi,
  updateWordProgressApi,
} from '@/lib/api-client';
import {
  APP_STATE_EVENT,
  applyAuthenticatedSession,
  loadAppState,
  saveAppState,
} from '@/lib/demo-store';
import type {
  AttemptOutcome,
  KothaBoliAppState,
  Locale,
  SpeechInputMode,
  WordScanToken,
  WordTokenStatus,
} from '@/types/kotha-boli';

interface CompareApiToken {
  index: number;
  spoken: string;
  expected: string;
  status: WordTokenStatus;
  is_wrong: boolean;
  error_pattern?: string | null;
}

interface CompareApiResponse {
  desired_sentence: string;
  spoken_transcript: string;
  total_words: number;
  matched_count: number;
  wrong_count: number;
  accuracy_pct: number;
  easy_sounds: string[];
  tokens: CompareApiToken[];
  therapy_plans?: BackendTherapyPlanPayload[];
}

async function compareViaBackend(
  desiredSentence: string,
  spokenText: string,
): Promise<CompareApiResponse | null> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);
    const response = await fetch(`${ASR_API_BASE}/api/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        desired_sentence: desiredSentence,
        spoken_text: spokenText,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!response.ok) return null;
    return (await response.json()) as CompareApiResponse;
  } catch {
    return null;
  }
}

export function PracticeIsland() {
  const [hydrated, setHydrated] = useState(false);
  const [locale, setLocale] = useState<Locale>('bn');
  const [appState, setAppState] =
    useState<KothaBoliAppState>(INITIAL_APP_STATE);
  const [activeTab, setActiveTab] = useState<string>('speak');
  const [selectedWordId, setSelectedWordId] = useState<string | undefined>(
    INITIAL_APP_STATE.words[0]?.id,
  );
  const [billingOpen, setBillingOpen] = useState(false);
  const [billingMode, setBillingMode] = useState<BillingMode>('diagnosis');
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginHint, setLoginHint] = useState<string | null>(null);
  const [postLoginTarget, setPostLoginTarget] = useState<
    'billing' | 'review' | null
  >(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [pendingEntryModal, setPendingEntryModal] = useState<BillingMode | null>(
    null,
  );
  const [refreshingBilling, setRefreshingBilling] = useState(false);

  useEffect(() => {
    setHydrated(true);
    const syncFromStore = () => {
      const loaded = loadAppState();
      setAppState(loaded);
      const latestRec = loaded.recordings.find(
        (r) => r.patientId === loaded.activePatientId,
      );
      const firstWord = loaded.words.find(
        (w) =>
          w.patientId === loaded.activePatientId &&
          (!latestRec || w.recordingId === latestRec.id),
      );
      setSelectedWordId((prev) => prev ?? firstWord?.id);
    };
    syncFromStore();

    const initial = loadAppState();
    if (initial.auth.token) {
      void fetchCurrentSession(initial.auth.token).then((fresh) => {
        if (!fresh) return;
        const latest = loadAppState();
        const synced = applyAuthenticatedSession(latest, fresh);
        setAppState(synced);
        saveAppState(synced);
      });
    }

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const modalParam = params.get('modal');
      if (modalParam === 'diagnosis' || modalParam === 'subscription') {
        const current = loadAppState();
        setBillingMode(modalParam);
        if (current.auth.user?.role === 'patient') {
          setBillingOpen(true);
        } else {
          setPendingEntryModal(modalParam);
        }
      }
      if (params.get('tab') === 'session') {
        setActiveTab('session');
      }
      window.addEventListener(APP_STATE_EVENT, syncFromStore);
      return () => window.removeEventListener(APP_STATE_EVENT, syncFromStore);
    }
  }, []);

  const updateState = (next: KothaBoliAppState) => {
    setAppState(next);
    saveAppState(next);
  };

  const openBilling = (mode: BillingMode) => {
    setBillingMode(mode);
    if (!appState.auth.token) {
      openLoginWithHint(translate(locale, 'billing.signInFirstHint'), 'billing');
      return;
    }
    setBillingOpen(true);
  };

  const openLoginWithHint = (
    hint: string,
    target: 'billing' | 'review',
  ) => {
    setLoginHint(hint);
    setPostLoginTarget(target);
    setLoginOpen(true);
  };

  const handleRefreshBillingStatus = async () => {
    const token = appState.auth.token;
    if (!token) return;
    setRefreshingBilling(true);
    try {
      const fresh = await fetchCurrentSession(token);
      if (fresh) {
        const latest = loadAppState();
        const synced = applyAuthenticatedSession(latest, fresh);
        updateState(synced);
        toast.success(translate(locale, 'billing.statusRefreshedToast'));
      }
    } finally {
      setRefreshingBilling(false);
    }
  };

  const activePatient =
    appState.patients.find((p) => p.id === appState.activePatientId) ??
    appState.patients[0]!;

  const patientRecordings = appState.recordings.filter(
    (r) => r.patientId === activePatient.id,
  );
  const latestRecording = patientRecordings[0];
  const patientWords = appState.words.filter(
    (w) => w.patientId === activePatient.id,
  );
  const currentScanWords = latestRecording
    ? patientWords.filter((w) => w.recordingId === latestRecording.id)
    : [];
  const activeQueueCount = currentScanWords.filter((w) => !w.mastered).length;
  const masteredWordsCount = patientWords.filter((w) => w.mastered).length;
  const overallMasteryPct =
    patientWords.length > 0
      ? Math.round((masteredWordsCount / patientWords.length) * 100)
      : 0;
  const selectedWord =
    currentScanWords.find((w) => w.id === selectedWordId) ??
    patientWords.find((w) => w.id === selectedWordId) ??
    currentScanWords[0];
  const nextUnmasteredWord = currentScanWords.find(
    (w) => !w.mastered && w.id !== selectedWord?.id,
  );

  const isPatient = appState.auth.user?.role === 'patient';

  useEffect(() => {
    const token = appState.auth.token;
    if (!token || !isPatient) return;
    let active = true;
    void fetchPracticeWorkspaceApi(token)
      .then((synced) => {
        if (!active) return;
        const latest = loadAppState();
        if (latest.auth.token !== token) return;
        const nextPatients = latest.patients.map((p) =>
          p.id === latest.activePatientId
            ? {
                ...p,
                totalSessions: Math.max(p.totalSessions, synced.recordings.length),
                totalAttempts: Math.max(
                  p.totalAttempts,
                  synced.words.reduce((acc, w) => acc + w.repsCompleted, 0),
                ),
              }
            : p,
        );
        const next: KothaBoliAppState = {
          ...latest,
          patients: nextPatients,
          recordings: synced.recordings,
          words: synced.words,
          learnedRules: synced.learnedRules,
        };
        setAppState(next);
        saveAppState(next);
        setSelectedWordId((prev) => prev ?? synced.words[0]?.id);
      })
      .catch(() => {
        // Keep cached local workspace if network sync temporarily fails
      });
    return () => {
      active = false;
    };
  }, [appState.auth.token, isPatient]);
  const isSubActive =
    appState.subscription.status === 'active' &&
    appState.subscription.sessionsRemaining > 0;

  const handleAnalyzeSpeech = async (payload: {
    mode: SpeechInputMode;
    spokenText: string;
    promptText?: string;
  }) => {
    const desired = payload.promptText?.trim() ?? '';
    const backendResult = desired
      ? await compareViaBackend(desired, payload.spokenText)
      : null;

    const { recording, newWords } = backendResult
      ? buildRecordingFromComparison({
          patientId: activePatient.id,
          mode: payload.mode,
          promptText: desired,
          desiredSentence: backendResult.desired_sentence,
          spokenTranscript: backendResult.spoken_transcript,
          totalWords: backendResult.total_words,
          matchedCount: backendResult.matched_count,
          wrongCount: backendResult.wrong_count,
          accuracyPct: backendResult.accuracy_pct,
          easySounds: backendResult.easy_sounds,
          tokens: backendResult.tokens.map(
            (t): WordScanToken => ({
              index: t.index,
              spoken: t.spoken,
              expected: t.expected,
              status: t.status,
              isWrong: t.is_wrong,
              errorPattern: t.error_pattern ?? undefined,
            }),
          ),
          therapyPlans: backendResult.therapy_plans,
          learnedRules: appState.learnedRules,
        })
      : analyzeUtterance({
          patientId: activePatient.id,
          mode: payload.mode,
          spokenText: payload.spokenText,
          promptText: payload.promptText,
          learnedRules: appState.learnedRules,
        });

    const preservedWords = appState.words.filter(
      (w) => w.patientId !== activePatient.id || w.mastered,
    );
    const mergedWords = [...newWords, ...preservedWords];

    const updatedPatients = appState.patients.map((p) =>
      p.id === activePatient.id
        ? { ...p, totalSessions: p.totalSessions + 1 }
        : p,
    );

    const nextState: KothaBoliAppState = {
      ...appState,
      patients: updatedPatients,
      recordings: [recording, ...appState.recordings],
      words: mergedWords,
    };
    updateState(nextState);
    setSelectedWordId(newWords[0]?.id);

    if (appState.auth.token) {
      void savePracticeScanApi(appState.auth.token, recording, newWords).catch(
        () => undefined,
      );
    }

    toast.success(
      recording.wrongCount > 0
        ? translate(locale, 'scan.summary', {
            total: recording.totalWords,
            wrong: recording.wrongCount,
          })
        : translate(locale, 'scan.summaryClean', {
            total: recording.totalWords,
          }),
    );
  };

  const consumeWordSessionIfNeeded = async (
    wordId: string,
    baseState: KothaBoliAppState,
  ) => {
    const chosenWord = baseState.words.find((w) => w.id === wordId);
    if (
      !chosenWord ||
      !baseState.auth.token ||
      baseState.subscription.status !== 'active' ||
      baseState.subscription.sessionsRemaining <= 0
    ) {
      return;
    }
    const sessionKey = `${activePatient.id}:${chosenWord.recordingId}:${chosenWord.id}`;
    if (baseState.consumedSessionKeys.includes(sessionKey)) return;

    try {
      const res = await consumeTherapySessionApi(
        baseState.auth.token,
        baseState.subscription,
        baseState.consumedSessionKeys,
        sessionKey,
        chosenWord.expectedWord,
      );
      const current = loadAppState();
      const nextKeys = res.alreadyConsumed
        ? current.consumedSessionKeys
        : [...current.consumedSessionKeys, sessionKey];
      updateState({
        ...current,
        subscription: res.subscription,
        consumedSessionKeys: nextKeys,
      });
    } catch {
      // Lock state in PracticeSessionView handles missing/exhausted quota
    }
  };

  const handleSelectWord = async (wordId: string) => {
    setSelectedWordId(wordId);
    setActiveTab('session');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    await consumeWordSessionIfNeeded(wordId, appState);
  };

  const handleRecordAttempt = (outcome: AttemptOutcome) => {
    if (!selectedWord) return;
    const updatedWord = recalibrateWordSession(selectedWord, outcome);
    const nextState: KothaBoliAppState = {
      ...appState,
      patients: appState.patients.map((p) =>
        p.id === activePatient.id
          ? { ...p, totalAttempts: p.totalAttempts + 1 }
          : p,
      ),
      words: appState.words.map((w) =>
        w.id === updatedWord.id ? updatedWord : w,
      ),
    };
    updateState(nextState);
    if (appState.auth.token) {
      void updateWordProgressApi(appState.auth.token, updatedWord).catch(
        () => undefined,
      );
    }
    void consumeWordSessionIfNeeded(updatedWord.id, nextState);
  };

  const toggleLocale = () => {
    const nextLocale: Locale = locale === 'bn' ? 'en' : 'bn';
    setLocale(nextLocale);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(LOCALE_CHANGE_EVENT, { detail: nextLocale }),
      );
    }
  };

  if (!hydrated || !isPatient) {
    return (
      <section
        data-hydrated={hydrated ? 'true' : 'false'}
        className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-10 sm:px-6"
      >
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <Badge variant="secondary">
                {translate(locale, 'app.patientBadge')}
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleLocale}
              >
                <Languages data-icon="inline-start" aria-hidden="true" />
                <span>{translate(locale, 'lang.toggle')}</span>
              </Button>
            </div>
            <CardTitle className="pt-2 text-xl">
              {translate(locale, 'auth.patientGateTitle')}
            </CardTitle>
            <CardDescription>
              {translate(locale, 'auth.patientGateDesc')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              onClick={() => {
                setLoginHint(
                  pendingEntryModal
                    ? translate(locale, 'billing.signInFirstHint')
                    : translate(locale, 'auth.patientGateDesc'),
                );
                setLoginOpen(true);
              }}
            >
              <KeyRound data-icon="inline-start" aria-hidden="true" />
              <span>{translate(locale, 'auth.loginBtn')}</span>
            </Button>
          </CardContent>
        </Card>

        <LoginModal
          open={loginOpen}
          onOpenChange={setLoginOpen}
          locale={locale}
          defaultRoleHint="patient"
          hintMessage={loginHint}
          onAuthenticated={(next) => {
            setAppState(next);
            if (next.auth.user?.role === 'patient' && pendingEntryModal) {
              setBillingMode(pendingEntryModal);
              setPendingEntryModal(null);
              setBillingOpen(true);
            }
          }}
        />
      </section>
    );
  }

  return (
    <section
      data-hydrated={hydrated ? 'true' : 'false'}
      className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8"
    >
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="secondary" className="text-xs">
              {translate(locale, 'app.patientBadge')}
            </Badge>
            <span className="font-bengali text-sm font-semibold text-foreground">
              {locale === 'bn' ? activePatient.nameBn : activePatient.name}
            </span>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleLocale}
          >
            <Languages data-icon="inline-start" aria-hidden="true" />
            <span>{translate(locale, 'lang.toggle')}</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-border/70 pt-3 md:grid-cols-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/25 px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              {appState.diagnosis.paid ? (
                <Badge className="bg-positive-surface text-positive-foreground">
                  <CheckCircle2 aria-hidden="true" />
                  <span>{translate(locale, 'diagnosis.paidBadge')}</span>
                </Badge>
              ) : appState.diagnosis.latestPayment?.status === 'pending' ? (
                <Badge className="bg-cue-surface text-cue-foreground">
                  <Clock aria-hidden="true" />
                  <span>
                    {translate(locale, 'billing.pendingStatusBadge', {
                      txId: appState.diagnosis.latestPayment.txId,
                    })}
                  </span>
                </Badge>
              ) : (
                <Badge
                  variant="secondary"
                  className="bg-cue-surface text-cue-foreground"
                >
                  <Lock aria-hidden="true" />
                  <span>{translate(locale, 'diagnosis.lockedBadge')}</span>
                </Badge>
              )}
              {isSubActive ? (
                <Badge variant="secondary" className="tabular-nums">
                  <Sparkles aria-hidden="true" />
                  <span>
                    {translate(locale, 'subscription.activeBadge', {
                      remaining: appState.subscription.sessionsRemaining,
                      limit: appState.subscription.sessionsLimit,
                    })}
                  </span>
                </Badge>
              ) : appState.subscription.latestPayment?.status === 'pending' ? (
                <Badge className="bg-cue-surface text-cue-foreground">
                  <Clock aria-hidden="true" />
                  <span>
                    {translate(locale, 'billing.pendingStatusBadge', {
                      txId: appState.subscription.latestPayment.txId,
                    })}
                  </span>
                </Badge>
              ) : (
                <Badge variant="outline">
                  {translate(locale, 'subscription.inactiveBadge')}
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {!appState.diagnosis.paid &&
              appState.diagnosis.latestPayment?.status !== 'pending' ? (
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => openBilling('diagnosis')}
                >
                  {translate(locale, 'diagnosis.unlockBtn')}
                </Button>
              ) : null}
              {!isSubActive &&
              appState.subscription.latestPayment?.status === 'pending' ? (
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={refreshingBilling}
                  onClick={() => void handleRefreshBillingStatus()}
                >
                  {translate(locale, 'billing.checkStatusBtn')}
                </Button>
              ) : (
                <Button
                  type="button"
                  size="xs"
                  variant={isSubActive ? 'ghost' : 'default'}
                  onClick={() => openBilling('subscription')}
                >
                  {isSubActive
                    ? translate(locale, 'subscription.manageBtn')
                    : translate(locale, 'subscription.subscribeBtn')}
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-center gap-1.5 rounded-lg border border-border bg-muted/25 px-3 py-2">
            <div className="flex items-center justify-between text-xs font-medium tabular-nums">
              <span className="text-muted-foreground">
                {isSubActive
                  ? translate(locale, 'progress.sessionQuotaLabel', {
                      remaining: appState.subscription.sessionsRemaining,
                      limit: appState.subscription.sessionsLimit,
                    })
                  : translate(locale, 'progress.overallMasteryLabel', {
                      mastered: masteredWordsCount,
                      total: patientWords.length,
                    })}
              </span>
              <span className="text-foreground">
                {isSubActive
                  ? `${appState.subscription.sessionsRemaining}/${appState.subscription.sessionsLimit}`
                  : `${overallMasteryPct}%`}
              </span>
            </div>
            <Progress
              value={
                isSubActive
                  ? appState.subscription.sessionsRemaining
                  : overallMasteryPct
              }
              max={isSubActive ? appState.subscription.sessionsLimit : 100}
              tone={isSubActive ? 'primary' : 'positive'}
              aria-label={
                isSubActive
                  ? translate(locale, 'progress.sessionQuotaLabel', {
                      remaining: appState.subscription.sessionsRemaining,
                      limit: appState.subscription.sessionsLimit,
                    })
                  : translate(locale, 'progress.overallMasteryLabel', {
                      mastered: masteredWordsCount,
                      total: patientWords.length,
                    })
              }
            />
          </div>
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="flex flex-col gap-5"
      >
        <TabsList className="grid h-auto w-full grid-cols-3 gap-1 rounded-xl p-1">
          <TabsTrigger
            value="speak"
            className="gap-1 px-1.5 py-2 text-xs sm:gap-1.5 sm:px-3 sm:py-2.5 sm:text-sm"
          >
            <Mic
              className="hidden size-4 shrink-0 sm:inline-block"
              aria-hidden="true"
            />
            <span>{translate(locale, 'patient.tab.speak')}</span>
            {activeQueueCount > 0 ? (
              <Badge
                variant="secondary"
                className="shrink-0 px-1.5 tabular-nums"
              >
                {activeQueueCount}
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger
            value="session"
            className="gap-1 px-1.5 py-2 text-xs sm:gap-1.5 sm:px-3 sm:py-2.5 sm:text-sm"
          >
            <PlayCircle
              className="hidden size-4 shrink-0 sm:inline-block"
              aria-hidden="true"
            />
            <span>{translate(locale, 'patient.tab.session')}</span>
          </TabsTrigger>
          <TabsTrigger
            value="progress"
            className="gap-1 px-1.5 py-2 text-xs sm:gap-1.5 sm:px-3 sm:py-2.5 sm:text-sm"
          >
            <BarChart3
              className="hidden size-4 shrink-0 sm:inline-block"
              aria-hidden="true"
            />
            <span>{translate(locale, 'patient.tab.progress')}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="speak" className="mt-0">
          <SpeakFirstPanel
            locale={locale}
            latestRecording={latestRecording}
            scanWords={currentScanWords}
            diagnosisPaid={appState.diagnosis.paid}
            diagnosisPayment={appState.diagnosis.latestPayment}
            refreshingBilling={refreshingBilling}
            onOpenDiagnosisBilling={() => openBilling('diagnosis')}
            onRefreshBillingStatus={() => void handleRefreshBillingStatus()}
            onAnalyzeSpeech={handleAnalyzeSpeech}
            onSelectWord={handleSelectWord}
          />
        </TabsContent>

        <TabsContent value="session" className="mt-0">
          <PracticeSessionView
            locale={locale}
            selectedWord={selectedWord}
            hasAnotherWord={Boolean(nextUnmasteredWord)}
            subscription={appState.subscription}
            refreshingBilling={refreshingBilling}
            onOpenSubscriptionBilling={() => openBilling('subscription')}
            onRefreshBillingStatus={() => void handleRefreshBillingStatus()}
            onOpenReviewModal={() => setReviewOpen(true)}
            onRecordAttempt={handleRecordAttempt}
            onSwitchToNextWord={() => {
              if (nextUnmasteredWord) {
                void handleSelectWord(nextUnmasteredWord.id);
              }
            }}
            onGoToSpeak={() => setActiveTab('speak')}
          />
        </TabsContent>

        <TabsContent value="progress" className="mt-0">
          <ProgressPanel
            locale={locale}
            patient={activePatient}
            words={patientWords}
            recordings={patientRecordings}
            diagnosis={appState.diagnosis}
            subscription={appState.subscription}
            refreshingBilling={refreshingBilling}
            onOpenBilling={openBilling}
            onRefreshBillingStatus={() => void handleRefreshBillingStatus()}
          />
        </TabsContent>
      </Tabs>

      <BillingModal
        open={billingOpen}
        onOpenChange={setBillingOpen}
        mode={billingMode}
        locale={locale}
        onRequireLogin={(hint) => openLoginWithHint(hint, 'billing')}
        onCompleted={(next) => setAppState(next)}
      />

      <LoginModal
        open={loginOpen}
        onOpenChange={setLoginOpen}
        locale={locale}
        hintMessage={loginHint}
        onAuthenticated={(next) => {
          setAppState(next);
          if (postLoginTarget === 'billing') {
            setBillingOpen(true);
          } else if (postLoginTarget === 'review') {
            setReviewOpen(true);
          }
          setPostLoginTarget(null);
        }}
      />

      <ReviewModal
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        locale={locale}
        onRequireLogin={(_hint) =>
          openLoginWithHint(translate(locale, 'reviews.signInFirstHint'), 'review')
        }
        onSubmitted={(next) => setAppState(next)}
      />
    </section>
  );
}
