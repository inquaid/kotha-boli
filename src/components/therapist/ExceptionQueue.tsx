import { AlertTriangle, CheckCircle2, Clock, LineChart, VolumeX } from 'lucide-react';
import { AudioCueButton } from '@/components/practice/AudioCueButton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { translate } from '@/i18n';
import type { DialectId, Locale, PatientRecord } from '@/types/kotha-boli';

interface ExceptionQueueProps {
  locale: Locale;
  patients: PatientRecord[];
  onApproveDay1: (patientId: string) => void;
  onPivotSilent: (patientId: string) => void;
  onClearSwallowing: (patientId: string) => void;
  onInspectPatient: (patient: PatientRecord) => void;
}

function formatDialectLabel(dialect: DialectId, locale: Locale): string {
  if (locale === 'bn') {
    return dialect === 'standard' ? 'প্রমিত' : dialect === 'sylheti' ? 'সিলেটি' : 'চট্টগ্রামী';
  }
  return dialect.charAt(0).toUpperCase() + dialect.slice(1);
}

function formatClipCount(count: number): string {
  return `${count} ${count === 1 ? 'clip' : 'clips'}`;
}

export function ExceptionQueue({
  locale,
  patients,
  onApproveDay1,
  onPivotSilent,
  onClearSwallowing,
  onInspectPatient,
}: ExceptionQueueProps) {
  const swallowingAlerts = patients.filter((p) => p.swallowingFlag);
  const silentAlerts = patients.filter((p) => p.silentStreak >= 3);
  const day1Queue = patients.filter((p) => !p.day1Approved);
  const stalledPatients = patients.filter((p) => p.stalledWeek1);

  const isQueueClear =
    swallowingAlerts.length === 0 &&
    silentAlerts.length === 0 &&
    day1Queue.length === 0 &&
    stalledPatients.length === 0;

  return (
    <div className="flex flex-col gap-4">
      {isQueueClear ? (
        <Alert className="border-positive/30 bg-positive-surface">
          <CheckCircle2 className="text-positive" aria-hidden="true" />
          <AlertTitle className="text-positive-foreground">
            {locale === 'bn' ? 'সব জরুরি কাজ সম্পন্ন হয়েছে' : 'All priority exceptions resolved'}
          </AlertTitle>
          <AlertDescription className="text-positive-foreground/90">
            {locale === 'bn'
              ? 'সব অনুশীলন নিয়মিতভাবে চলছে। বিস্তারিত দেখতে রোগীর তালিকায় যান।'
              : 'All 42 cohort patients are within expected practice ranges.'}
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Priority 1: Swallowing safety exclusions */}
      {swallowingAlerts.map((patient) => (
        <Alert key={patient.id} variant="destructive" className="border-destructive/35 bg-destructive/5">
          <AlertTriangle aria-hidden="true" />
          <AlertTitle className="flex flex-wrap items-center gap-2 text-foreground">
            <span>
              {locale === 'bn' ? patient.displayNameBn : patient.displayName} ({patient.age}y)
            </span>
            <Badge variant="destructive">
              {locale === 'bn' ? 'গেলার নিরাপত্তা সতর্কতা' : 'Swallowing Safety Stop'}
            </Badge>
          </AlertTitle>
          <AlertDescription className="mt-1.5 flex flex-col gap-3 text-foreground/80">
            <p>
              {patient.swallowingReason ??
                'Caregiver flagged coughing or wet voice during safety screen. Home drills remain paused.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="bg-card"
                onClick={() => onClearSwallowing(patient.id)}
              >
                {locale === 'bn' ? 'ক্লিনিক কলের পর অনুমোদন' : 'Mark Reviewed After Clinic Call'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="bg-card"
                onClick={() => onInspectPatient(patient)}
              >
                <LineChart data-icon="inline-start" aria-hidden="true" />
                {locale === 'bn' ? 'গ্রাফ দেখুন' : 'View Trends'}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      ))}

      {/* Priority 2: 3 consecutive silent sessions */}
      {silentAlerts.map((patient) => (
        <Card key={patient.id}>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <VolumeX className="size-4 text-cue" aria-hidden="true" />
                <CardTitle>
                  {locale === 'bn' ? patient.displayNameBn : patient.displayName}
                </CardTitle>
                <Badge variant="secondary">
                  {locale === 'bn'
                    ? `টানা ${patient.silentStreak}টি নীরব সেশন`
                    : `${patient.silentStreak} Consecutive Silent Sessions`}
                </Badge>
              </div>
              <Badge variant="outline">
                {patient.mode === 'repetition-yes-no'
                  ? translate(locale, 'therapist.queue.pivoted')
                  : 'Standard Naming'}
              </Badge>
            </div>
            <CardDescription>
              {locale === 'bn'
                ? 'শব্দ খুঁজে বলতে না পারায় অনুশীলন নীরব থাকছে। পুনরাবৃত্তি বা হ্যাঁ/না মোডে নিলে অংশগ্রহণ বাড়বে।'
                : 'No voice onset detected across the last 3 sessions. Pivot to guided repetition or yes/no mode.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={patient.mode === 'repetition-yes-no'}
              onClick={() => onPivotSilent(patient.id)}
            >
              {patient.mode === 'repetition-yes-no'
                ? translate(locale, 'therapist.queue.pivoted')
                : translate(locale, 'therapist.queue.pivot')}
            </Button>
            {patient.consentedClipsCount > 0 ? (
              <AudioCueButton
                src="/audio/bn/word-bhat.mp3"
                label={locale === 'bn' ? `ক্লিপ শুনুন (${patient.clipExpiryDays} দিন বাকি)` : `Play Consented Clip (${patient.clipExpiryDays}d expiry)`}
                playingLabel={translate(locale, 'common.playingAudio')}
                size="default"
              />
            ) : null}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onInspectPatient(patient)}
            >
              <LineChart data-icon="inline-start" aria-hidden="true" />
              {locale === 'bn' ? 'গ্রাফ দেখুন' : 'View Trends'}
            </Button>
          </CardContent>
        </Card>
      ))}

      {/* Priority 3: 10-second Day-1 baseline approvals */}
      {day1Queue.map((patient) => (
        <Card key={patient.id}>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="size-4 text-primary" aria-hidden="true" />
                <CardTitle>
                  {locale === 'bn' ? patient.displayNameBn : patient.displayName}
                </CardTitle>
                <Badge>{locale === 'bn' ? '১ম দিনের অনুমোদন' : 'Day-1 Queue'}</Badge>
              </div>
              <span className="text-xs font-medium text-muted-foreground tabular-nums">
                Cohort {patient.cohortCode} · {formatDialectLabel(patient.dialect, locale)}
              </span>
            </div>
            <CardDescription>
              {patient.startingTier}. Day-1 baseline: {patient.week1LatencySec}s onset, 11.2 dB CPP, 24 ms VOT.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" onClick={() => onApproveDay1(patient.id)}>
              {translate(locale, 'therapist.queue.approve')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onInspectPatient(patient)}
            >
              <LineChart data-icon="inline-start" aria-hidden="true" />
              {locale === 'bn' ? 'গ্রাফ দেখুন' : 'View Trends'}
            </Button>
          </CardContent>
        </Card>
      ))}

      {/* Priority 4: Stalled Week-1 trend */}
      {stalledPatients.map((patient) => (
        <Card key={patient.id}>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>
                {locale === 'bn' ? patient.displayNameBn : patient.displayName}
              </CardTitle>
              <Badge variant="outline">
                {locale === 'bn' ? 'অগ্রগতি স্থির (৩ সপ্তাহ)' : 'Stalled Week-1 Trend'}
              </Badge>
            </div>
            <CardDescription>
              Onset latency plateaued near {patient.currentLatencySec}s across Weeks 1 to 3 ({formatClipCount(patient.consentedClipsCount)}, {patient.clipExpiryDays}d expiry). Stepped down to Level 1 (ফো · ফু) on bilabial stops.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            <AudioCueButton
              src="/audio/bn/stop-p-ph.mp3"
              label={
                locale === 'bn'
                  ? `ক্লিপ শুনুন (${patient.clipExpiryDays} দিন বাকি)`
                  : `Review Consented Clip (${patient.clipExpiryDays}d expiry)`
              }
              playingLabel={translate(locale, 'common.playingAudio')}
              size="default"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onInspectPatient(patient)}
            >
              <LineChart data-icon="inline-start" aria-hidden="true" />
              {locale === 'bn' ? 'গ্রাফ দেখুন' : 'View Trends'}
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
