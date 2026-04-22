import { chromium, Browser, Page } from 'playwright';

export interface ApplyResult {
  success: boolean;
  jobUrl: string;
  error?: string;
}

let browser: Browser | null = null;

async function getBrowser(): Promise<Browser> {
  if (!browser || !browser.isConnected()) {
    browser = await chromium.launch({ headless: true });
  }
  return browser;
}

async function login(page: Page): Promise<void> {
  await page.goto('https://secure.indeed.com/auth');
  await page.fill('input[name="email"]', process.env.INDEED_EMAIL!);
  await page.click('button[type="submit"]');
  await page.waitForSelector('input[name="password"]', { timeout: 8000 });
  await page.fill('input[name="password"]', process.env.INDEED_PASSWORD!);
  await page.click('button[type="submit"]');
  await page.waitForURL(/indeed\.com/, { timeout: 15000 });
}

async function fillQuickApplyForm(page: Page, tailoredCv: string): Promise<void> {
  let step = 0;
  const maxSteps = 10;

  while (step < maxSteps) {
    step++;

    // Fill cover letter / additional text fields
    const textAreas = page.locator('textarea:visible');
    const count = await textAreas.count();
    for (let i = 0; i < count; i++) {
      const ta = textAreas.nth(i);
      await ta.fill(tailoredCv.slice(0, 2000));
    }

    // Submit or continue
    const submitBtn = page.locator('button:has-text("Submit your application"), button:has-text("Apply")').first();
    const continueBtn = page.locator('button:has-text("Continue")').first();

    if (await submitBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await submitBtn.click();
      return;
    } else if (await continueBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await continueBtn.click();
    } else {
      break;
    }

    await page.waitForTimeout(1000);
  }
}

export async function applyOnIndeed(jobUrl: string, tailoredCv: string): Promise<ApplyResult> {
  const b = await getBrowser();
  const context = await b.newContext();
  const page = await context.newPage();

  try {
    await login(page);
    await page.goto(jobUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });

    // Look for Apply / Quick Apply button
    const applyBtn = page
      .locator('button:has-text("Apply now"), button:has-text("Quick Apply"), a:has-text("Apply now")')
      .first();

    if (!(await applyBtn.isVisible({ timeout: 5000 }).catch(() => false))) {
      return { success: false, jobUrl, error: 'No Quick Apply button — apply manually' };
    }

    await applyBtn.click();
    await page.waitForTimeout(2000);
    await fillQuickApplyForm(page, tailoredCv);

    return { success: true, jobUrl };
  } catch (err) {
    return { success: false, jobUrl, error: String(err) };
  } finally {
    await context.close();
  }
}

export async function closeBrowser(): Promise<void> {
  if (browser) {
    await browser.close();
    browser = null;
  }
}
