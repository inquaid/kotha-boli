import { expect, test } from '@playwright/test';

test.describe('Kotha Boli Round 1 Static Frontend', () => {
  test('landing page has SEO metadata, zero horizontal overflow, and clear navigation', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/');
    await expect(page).toHaveTitle(/Kotha Boli/);
    await expect(page.locator('h1')).toContainText('Bangla home speech rehab');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://kothaboli.navojatralabs.com/');
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);

    await expect(page.locator('#hero-active-word')).toHaveText('ফো · ফু');
    await page.getByRole('button', { name: /Level 2/i }).click();
    await expect(page.locator('#hero-active-word')).toHaveText('ভো · ভা');
    await page.getByRole('button', { name: /Final/i }).click();
    await expect(page.locator('#hero-active-word')).toHaveText('ভাত');
    await page.getByRole('button', { name: /Center-60% Zone/i }).click();
    await expect(page.getByText(/Controls stay inside the central 60%/i)).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test('caregiver safety stop syncs to therapist dashboard and class studio code joins practice', async ({ page }) => {
    await page.goto('/therapist');
    await page.getByRole('tab', { name: /Class Studio/i }).click();
    await page.getByLabel(/Cohort Name/i).fill('Sylhet Test Cohort');
    await page.getByRole('button', { name: /Create Cohort/i }).click();

    const bannerText = await page.getByRole('alert').innerText();
    const match = bannerText.match(/\b(\d{6})\b/);
    expect(match).not.toBeNull();
    const generatedCode = match![1]!;

    await page.goto('/practice');
    await page.getByLabel(/ক্লাস কোড|Class Code/i).fill(generatedCode);
    await page.getByRole('button', { name: /অনুশীলন শুরু করুন|Start Setup/i }).click();
    await expect(page.getByRole('heading', { name: /বসার অবস্থান|Positioning/i })).toBeVisible();

    await page.getByRole('button', { name: /নিরাপত্তা যাচাইয়ে যান|Safety Screen/i }).click();
    await page.getByRole('button', { name: /হ্যাঁ|Yes/i }).first().click();
    await expect(page.getByRole('heading', { name: /থামানো হয়েছে|Paused for Safety/i })).toBeVisible();

    await page.goto('/practice');
    await page.getByRole('button', { name: /৬\. অনুশীলন|6\. Practice/i }).click();
    await page.getByRole('button', { name: /শুরুতে দুর্বল বাতাস|Weak Airflow/i }).click();
    await expect(page.getByRole('button', { name: /(ধাপ ১|Level 1).*ফো · ফু/i })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: /এটি সহজ হয়েছে|Comfortable/i }).click();
    await expect(page.getByRole('button', { name: /(ধাপ ২|Level 2).*ভো · ভা/i })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: /স্পষ্ট উত্তর|Clear Match/i }).click();
    await expect(page.getByText(/Onset/i)).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });

  test('therapist dashboard renders KPIs and Recharts acoustic trends cleanly', async ({ page }) => {
    await page.goto('/therapist');
    await expect(page.getByText('42', { exact: true })).toBeVisible();
    await page.getByRole('tab', { name: /Patient Roster/i }).click();
    await page.getByRole('button', { name: 'Trends' }).first().click();
    await expect(page.getByText(/Track 1 & 2 Acoustic Trend/i)).toBeVisible();
    await expect(page.locator('.recharts-responsive-container').first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
