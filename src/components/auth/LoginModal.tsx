import { useEffect, useState } from 'react';
import { KeyRound, Loader2, LogIn, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { translate } from '@/i18n';
import { loginWithPassword, registerWithPassword } from '@/lib/api-client';
import {
  applyAuthenticatedSession,
  loadAppState,
  saveAppState,
} from '@/lib/demo-store';
import type { KothaBoliAppState, Locale } from '@/types/kotha-boli';

interface LoginModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locale: Locale;
  hintMessage?: string | null;
  defaultRoleHint?: 'patient' | 'therapist';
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
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setErrorMsg(null);
      if (defaultRoleHint === 'therapist' && !username) {
        setUsername('therapist');
        setPassword('therapist123');
      }
    }
  }, [open, defaultRoleHint]);

  const fillDemo = (demoUser: string, demoPass: string) => {
    setTab('login');
    setUsername(demoUser);
    setPassword(demoPass);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const authResult =
        tab === 'login'
          ? await loginWithPassword(username, password)
          : await registerWithPassword({ name, username, password });

      const current = loadAppState();
      const next = applyAuthenticatedSession(current, authResult);
      saveAppState(next);
      onAuthenticated?.(next);

      const displayName =
        locale === 'bn' ? authResult.user.nameBn : authResult.user.name;
      toast.success(translate(locale, 'auth.signedInToast', { name: displayName }));
      onOpenChange(false);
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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="size-4 text-primary" aria-hidden="true" />
            <span>{translate(locale, 'auth.modalTitle')}</span>
          </DialogTitle>
          <DialogDescription>
            {hintMessage || translate(locale, 'auth.modalDesc')}
          </DialogDescription>
        </DialogHeader>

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

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <TabsContent value="register" className="mt-0">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="auth-full-name">
                    {translate(locale, 'auth.nameLabel')}
                  </FieldLabel>
                  <Input
                    id="auth-full-name"
                    name="name"
                    autoComplete="name"
                    required={tab === 'register'}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={translate(locale, 'auth.namePlaceholder')}
                  />
                </Field>
              </FieldGroup>
            </TabsContent>

            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="auth-username">
                  {translate(locale, 'auth.usernameLabel')}
                </FieldLabel>
                <Input
                  id="auth-username"
                  name="username"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={translate(locale, 'auth.usernamePlaceholder')}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="auth-password">
                  {translate(locale, 'auth.passwordLabel')}
                </FieldLabel>
                <Input
                  id="auth-password"
                  name="password"
                  type="password"
                  autoComplete={
                    tab === 'login' ? 'current-password' : 'new-password'
                  }
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={translate(locale, 'auth.passwordPlaceholder')}
                />
              </Field>
            </FieldGroup>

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

        <Separator />

        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-muted-foreground">
            {translate(locale, 'auth.demoFillTitle')}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => fillDemo('karim', 'user123')}
            >
              {translate(locale, 'auth.demoPatientNew')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => fillDemo('halima', 'user123')}
            >
              {translate(locale, 'auth.demoPatientPaid')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => fillDemo('therapist', 'therapist123')}
            >
              {translate(locale, 'auth.demoTherapist')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
