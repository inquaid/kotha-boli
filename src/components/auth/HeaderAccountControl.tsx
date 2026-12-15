import { useEffect, useState } from 'react';
import { LogIn, LogOut, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { LoginModal } from '@/components/auth/LoginModal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { translate } from '@/i18n';
import { fetchCurrentSession } from '@/lib/api-client';
import {
  APP_STATE_EVENT,
  applyAuthenticatedSession,
  clearAuthenticatedSession,
  loadAppState,
  saveAppState,
} from '@/lib/demo-store';
import type { Locale, UserAccount } from '@/types/kotha-boli';

export const OPEN_LOGIN_EVENT = 'kotha-boli:open-login';
export const LOCALE_CHANGE_EVENT = 'kotha-boli:locale-change';

export interface OpenLoginOptions {
  hintMessage?: string;
  redirectTo?: string;
  defaultRoleHint?: 'patient' | 'therapist' | 'admin';
}

export function triggerLoginModal(options?: string | OpenLoginOptions): void {
  if (typeof window === 'undefined') return;
  const detail: OpenLoginOptions =
    typeof options === 'string' ? { hintMessage: options } : (options ?? {});
  window.dispatchEvent(new CustomEvent(OPEN_LOGIN_EVENT, { detail }));
}

interface HeaderAccountControlProps {
  defaultLocale?: Locale;
  currentPath?: string;
}

export function HeaderAccountControl({
  defaultLocale = 'bn',
  currentPath = '/',
}: HeaderAccountControlProps) {
  const [hydrated, setHydrated] = useState(false);
  const [locale, setLocale] = useState<Locale>(defaultLocale);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [hintMessage, setHintMessage] = useState<string | null>(null);
  const [redirectTo, setRedirectTo] = useState<string | null>(null);
  const [roleHint, setRoleHint] = useState<'patient' | 'therapist' | 'admin'>(
    'patient',
  );

  useEffect(() => {
    setHydrated(true);
    const syncFromStore = () => {
      const state = loadAppState();
      setUser(state.auth.user);
    };
    syncFromStore();

    const state = loadAppState();
    if (state.auth.token) {
      void fetchCurrentSession(state.auth.token).then((fresh) => {
        if (!fresh) return;
        const latest = loadAppState();
        const next = applyAuthenticatedSession(latest, fresh);
        saveAppState(next);
        setUser(next.auth.user);
      });
    }

    const handleOpenRequest = (ev: Event) => {
      const custom = ev as CustomEvent<OpenLoginOptions>;
      setHintMessage(custom.detail?.hintMessage ?? null);
      setRedirectTo(custom.detail?.redirectTo ?? null);
      setRoleHint(custom.detail?.defaultRoleHint ?? 'patient');
      setLoginOpen(true);
    };

    const handleLocaleChange = (ev: Event) => {
      const custom = ev as CustomEvent<Locale>;
      if (custom.detail === 'bn' || custom.detail === 'en') {
        setLocale(custom.detail);
      }
    };

    window.addEventListener(APP_STATE_EVENT, syncFromStore);
    window.addEventListener(OPEN_LOGIN_EVENT, handleOpenRequest);
    window.addEventListener(LOCALE_CHANGE_EVENT, handleLocaleChange);
    return () => {
      window.removeEventListener(APP_STATE_EVENT, syncFromStore);
      window.removeEventListener(OPEN_LOGIN_EVENT, handleOpenRequest);
      window.removeEventListener(LOCALE_CHANGE_EVENT, handleLocaleChange);
    };
  }, []);

  const handleSignOut = () => {
    const next = clearAuthenticatedSession(loadAppState());
    saveAppState(next);
    setUser(null);
    toast.success(translate(locale, 'auth.signedOutToast'));
  };

  const navLinkClass = (path: string) =>
    [
      'rounded-lg px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors sm:px-3 sm:text-sm',
      currentPath === path
        ? 'bg-primary text-primary-foreground'
        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
    ].join(' ');

  return (
    <>
      <div
        data-hydrated={hydrated ? 'true' : 'false'}
        className="flex shrink-0 items-center gap-1 sm:gap-1.5"
      >
        {hydrated && user?.role === 'patient' ? (
          <a
            href="/practice"
            aria-current={currentPath === '/practice' ? 'page' : undefined}
            className={navLinkClass('/practice')}
          >
            {translate(locale, 'nav.patient')}
          </a>
        ) : null}

        {hydrated && user?.role === 'therapist' ? (
          <a
            href="/therapist"
            aria-current={currentPath === '/therapist' ? 'page' : undefined}
            className={navLinkClass('/therapist')}
          >
            {translate(locale, 'nav.therapist')}
          </a>
        ) : null}

        {hydrated && user?.role === 'admin' ? (
          <a
            href="/admin"
            aria-current={currentPath === '/admin' ? 'page' : undefined}
            className={navLinkClass('/admin')}
          >
            {translate(locale, 'nav.admin')}
          </a>
        ) : null}

        {user ? (
          <>
            <Badge
              variant="secondary"
              className="hidden items-center gap-1 sm:inline-flex"
            >
              <UserCheck className="size-3" aria-hidden="true" />
              <span className="max-w-28 truncate">
                {locale === 'bn' ? user.nameBn : user.name}
              </span>
            </Badge>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              aria-label={translate(locale, 'auth.logoutBtn')}
            >
              <LogOut data-icon="inline-start" aria-hidden="true" />
              <span className="hidden sm:inline">
                {translate(locale, 'auth.logoutBtn')}
              </span>
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setHintMessage(null);
              setRedirectTo(null);
              setRoleHint('patient');
              setLoginOpen(true);
            }}
          >
            <LogIn data-icon="inline-start" aria-hidden="true" />
            <span>{translate(locale, 'auth.loginBtn')}</span>
          </Button>
        )}
      </div>

      <LoginModal
        open={loginOpen}
        onOpenChange={(open) => {
          setLoginOpen(open);
          if (!open) setRedirectTo(null);
        }}
        locale={locale}
        hintMessage={hintMessage}
        defaultRoleHint={roleHint}
        onAuthenticated={(next) => {
          setUser(next.auth.user);
          if (
            redirectTo &&
            next.auth.user?.role === 'patient' &&
            typeof window !== 'undefined'
          ) {
            const target = redirectTo;
            setRedirectTo(null);
            window.location.href = target;
          }
        }}
      />
    </>
  );
}
