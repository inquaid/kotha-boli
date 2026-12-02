import * as React from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { translate } from '@/i18n';
import type { Locale } from '@/types/kotha-boli';

interface PracticeCompleteViewProps {
  locale: Locale;
  onRestart: () => void;
}

export function PracticeCompleteView({ locale, onRestart }: PracticeCompleteViewProps) {
  const [clinicConsent, setClinicConsent] = React.useState(true);

  return (
    <div className="flex flex-col gap-5 text-center">
      <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-positive-surface text-positive">
        <CheckCircle2 className="size-8" aria-hidden="true" />
      </div>

      <div className="flex flex-col gap-1.5">
        <h2 className="font-bengali text-2xl font-bold text-foreground">
          {translate(locale, 'practice.complete.title')}
        </h2>
        <p className="font-bengali text-sm leading-relaxed text-muted-foreground">
          {translate(locale, 'practice.complete.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 text-center">
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xl font-bold text-positive tabular-nums">-2.4s</p>
          <p className="text-xs text-muted-foreground">
            {locale === 'bn' ? 'শব্দ বলতে সময় (বনাম ১ম দিন)' : 'Word Onset vs Day 1'}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xl font-bold text-positive tabular-nums">+2.9 dB</p>
          <p className="text-xs text-muted-foreground">
            {locale === 'bn' ? 'স্বর স্থিরতা (CPP)' : 'Vowel Steadiness (CPP)'}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 text-left flex flex-col gap-3">
        <label
          htmlFor="clinic-clip-consent"
          className="flex cursor-pointer items-start justify-between gap-3 text-sm font-medium text-foreground"
        >
          <span className="font-bengali leading-snug">
            {translate(locale, 'practice.complete.consentLabel')}
          </span>
          <Switch
            id="clinic-clip-consent"
            checked={clinicConsent}
            onCheckedChange={setClinicConsent}
          />
        </label>

        <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
          <Lock className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span className="font-bengali">{translate(locale, 'practice.complete.privacyNote')}</span>
        </p>
      </div>

      <Button type="button" onClick={onRestart} className="btn-tactile h-14 w-full text-base font-semibold">
        {translate(locale, 'practice.complete.restart')}
      </Button>
    </div>
  );
}
