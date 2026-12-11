import { useEffect, useState } from 'react';
import { BarChart3, Languages, Mic, PlayCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Toaster } from '@/components/ui/sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PracticeSessionView } from '@/components/practice/PracticeSessionView';
import { ProgressPanel } from '@/components/practice/ProgressPanel';
import { SpeakFirstPanel } from '@/components/practice/SpeakFirstPanel';
import {
  analyzeUtterance,
  buildRecordingFromComparison,
  INITIAL_APP_STATE,
  recalibrateWordSession,
  type BackendTherapyPlanPayload,
} from '@/data/speech-demo-data';
import { translate } from '@/i18n';
import {
  loadAppState,
  resetAppState,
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

const ASR_API_BASE = (
  import.meta.env.PUBLIC_ASR_API_URL || 'http://localhost:8000'
).replace(/\/$/, '');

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

  useEffect(() => {
    setHydrated(true);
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
    setSelectedWordId(firstWord?.id);
  }, []);

  const updateState = (next: KothaBoliAppState) => {
    setAppState(next);
    saveAppState(next);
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
  const selectedWord =
    currentScanWords.find((w) => w.id === selectedWordId) ??
    patientWords.find((w) => w.id === selectedWordId) ??
    currentScanWords[0];
  const nextUnmasteredWord = currentScanWords.find(
    (w) => !w.mastered && w.id !== selectedWord?.id,
  );

  const handlePatientChange = (patientId: string) => {
    const latestRec = appState.recordings.find(
      (r) => r.patientId === patientId,
    );
    const nextWords = appState.words.filter(
      (w) =>
        w.patientId === patientId &&
        (!latestRec || w.recordingId === latestRec.id),
    );
    const next: KothaBoliAppState = {
      ...appState,
      activePatientId: patientId,
    };
    updateState(next);
    setSelectedWordId(nextWords[0]?.id);
  };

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

    // Replace active unmastered queue for this patient with the fresh scan's mapped mismatches
    // while retaining other patients' words and previously mastered progress history.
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

  const handleSelectWord = (wordId: string) => {
    setSelectedWordId(wordId);
    setActiveTab('session');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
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
  };

  const handleResetDemo = () => {
    const fresh = resetAppState();
    setAppState(fresh);
    const firstWord = fresh.words.find(
      (w) => w.patientId === fresh.activePatientId,
    );
    setSelectedWordId(firstWord?.id);
    setActiveTab('speak');
  };

  return (
    <section
      data-hydrated={hydrated ? 'true' : 'false'}
      className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8"
    >
      <Toaster position="bottom-right" />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="secondary" className="text-xs">
            {translate(locale, 'app.patientBadge')}
          </Badge>
          <Select
            value={activePatient.id}
            onValueChange={handlePatientChange}
          >
            <SelectTrigger
              aria-label={translate(locale, 'patient.switchLabel')}
              className="font-bengali min-w-44"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {appState.patients.map((p) => (
                <SelectItem key={p.id} value={p.id} className="font-bengali">
                  {locale === 'bn' ? p.nameBn : p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setLocale((prev) => (prev === 'bn' ? 'en' : 'bn'))}
        >
          <Languages data-icon="inline-start" aria-hidden="true" />
          <span>{translate(locale, 'lang.toggle')}</span>
        </Button>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="flex flex-col gap-5"
      >
        <TabsList className="grid h-auto w-full grid-cols-3 gap-1 rounded-xl p-1">
          <TabsTrigger value="speak" className="gap-1 px-1.5 py-2 text-xs sm:gap-1.5 sm:px-3 sm:py-2.5 sm:text-sm">
            <Mic className="hidden size-4 shrink-0 sm:inline-block" aria-hidden="true" />
            <span>{translate(locale, 'patient.tab.speak')}</span>
            {activeQueueCount > 0 ? (
              <Badge variant="secondary" className="shrink-0 px-1.5 tabular-nums">
                {activeQueueCount}
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="session" className="gap-1 px-1.5 py-2 text-xs sm:gap-1.5 sm:px-3 sm:py-2.5 sm:text-sm">
            <PlayCircle className="hidden size-4 shrink-0 sm:inline-block" aria-hidden="true" />
            <span>{translate(locale, 'patient.tab.session')}</span>
          </TabsTrigger>
          <TabsTrigger value="progress" className="gap-1 px-1.5 py-2 text-xs sm:gap-1.5 sm:px-3 sm:py-2.5 sm:text-sm">
            <BarChart3 className="hidden size-4 shrink-0 sm:inline-block" aria-hidden="true" />
            <span>{translate(locale, 'patient.tab.progress')}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="speak" className="mt-0">
          <SpeakFirstPanel
            locale={locale}
            latestRecording={latestRecording}
            scanWords={currentScanWords}
            onAnalyzeSpeech={handleAnalyzeSpeech}
            onSelectWord={handleSelectWord}
            onResetDemo={handleResetDemo}
          />
        </TabsContent>

        <TabsContent value="session" className="mt-0">
          <PracticeSessionView
            locale={locale}
            selectedWord={selectedWord}
            hasAnotherWord={Boolean(nextUnmasteredWord)}
            onRecordAttempt={handleRecordAttempt}
            onSwitchToNextWord={() => {
              if (nextUnmasteredWord) {
                setSelectedWordId(nextUnmasteredWord.id);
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
          />
        </TabsContent>
      </Tabs>
    </section>
  );
}
