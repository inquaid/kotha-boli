import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  LogIn,
  Stethoscope,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { translate } from '@/i18n';
import {
  loginWithPassword,
  registerWithPassword,
  requestPasswordResetApi,
} from '@/lib/api-client';
import {
  applyAuthenticatedSession,
  loadAppState,
  saveAppState,
} from '@/lib/demo-store';
import type { KothaBoliAppState, Locale, UserAccount } from '@/types/kotha-boli';

interface LoginModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locale: Locale;
  hintMessage?: string | null;
  defaultRoleHint?: 'patient' | 'therapist' | 'admin';
  onAuthenticated?: (nextState: KothaBoliAppState) => void;
}

export function LoginModal({
  open,
  onOpenChange,
  locale,
  hintMessage,
  defaultRoleHint = 'patient',
  onAuthenticated,
}: LoginModalProps) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [accountType, setAccountType] = useState<'patient' | 'therapist'>('patient');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pendingUser, setPendingUser] = useState<UserAccount | null>(null);
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotNote, setForgotNote] = useState('');

  useEffect(() => {
    if (open) {
      setErrorMsg(null);
      setPendingUser(null);
      setForgotMode(false);
      setForgotSent(false);
      setForgotIdentifier('');
      setForgotNote('');
      setIdentifier('');
      setPassword('');
      setName('');
      setUsername('');
      setPhone('');
      setEmail('');
      setAccountType(defaultRoleHint === 'therapist' ? 'therapist' : 'patient');
    }
  }, [open, defaultRoleHint]);

  const handleForgotSubmit = async (
    e: React.SyntheticEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await requestPasswordResetApi({
        identifier: forgotIdentifier,
        note: forgotNote,
      });
      setForgotSent(true);
      setForgotIdentifier('');
      setForgotNote('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not send password reset request. Please retry.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      if (tab === 'login') {
        const authResult = await loginWithPassword(identifier, password);
        const current = loadAppState();
        const next = applyAuthenticatedSession(current, authResult);
        saveAppState(next);
        onAuthenticated?.(next);

        const displayName =
          locale === 'bn' ? authResult.user.nameBn : authResult.user.name;
        toast.success(
          translate(locale, 'auth.signedInToast', { name: displayName }),
        );
        onOpenChange(false);
      } else {
        const pendingResult = await registerWithPassword({
          name,
          username,
          phone,
          email,
          password,
          requestedRole: accountType,
        });
        setPendingUser(pendingResult.user);
        setAccountType('patient');
        setName('');
        setUsername('');
        setPhone('');
        setEmail('');
        setPassword('');
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Authentication failed. Please retry.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="size-4 text-primary" aria-hidden="true" />
            <span>{translate(locale, 'auth.modalTitle')}</span>
          </DialogTitle>
          <DialogDescription>
            {hintMessage || translate(locale, 'auth.modalDesc')}
          </DialogDescription>
        </DialogHeader>

        {pendingUser ? (
          <div
            role="status"
            className="flex flex-col gap-4 rounded-xl border border-cue/35 bg-cue-surface/55 p-5"
          >
            <div className="flex items-center gap-2 text-cue-foreground">
              <Clock className="size-5 shrink-0" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-foreground">
                {translate(locale, 'auth.pendingTitle')}
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-foreground">
              {translate(locale, 'auth.pendingDesc', {
                name: pendingUser.name,
                username: pendingUser.username,
                role:
                  locale === 'en'
                    ? (pendingUser.requestedRole === 'therapist'
                        ? translate(locale, 'auth.roleTherapistOption')
                        : translate(locale, 'auth.rolePatientOption')
                      ).toLowerCase()
                    : pendingUser.requestedRole === 'therapist'
                      ? translate(locale, 'auth.roleTherapistOption')
                      : translate(locale, 'auth.rolePatientOption'),
              })}
            </p>
            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              {pendingUser.phone ? (
                <Badge variant="outline">{pendingUser.phone}</Badge>
              ) : null}
              {pendingUser.email ? (
                <Badge variant="outline">{pendingUser.email}</Badge>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                type="button"
                variant="default"
                onClick={() => {
                  setPendingUser(null);
                  setTab('login');
                  setIdentifier(pendingUser.username);
                }}
              >
                {translate(locale, 'auth.backToLoginBtn')}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                {translate(locale, 'therapist.cancelBtn')}
              </Button>
            </div>
          </div>
        ) : forgotMode ? (
          forgotSent ? (
            <div
              role="status"
              className="flex flex-col gap-4 rounded-xl border border-positive/35 bg-positive-surface/40 p-5"
            >
              <div className="flex items-center gap-2 text-positive-foreground">
                <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-base font-bold text-foreground">
                  {translate(locale, 'auth.forgotSentTitle')}
                </h3>
              </div>
              <p className="text-sm leading-relaxed text-foreground">
                {translate(locale, 'auth.forgotSentDesc')}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                    setForgotSent(false);
                    setErrorMsg(null);
                  }}
                >
                  {translate(locale, 'auth.backToLoginBtn')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                >
                  {translate(locale, 'therapist.cancelBtn')}
                </Button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleForgotSubmit}
              autoComplete="off"
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1 rounded-xl border border-border bg-muted/25 p-3.5">
                <h3 className="font-display text-base font-bold text-foreground">
                  {translate(locale, 'auth.forgotTitle')}
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {translate(locale, 'auth.forgotDesc')}
                </p>
              </div>

              <FieldGroup className="gap-3.5">
                <Field>
                  <FieldLabel htmlFor="forgot-identifier">
                    {translate(locale, 'auth.identifierLabel')}
                  </FieldLabel>
                  <Input
                    id="forgot-identifier"
                    name="forgot_identifier"
                    autoComplete="off"
                    required
                    value={forgotIdentifier}
                    onChange={(e) => setForgotIdentifier(e.target.value)}
                    placeholder={translate(locale, 'auth.identifierPlaceholder')}
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="forgot-note">
                    {translate(locale, 'auth.forgotNoteLabel')}
                  </FieldLabel>
                  <Input
                    id="forgot-note"
                    name="forgot_note"
                    autoComplete="off"
                    value={forgotNote}
                    onChange={(e) => setForgotNote(e.target.value)}
                    placeholder={translate(locale, 'auth.forgotNotePlaceholder')}
                  />
                </Field>
              </FieldGroup>

              {errorMsg ? (
                <Alert variant="destructive">
                  <AlertDescription>{errorMsg}</AlertDescription>
                </Alert>
              ) : null}

              <div className="flex flex-col gap-2">
                <Button type="submit" disabled={submitting} className="h-10 w-full">
                  {submitting ? (
                    <Loader2
                      className="animate-spin"
                      data-icon="inline-start"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span>{translate(locale, 'auth.forgotSubmitBtn')}</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setForgotMode(false);
                    setErrorMsg(null);
                  }}
                >
                  {translate(locale, 'auth.backToLoginBtn')}
                </Button>
              </div>
            </form>
          )
        ) : (
          <>
            <Tabs
              value={tab}
              onValueChange={(val) => {
                setTab(val as 'login' | 'register');
                setErrorMsg(null);
              }}
              className="flex w-full flex-col gap-4"
            >
              <TabsList className="grid h-9 w-full grid-cols-2">
                <TabsTrigger value="login">
                  <LogIn className="size-3.5" aria-hidden="true" />
                  <span>{translate(locale, 'auth.loginTab')}</span>
                </TabsTrigger>
                <TabsTrigger value="register">
                  <UserPlus className="size-3.5" aria-hidden="true" />
                  <span>{translate(locale, 'auth.registerTab')}</span>
                </TabsTrigger>
              </TabsList>

              <form onSubmit={handleSubmit} autoComplete="off" className="flex flex-col gap-3.5">
                <TabsContent value="login" className="mt-0 flex flex-col gap-3.5">
                  <FieldGroup className="gap-3.5">
                    <Field>
                      <FieldLabel htmlFor="auth-identifier">
                        {translate(locale, 'auth.identifierLabel')}
                      </FieldLabel>
                      <Input
                        id="auth-identifier"
                        name="identifier"
                        autoComplete="off"
                        required={tab === 'login'}
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder={translate(locale, 'auth.identifierPlaceholder')}
                      />
                    </Field>
                  </FieldGroup>
                </TabsContent>

                <TabsContent value="register" className="mt-0 flex flex-col gap-3.5">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-foreground">
                      {translate(locale, 'auth.accountTypeLabel')}
                    </span>
                    <div
                      role="group"
                      aria-label={translate(locale, 'auth.accountTypeLabel')}
                      className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-muted/40 p-1"
                    >
                      <Button
                        type="button"
                        size="sm"
                        variant={accountType === 'patient' ? 'default' : 'ghost'}
                        aria-pressed={accountType === 'patient'}
                        onClick={() => setAccountType('patient')}
                        className="justify-center"
                      >
                        <UserCheck data-icon="inline-start" aria-hidden="true" />
                        <span>{translate(locale, 'auth.rolePatientOption')}</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={accountType === 'therapist' ? 'default' : 'ghost'}
                        aria-pressed={accountType === 'therapist'}
                        onClick={() => setAccountType('therapist')}
                        className="justify-center"
                      >
                        <Stethoscope data-icon="inline-start" aria-hidden="true" />
                        <span>{translate(locale, 'auth.roleTherapistOption')}</span>
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field>
                      <FieldLabel htmlFor="auth-full-name">
                        {translate(locale, 'auth.nameLabel')}
                      </FieldLabel>
                      <Input
                        id="auth-full-name"
                        name="full_name"
                        autoComplete="off"
                        required={tab === 'register'}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={translate(locale, 'auth.namePlaceholder')}
                      />
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="auth-username">
                        {translate(locale, 'auth.usernameLabel')}
                      </FieldLabel>
                      <Input
                        id="auth-username"
                        name="register-username"
                        autoComplete="off"
                        required={tab === 'register'}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder={translate(locale, 'auth.usernamePlaceholder')}
                      />
                    </Field>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field>
                      <FieldLabel htmlFor="auth-phone">
                        {translate(locale, 'auth.phoneLabel')}
                      </FieldLabel>
                      <Input
                        id="auth-phone"
                        name="phone"
                        type="tel"
                        autoComplete="off"
                        required={tab === 'register'}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={translate(locale, 'auth.phonePlaceholder')}
                      />
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="auth-email">
                        {translate(locale, 'auth.emailLabel')}
                      </FieldLabel>
                      <Input
                        id="auth-email"
                        name="email"
                        type="email"
                        autoComplete="off"
                        required={tab === 'register'}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={translate(locale, 'auth.emailPlaceholder')}
                      />
                    </Field>
                  </div>
                </TabsContent>

                <Field>
                  <div className="flex items-center justify-between gap-2">
                    <FieldLabel htmlFor="auth-password">
                      {translate(locale, 'auth.passwordLabel')}
                    </FieldLabel>
                    {tab === 'login' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setForgotMode(true);
                          setForgotSent(false);
                          setErrorMsg(null);
                        }}
                        className="cursor-pointer text-xs font-medium text-primary hover:underline"
                      >
                        {translate(locale, 'auth.forgotLink')}
                      </button>
                    ) : null}
                  </div>
                  <Input
                    id="auth-password"
                    name="password"
                    type="password"
                    autoComplete="off"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={translate(locale, 'auth.passwordPlaceholder')}
                  />
                </Field>

                {errorMsg ? (
                  <Alert variant="destructive">
                    <AlertDescription>{errorMsg}</AlertDescription>
                  </Alert>
                ) : null}

                <Button type="submit" disabled={submitting} className="h-10 w-full">
                  {submitting ? (
                    <Loader2
                      className="animate-spin"
                      data-icon="inline-start"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span>
                    {submitting
                      ? translate(locale, 'auth.signingIn')
                      : tab === 'login'
                        ? translate(locale, 'auth.submitLogin')
                        : translate(locale, 'auth.submitRegister')}
                  </span>
                </Button>
              </form>
            </Tabs>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
