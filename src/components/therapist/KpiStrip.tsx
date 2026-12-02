import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { translate } from '@/i18n';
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
    },
    {
      label: translate(locale, 'therapist.kpi.attention'),
      value: String(attentionCount),
      context: locale === 'bn' ? 'শুধু ব্যতিক্রম তালিকাভুক্ত' : 'Exception-first triage',
    },
    {
      label: translate(locale, 'therapist.kpi.approvals'),
      value: String(approvalsDue),
      context: locale === 'bn' ? '১০-সেকেন্ড রিভিউ' : '10-second tier approval',
    },
    {
      label: translate(locale, 'therapist.kpi.adherence'),
      value: `${avgAdherence}%`,
      context: locale === 'bn' ? '১৫-মি. সীমাসহ' : '15-min fatigue capped',
    },
    {
      label: translate(locale, 'therapist.kpi.clips'),
      value: String(clipCount),
      context: locale === 'bn' ? 'স্বয়ংক্রিয়ভাবে মুছে যায়' : 'Rolling 7-day expiry',
    },
  ];

  return (
    <section aria-label="Clinical cohort KPIs" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {metrics.map((m) => (
        <Card key={m.label} size="sm">
          <CardHeader className="pb-1">
            <CardDescription className="text-xs font-medium">{m.label}</CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums text-foreground">
              {m.value}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">{m.context}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
