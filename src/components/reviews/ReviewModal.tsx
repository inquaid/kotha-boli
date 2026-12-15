import { useState } from 'react';
import { Loader2, MessageSquarePlus, Star } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { translate } from '@/i18n';
import { submitReviewApi } from '@/lib/api-client';
import { loadAppState, saveAppState } from '@/lib/demo-store';
import type { KothaBoliAppState, Locale, ReviewRole } from '@/types/kotha-boli';

interface ReviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locale: Locale;
  onRequireLogin: (hint: string) => void;
  onSubmitted?: (nextState: KothaBoliAppState) => void;
}

export function ReviewModal({
  open,
  onOpenChange,
  locale,
  onRequireLogin,
  onSubmitted,
}: ReviewModalProps) {
  const [role, setRole] = useState<ReviewRole>('patient');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const current = loadAppState();
    if (!current.auth.token || !current.auth.user) {
      onOpenChange(false);
      onRequireLogin(translate(locale, 'reviews.signInFirstHint'));
      return;
    }

    if (comment.trim().length < 4) {
      setErrorMsg(
        locale === 'bn'
          ? 'অনুগ্রহ করে অন্তত কয়েকটি শব্দে আপনার মতামত লিখুন।'
          : 'Please write at least a brief sentence for your review.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const review = await submitReviewApi(
        current.auth.token,
        {
          name: current.auth.user.name,
          nameBn: current.auth.user.nameBn,
        },
        {
          rating,
          commentEn: comment.trim(),
          commentBn: comment.trim(),
          role,
        },
      );
      const nextState: KothaBoliAppState = {
        ...current,
        reviews: [review, ...current.reviews],
      };
      saveAppState(nextState);
      onSubmitted?.(nextState);
      toast.success(translate(locale, 'reviews.submittedToast'));
      setComment('');
      onOpenChange(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save review right now.',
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
            <MessageSquarePlus className="size-4 text-primary" aria-hidden="true" />
            <span>{translate(locale, 'reviews.modalTitle')}</span>
          </DialogTitle>
          <DialogDescription>
            {translate(locale, 'reviews.modalDesc')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="review-role-select">
                {translate(locale, 'reviews.roleLabel')}
              </FieldLabel>
              <Select
                value={role}
                onValueChange={(val) => setRole(val as ReviewRole)}
              >
                <SelectTrigger id="review-role-select" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="patient">
                    {translate(locale, 'reviews.rolePatient')}
                  </SelectItem>
                  <SelectItem value="caregiver">
                    {translate(locale, 'reviews.roleCaregiver')}
                  </SelectItem>
                  <SelectItem value="therapist">
                    {translate(locale, 'reviews.roleTherapist')}
                  </SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel>{translate(locale, 'reviews.ratingLabel')}</FieldLabel>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Button
                    key={n}
                    type="button"
                    size="sm"
                    variant={rating >= n ? 'default' : 'outline'}
                    onClick={() => setRating(n)}
                    aria-label={`${n} stars`}
                    aria-pressed={rating >= n}
                  >
                    <Star
                      className={rating >= n ? 'fill-current' : undefined}
                      aria-hidden="true"
                    />
                    <span className="tabular-nums">{n}</span>
                  </Button>
                ))}
              </div>
            </Field>

            <Field>
              <FieldLabel htmlFor="review-comment-input">
                {translate(locale, 'reviews.commentLabel')}
              </FieldLabel>
              <textarea
                id="review-comment-input"
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={translate(locale, 'reviews.commentPlaceholder')}
                className="font-bengali w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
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
              ) : null}
              <span>{translate(locale, 'reviews.submitBtn')}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
