import { useEffect, useState } from 'react';
import { MessageSquarePlus, Star } from 'lucide-react';
import { LoginModal } from '@/components/auth/LoginModal';
import { ReviewModal } from '@/components/reviews/ReviewModal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { translate } from '@/i18n';
import { fetchReviewsApi } from '@/lib/api-client';
import { APP_STATE_EVENT, loadAppState, saveAppState } from '@/lib/demo-store';
import type { Locale, ReviewItem, ReviewRole } from '@/types/kotha-boli';

interface ReviewsSectionProps {
  defaultLocale?: Locale;
}

export function ReviewsSection({ defaultLocale = 'en' }: ReviewsSectionProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginHint, setLoginHint] = useState<string | null>(null);

  useEffect(() => {
    const syncLocal = () => {
      const state = loadAppState();
      if (state.reviews.length > 0) {
        setReviews(state.reviews);
      }
    };
    syncLocal();

    void fetchReviewsApi().then((remote) => {
      if (!remote || remote.length === 0) return;
      setReviews(remote);
      const current = loadAppState();
      saveAppState({ ...current, reviews: remote });
    });

    window.addEventListener(APP_STATE_EVENT, syncLocal);
    return () => window.removeEventListener(APP_STATE_EVENT, syncLocal);
  }, []);

  const roleLabel = (role: ReviewRole) => {
    if (role === 'caregiver') return translate(defaultLocale, 'reviews.roleCaregiver');
    if (role === 'therapist') return translate(defaultLocale, 'reviews.roleTherapist');
    return translate(defaultLocale, 'reviews.rolePatient');
  };

  return (
    <section className="border-t border-border/80 bg-background">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10 sm:px-6 sm:py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              {translate(defaultLocale, 'reviews.sectionTitle')}
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground">
              {translate(defaultLocale, 'reviews.sectionSubtitle')}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const current = loadAppState();
              if (!current.auth.token) {
                setLoginHint(translate(defaultLocale, 'reviews.signInFirstHint'));
                setLoginModalOpen(true);
                return;
              }
              setReviewModalOpen(true);
            }}
          >
            <MessageSquarePlus data-icon="inline-start" aria-hidden="true" />
            <span>{translate(defaultLocale, 'reviews.leaveBtn')}</span>
          </Button>
        </div>

        {reviews.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
            {translate(defaultLocale, 'reviews.emptyNotice')}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {reviews.slice(0, 6).map((rev) => (
              <article
                key={rev.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="flex items-center gap-0.5 text-cue"
                      aria-label={`${rev.rating} out of 5 stars`}
                    >
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={
                            idx < rev.rating
                              ? 'size-3.5 fill-current'
                              : 'size-3.5 text-muted-foreground/30'
                          }
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <Badge variant="secondary" className="text-[11px]">
                      {roleLabel(rev.role)}
                    </Badge>
                  </div>

                  <p className="font-bengali text-sm leading-relaxed text-foreground">
                    {defaultLocale === 'bn' ? rev.commentBn : rev.commentEn}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-border/70 pt-3 text-xs">
                  <span className="font-bengali font-semibold text-foreground">
                    {defaultLocale === 'bn' ? rev.authorBn : rev.author}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {new Date(rev.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <ReviewModal
        open={reviewModalOpen}
        onOpenChange={setReviewModalOpen}
        locale={defaultLocale}
        onRequireLogin={(hint) => {
          setLoginHint(hint);
          setLoginModalOpen(true);
        }}
        onSubmitted={(next) => setReviews(next.reviews)}
      />

      <LoginModal
        open={loginModalOpen}
        onOpenChange={setLoginModalOpen}
        locale={defaultLocale}
        hintMessage={loginHint}
        onAuthenticated={() => setReviewModalOpen(true)}
      />
    </section>
  );
}
