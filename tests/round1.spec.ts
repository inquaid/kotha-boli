import { expect, test } from '@playwright/test';

const routes = ['/', '/practice', '/therapist', '/admin'];

// Keep E2E runs isolated in per-worker localStorage instead of mutating live production DBs.
test.beforeEach(async ({ page }) => {
  if (process.env.PLAYWRIGHT_USE_LIVE_API !== '1') {
    await page.route(
      /^https?:\/\/(api-kothaboli\.navojatralabs\.com|localhost:8000|127\.0\.0\.1:8000)\/.*/,
      (route) => route.abort(),
    );
  }
});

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

  // Signed-out visitor sees Overview + Sign In only (no Patient, Therapist, or Admin links)
  const nav = page.locator('header nav');
  await expect(nav.getByRole('link', { name: 'Overview' })).toBeVisible();
  await expect(nav.getByRole('link', { name: /Patient/i })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: /Therapist/i })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: /Admin/i })).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Sign In to Get Started' }),
  ).toBeVisible();

  // Patient login reveals Patient link and hides Therapist/Admin links
  await nav.getByRole('button', { name: /Sign In|লগইন/i }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByLabel(/Username/i).fill('karim');
  await page.getByLabel(/Password/i).fill('user123');
  await page.getByRole('dialog').getByRole('button', { name: 'Sign In' }).last().click();
  await expect(page.getByRole('dialog')).toBeHidden();

  await expect(nav.getByRole('link', { name: 'Patient' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Therapist' })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Admin' })).toHaveCount(0);

  // Patient visiting /therapist or /admin is blocked
  await page.goto('/therapist');
  await page.locator('main [data-hydrated="true"]').waitFor();
  await expect(page.getByText('Therapist Sign-In Required')).toBeVisible();

  await page.goto('/admin');
  await page.locator('main [data-hydrated="true"]').waitFor();
  await expect(page.getByText('Admin Sign-In Required')).toBeVisible();

  // Sign out, then sign in as Therapist -> reveals Therapist link and hides Patient/Admin links
  await nav.getByRole('button', { name: /Sign Out|লগআউট/i }).click();
  await expect(nav.getByRole('link', { name: /Patient/i })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: /Therapist/i })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: /Admin/i })).toHaveCount(0);

  await nav.getByRole('button', { name: /Sign In|লগইন/i }).click();
  await page.getByLabel(/Username/i).fill('therapist');
  await page.getByLabel(/Password/i).fill('therapist123');
  await page.getByRole('dialog').getByRole('button', { name: 'Sign In' }).last().click();
  await expect(page.getByRole('dialog')).toBeHidden();

  await expect(nav.getByRole('link', { name: 'Therapist' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Patient' })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Admin' })).toHaveCount(0);

  // Therapist visiting /practice is blocked by Patient Sign-In Required
  await page.goto('/practice');
  await page.locator('main [data-hydrated="true"]').waitFor();
  await page.getByRole('button', { name: /English/i }).click();
  await expect(page.getByText('Patient Sign-In Required')).toBeVisible();

  // Sign out, then sign in as Admin -> reveals Admin link and hides Patient/Therapist links
  await nav.getByRole('button', { name: /Sign Out|লগআউট/i }).click();
  await nav.getByRole('button', { name: /Sign In|লগইন/i }).click();
  await page.getByLabel(/Username/i).fill('admin');
  await page.getByLabel(/Password/i).fill('admin123');
  await page.getByRole('dialog').getByRole('button', { name: 'Sign In' }).last().click();
  await expect(page.getByRole('dialog')).toBeHidden();

  await expect(nav.getByRole('link', { name: 'Admin' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Patient' })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Therapist' })).toHaveCount(0);
});

