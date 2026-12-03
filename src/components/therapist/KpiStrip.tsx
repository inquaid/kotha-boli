import { AlertTriangle, AudioLines, CheckCircle2, Clock, Users } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { translate } from '@/i18n';
import { cn } from '@/lib/utils';
import type { Locale, PatientRecord } from '@/types/kotha-boli';

interface KpiStripProps {
  locale: Locale;
  patients: PatientRecord[];
}

export function KpiStrip({ locale, patients }: KpiStripProps) {
  const attentionCount = patients.filter(
    (p) => p.swallowingFlag || p.silentStreak >= 3 || p.stalledWeek1
  ).length;
  const approvalsDue = patients.filter((p) => !p.day1Approved).length;
  const clipCount = patients.reduce((acc, p) => acc + p.consentedClipsCount, 0);
  const avgAdherence = Math.round(
    patients.reduce((acc, p) => acc + p.completionRatePct, 0) / Math.max(patients.length, 1)
  );

  const metrics = [
    {
      label: translate(locale, 'therapist.kpi.active'),
      value: '42',
      context: locale === 'bn' ? '৩টি ক্লিনিক ব্যাচে' : '1 SLT across 3 cohorts',
      tone: 'neutral' as const,
      icon: Users,
    },
    {
      label: translate(locale, 'therapist.kpi.attention'),
      value: String(attentionCount),
      context: locale === 'bn' ? 'শুধু ব্যতিক্রম তালিকাভুক্ত' : 'Exception-first triage',
      tone: attentionCount > 0 ? ('urgent' as const) : ('neutral' as const),
      icon: AlertTriangle,
    },
    {
      label: translate(locale, 'therapist.kpi.approvals'),
      value: String(approvalsDue),
      context: locale === 'bn' ? '১০-সেকেন্ড রিভিউ' : '10-second tier review',
      tone: approvalsDue > 0 ? ('action' as const) : ('neutral' as const),
      icon: Clock,
    },
    {
      label: translate(locale, 'therapist.kpi.adherence'),
      value: `${avgAdherence}%`,
      context: locale === 'bn' ? '১৫-মি. সীমাসহ' : '15-min fatigue capped',
      tone: 'neutral' as const,
      icon: CheckCircle2,
    },
    {
      label: translate(locale, 'therapist.kpi.clips'),
      value: String(clipCount),
      context: locale === 'bn' ? 'স্বয়ংক্রিয়ভাবে মুছে যায়' : 'Rolling 7-day expiry',
      tone: 'neutral' as const,
      icon: AudioLines,
    },
  ];

  return (
    <section aria-label="Clinical cohort KPIs" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {metrics.map((m) => {
        const Icon = m.icon;
        return (
          <Card
            key={m.label}
            size="sm"
            className={cn(
              m.tone === 'urgent' && 'bg-destructive/5 ring-destructive/25',
              m.tone === 'action' && 'bg-secondary/50 ring-primary/25'
            )}
          >
            <CardHeader className="pb-1">
              <div className="flex items-center justify-between gap-2">
                <CardDescription className="text-xs font-medium text-foreground/75">
                  {m.label}
                </CardDescription>
                <Icon
                  className={cn(
                    'size-4 shrink-0',
                    m.tone === 'urgent'
                      ? 'text-destructive'
                      : m.tone === 'action'
                        ? 'text-primary'
                        : 'text-muted-foreground'
                  )}
                  aria-hidden="true"
                />
              </div>
              <CardTitle
                className={cn(
                  'font-display text-3xl font-bold tabular-nums',
                  m.tone === 'urgent'
                    ? 'text-destructive'
                    : m.tone === 'action'
                      ? 'text-primary'
                      : 'text-foreground'
                )}
              >
                {m.value}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">{m.context}</p>
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}
