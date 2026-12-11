import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { translate } from '@/i18n';
import type {
  Locale,
  MispronouncedWordItem,
  PatientProfile,
  SpeechRecordingSummary,
} from '@/types/kotha-boli';

interface ProgressPanelProps {
  locale: Locale;
  patient: PatientProfile;
  words: MispronouncedWordItem[];
  recordings: SpeechRecordingSummary[];
}

export function ProgressPanel({
  locale,
  patient,
  words,
  recordings,
}: ProgressPanelProps) {
  const masteredCount = words.filter((w) => w.mastered).length;
  const activeCount = words.length - masteredCount;

  const chartData = words.map((word) => ({
    word: word.expectedWord,
    done: word.repsCompleted,
    target: word.repsTarget,
  }));

  const chartConfig = {
    done: {
      label: translate(locale, 'progress.chartDone'),
      color: 'var(--chart-1)',
    },
    target: {
      label: translate(locale, 'progress.chartTarget'),
      color: 'var(--chart-2)',
    },
  } satisfies ChartConfig;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>
              {translate(locale, 'progress.totalSessions')}
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {patient.totalSessions}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>
              {translate(locale, 'progress.wordsMastered')}
            </CardDescription>
            <CardTitle className="text-2xl text-positive-foreground tabular-nums">
              {masteredCount}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>
              {translate(locale, 'progress.activeWords')}
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">{activeCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>
              {translate(locale, 'progress.totalReps')}
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {patient.totalAttempts}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {chartData.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>{translate(locale, 'progress.chartTitle')}</CardTitle>
            <CardDescription>
              {translate(locale, 'progress.chartDesc')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="min-h-64 w-full">
              <BarChart data={chartData} accessibilityLayer>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="word"
                  tickLine={false}
                  tickMargin={10}
                  axisLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  width={32}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="done" fill="var(--color-done)" radius={4} />
                <Bar dataKey="target" fill="var(--color-target)" radius={4} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{translate(locale, 'progress.historyTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {recordings.map((rec) => (
            <div
              key={rec.id}
              className="flex flex-col gap-2 rounded-xl border border-border bg-muted/20 p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">
                    {rec.mode === 'free'
                      ? translate(locale, 'speak.mode.free')
                      : translate(locale, 'speak.mode.prompted')}
                  </Badge>
                  <span className="text-xs font-medium text-foreground tabular-nums">
                    {rec.wrongCount > 0
                      ? translate(locale, 'scan.summary', {
                          total: rec.totalWords,
                          wrong: rec.wrongCount,
                        })
                      : translate(locale, 'scan.summaryClean', {
                          total: rec.totalWords,
                        })}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {rec.easySounds.map((sound) => (
                    <span
                      key={sound}
                      className="font-bengali rounded-md bg-positive-surface px-2 py-0.5 text-xs text-positive-foreground"
                    >
                      {sound}
                    </span>
                  ))}
                </div>
              </div>
              <p className="font-bengali text-sm text-muted-foreground">
                {rec.spokenTranscript}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
