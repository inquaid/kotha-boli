import { useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { translate } from '@/i18n';
import {
  subscribePracticeApi,
  unlockDiagnosisApi,
} from '@/lib/api-client';
import { loadAppState, saveAppState } from '@/lib/demo-store';
import type { KothaBoliAppState, Locale } from '@/types/kotha-boli';

export type BillingMode = 'diagnosis' | 'subscription';

interface BillingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: BillingMode;
  locale: Locale;
  onRequireLogin: (hint: string) => void;
  onCompleted: (nextState: KothaBoliAppState) => void;
}

export function BillingModal({
  open,
  onOpenChange,
  mode,
  locale,
  onRequireLogin,
  onCompleted,
}: BillingModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<'bkash' | 'nagad' | 'card'>(
    'bkash',
  );
  const [txRef, setTxRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isDiagnosis = mode === 'diagnosis';

  const handleConfirm = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const current = loadAppState();
    const token = current.auth.token;

    if (!token) {
      onOpenChange(false);
      onRequireLogin(translate(locale, 'billing.signInFirstHint'));
      return;
    }

    setSubmitting(true);
    try {
      let nextState: KothaBoliAppState;
      if (isDiagnosis) {
        const diagnosis = await unlockDiagnosisApi(token, {
          txRef,
          paymentMethod,
        });
        nextState = { ...current, diagnosis };
        toast.success(translate(locale, 'billing.diagSuccessToast'));
      } else {
        const subscription = await subscribePracticeApi(token, {
          txRef,
          paymentMethod,
        });
        nextState = {
          ...current,
          subscription,
          consumedSessionKeys: [],
        };
        toast.success(translate(locale, 'billing.subSuccessToast'));
      }

      saveAppState(nextState);
      onCompleted(nextState);
      setTxRef('');
      onOpenChange(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Checkout failed. Please retry.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const methods: Array<{ id: 'bkash' | 'nagad' | 'card'; labelKey: 'billing.methodBkash' | 'billing.methodNagad' | 'billing.methodCard' }> = [
    { id: 'bkash', labelKey: 'billing.methodBkash' },
    { id: 'nagad', labelKey: 'billing.methodNagad' },
    { id: 'card', labelKey: 'billing.methodCard' },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="tabular-nums">
              {isDiagnosis ? '৳50 · One-Time' : '৳299 / Month · 60 Sessions'}
            </Badge>
          </div>
          <DialogTitle>
            {isDiagnosis
              ? translate(locale, 'billing.diagModalTitle')
              : translate(locale, 'billing.subModalTitle')}
          </DialogTitle>
          <DialogDescription>
            {isDiagnosis
              ? translate(locale, 'billing.diagModalDesc')
              : translate(locale, 'billing.subModalDesc')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleConfirm} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 rounded-xl border border-primary/25 bg-primary/5 p-3.5 text-xs text-foreground">
            <div className="flex items-center justify-between gap-2 font-semibold">
              <span className="flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
                <span>
                  {isDiagnosis
                    ? translate(locale, 'diagnosis.feeBadge')
                    : translate(locale, 'subscription.planName')}
                </span>
              </span>
              <span className="text-base font-bold text-primary tabular-nums">
                {isDiagnosis ? '৳50' : '৳299'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <CheckCircle2 className="size-3.5 text-positive-foreground" aria-hidden="true" />
              <span>
                {isDiagnosis
                  ? locale === 'bn'
                    ? 'একবার আনলক করলে সম্পূর্ণ ভুল শব্দ তালিকা ও থেরাপি গাইড পাবেন'
                    : 'Lifetime unlock for full mispronounced word breakdown & clinical plans'
                  : locale === 'bn'
                    ? '৩০ দিনে ৬০টি ১-শব্দ থেরাপি সেশন ও মুখের অ্যানিমেশন গাইড'
                    : 'Includes 60 guided 1-word therapy sessions over 30 days'}
              </span>
            </div>
          </div>

          <FieldGroup>
            <Field>
              <FieldLabel>{translate(locale, 'billing.methodLabel')}</FieldLabel>
              <div className="grid grid-cols-3 gap-2">
                {methods.map((m) => (
                  <Button
                    key={m.id}
                    type="button"
                    size="sm"
                    variant={paymentMethod === m.id ? 'default' : 'outline'}
                    onClick={() => setPaymentMethod(m.id)}
                    aria-pressed={paymentMethod === m.id}
                  >
                    <CreditCard data-icon="inline-start" aria-hidden="true" />
                    <span>{translate(locale, m.labelKey)}</span>
                  </Button>
                ))}
              </div>
            </Field>

            <Field>
              <FieldLabel htmlFor="billing-tx-ref">
                {translate(locale, 'billing.txRefLabel')}
              </FieldLabel>
              <Input
                id="billing-tx-ref"
                value={txRef}
                onChange={(e) => setTxRef(e.target.value)}
                placeholder={translate(locale, 'billing.txRefPlaceholder')}
              />
            </Field>
          </FieldGroup>

          {errorMsg ? (
            <Alert variant="destructive">
              <AlertDescription>{errorMsg}</AlertDescription>
            </Alert>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {translate(locale, 'therapist.cancelBtn')}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <Loader2
                  className="animate-spin"
                  data-icon="inline-start"
                  aria-hidden="true"
                />
              ) : (
                <ShieldCheck data-icon="inline-start" aria-hidden="true" />
              )}
              <span>
                {submitting
                  ? translate(locale, 'billing.processing')
                  : isDiagnosis
                    ? translate(locale, 'billing.confirmDiagBtn')
                    : translate(locale, 'billing.confirmSubBtn')}
              </span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
