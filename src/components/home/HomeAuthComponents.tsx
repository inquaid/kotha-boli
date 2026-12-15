import { useEffect, useState } from 'react';
import { ArrowRight, LogIn } from 'lucide-react';
import {
  LOCALE_CHANGE_EVENT,
  triggerLoginModal,
} from '@/components/auth/HeaderAccountControl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { translate } from '@/i18n';
import { APP_STATE_EVENT, loadAppState } from '@/lib/demo-store';
import type { Locale, UserAccount } from '@/types/kotha-boli';

function useHomeSession(defaultLocale: Locale = 'en') {
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [locale, setLocale] = useState<Locale>(defaultLocale);

  useEffect(() => {
    setHydrated(true);
    const sync = () => {
      setUser(loadAppState().auth.user);
    };
    sync();

    const handleLocale = (ev: Event) => {
      const custom = ev as CustomEvent<Locale>;
      if (custom.detail === 'bn' || custom.detail === 'en') {
        setLocale(custom.detail);
      }
    };

    window.addEventListener(APP_STATE_EVENT, sync);
    window.addEventListener(LOCALE_CHANGE_EVENT, handleLocale);
    return () => {
      window.removeEventListener(APP_STATE_EVENT, sync);
      window.removeEventListener(LOCALE_CHANGE_EVENT, handleLocale);
    };
  }, []);

  return { hydrated, user, locale };
}

export function HomeHeroActions({
  defaultLocale = 'en',
}: {
  defaultLocale?: Locale;
}) {
  const { hydrated, user, locale } = useHomeSession(defaultLocale);

  if (hydrated && user?.role === 'patient') {
    return (
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button asChild size="lg" className="btn-tactile h-11 px-5">
          <a href="/practice">
            <span>{translate(locale, 'home.openPatientBtn')}</span>
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </a>
        </Button>
        <Button asChild variant="outline" size="lg" className="h-11 px-5">
          <a href="#pricing">{translate(locale, 'home.viewPlansBtn')}</a>
        </Button>
      </div>
    );
  }

  if (hydrated && user?.role === 'therapist') {
    return (
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button asChild size="lg" className="btn-tactile h-11 px-5">
          <a href="/therapist">
            <span>{translate(locale, 'home.openTherapistBtn')}</span>
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </a>
        </Button>
      </div>
    );
  }

  if (hydrated && user?.role === 'admin') {
    return (
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button asChild size="lg" className="btn-tactile h-11 px-5">
          <a href="/admin">
            <span>{translate(locale, 'home.openAdminBtn')}</span>
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </a>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 pt-1">
      <Button
        type="button"
        size="lg"
        className="btn-tactile h-11 px-5"
        onClick={() => triggerLoginModal()}
      >
        <LogIn data-icon="inline-start" aria-hidden="true" />
        <span>{translate(locale, 'home.signInStartBtn')}</span>
      </Button>
      <Button asChild variant="outline" size="lg" className="h-11 px-5">
        <a href="#pricing">{translate(locale, 'home.viewPlansBtn')}</a>
      </Button>
    </div>
  );
}

export function HomePreviewLink({
  defaultLocale = 'en',
}: {
  defaultLocale?: Locale;
}) {
  const { hydrated, user, locale } = useHomeSession(defaultLocale);

  if (hydrated && user?.role === 'patient') {
    return (
      <a
        href="/practice"
        className="font-semibold text-primary hover:underline"
      >
        {translate(locale, 'home.previewOpenLink')} &rarr;
      </a>
    );
  }

  if (hydrated && user?.role === 'therapist') {
    return (
      <a
        href="/therapist"
        className="font-semibold text-primary hover:underline"
      >
        {translate(locale, 'home.openTherapistBtn')} &rarr;
      </a>
    );
  }

  if (hydrated && user?.role === 'admin') {
    return (
      <a
        href="/admin"
        className="font-semibold text-primary hover:underline"
      >
        {translate(locale, 'home.openAdminBtn')} &rarr;
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={() => triggerLoginModal()}
      className="cursor-pointer font-semibold text-primary hover:underline"
    >
      {translate(locale, 'home.previewSignInLink')} &rarr;
    </button>
  );
}

export function HomeRoleLaunchCards({
  defaultLocale = 'en',
}: {
  defaultLocale?: Locale;
}) {
  const { hydrated, user, locale } = useHomeSession(defaultLocale);

  if (!hydrated || !user) return null;

  if (user.role === 'patient') {
    return (
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-col gap-1.5">
          <h3 className="text-lg font-semibold text-foreground">
            Patient Dashboard
          </h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Speak in Bangla, scan mispronounced words, complete adaptive 1-word
            therapy sessions, and track progress.
          </p>
        </div>
        <a
          href="/practice"
          className="text-sm font-semibold text-primary hover:underline"
        >
          {translate(locale, 'home.openPatientBtn')} &rarr;
        </a>
      </div>
    );
  }

  if (hydrated && user?.role === 'admin') {
    return (
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-col gap-1.5">
          <h3 className="text-lg font-semibold text-foreground">
            {translate(locale, 'admin.title')}
          </h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {translate(locale, 'admin.subtitle')}
          </p>
        </div>
        <a
          href="/admin"
          className="text-sm font-semibold text-primary hover:underline"
        >
          {translate(locale, 'home.openAdminBtn')} &rarr;
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-col gap-1.5">
        <h3 className="text-lg font-semibold text-foreground">
          Therapist Admin
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Inspect patient mispronounced words alongside AI-generated syllable
          plans, adjust target words or practice steps, and teach the AI.
        </p>
      </div>
      <a
        href="/therapist"
        className="text-sm font-semibold text-primary hover:underline"
      >
        {translate(locale, 'home.openTherapistBtn')} &rarr;
      </a>
    </div>
  );
}

export function HomePricingCta({
  plan,
  defaultLocale = 'en',
}: {
  plan: 'diagnosis' | 'subscription';
  defaultLocale?: Locale;
}) {
  const { hydrated, user, locale } = useHomeSession(defaultLocale);
  const isDiagnosis = plan === 'diagnosis';
  const targetUrl = isDiagnosis
    ? '/practice?modal=diagnosis'
    : '/practice?modal=subscription';
  const label = isDiagnosis
    ? 'Unlock Diagnosis · ৳50'
    : 'Subscribe · 60 Sessions for ৳299/mo';

  if (hydrated && (user?.role === 'therapist' || user?.role === 'admin')) {
    return (
      <Badge variant="secondary" className="w-fit">
        {translate(locale, 'auth.patientGateTitle')}
      </Badge>
    );
  }

  if (hydrated && user?.role === 'patient') {
    return (
      <Button
        asChild
        size="lg"
        variant={isDiagnosis ? 'outline' : 'default'}
        className={
          isDiagnosis
            ? 'btn-tactile h-11 border-primary text-primary hover:bg-primary/5'
            : 'btn-tactile h-11'
        }
      >
        <a href={targetUrl}>{label}</a>
      </Button>
    );
  }

  return (
    <Button
      type="button"
      size="lg"
      variant={isDiagnosis ? 'outline' : 'default'}
      className={
        isDiagnosis
          ? 'btn-tactile h-11 border-primary text-primary hover:bg-primary/5'
          : 'btn-tactile h-11'
      }
      onClick={() =>
        triggerLoginModal({
          hintMessage: translate(locale, 'billing.signInFirstHint'),
          redirectTo: targetUrl,
          defaultRoleHint: 'patient',
        })
      }
    >
      {label}
    </Button>
  );
}
