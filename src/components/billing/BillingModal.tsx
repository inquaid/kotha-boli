import { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Loader2,
  ShieldCheck,
  Smartphone,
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
  MOBILE_BANKING_NUMBER,
  subscribePracticeApi,
  unlockDiagnosisApi,
} from '@/lib/api-client';
import { loadAppState, saveAppState } from '@/lib/demo-store';
import type {
  KothaBoliAppState,
  Locale,
  MobileBankingMethod,
  PaymentRequestItem,
} from '@/types/kotha-boli';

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
  const [paymentMethod, setPaymentMethod] =
    useState<MobileBankingMethod>('bkash');
  const [senderNumber, setSenderNumber] = useState('');
  const [txRef, setTxRef] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedPayment, setSubmittedPayment] =
    useState<PaymentRequestItem | null>(null);

  const isDiagnosis = mode === 'diagnosis';
  const amountBdt = isDiagnosis ? 50 : 299;

  useEffect(() => {
    if (open) {
      setErrorMsg(null);
      setSubmittedPayment(null);
      setCopied(false);
      const current = loadAppState();
      if (!senderNumber && current.auth.user?.phone) {
        setSenderNumber(current.auth.user.phone);
      }
    }
  }, [open, mode]);

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(MOBILE_BANKING_NUMBER);
      setCopied(true);
      toast.success(translate(locale, 'billing.copiedToast'));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.info(`${translate(locale, 'billing.sendMoneyTo')}: ${MOBILE_BANKING_NUMBER}`);
    }
  };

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
      const result = isDiagnosis
        ? await unlockDiagnosisApi(token, {
            txRef,
            paymentMethod,
            senderNumber,
          })
        : await subscribePracticeApi(token, {
            txRef,
            paymentMethod,
            senderNumber,
          });

      const nextState: KothaBoliAppState = {
        ...current,
        diagnosis: result.diagnosis,
        subscription: result.subscription,
      };
      saveAppState(nextState);
      onCompleted(nextState);
      setSubmittedPayment(result.payment);
      setTxRef('');
      toast.success(translate(locale, 'billing.submittedPendingToast'));
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not submit payment details. Please retry.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const methods: Array<{
    id: MobileBankingMethod;
    labelKey:
      | 'billing.methodBkash'
      | 'billing.methodNagad'
      | 'billing.methodRocket';
  }> = [
    { id: 'bkash', labelKey: 'billing.methodBkash' },
    { id: 'nagad', labelKey: 'billing.methodNagad' },
    { id: 'rocket', labelKey: 'billing.methodRocket' },
  ];

  const activeMethodLabel = translate(
    locale,
    methods.find((m) => m.id === paymentMethod)?.labelKey ??
      'billing.methodBkash',
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-3 p-4 sm:max-w-lg sm:gap-4 sm:p-6">
        <DialogHeader className="gap-1">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="tabular-nums">
              {isDiagnosis ? '৳50 · One-Time' : '৳299 / Month · 60 Sessions'}
            </Badge>
          </div>
          <DialogTitle className="text-base sm:text-lg">
            {isDiagnosis
              ? translate(locale, 'billing.diagModalTitle')
              : translate(locale, 'billing.subModalTitle')}
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            {isDiagnosis
              ? translate(locale, 'billing.diagModalDesc')
              : translate(locale, 'billing.subModalDesc')}
          </DialogDescription>
        </DialogHeader>

        {submittedPayment ? (
          <div
            role="status"
            className="flex flex-col gap-3 rounded-xl border border-cue/40 bg-cue-surface/45 p-3.5 sm:p-4"
          >
            <div className="flex items-center gap-2 text-cue-foreground">
              <Clock className="size-5 shrink-0" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-foreground">
                {translate(locale, 'billing.pendingBoxTitle')}
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-foreground">
              {translate(locale, 'billing.pendingBoxDesc', {
                txId: submittedPayment.txId,
                method: submittedPayment.paymentMethod.toUpperCase(),
                number: submittedPayment.merchantNumber,
              })}
            </p>
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-card p-3 text-xs">
              <div>
                <span className="text-muted-foreground">Package</span>
                <p className="font-semibold text-foreground">
                  {submittedPayment.packageType === 'diagnosis'
                    ? 'Speech Diagnosis'
                    : '60-Session Monthly Pack'}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Amount</span>
                <p className="font-semibold text-primary tabular-nums">
                  ৳{submittedPayment.amountBdt}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Gateway</span>
                <p className="font-semibold uppercase text-foreground">
                  {submittedPayment.paymentMethod} ({submittedPayment.merchantNumber})
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">TrxID</span>
                <p className="font-mono font-semibold text-foreground">
                  {submittedPayment.txId}
                </p>
              </div>
            </div>
            <DialogFooter className="flex-row justify-end">
              <Button type="button" onClick={() => onOpenChange(false)}>
                {translate(locale, 'billing.doneBtn')}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleConfirm} className="flex flex-col gap-3">
            <FieldGroup className="gap-2.5 sm:gap-3">
              <Field className="gap-1.5">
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
                      <Smartphone data-icon="inline-start" aria-hidden="true" />
                      <span>{translate(locale, m.labelKey)}</span>
                    </Button>
                  ))}
                </div>
              </Field>

              <div className="flex flex-col gap-2 rounded-xl border border-primary/30 bg-primary/5 p-2.5 sm:p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {translate(locale, 'billing.sendMoneyHeader', {
                        method: activeMethodLabel,
                      })}
                    </span>
                  </span>
                  <span className="font-display text-base font-bold text-primary tabular-nums sm:text-lg">
                    ৳{amountBdt}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5 sm:px-3 sm:py-2">
                  <div className="min-w-0 flex-col flex">
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {translate(locale, 'billing.merchantNumberLabel')}
                    </span>
                    <span className="font-mono text-sm font-bold tracking-wide text-foreground tabular-nums sm:text-base">
                      {MOBILE_BANKING_NUMBER}
                    </span>
                  </div>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    className="shrink-0"
                    onClick={() => void handleCopyNumber()}
                  >
                    {copied ? (
                      <Check data-icon="inline-start" aria-hidden="true" />
                    ) : (
                      <Copy data-icon="inline-start" aria-hidden="true" />
                    )}
                    <span>
                      {copied
                        ? translate(locale, 'billing.copiedBtn')
                        : translate(locale, 'billing.copyBtn')}
                    </span>
                  </Button>
                </div>

                <ol className="flex flex-col gap-0.5 text-[11px] leading-snug text-muted-foreground sm:text-xs">
                  <li>
                    1.{' '}
                    {translate(locale, 'billing.step1', {
                      method: activeMethodLabel,
                      amount: amountBdt,
                      number: MOBILE_BANKING_NUMBER,
                    })}
                  </li>
                  <li>
                    2. {translate(locale, 'billing.step2')} {translate(locale, 'billing.step3')}
                  </li>
                </ol>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                <Field className="gap-1">
                  <FieldLabel htmlFor="billing-sender-number">
                    {translate(locale, 'billing.senderLabel')}
                  </FieldLabel>
                  <Input
                    id="billing-sender-number"
                    type="tel"
                    required
                    value={senderNumber}
                    onChange={(e) => setSenderNumber(e.target.value)}
                    placeholder={translate(locale, 'billing.senderPlaceholder')}
                  />
                </Field>

                <Field className="gap-1">
                  <FieldLabel htmlFor="billing-tx-ref">
                    {translate(locale, 'billing.txRefLabel')}
                  </FieldLabel>
                  <Input
                    id="billing-tx-ref"
                    required
                    minLength={4}
                    value={txRef}
                    onChange={(e) => setTxRef(e.target.value)}
                    placeholder={translate(locale, 'billing.txRefPlaceholder')}
                  />
                </Field>
              </div>
            </FieldGroup>

            {errorMsg ? (
              <Alert variant="destructive">
                <AlertDescription>{errorMsg}</AlertDescription>
              </Alert>
            ) : null}

            <DialogFooter className="flex-row justify-end gap-2 pt-0.5">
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
                    : translate(locale, 'billing.submitForReviewBtn')}
                </span>
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
