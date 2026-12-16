import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  KeyRound,
  Languages,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { LOCALE_CHANGE_EVENT } from '@/components/auth/HeaderAccountControl';
import { LoginModal } from '@/components/auth/LoginModal';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  INITIAL_APP_STATE,
  makePracticeSteps,
} from '@/data/speech-demo-data';
import { translate } from '@/i18n';
import {
  deleteTherapistRuleApi,
  fetchTherapistOverviewApi,
  saveTherapistAdjustmentApi,
} from '@/lib/api-client';
import { APP_STATE_EVENT, loadAppState, saveAppState } from '@/lib/demo-store';
import type {
  KothaBoliAppState,
  Locale,
  MispronouncedWordItem,
  TherapistAdjustmentRule,
} from '@/types/kotha-boli';

interface EditorDraft {
  wordId: string;
  expectedWord: string;
  syllablesCsv: string;
  repsTarget: number;
  note: string;
}

function normalizeSyllablePlan(
  rawCsv: string,
  targetReps: number,
  expectedWord: string,
): string[] {
  const clampedReps = Math.min(10, Math.max(5, targetReps));
  const parsed = rawCsv
    .split(/[,،\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const seed = parsed.length > 0 ? parsed : [expectedWord];
  const result = [...seed];
  while (result.length < clampedReps) {
    result.push(expectedWord);
  }
  return result.slice(0, clampedReps);
}

export function TherapistIsland() {
  const [hydrated, setHydrated] = useState(false);
  const [locale, setLocale] = useState<Locale>('en');
  const [appState, setAppState] =
    useState<KothaBoliAppState>(INITIAL_APP_STATE);
  const [patientFilter, setPatientFilter] = useState<string>('all');
  const [draft, setDraft] = useState<EditorDraft | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [savingAdjustment, setSavingAdjustment] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const isTherapist = appState.auth.user?.role === 'therapist';

  const loadTherapistWorkspace = async (token: string, quiet = false) => {
    setSyncing(true);
    setSyncError(null);
    try {
      const overview = await fetchTherapistOverviewApi(token);
      const latest = loadAppState();
      if (latest.auth.token !== token) return;
      const next: KothaBoliAppState = {
        ...latest,
        patients: overview.patients,
        recordings: overview.recordings,
        words: overview.words,
        learnedRules: overview.learnedRules,
      };
      setAppState(next);
      saveAppState(next);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Could not load therapist data';
      setSyncError(message);
      if (!quiet) toast.error(message);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    setHydrated(true);
    const sync = () => setAppState(loadAppState());
    sync();
    window.addEventListener(APP_STATE_EVENT, sync);
    return () => window.removeEventListener(APP_STATE_EVENT, sync);
  }, []);

  useEffect(() => {
    const token = appState.auth.token;
    if (!token || !isTherapist) return;
    void loadTherapistWorkspace(token, true);
  }, [appState.auth.token, isTherapist]);

  const updateState = (next: KothaBoliAppState) => {
    setAppState(next);
    saveAppState(next);
  };

  const visibleWords =
    patientFilter === 'all'
      ? appState.words
      : appState.words.filter((w) => w.patientId === patientFilter);

  const visibleRules =
    patientFilter === 'all'
      ? appState.learnedRules
      : appState.learnedRules.filter((r) => r.patientId === patientFilter);

  const visibleRecordingsCount =
    patientFilter === 'all'
      ? appState.recordings.length
      : appState.recordings.filter((r) => r.patientId === patientFilter).length;

  const masteredCount = visibleWords.filter((w) => w.mastered).length;

  const openEditor = (word: MispronouncedWordItem) => {
    setDraft({
      wordId: word.id,
      expectedWord: word.expectedWord,
      syllablesCsv: word.practices.map((p) => p.syllable).join(', '),
      repsTarget: word.repsTarget,
      note:
        locale === 'bn'
          ? 'ক্লিনিকাল উচ্চারণ সমন্বয়'
          : 'Adjusted syllable gradient for clearer voice onset',
    });
  };

  const handleSaveAndTeach = async (
    e: React.SyntheticEvent<HTMLFormElement>,
    word: MispronouncedWordItem,
  ) => {
    e.preventDefault();
    if (!draft) return;

    const cleanExpected = draft.expectedWord.trim() || word.expectedWord;
    const normalizedSyllables = normalizeSyllablePlan(
      draft.syllablesCsv,
      draft.repsTarget,
      cleanExpected,
    );
    const rebuiltSteps = makePracticeSteps(normalizedSyllables, cleanExpected);

    const updatedWord: MispronouncedWordItem = {
      ...word,
      expectedWord: cleanExpected,
      repsTarget: normalizedSyllables.length,
      repsCompleted: 0,
      currentStepIndex: 0,
      mastered: false,
      therapistAdjusted: true,
      lastRecalibrationBn:
        'থেরাপিস্ট সমন্বয় অনুযায়ী নতুন অনুশীলন ক্রম সেট করা হয়েছে।',
      lastRecalibrationEn:
        'Updated with therapist-calibrated practice ladder.',
      practices: rebuiltSteps,
      updatedAt: new Date().toISOString(),
    };

    const newRule: TherapistAdjustmentRule = {
      id: `rule-${Date.now()}`,
      patientId: word.patientId,
      errorPattern: word.errorPattern,
      spokenOverride: word.spokenWord,
      expectedOverride: cleanExpected,
      preferredSyllables: normalizedSyllables,
      preferredReps: normalizedSyllables.length,
      note: draft.note.trim() || 'Therapist syllable sequence adjustment',
      createdAt: new Date().toISOString(),
    };

    const token = appState.auth.token;
    if (!token) return;

    setSavingAdjustment(true);
    try {
      const saved = await saveTherapistAdjustmentApi(
        token,
        word.id,
        updatedWord,
        newRule,
      );
      const remainingRules = appState.learnedRules.filter(
        (r) =>
          !(
            r.patientId === saved.rule.patientId &&
            r.errorPattern === saved.rule.errorPattern &&
            r.expectedOverride === saved.rule.expectedOverride
          ),
      );
      updateState({
        ...appState,
        words: appState.words.map((w) =>
          w.id === word.id ? saved.word : w,
        ),
        learnedRules: [saved.rule, ...remainingRules],
      });
      setDraft(null);
      toast.success(translate(locale, 'therapist.savedToast'));
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Could not save therapist adjustment',
      );
    } finally {
      setSavingAdjustment(false);
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    const token = appState.auth.token;
    if (!token) return;
    try {
      await deleteTherapistRuleApi(token, ruleId);
      updateState({
        ...appState,
        learnedRules: appState.learnedRules.filter((r) => r.id !== ruleId),
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Could not delete rule',
      );
    }
  };

  const getPatientName = (patientId: string) => {
    const found = appState.patients.find((p) => p.id === patientId);
    if (!found) return patientId;
    return locale === 'bn' ? found.nameBn : found.name;
  };

  if (!hydrated || !isTherapist) {
    return (
      <section
        data-hydrated={hydrated ? 'true' : 'false'}
        className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-10 sm:px-6"
      >
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <Badge variant="secondary">
                {translate(locale, 'app.therapistBadge')}
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const nextLocale: Locale = locale === 'bn' ? 'en' : 'bn';
                  setLocale(nextLocale);
                  if (typeof window !== 'undefined') {
                    window.dispatchEvent(
                      new CustomEvent(LOCALE_CHANGE_EVENT, { detail: nextLocale }),
                    );
                  }
                }}
              >
                <Languages data-icon="inline-start" aria-hidden="true" />
                <span>{translate(locale, 'lang.toggle')}</span>
              </Button>
            </div>
            <CardTitle className="pt-2 text-xl">
              {translate(locale, 'auth.therapistGateTitle')}
            </CardTitle>
            <CardDescription>
              {translate(locale, 'auth.therapistGateDesc')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button type="button" onClick={() => setLoginOpen(true)}>
              <KeyRound data-icon="inline-start" aria-hidden="true" />
              <span>{translate(locale, 'auth.loginBtn')}</span>
            </Button>
          </CardContent>
        </Card>

        <LoginModal
          open={loginOpen}
          onOpenChange={setLoginOpen}
          locale={locale}
          defaultRoleHint="therapist"
          hintMessage={translate(locale, 'auth.therapistGateDesc')}
          onAuthenticated={(next) => setAppState(next)}
        />
      </section>
    );
  }

  return (
    <section
      data-hydrated={hydrated ? 'true' : 'false'}
      className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8"
    >
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">
              {translate(locale, 'app.therapistBadge')}
            </Badge>
            <Select value={patientFilter} onValueChange={setPatientFilter}>
              <SelectTrigger className="font-bengali min-w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {locale === 'bn' ? 'সকল রোগী' : 'All Patients'}
                </SelectItem>
                {appState.patients.map((p) => (
                  <SelectItem key={p.id} value={p.id} className="font-bengali">
                    {locale === 'bn' ? p.nameBn : p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={syncing}
              onClick={() => {
                if (appState.auth.token) {
                  void loadTherapistWorkspace(appState.auth.token, false);
                }
              }}
            >
              <RefreshCw
                data-icon="inline-start"
                aria-hidden="true"
                className={syncing ? 'animate-spin' : undefined}
              />
              <span>{translate(locale, 'therapist.refreshBtn')}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const nextLocale: Locale = locale === 'bn' ? 'en' : 'bn';
                setLocale(nextLocale);
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(
                    new CustomEvent(LOCALE_CHANGE_EVENT, { detail: nextLocale }),
                  );
                }
              }}
            >
              <Languages data-icon="inline-start" aria-hidden="true" />
              <span>{translate(locale, 'lang.toggle')}</span>
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {translate(locale, 'therapist.title')}
          </h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            {translate(locale, 'therapist.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="rounded-lg border border-border bg-muted/30 px-3 py-1.5 font-medium text-foreground tabular-nums">
            {translate(locale, 'therapist.statWords')}: {visibleWords.length}
          </span>
          <span className="rounded-lg border border-border bg-positive-surface/50 px-3 py-1.5 font-medium text-positive-foreground tabular-nums">
            {translate(locale, 'therapist.statMastered')}: {masteredCount}
          </span>
          <span className="rounded-lg border border-border bg-primary/10 px-3 py-1.5 font-medium text-primary tabular-nums">
            {translate(locale, 'therapist.statLearned')}: {visibleRules.length}
          </span>
          <span className="rounded-lg border border-border bg-muted/30 px-3 py-1.5 font-medium text-foreground tabular-nums">
            {translate(locale, 'therapist.scansInfo', {
              count: visibleRecordingsCount,
            })}
          </span>
        </div>
        {syncError ? (
          <p className="text-xs font-medium text-destructive" role="alert">
            {syncError}
          </p>
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{translate(locale, 'therapist.wordPlansTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {visibleWords.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-muted/20 p-5 text-sm text-muted-foreground">
              {translate(locale, 'therapist.wordPlansEmpty')}
            </div>
          ) : null}
          {visibleWords.map((word) => {
            const isEditing = draft?.wordId === word.id;
            return (
              <div
                key={word.id}
                className="flex flex-col gap-3 rounded-xl border border-border bg-muted/20 p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bengali text-xs font-medium text-muted-foreground">
                        {getPatientName(word.patientId)}
                      </span>
                      <Badge variant="outline" className="font-mono text-[11px]">
                        {word.errorPattern}
                      </Badge>
                      <Badge variant="secondary" className="font-bengali text-[11px]">
                        {locale === 'bn'
                          ? word.articulationLabelBn
                          : word.articulationLabelEn}
                      </Badge>
                      {word.therapistAdjusted ? (
                        <Badge variant="secondary">
                          <Sparkles aria-hidden="true" />
                          <span>
                            {translate(locale, 'scan.therapistNoteTag')}
                          </span>
                        </Badge>
                      ) : null}
                      {word.mastered ? (
                        <Badge className="bg-positive-surface text-positive-foreground">
                          <CheckCircle2 aria-hidden="true" />
                          <span>{translate(locale, 'scan.masteredTag')}</span>
                        </Badge>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bengali rounded-md bg-cue-surface px-2 py-0.5 text-sm font-medium text-cue-foreground">
                        {word.mismatchType === 'omitted'
                          ? translate(locale, 'scan.omittedTag')
                          : word.spokenWord}
                      </span>
                      <ArrowRight
                        className="size-3.5 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="font-bengali text-xl font-bold text-foreground">
                        {word.expectedWord}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        ({word.repsCompleted}/{word.repsTarget})
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {word.practices.map((step, idx) => (
                        <span
                          key={step.id}
                          className="font-bengali rounded-md border border-border bg-card px-2 py-0.5 text-xs text-foreground"
                        >
                          <span className="mr-1 text-[10px] text-muted-foreground tabular-nums">
                            {idx + 1}.
                          </span>
                          {step.syllable}
                        </span>
                      ))}
                    </div>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant={isEditing ? 'ghost' : 'outline'}
                    onClick={() =>
                      isEditing ? setDraft(null) : openEditor(word)
                    }
                  >
                    <SlidersHorizontal data-icon="inline-start" aria-hidden="true" />
                    <span>
                      {isEditing
                        ? translate(locale, 'therapist.cancelBtn')
                        : translate(locale, 'therapist.adjustBtn')}
                    </span>
                  </Button>
                </div>

                {isEditing && draft ? (
                  <form
                    onSubmit={(e) => handleSaveAndTeach(e, word)}
                    className="grid grid-cols-1 gap-3 border-t border-border pt-3 sm:grid-cols-2"
                  >
                    <Field>
                      <FieldLabel htmlFor={`expected-${word.id}`}>
                        {translate(locale, 'therapist.editExpectedLabel')}
                      </FieldLabel>
                      <Input
                        id={`expected-${word.id}`}
                        value={draft.expectedWord}
                        onChange={(e) =>
                          setDraft({ ...draft, expectedWord: e.target.value })
                        }
                        className="font-bengali"
                      />
                    </Field>

                    <Field>
                      <FieldLabel htmlFor={`reps-${word.id}`}>
                        {translate(locale, 'therapist.editRepsLabel')}
                      </FieldLabel>
                      <Input
                        id={`reps-${word.id}`}
                        type="number"
                        min={5}
                        max={10}
                        value={draft.repsTarget}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            repsTarget: Number(e.target.value) || 5,
                          })
                        }
                      />
                    </Field>

                    <Field className="sm:col-span-2">
                      <FieldLabel htmlFor={`syllables-${word.id}`}>
                        {translate(locale, 'therapist.editSyllablesLabel')}
                      </FieldLabel>
                      <Input
                        id={`syllables-${word.id}`}
                        value={draft.syllablesCsv}
                        onChange={(e) =>
                          setDraft({ ...draft, syllablesCsv: e.target.value })
                        }
                        className="font-bengali"
                      />
                    </Field>

                    <Field className="sm:col-span-2">
                      <FieldLabel htmlFor={`note-${word.id}`}>
                        {translate(locale, 'therapist.editNoteLabel')}
                      </FieldLabel>
                      <Input
                        id={`note-${word.id}`}
                        value={draft.note}
                        onChange={(e) =>
                          setDraft({ ...draft, note: e.target.value })
                        }
                      />
                    </Field>

                    <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
                      <Button type="submit" size="sm" disabled={savingAdjustment}>
                        <Brain data-icon="inline-start" aria-hidden="true" />
                        <span>{translate(locale, 'therapist.saveTeachBtn')}</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setDraft(null)}
                      >
                        {translate(locale, 'therapist.cancelBtn')}
                      </Button>
                    </div>
                  </form>
                ) : null}
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{translate(locale, 'therapist.learnedRulesTitle')}</CardTitle>
          <CardDescription>
            {visibleRules.length === 0
              ? translate(locale, 'therapist.learnedRulesEmpty')
              : undefined}
          </CardDescription>
        </CardHeader>
        {visibleRules.length > 0 ? (
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{translate(locale, 'therapist.rulePattern')}</TableHead>
                  <TableHead>{translate(locale, 'therapist.rulePlan')}</TableHead>
                  <TableHead>{translate(locale, 'therapist.ruleNote')}</TableHead>
                  <TableHead className="text-right" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleRules.map((rule) => (
                  <TableRow key={rule.id}>
                    <TableCell className="whitespace-normal">
                      <div className="flex flex-col gap-1">
                        <span className="font-bengali font-semibold text-foreground">
                          {rule.expectedOverride}
                        </span>
                        <span className="font-mono text-xs text-muted-foreground">
                          {rule.errorPattern}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      <div className="flex flex-wrap gap-1">
                        {rule.preferredSyllables.map((syllable, idx) => (
                          <span
                            key={`${rule.id}-${idx}`}
                            className="font-bengali rounded border border-border bg-muted/40 px-1.5 py-0.5 text-xs"
                          >
                            {syllable}
                          </span>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-xs whitespace-normal text-xs text-muted-foreground">
                      {rule.note}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        onClick={() => handleDeleteRule(rule.id)}
                        aria-label={translate(locale, 'therapist.deleteRuleBtn')}
                      >
                        <Trash2 data-icon="inline-start" aria-hidden="true" />
                        <span>{translate(locale, 'therapist.deleteRuleBtn')}</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        ) : null}
      </Card>
    </section>
  );
}
