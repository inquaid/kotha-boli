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
import type { DialectId, Locale, PatientRecord } from '@/types/kotha-boli';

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

function capitalizeDialect(dialect: DialectId): string {
  return dialect.charAt(0).toUpperCase() + dialect.slice(1);
}

export function PatientDetailSheet({ locale, patient, onClose }: PatientDetailSheetProps) {
  return (
    <Sheet open={!!patient} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        {patient ? (
          <>
            <SheetHeader className="pb-2">
              <SheetTitle>
                {locale === 'bn' ? patient.displayNameBn : patient.displayName} ({patient.age}y)
              </SheetTitle>
              <SheetDescription>
                Cohort {patient.cohortCode} · Dialect: {capitalizeDialect(patient.dialect)} · {patient.startingTier}
              </SheetDescription>
            </SheetHeader>

            <div className="flex flex-col gap-4 px-4 pb-6">
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">
                  Completion {patient.completionRatePct}%
                </Badge>
                <Badge variant="outline">
                  Mode: {patient.mode === 'repetition-yes-no' ? 'Repetition / Yes-No' : 'Active Naming'}
                </Badge>
                {patient.consentedClipsCount > 0 ? (
                  <Badge variant="outline">
                    {patient.consentedClipsCount} {patient.consentedClipsCount === 1 ? 'clip' : 'clips'} ({patient.clipExpiryDays}d rolling expiry)
                  </Badge>
                ) : null}
              </div>

              <div className="rounded-xl border border-border bg-card p-3.5 flex flex-col gap-2">
                <div className="flex flex-col gap-1">
                  <p className="text-xs font-semibold text-foreground">
                    Track 1 &amp; 2 Acoustic Trend: Word Onset (s) &amp; CPP (dB)
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-chart-1" aria-hidden="true" />
                      Word Onset (s, left axis)
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-chart-2" aria-hidden="true" />
                      CPP Steadiness (dB, right axis)
                    </span>
                  </div>
                </div>

                <ChartContainer config={latencyConfig} className="h-40 w-full">
                  <LineChart data={patient.trends} margin={{ top: 6, right: 4, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="week" tickLine={false} axisLine={false} />
                    <YAxis
                      yAxisId="onset"
                      domain={[0, 10]}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => `${v}s`}
                    />
                    <YAxis
                      yAxisId="cpp"
                      orientation="right"
                      domain={[6, 18]}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => `${v}dB`}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line
                      yAxisId="onset"
                      type="monotone"
                      dataKey="wordLatencySec"
                      stroke="var(--color-wordLatencySec)"
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                      isAnimationActive={false}
                    />
                    <Line
                      yAxisId="cpp"
                      type="monotone"
                      dataKey="cppDb"
                      stroke="var(--color-cppDb)"
                      strokeWidth={2.5}
                      strokeDasharray="4 3"
                      dot={{ r: 3.5 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ChartContainer>
              </div>

              <div className="rounded-xl border border-border bg-card p-3.5 flex flex-col gap-2">
                <div className="flex flex-col gap-1">
                  <p className="text-xs font-semibold text-foreground">
                    Stop Contrast VOT Separation (ms) &amp; Pause Ratio (%)
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-chart-1" aria-hidden="true" />
                      Stop VOT (ms, left axis)
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-chart-3" aria-hidden="true" />
                      Pause Ratio (%, right axis)
                    </span>
                  </div>
                </div>

                <ChartContainer config={clarityConfig} className="h-40 w-full">
                  <LineChart data={patient.trends} margin={{ top: 6, right: 4, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="week" tickLine={false} axisLine={false} />
                    <YAxis
                      yAxisId="vot"
                      domain={[0, 65]}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => `${v}ms`}
                    />
                    <YAxis
                      yAxisId="pause"
                      orientation="right"
                      domain={[0, 100]}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => `${v}%`}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line
                      yAxisId="vot"
                      type="monotone"
                      dataKey="votContrastMs"
                      stroke="var(--color-votContrastMs)"
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                      isAnimationActive={false}
                    />
                    <Line
                      yAxisId="pause"
                      type="monotone"
                      dataKey="pauseRatioPct"
                      stroke="var(--color-pauseRatioPct)"
                      strokeWidth={2}
                      strokeDasharray="4 3"
                      dot={{ r: 3 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ChartContainer>
              </div>

              <div className="rounded-xl border border-border bg-muted/40 p-3.5 flex items-start gap-3">
                <QrCode className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden="true" />
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-semibold text-foreground">
                    Patient-Shared Outpatient Summary (Praava / DocTime)
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Day-1 onset {patient.week1LatencySec}s to current {patient.currentLatencySec}s. Summarized without storing raw phone recordings.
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
