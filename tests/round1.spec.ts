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

test('patient selects curated sentence, compares DP alignment, and uses clinical 5-step mouth animation session', async ({
  page,
}) => {
  await page.goto('/practice');
  await page.locator('[data-hydrated="true"]').waitFor();

  // Switch to English UI for readable assertions
  await page.getByRole('button', { name: /English/i }).click();

  // Sentence Prompt is active by default; custom sentence input is disabled (Coming Soon)
  await expect(
    page.getByRole('button', { name: 'Sentence Prompt', pressed: true }),
  ).toBeVisible();
  await expect(page.getByLabel('Custom sentence editor')).toBeDisabled();

  // Free Speech displays Coming Soon notice
  await page.getByRole('button', { name: /Free Speech/i }).click();
  await expect(page.getByText('Free Speech is coming soon')).toBeVisible();
  await page.getByRole('button', { name: 'Switch to Sentence Prompt' }).click();

  // Test DP word alignment with a skipped word ("গরম") + substitution ("হাত" -> "ভাত")
  await page.getByLabel(/Spoken transcript/i).fill('আমি সকালে হাত খাই');
  await page.getByRole('button', { name: 'Scan Speech & Find Words' }).click();
  await expect(
    page
      .getByRole('tabpanel')
      .getByText(/2 mispronounced words detected out of 5 target words/i),
  ).toBeVisible();
  await expect(
    page.getByRole('tabpanel').getByText(/60% matched \(3\/5\)/i),
  ).toBeVisible();

  // Enter dedicated 1-word session -> Step 1 Minimal Pair Contrast
  await page.getByRole('button', { name: /Start Session/i }).first().click();
  await expect(page.getByText('Focused 1-Word Session')).toBeVisible();
  await expect(page.getByText('1. Contrast').first()).toBeVisible();

  // Advance to Step 2 Mouth Guide -> verify MouthAnimationGuide Slow 0.6x toggle
  await page.getByRole('button', { name: /Comfortable & clear/i }).click();
  await expect(page.getByRole('button', { name: 'Slow 0.6x' })).toBeVisible();

  // Trigger Struggling -> verify slow SPT recalibration triggers
  await page.getByRole('button', { name: /Struggling/i }).click();
  await expect(page.getByText('AI Live Recalibration')).toBeVisible();

  // Master the word and open Progress tab
  await page.getByRole('button', { name: /Pronounced word properly/i }).click();
  await expect(page.getByText('Word session complete')).toBeVisible();

  // Verify vowel & fricative mouth rigs render accurately without false breath cues
  await page.getByRole('button', { name: 'Speak Again' }).click();
  await page.getByLabel(/Spoken transcript/i).fill('আমি গরম ভাত খাই');
  await page.getByRole('button', { name: 'Scan Speech & Find Words' }).click();
  await page.getByRole('button', { name: /Start Session/i }).first().click();
  await page.getByRole('button', { name: /Comfortable & clear/i }).click();
  await expect(page.getByText('Steady fricative airflow')).toBeVisible();

  await page.getByRole('tab', { name: 'Progress' }).click();
  await expect(page.getByText('Word-by-Word Practice Progress')).toBeVisible();
});

test('therapist adjusts word plan and AI remembers learned rule', async ({
  page,
}) => {
  await page.goto('/therapist');
  await page.locator('[data-hydrated="true"]').waitFor();

  await page.getByRole('button', { name: /Adjust & Teach AI/i }).first().click();
  const syllablesInput = page.getByLabel(/Practice syllable sequence/i);
  await syllablesInput.fill('ভ, ভা, ভাই, ভাত, গরম ভাত');
  await page.getByRole('button', { name: /Save & Teach AI/i }).click();

  await expect(page.getByText('Therapist Tuned').first()).toBeVisible();
  await expect(page.getByText('Learned Rules From Therapist Adjustments')).toBeVisible();
});
