import { Clock, Lock, RefreshCw, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { translate } from '@/i18n';
import type { Locale, PaymentRequestItem } from '@/types/kotha-boli';

interface PaymentStatusNoticeProps {
  payment: PaymentRequestItem;
  locale: Locale;
  onRetry: () => void;
  onRefresh: () => void;
  refreshing?: boolean;
  retryLabel: string;
}

export function PaymentStatusNotice({
  payment,
  locale,
  onRetry,
  onRefresh,
  refreshing = false,
  retryLabel,
}: PaymentStatusNoticeProps) {
  if (payment.status === 'pending') {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-cue/40 bg-cue-surface/40 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge className="bg-cue-surface text-cue-foreground">
            <Clock aria-hidden="true" />
            <span>
              {translate(locale, 'billing.pendingStatusBadge', {
                txId: payment.txId,
              })}
            </span>
          </Badge>
          <span className="font-mono text-xs font-semibold uppercase text-muted-foreground tabular-nums">
            {payment.paymentMethod} · {payment.merchantNumber} · ৳{payment.amountBdt}
          </span>
        </div>
        <p className="text-sm leading-relaxed text-foreground">
          {translate(locale, 'billing.pendingStatusDesc', {
            txId: payment.txId,
            method: payment.paymentMethod.toUpperCase(),
            number: payment.merchantNumber,
          })}
        </p>
        <div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={refreshing}
            onClick={onRefresh}
          >
            <RefreshCw
              data-icon="inline-start"
              className={refreshing ? 'animate-spin' : ''}
              aria-hidden="true"
            />
            <span>{translate(locale, 'billing.checkStatusBtn')}</span>
          </Button>
        </div>
      </div>
    );
  }

  if (payment.status === 'rejected') {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="destructive">
            <XCircle aria-hidden="true" />
            <span>
              {translate(locale, 'billing.rejectedStatusBadge', {
                txId: payment.txId,
              })}
            </span>
          </Badge>
          <span className="font-mono text-xs uppercase text-muted-foreground">
            {payment.paymentMethod} · ৳{payment.amountBdt}
          </span>
        </div>
        <p className="text-sm leading-relaxed text-foreground">
          {payment.adminNote ||
            translate(locale, 'billing.rejectedStatusFallback')}
        </p>
        <div>
          <Button type="button" size="sm" onClick={onRetry} className="btn-tactile">
            <Lock data-icon="inline-start" aria-hidden="true" />
            <span>{retryLabel}</span>
          </Button>
        </div>
      </div>
    );
  }

  return null;
}
