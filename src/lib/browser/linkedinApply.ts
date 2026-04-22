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
  await page.goto('https://www.linkedin.com/login');
  await page.fill('#username', process.env.LINKEDIN_EMAIL!);
  await page.fill('#password', process.env.LINKEDIN_PASSWORD!);
  await page.click('[type="submit"]');
  await page.waitForURL(/linkedin\.com\/feed|linkedin\.com\/jobs/, { timeout: 15000 });
}

async function fillEasyApplyForm(page: Page, tailoredCv: string): Promise<void> {
  // Handle multi-step Easy Apply modal
  let step = 0;
  const maxSteps = 10;

  while (step < maxSteps) {
    step++;

    // Fill any visible text areas (cover letter / additional info)
    const textAreas = page.locator('textarea:visible');
    const count = await textAreas.count();
    for (let i = 0; i < count; i++) {
      const ta = textAreas.nth(i);
      const label = await ta.getAttribute('aria-label') ?? '';
      if (/cover letter|additional|message/i.test(label)) {
        await ta.fill(`Please find my tailored application below:\n\n${tailoredCv.slice(0, 2000)}`);
      }
    }

    // Click Next / Review / Submit
    const submitBtn = page.locator('button:has-text("Submit application")');
    const nextBtn = page.locator('button:has-text("Next")');
    const reviewBtn = page.locator('button:has-text("Review")');

    if (await submitBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await submitBtn.click();
      return;
    } else if (await reviewBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await reviewBtn.click();
    } else if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await nextBtn.click();
    } else {
      break;
    }

    await page.waitForTimeout(1000);
  }
}

export async function applyOnLinkedIn(jobUrl: string, tailoredCv: string): Promise<ApplyResult> {
  const b = await getBrowser();
  const context = await b.newContext();
  const page = await context.newPage();

  try {
    await login(page);
    await page.goto(jobUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });

    // Look for Easy Apply button
    const easyApplyBtn = page.locator('button:has-text("Easy Apply")');
    if (!(await easyApplyBtn.isVisible({ timeout: 5000 }).catch(() => false))) {
      return { success: false, jobUrl, error: 'No Easy Apply button — apply manually' };
    }

    await easyApplyBtn.click();
    await page.waitForSelector('[data-test-modal]', { timeout: 8000 });
    await fillEasyApplyForm(page, tailoredCv);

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