test('patient pays via bKash/Nagad/Rocket (01320356909) with TrxID, waits for admin Accept/Reject on /admin, then completes therapy and review', async ({
  page,
}) => {
  await page.goto('/practice');
  await page.locator('main [data-hydrated="true"]').waitFor();
  const nav = page.locator('header nav');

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

  // Submit bKash 50tk Diagnosis payment -> shows 01320356909 & forwards TrxID to Admin (still locked)
  await page.getByRole('button', { name: /Unlock Diagnosis · ৳50/i }).first().click();
  const billingDialog = page.getByRole('dialog');
  await expect(billingDialog.getByText('01320356909').first()).toBeVisible();
  await expect(billingDialog.getByRole('button', { name: 'bKash' })).toBeVisible();
  await expect(billingDialog.getByRole('button', { name: 'Nagad' })).toBeVisible();
  await expect(billingDialog.getByRole('button', { name: 'Rocket' })).toBeVisible();
  await billingDialog.getByLabel(/Your sender mobile number/i).fill('01711000001');
  await billingDialog.getByLabel(/Transaction ID/i).fill('BKX50DIAG1');
  await billingDialog.getByRole('button', { name: 'Submit Payment for Verification' }).click();
  await expect(
    billingDialog.getByText(/Payment Submitted · Pending Admin Verification/i),
  ).toBeVisible();
  await billingDialog.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText(/Pending Verification · TrxID: BKX50DIAG1/i).first()).toBeVisible();

  // Submit Rocket 299tk Subscription payment with bad TrxID (Admin will reject)
  await page.getByRole('button', { name: /Subscribe · ৳299 \/ mo/i }).first().click();
  await expect(billingDialog.getByText('01320356909').first()).toBeVisible();
  await billingDialog.getByRole('button', { name: 'Rocket' }).click();
  await billingDialog.getByLabel(/Your sender mobile number/i).fill('01711000001');
  await billingDialog.getByLabel(/Transaction ID/i).fill('RKT299BAD');
  await billingDialog.getByRole('button', { name: 'Submit Payment for Verification' }).click();
  await billingDialog.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText(/Pending Verification · TrxID: RKT299BAD/i).first()).toBeVisible();

  // Admin reviews payments on /admin -> Accepts BKX50DIAG1, Rejects RKT299BAD
  await nav.getByRole('button', { name: /Sign Out|লগআউট/i }).click();
  await page.goto('/admin');
  await page.locator('main [data-hydrated="true"]').waitFor();
  await page.locator('main').getByRole('button', { name: 'Sign In' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign In' }).last().click();
  await expect(page.getByRole('dialog')).toBeHidden();

  await page.getByRole('tab', { name: /Payments & Billing/i }).click();
  const billingPanel = page.getByRole('tabpanel', { name: /Payments & Billing/i });
  const diagPayCard = billingPanel.locator('[data-payment-id]').filter({ hasText: 'BKX50DIAG1' });
  const badSubCard = billingPanel.locator('[data-payment-id]').filter({ hasText: 'RKT299BAD' });
  await expect(diagPayCard).toBeVisible();
  await expect(badSubCard).toBeVisible();
  await diagPayCard.getByRole('button', { name: 'Accept' }).click();
  await expect(diagPayCard).toHaveCount(0);
  await badSubCard.getByPlaceholder(/Optional verification note/i).fill('TrxID mismatch');
  await badSubCard.getByRole('button', { name: 'Reject' }).click();
  await expect(badSubCard).toHaveCount(0);

  // Patient logs back in -> Diagnosis IS unlocked; Subscription shows Rejected + resubmits Nagad NGD299OK1
  await nav.getByRole('button', { name: /Sign Out|লগআউট/i }).click();
  await page.goto('/practice');
  await page.locator('main [data-hydrated="true"]').waitFor();
  await page.getByRole('button', { name: /English/i }).click();
  await page.locator('main').getByRole('button', { name: 'Sign In' }).click();
  await page.getByLabel(/Username/i).fill('karim');
  await page.getByLabel(/Password/i).fill('user123');
  await page.getByRole('dialog').getByRole('button', { name: 'Sign In' }).last().click();
  await expect(page.getByRole('dialog')).toBeHidden();

  await expect(page.getByText('Diagnosis Unlocked (৳50 Paid)').first()).toBeVisible();
  await expect(
    page
      .getByRole('tabpanel')
      .getByText(/2 mispronounced words detected out of 5 target words/i),
  ).toBeVisible();

  await page.getByRole('button', { name: /Start Session/i }).first().click();
  await expect(page.getByText(/Payment Rejected · TrxID: RKT299BAD/i)).toBeVisible();
  await expect(page.getByText('TrxID mismatch')).toBeVisible();

  await page.getByRole('button', { name: /Subscribe · ৳299 \/ mo/i }).last().click();
  await billingDialog.getByRole('button', { name: 'Nagad' }).click();
  await billingDialog.getByLabel(/Your sender mobile number/i).fill('01711000001');
  await billingDialog.getByLabel(/Transaction ID/i).fill('NGD299OK1');
  await billingDialog.getByRole('button', { name: 'Submit Payment for Verification' }).click();
  await billingDialog.getByRole('button', { name: 'Done' }).click();

  // Admin approves NGD299OK1 -> Patient returns & completes therapy with progressbar and review
  await nav.getByRole('button', { name: /Sign Out|লগআউট/i }).click();
  await page.goto('/admin');
  await page.locator('main [data-hydrated="true"]').waitFor();
  await page.locator('main').getByRole('button', { name: 'Sign In' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign In' }).last().click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('tab', { name: /Payments & Billing/i }).click();
  const okSubCard = billingPanel.locator('[data-payment-id]').filter({ hasText: 'NGD299OK1' });
  await expect(okSubCard).toBeVisible();
  await okSubCard.getByRole('button', { name: 'Accept' }).click();
  await expect(okSubCard).toHaveCount(0);

  await nav.getByRole('button', { name: /Sign Out|লগআউট/i }).click();
  await page.goto('/practice');
  await page.locator('main [data-hydrated="true"]').waitFor();
  await page.getByRole('button', { name: /English/i }).click();
  await page.locator('main').getByRole('button', { name: 'Sign In' }).click();
  await page.getByLabel(/Username/i).fill('karim');
  await page.getByLabel(/Password/i).fill('user123');
  await page.getByRole('dialog').getByRole('button', { name: 'Sign In' }).last().click();
  await expect(page.getByRole('dialog')).toBeHidden();

  // Subscription Show updates to Active 60/60, and ProgressBar is rendered
  await expect(page.getByText(/Active · 60\/60 sessions left/i)).toBeVisible();
  await expect(page.getByRole('progressbar').first()).toBeVisible();

  await page.getByRole('button', { name: /Start Session/i }).first().click();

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

test('patient registration with phone & email waits for admin approval on /admin before phone/email login succeeds', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('header [data-hydrated="true"]').waitFor();

  const nav = page.locator('header nav');

  // 1. Register first patient (will be accepted)
  await nav.getByRole('button', { name: /Sign In|লগইন/i }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('tab', { name: 'Create Account' }).click();

  // Account type bar: both Patient and Therapist options are selectable
  const patientOption = dialog.getByRole('button', { name: 'Patient' });
  const therapistOption = dialog.getByRole('button', { name: 'Therapist' });
  await expect(patientOption).toHaveAttribute('aria-pressed', 'true');
  await expect(therapistOption).toBeEnabled();
  await expect(therapistOption).toHaveAttribute('aria-pressed', 'false');

  await dialog.getByLabel('Full name').fill('Rafi Hasan');
  await dialog.getByLabel('Username').fill('rafi_test');
  await dialog.getByLabel('Phone number').fill('+8801811223344');
  await dialog.getByLabel('Email address').fill('rafi@example.com');
  await dialog.getByLabel('Password').fill('pass1234');
  await dialog.getByRole('button', { name: 'Submit Registration' }).click();

  await expect(
    dialog.getByText(/Registration Submitted · Pending Admin Approval/i),
  ).toBeVisible();

  // 2. Register second patient (will be rejected) & a therapist (will be approved)
  await dialog.getByRole('button', { name: 'Back to Sign In' }).click();
  await dialog.getByRole('tab', { name: 'Create Account' }).click();
  await dialog.getByLabel('Full name').fill('Sadia Islam');
  await dialog.getByLabel('Username').fill('sadia_reject');
  await dialog.getByLabel('Phone number').fill('+8801911223344');
  await dialog.getByLabel('Email address').fill('sadia@example.com');
  await dialog.getByLabel('Password').fill('pass1234');
  await dialog.getByRole('button', { name: 'Submit Registration' }).click();
  await expect(
    dialog.getByText(/Registration Submitted · Pending Admin Approval/i),
  ).toBeVisible();

  await dialog.getByRole('button', { name: 'Back to Sign In' }).click();
  await dialog.getByRole('tab', { name: 'Create Account' }).click();
  await dialog.getByRole('button', { name: 'Therapist' }).click();
  await expect(dialog.getByRole('button', { name: 'Therapist' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await dialog.getByLabel('Full name').fill('Dr. Tariq Ahmed');
  await dialog.getByLabel('Username').fill('dr_tariq');
  await dialog.getByLabel('Phone number').fill('+8801611223344');
  await dialog.getByLabel('Email address').fill('tariq@example.com');
  await dialog.getByLabel('Password').fill('pass1234');
  await dialog.getByRole('button', { name: 'Submit Registration' }).click();
  await expect(
    dialog.getByText(/Your therapist registration for Dr\. Tariq Ahmed/i),
  ).toBeVisible();

  // 3. Pending user cannot log in by phone or username before approval
  await dialog.getByRole('button', { name: 'Back to Sign In' }).click();
  await dialog.getByLabel(/Username, phone, or email/i).fill('+8801811223344');
  await dialog.getByLabel('Password').fill('pass1234');
  await dialog.getByRole('button', { name: 'Sign In' }).last().click();
  await expect(dialog.getByText(/pending admin approval/i)).toBeVisible();

  // 4. Sign in as Admin and open /admin
  await dialog.getByLabel(/Username, phone, or email/i).fill('admin');
  await dialog.getByLabel('Password').fill('admin123');
  await dialog.getByRole('button', { name: 'Sign In' }).last().click();
  await expect(dialog).toBeHidden();

  await nav.getByRole('link', { name: 'Admin' }).click();
  await page.locator('main [data-hydrated="true"]').waitFor();
  await expect(page.getByText('Platform Admin & Approval Center')).toBeVisible();

  // Switch to All Users tab, search & open full Details modal
  await page.getByRole('tab', { name: /All Users/i }).click();
  await page.getByPlaceholder(/Search name, username, phone, or email/i).fill('rafi_test');
  await expect(page.getByText('rafi@example.com')).toBeVisible();
  await page.getByRole('button', { name: 'Details' }).first().click();
  const detailsDialog = page.getByRole('dialog');
  await expect(detailsDialog.getByText('Full Account Details')).toBeVisible();
  await expect(detailsDialog.getByText('+8801811223344')).toBeVisible();
  await detailsDialog.getByRole('button', { name: 'Close' }).first().click();

  // Inspect Billing, Sessions, and Reviews tabs
  await page.getByRole('tab', { name: /Payments & Billing/i }).click();
  await page.getByRole('tab', { name: /Sessions & Clinical/i }).click();
  await page.getByRole('tab', { name: /Reviews/i }).click();

  // Approve rafi_test & dr_tariq, and reject sadia_reject
  await page.getByRole('tab', { name: /Pending Approvals/i }).click();
  const pendingPanel = page.getByRole('tabpanel', {
    name: /Pending Approvals/i,
  });
  const rafiCard = pendingPanel
    .locator('[data-slot="card-content"] > div.rounded-xl')
    .filter({ hasText: 'Rafi Hasan' });
  const tariqCard = pendingPanel
    .locator('[data-slot="card-content"] > div.rounded-xl')
    .filter({ hasText: 'Dr. Tariq Ahmed' });
  const sadiaCard = pendingPanel
    .locator('[data-slot="card-content"] > div.rounded-xl')
    .filter({ hasText: 'Sadia Islam' });
  await expect(rafiCard).toBeVisible();
  await expect(tariqCard).toBeVisible();
  await expect(sadiaCard).toBeVisible();
  await rafiCard.getByRole('button', { name: 'Accept' }).click();
  await expect(pendingPanel.getByText('Rafi Hasan')).toHaveCount(0);
  await tariqCard.getByRole('button', { name: 'Accept' }).click();
  await expect(pendingPanel.getByText('Dr. Tariq Ahmed')).toHaveCount(0);
  await sadiaCard.getByRole('button', { name: 'Reject' }).click();
  await expect(
    pendingPanel.getByText('No pending registrations right now.'),
  ).toBeVisible();

  // 5. Sign out -> Rejected blocked, Patient logs in via phone, Therapist logs in via email
  await nav.getByRole('button', { name: /Sign Out|লগআউট/i }).click();
  await nav.getByRole('button', { name: /Sign In|লগইন/i }).click();
  await expect(dialog).toBeVisible();

  await dialog.getByLabel(/Username, phone, or email/i).fill('sadia@example.com');
  await dialog.getByLabel('Password').fill('pass1234');
  await dialog.getByRole('button', { name: 'Sign In' }).last().click();
  await expect(dialog.getByText(/rejected/i)).toBeVisible();

  await dialog.getByLabel(/Username, phone, or email/i).fill('+8801811223344');
  await dialog.getByLabel('Password').fill('pass1234');
  await dialog.getByRole('button', { name: 'Sign In' }).last().click();
  await expect(dialog).toBeHidden();
  await expect(nav.getByRole('link', { name: 'Patient' })).toBeVisible();

  await nav.getByRole('button', { name: /Sign Out|লগআউট/i }).click();
  await nav.getByRole('button', { name: /Sign In|লগইন/i }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByLabel(/Username, phone, or email/i).fill('tariq@example.com');
  await dialog.getByLabel('Password').fill('pass1234');
  await dialog.getByRole('button', { name: 'Sign In' }).last().click();
  await expect(dialog).toBeHidden();
  await expect(nav.getByRole('link', { name: 'Therapist' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Patient' })).toHaveCount(0);
  await nav.getByRole('link', { name: 'Therapist' }).click();
  await page.locator('main [data-hydrated="true"]').waitFor();
  await expect(
    page.getByRole('button', { name: /Adjust & Teach AI/i }).first(),
  ).toBeVisible();
});
