import * as React from 'react';
import { AudioCueButton } from '@/components/practice/AudioCueButton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { translate } from '@/i18n';
import type { ClassCohort, DialectId, Locale } from '@/types/kotha-boli';

interface ClassStudioProps {
  locale: Locale;
  cohorts: ClassCohort[];
  onCreateCohort: (input: {
    name: string;
    dialect: DialectId;
    pauseWindowSec: 8 | 10;
    packId: ClassCohort['packId'];
    hasCustomReferenceClip: boolean;
  }) => ClassCohort;
}

export function ClassStudio({ locale, cohorts, onCreateCohort }: ClassStudioProps) {
  const [name, setName] = React.useState('Rajshahi Home Word-Finding');
  const [dialect, setDialect] = React.useState<DialectId>('standard');
  const [pauseWindow, setPauseWindow] = React.useState<'8' | '10'>('8');
  const [packId, setPackId] = React.useState<ClassCohort['packId']>('core-home');
  const [customClip, setCustomClip] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [createdCohort, setCreatedCohort] = React.useState<ClassCohort | null>(null);

  function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 3) {
      setError('Enter a class name of at least 3 characters.');
      return;
    }
    setError(null);
    const created = onCreateCohort({
      name: trimmed,
      dialect,
      pauseWindowSec: pauseWindow === '10' ? 10 : 8,
      packId,
      hasCustomReferenceClip: customClip,
    });
    setCreatedCohort(created);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle>
            {locale === 'bn' ? 'নতুন অনুশীলন ক্লাস তৈরি করুন' : 'Create Practice Class'}
          </CardTitle>
          <CardDescription>
            {locale === 'bn'
              ? 'কোনো এআই মডেল ট্রেনিং ছাড়াই আঞ্চলিক নিয়ম ও অপেক্ষার সময় ঠিক করুন।'
              : 'Configure regional speech tolerances, pause wait window, and word packs—no model training or LLM prompts needed.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
            <FieldGroup>
              <Field data-invalid={!!error || undefined}>
                <FieldLabel htmlFor="studio-class-name">
                  {locale === 'bn' ? 'ব্যাচের নাম' : 'Cohort Name'}
                </FieldLabel>
                <Input
                  id="studio-class-name"
                  name="cohortName"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError(null);
                  }}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'studio-name-err' : undefined}
                  placeholder="e.g. Dhaka Discharge Cohort…"
                />
                {error ? (
                  <FieldDescription id="studio-name-err" role="alert" className="text-destructive">
                    {error}
                  </FieldDescription>
                ) : null}
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="studio-dialect">
                    {locale === 'bn' ? 'আঞ্চলিক উচ্চারণ নিয়ম' : 'Dialect Tolerance'}
                  </FieldLabel>
                  <Select value={dialect} onValueChange={(v) => setDialect(v as DialectId)}>
                    <SelectTrigger id="studio-dialect" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="standard">Standard Bangladeshi Bangla</SelectItem>
                        <SelectItem value="sylheti">Sylheti (deaspiration &amp; প→ফ)</SelectItem>
                        <SelectItem value="chatgaiya">Chatgaiya (regional lexicon)</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="studio-pause">
                    {locale === 'bn' ? 'কথা শুরুর অপেক্ষা' : 'Speech-Onset Wait Window'}
                  </FieldLabel>
                  <Select value={pauseWindow} onValueChange={(v) => setPauseWindow(v as '8' | '10')}>
                    <SelectTrigger id="studio-pause" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="8">8 seconds (standard aphasia)</SelectItem>
                        <SelectItem value="10">10 seconds (severe hesitant onset)</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="studio-pack">
                  {locale === 'bn' ? 'বাংলাদেশি শব্দ প্যাক' : 'Approved Bangladeshi Word Pack'}
                </FieldLabel>
                <Select value={packId} onValueChange={(v) => setPackId(v as ClassCohort['packId'])}>
                  <SelectTrigger id="studio-pack" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="core-home">Core Everyday Objects (ভাত, পানি, ওষুধ, রিকশা)</SelectItem>
                      <SelectItem value="rural-daily">Rural Home &amp; Family Pack</SelectItem>
                      <SelectItem value="stop-clarity">Stop Contrast Pack (ক/খ, প/ফ, ত/থ, ট/ঠ, চ/ছ)</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
                <div className="flex flex-col gap-0.5">
                  <label htmlFor="custom-clip-switch" className="text-sm font-medium text-foreground">
                    {locale === 'bn' ? 'থেরাপিস্টের কণ্ঠস্বর নমুনা' : 'Include Clean Reference Voice Clip'}
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Optional single reference audio for custom words
                  </p>
                </div>
                <Switch
                  id="custom-clip-switch"
                  checked={customClip}
                  onCheckedChange={setCustomClip}
                />
              </div>
            </FieldGroup>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" className="btn-tactile h-11 px-5 font-semibold">
                {translate(locale, 'therapist.studio.create')}
              </Button>
              {customClip ? (
                <AudioCueButton
                  src="/audio/bn/word-oshudh.mp3"
                  label={locale === 'bn' ? 'নমুনা শুনুন' : 'Preview Reference Clip'}
                  playingLabel={translate(locale, 'common.playingAudio')}
                  size="default"
                />
              ) : null}
            </div>
          </form>

          {createdCohort ? (
            <Alert className="mt-5 border-positive/30 bg-positive-surface">
              <AlertTitle className="text-positive-foreground font-semibold">
                {translate(locale, 'therapist.studio.createdBanner')}{' '}
                <span className="font-mono text-base font-bold tabular-nums">
                  {createdCohort.code}
                </span>
              </AlertTitle>
              <AlertDescription className="mt-1 text-positive-foreground/90">
                <a
                  href="/practice"
                  className="font-semibold underline underline-offset-4"
                >
                  Open /practice and enter code {createdCohort.code}
                </a>
              </AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>
            {locale === 'bn' ? 'সক্রিয় ক্লাস কোডসমূহ' : 'Active Clinic Join Codes'}
          </CardTitle>
          <CardDescription>
            Share 6-digit codes at NINS&amp;H or CRP discharge.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {cohorts.map((c) => (
            <div
              key={c.code}
              className="rounded-xl border border-border bg-background p-3.5 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {locale === 'bn' ? c.nameBn : c.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {c.dialect} · {c.pauseWindowSec}s wait
                </p>
              </div>
              <Badge variant="secondary" className="font-mono text-sm tabular-nums">
                {c.code}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
