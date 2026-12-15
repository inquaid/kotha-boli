import { expect, test } from '@playwright/test';

const routes = ['/', '/practice', '/therapist'];

for (const route of routes) {
  test(`route ${route} renders with zero horizontal overflow`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(route);
    await expect(page.locator('header nav')).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(2);
    expect(errors).toEqual([]);
  });
}

test('role-scoped navigation hides Patient/Therapist when signed out and isolates each role', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('header [data-hydrated="true"]').waitFor();
  await expect(page.getByText('Simple, Transparent Pricing')).toBeVisible();
  await expect(page.getByText('৳50').first()).toBeVisible();
  await expect(page.getByText('৳299').first()).toBeVisible();
  await expect(
    page.getByText('Patient, Caregiver & Therapist Reviews'),
  ).toBeVisible();

  // Signed-out visitor sees Overview + Sign In only (no Patient or Therapist links)
  const nav = page.locator('header nav');
  await expect(nav.getByRole('link', { name: 'Overview' })).toBeVisible();
  await expect(nav.getByRole('link', { name: /Patient/i })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: /Therapist/i })).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Sign In to Get Started' }),
  ).toBeVisible();

  // Patient login reveals Patient link and hides Therapist link
  await nav.getByRole('button', { name: /Sign In|লগইন/i }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByLabel(/Username/i).fill('karim');
  await page.getByLabel(/Password/i).fill('user123');
  await page.getByRole('dialog').getByRole('button', { name: 'Sign In' }).last().click();
  await expect(page.getByRole('dialog')).toBeHidden();

  await expect(nav.getByRole('link', { name: 'Patient' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Therapist' })).toHaveCount(0);

  // Patient visiting /therapist is blocked
  await page.goto('/therapist');
  await page.locator('main [data-hydrated="true"]').waitFor();
  await expect(page.getByText('Therapist Sign-In Required')).toBeVisible();

  // Sign out, then sign in as Therapist -> reveals Therapist link and hides Patient link
  await nav.getByRole('button', { name: /Sign Out|লগআউট/i }).click();
  await expect(nav.getByRole('link', { name: /Patient/i })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: /Therapist/i })).toHaveCount(0);

  await nav.getByRole('button', { name: /Sign In|লগইন/i }).click();
  await page.getByLabel(/Username/i).fill('therapist');
  await page.getByLabel(/Password/i).fill('therapist123');
  await page.getByRole('dialog').getByRole('button', { name: 'Sign In' }).last().click();
  await expect(page.getByRole('dialog')).toBeHidden();

  await expect(nav.getByRole('link', { name: 'Therapist' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Patient' })).toHaveCount(0);

  // Therapist visiting /practice is blocked by Patient Sign-In Required
  await page.goto('/practice');
  await page.locator('main [data-hydrated="true"]').waitFor();
  await page.getByRole('button', { name: /English/i }).click();
  await expect(page.getByText('Patient Sign-In Required')).toBeVisible();
});

test('patient signs in, unlocks 50tk diagnosis, subscribes to 299tk 60-session pack, completes therapy with progressbar and review', async ({
  page,
}) => {
  await page.goto('/practice');
  await page.locator('main [data-hydrated="true"]').waitFor();

  // Switch to English UI on gate, then sign in as patient karim
  await page.getByRole('button', { name: /English/i }).click();
  await expect(page.getByText('Patient Sign-In Required')).toBeVisible();
  await page.locator('main').getByRole('button', { name: 'Sign In' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByLabel(/Username/i).fill('karim');
  await page.getByLabel(/Password/i).fill('user123');
  await page.getByRole('dialog').getByRole('button', { name: 'Sign In' }).last().click();
  await expect(page.getByRole('dialog')).toBeHidden();

  // Sentence Prompt is active by default; custom sentence input is disabled (Coming Soon)
  await expect(
    page.getByRole('button', { name: 'Sentence Prompt', pressed: true }),
  ).toBeVisible();
  await expect(page.getByLabel('Custom sentence editor')).toBeDisabled();

  // Free Speech displays Coming Soon notice
  await page.getByRole('button', { name: /Free Speech/i }).click();
  await expect(page.getByText('Free Speech is coming soon')).toBeVisible();
  await page.getByRole('button', { name: 'Switch to Sentence Prompt' }).click();

  // Diagnosis scan before unlocking 50tk fee shows preview gate
  await page.getByLabel(/Spoken transcript/i).fill('আমি সকালে হাত খাই');
  await page.getByRole('button', { name: 'Scan Speech & Find Words' }).click();
  await expect(
    page.getByRole('tabpanel').getByText(/60% matched \(3\/5\)/i),
  ).toBeVisible();
  await expect(
    page.getByText('Unlock Full Speech Diagnosis (৳50 One-Time Fee)'),
  ).toBeVisible();

  // Already signed in -> clicking unlock opens Diagnosis 50tk modal directly
  await page.getByRole('button', { name: /Unlock Diagnosis · ৳50/i }).first().click();
  await expect(
    page.getByText('Unlock Speech Diagnosis (৳50 One-Time)'),
  ).toBeVisible();
  await page.getByRole('button', { name: /Pay ৳50 & Unlock Diagnosis/i }).click();
  await expect(page.getByText('Diagnosis Unlocked (৳50 Paid)').first()).toBeVisible();
  await expect(
    page
      .getByRole('tabpanel')
      .getByText(/2 mispronounced words detected out of 5 target words/i),
  ).toBeVisible();

  // Clicking Start Session while unsubscribed opens Therapy lock -> subscribe 299tk / 60 sessions
  await page.getByRole('button', { name: /Start Session/i }).first().click();
  await expect(
    page.getByText('Practice Subscription Required (৳299 / Month)'),
  ).toBeVisible();
  await page.getByRole('button', { name: /Subscribe · ৳299 \/ mo/i }).first().click();
  await expect(
    page.getByText('Practice Package Subscription (৳299 / Month)'),
  ).toBeVisible();
  await page
    .getByRole('button', { name: /Pay ৳299 & Activate 60 Sessions/i })
    .click();

  // Subscription Show updates to Active 60/60, and ProgressBar is rendered
  await expect(page.getByText(/Active · 60\/60 sessions left/i)).toBeVisible();
  await expect(page.getByRole('progressbar').first()).toBeVisible();

  // Advance to Step 2 Mouth Guide -> verify 1 session consumed (59/60) & Slow 0.6x toggle
  await page.getByRole('button', { name: /Comfortable & clear/i }).click();
  await expect(page.getByText(/Active · 59\/60 sessions left/i)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Slow 0.6x' })).toBeVisible();

  // Trigger Struggling -> verify slow SPT recalibration triggers
  await page.getByRole('button', { name: /Struggling/i }).click();
  await expect(page.getByText('AI Live Recalibration')).toBeVisible();

  // Master the word -> Leave a Review -> verify Progress tab
  await page.getByRole('button', { name: /Pronounced word properly/i }).click();
  await expect(page.getByText('Word session complete')).toBeVisible();
  await page.getByRole('button', { name: 'Leave a Review' }).click();
  await page
    .getByLabel(/Your review/i)
    .fill('Step by step Bangla practice worked very smoothly.');
  await page.getByRole('button', { name: 'Post Review' }).click();

  await page.getByRole('tab', { name: 'Progress' }).click();
  await expect(page.getByText('Plan & Subscription Status')).toBeVisible();
  await expect(page.getByText('Word-by-Word Practice Progress')).toBeVisible();
});

test('therapist signs in, adjusts word plan, and AI remembers learned rule', async ({
  page,
}) => {
  await page.goto('/therapist');
  await page.locator('main [data-hydrated="true"]').waitFor();

  await expect(page.getByText('Therapist Sign-In Required')).toBeVisible();
  await page.getByRole('button', { name: 'Sign In' }).last().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign In' }).last().click();

  await page.getByRole('button', { name: /Adjust & Teach AI/i }).first().click();
  const syllablesInput = page.getByLabel(/Practice syllable sequence/i);
  await syllablesInput.fill('ভ, ভা, ভাই, ভাত, গরম ভাত');
  await page.getByRole('button', { name: /Save & Teach AI/i }).click();

  await expect(page.getByText('Therapist Tuned').first()).toBeVisible();
  await expect(
    page.getByText('Learned Rules From Therapist Adjustments'),
  ).toBeVisible();
});
