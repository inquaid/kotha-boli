import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { CheckCircle2, Clock, Lock, Sparkles } from 'lucide-react';
import { PaymentStatusNotice } from '@/components/billing/PaymentStatusNotice';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { Progress } from '@/components/ui/progress';
import { translate } from '@/i18n';
import type {
  DiagnosisEntitlement,
  Locale,
  MispronouncedWordItem,
  PatientProfile,
  SpeechRecordingSummary,
  SubscriptionState,
} from '@/types/kotha-boli';

interface ProgressPanelProps {
  locale: Locale;
  patient: PatientProfile;
  words: MispronouncedWordItem[];
  recordings: SpeechRecordingSummary[];
  diagnosis: DiagnosisEntitlement;
  subscription: SubscriptionState;
  refreshingBilling?: boolean;
  onOpenBilling: (mode: 'diagnosis' | 'subscription') => void;
  onRefreshBillingStatus?: () => void;
}

export function ProgressPanel({
  locale,
  patient,
  words,
  recordings,
  diagnosis,
  subscription,
  refreshingBilling = false,
  onOpenBilling,
  onRefreshBillingStatus,
}: ProgressPanelProps) {
  const masteredCount = words.filter((w) => w.mastered).length;
  const activeCount = words.length - masteredCount;
  const masteryPct =
    words.length > 0 ? Math.round((masteredCount / words.length) * 100) : 0;
  const isSubActive = subscription.status === 'active';
  const formattedExpiry = subscription.expiresAt
    ? new Date(subscription.expiresAt).toLocaleDateString(
        locale === 'bn' ? 'bn-BD' : 'en-US',
        { month: 'short', day: 'numeric', year: 'numeric' },
      )
    : null;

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
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-1">
            <CardTitle>{translate(locale, 'progress.planCardTitle')}</CardTitle>
            <CardDescription>
              {translate(locale, 'progress.planCardDesc')}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {diagnosis.paid ? (
              <Badge className="bg-positive-surface text-positive-foreground">
                <CheckCircle2 aria-hidden="true" />
                <span>{translate(locale, 'diagnosis.paidBadge')}</span>
              </Badge>
            ) : diagnosis.latestPayment?.status === 'pending' ? (
              <Badge className="bg-cue-surface text-cue-foreground">
                <Clock aria-hidden="true" />
                <span>
                  {translate(locale, 'billing.pendingStatusBadge', {
                    txId: diagnosis.latestPayment.txId,
                  })}
                </span>
              </Badge>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onOpenBilling('diagnosis')}
              >
                <Lock data-icon="inline-start" aria-hidden="true" />
                <span>{translate(locale, 'diagnosis.unlockBtn')}</span>
              </Button>
            )}
            {!isSubActive && subscription.latestPayment?.status === 'pending' ? (
              <Badge className="bg-cue-surface text-cue-foreground">
                <Clock aria-hidden="true" />
                <span>
                  {translate(locale, 'billing.pendingStatusBadge', {
                    txId: subscription.latestPayment.txId,
                  })}
                </span>
              </Badge>
            ) : (
              <Button
                type="button"
                size="sm"
                variant={isSubActive ? 'secondary' : 'default'}
                onClick={() => onOpenBilling('subscription')}
              >
                <Sparkles data-icon="inline-start" aria-hidden="true" />
                <span>
                  {isSubActive
                    ? translate(locale, 'subscription.manageBtn')
                    : translate(locale, 'subscription.subscribeBtn')}
                </span>
              </Button>
            )}
          </div>
        </CardHeader>
        {(!diagnosis.paid && diagnosis.latestPayment && diagnosis.latestPayment.status !== 'approved') ||
        (!isSubActive && subscription.latestPayment && subscription.latestPayment.status !== 'approved') ? (
          <CardContent className="flex flex-col gap-3 pb-0">
            {!diagnosis.paid &&
            diagnosis.latestPayment &&
            diagnosis.latestPayment.status !== 'approved' ? (
              <PaymentStatusNotice
                payment={diagnosis.latestPayment}
                locale={locale}
                refreshing={refreshingBilling}
                onRetry={() => onOpenBilling('diagnosis')}
                onRefresh={() => onRefreshBillingStatus?.()}
                retryLabel={translate(locale, 'diagnosis.unlockBtn')}
              />
            ) : null}
            {!isSubActive &&
            subscription.latestPayment &&
            subscription.latestPayment.status !== 'approved' ? (
              <PaymentStatusNotice
                payment={subscription.latestPayment}
                locale={locale}
                refreshing={refreshingBilling}
                onRetry={() => onOpenBilling('subscription')}
                onRefresh={() => onRefreshBillingStatus?.()}
                retryLabel={translate(locale, 'subscription.subscribeBtn')}
              />
            ) : null}
          </CardContent>
        ) : null}
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/25 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
              <span className="text-foreground">
                {translate(locale, 'progress.sessionQuotaLabel', {
                  remaining: subscription.sessionsRemaining,
                  limit: subscription.sessionsLimit,
                })}
              </span>
              {formattedExpiry ? (
                <span className="text-muted-foreground tabular-nums">
                  {translate(locale, 'subscription.expiresOn', {
                    date: formattedExpiry,
                  })}
                </span>
              ) : null}
            </div>
            <Progress
              value={subscription.sessionsRemaining}
              max={subscription.sessionsLimit}
              tone={subscription.sessionsRemaining > 10 ? 'primary' : 'cue'}
              aria-label={translate(locale, 'progress.sessionQuotaLabel', {
                remaining: subscription.sessionsRemaining,
                limit: subscription.sessionsLimit,
              })}
            />
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/25 p-4">
            <div className="flex items-center justify-between gap-2 text-xs font-medium">
              <span className="text-foreground">
                {translate(locale, 'progress.overallMasteryLabel', {
                  mastered: masteredCount,
                  total: words.length,
                })}
              </span>
              <span className="text-positive-foreground tabular-nums">
                {masteryPct}%
              </span>
            </div>
            <Progress
              value={masteryPct}
              max={100}
              tone="positive"
              aria-label={translate(locale, 'progress.overallMasteryLabel', {
                mastered: masteredCount,
                total: words.length,
              })}
            />
          </div>
        </CardContent>
      </Card>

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
