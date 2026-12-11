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
  INITIAL_APP_STATE,
  recalibrateWordSession,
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
} from '@/types/kotha-boli';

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
    const firstWord = loaded.words.find(
      (w) => w.patientId === loaded.activePatientId,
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
  const patientWords = appState.words.filter(
    (w) => w.patientId === activePatient.id,
  );
  const activeQueueCount = patientWords.filter((w) => !w.mastered).length;
  const selectedWord =
    patientWords.find((w) => w.id === selectedWordId) ?? patientWords[0];
  const nextUnmasteredWord = patientWords.find(
    (w) => !w.mastered && w.id !== selectedWord?.id,
  );

  const handlePatientChange = (patientId: string) => {
    const nextWords = appState.words.filter((w) => w.patientId === patientId);
    const next: KothaBoliAppState = {
      ...appState,
      activePatientId: patientId,
    };
    updateState(next);
    setSelectedWordId(nextWords[0]?.id);
  };

  const handleAnalyzeSpeech = (payload: {
    mode: SpeechInputMode;
    spokenText: string;
    promptText?: string;
  }) => {
    const { recording, newWords } = analyzeUtterance({
      patientId: activePatient.id,
      mode: payload.mode,
      spokenText: payload.spokenText,
      promptText: payload.promptText,
      learnedRules: appState.learnedRules,
    });

    const mergedWords = [...appState.words];
    for (const candidate of newWords) {
      const existingIdx = mergedWords.findIndex(
        (w) =>
          w.patientId === candidate.patientId &&
          w.expectedWord === candidate.expectedWord &&
          !w.mastered,
      );
      if (existingIdx >= 0) {
        mergedWords[existingIdx] = {
          ...candidate,
          id: mergedWords[existingIdx]!.id,
        };
      } else {
        mergedWords.unshift(candidate);
      }
    }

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

    if (newWords[0]) {
      setSelectedWordId(newWords[0].id);
    }

    toast.success(
      translate(locale, 'scan.summary', {
        total: recording.totalWords,
        wrong: recording.wrongCount,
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
          <TabsTrigger value="speak" className="gap-1.5 py-2.5">
            <Mic className="size-4" aria-hidden="true" />
            <span>{translate(locale, 'patient.tab.speak')}</span>
            {activeQueueCount > 0 ? (
              <Badge variant="secondary" className="tabular-nums">
                {activeQueueCount}
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="session" className="gap-1.5 py-2.5">
            <PlayCircle className="size-4" aria-hidden="true" />
            <span>{translate(locale, 'patient.tab.session')}</span>
          </TabsTrigger>
          <TabsTrigger value="progress" className="gap-1.5 py-2.5">
            <BarChart3 className="size-4" aria-hidden="true" />
            <span>{translate(locale, 'patient.tab.progress')}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="speak" className="mt-0">
          <SpeakFirstPanel
            locale={locale}
            latestRecording={patientRecordings[0]}
            patientWords={patientWords}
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
