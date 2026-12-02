import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import { QrCode } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { Locale, PatientRecord } from '@/types/kotha-boli';

interface PatientDetailSheetProps {
  locale: Locale;
  patient: PatientRecord | null;
  onClose: () => void;
}

const latencyConfig = {
  wordLatencySec: {
    label: 'Word Onset (s)',
    color: 'var(--chart-1)',
  },
  cppDb: {
    label: 'CPP Steadiness (dB)',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

const clarityConfig = {
  votContrastMs: {
    label: 'Stop VOT Gap (ms)',
    color: 'var(--chart-1)',
  },
  pauseRatioPct: {
    label: 'Pause Ratio (%)',
    color: 'var(--chart-3)',
  },
} satisfies ChartConfig;

export function PatientDetailSheet({ locale, patient, onClose }: PatientDetailSheetProps) {
  return (
    <Sheet open={!!patient} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        {patient ? (
          <>
            <SheetHeader>
              <SheetTitle>
                {locale === 'bn' ? patient.displayNameBn : patient.displayName} ({patient.age}y)
              </SheetTitle>
              <SheetDescription>
                Cohort {patient.cohortCode} · Dialect: {patient.dialect} · {patient.startingTier}
              </SheetDescription>
            </SheetHeader>

            <div className="flex flex-col gap-5 px-4 pb-6">
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">
                  Completion {patient.completionRatePct}%
                </Badge>
                <Badge variant="outline">
                  Mode: {patient.mode === 'repetition-yes-no' ? 'Repetition / Yes-No' : 'Active Naming'}
                </Badge>
                {patient.consentedClipsCount > 0 ? (
                  <Badge variant="outline">
                    {patient.consentedClipsCount} clips ({patient.clipExpiryDays}d rolling expiry)
                  </Badge>
                ) : null}
              </div>

              <div className="rounded-xl border border-border bg-card p-3.5 flex flex-col gap-2">
                <p className="text-xs font-semibold text-foreground">
                  Track 1 &amp; 2 Acoustic Trend: Word Onset Latency (s) &amp; CPP (dB)
                </p>
                <ChartContainer config={latencyConfig} className="h-44 w-full">
                  <LineChart data={patient.trends} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="week" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line
                      type="monotone"
                      dataKey="wordLatencySec"
                      stroke="var(--color-wordLatencySec)"
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="cppDb"
                      stroke="var(--color-cppDb)"
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ChartContainer>
              </div>

              <div className="rounded-xl border border-border bg-card p-3.5 flex flex-col gap-2">
                <p className="text-xs font-semibold text-foreground">
                  Stop Contrast VOT Separation (ms) &amp; Pause Ratio (%)
                </p>
                <ChartContainer config={clarityConfig} className="h-44 w-full">
                  <LineChart data={patient.trends} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="week" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line
                      type="monotone"
                      dataKey="votContrastMs"
                      stroke="var(--color-votContrastMs)"
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="pauseRatioPct"
                      stroke="var(--color-pauseRatioPct)"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ChartContainer>
              </div>

              <div className="rounded-xl border border-border bg-muted/40 p-4 flex items-start gap-3">
                <QrCode className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden="true" />
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-semibold text-foreground">
                    Patient-Shared Outpatient Summary (Praava / DocTime)
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Day-1 onset {patient.week1LatencySec}s → current {patient.currentLatencySec}s. Summarized without storing raw phone recordings.
                  </p>
                </div>
              </div>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
