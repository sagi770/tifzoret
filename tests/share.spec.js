// @ts-check
const { test, expect } = require('@playwright/test');

const SERVICES = {
  chatgpt: 'https://chatgpt.com/?q=',
  claude: 'https://claude.ai/new?q=',
  gemini: 'https://gemini.google.com/app?q=',
  grok: 'https://grok.com/?q=',
  perplexity: 'https://www.perplexity.ai/search?q='
};

test.beforeEach(async ({ page }) => {
  await page.goto('/index.html');
});

test('each AI button links to its service with the prompt prefilled in q', async ({ page }) => {
  for (const [id, prefix] of Object.entries(SERVICES)) {
    const link = page.locator(`#aiBtns a[data-ai="${id}"]`);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener');
    const href = await link.getAttribute('href');
    expect(href.startsWith(prefix)).toBe(true);
    const prompt = decodeURIComponent(href.slice(prefix.length));
    expect(prompt).toContain('צור עבורי רשימת מילים לתפזורת');
    expect(prompt).toContain('כותרת:');
    expect(prompt).toContain('https://tifzoret.x-technologies.co.il/');
  }
});

test('typing a topic updates all share links', async ({ page }) => {
  await page.fill('#aiTopic', 'מערכת השמש');
  for (const [id, prefix] of Object.entries(SERVICES)) {
    const href = await page.locator(`#aiBtns a[data-ai="${id}"]`).getAttribute('href');
    const prompt = decodeURIComponent(href.slice(prefix.length));
    expect(prompt).toContain('נושא: מערכת השמש');
    expect(prompt).not.toContain('[כתבו כאן נושא');
  }
});

test('without a topic the prompt keeps a fill-in placeholder', async ({ page }) => {
  const href = await page.locator('#aiBtns a[data-ai="chatgpt"]').getAttribute('href');
  expect(decodeURIComponent(href)).toContain('[כתבו כאן נושא');
});

test('copy-prompt button puts the full prompt on the clipboard', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.fill('#aiTopic', 'חלל');
  await page.click('#btnCopyPrompt');
  await expect(page.locator('#toast')).toContainText('הועתק');
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toContain('נושא: חלל');
  expect(clip).toContain('https://tifzoret.x-technologies.co.il/');
});

test('clicking a share button opens the service in a new tab', async ({ page, context }) => {
  // Stub out the external site so the test never leaves localhost
  await context.route('https://chatgpt.com/**', route =>
    route.fulfill({ contentType: 'text/html', body: '<title>stub</title>' }));
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    page.click('#aiBtns a[data-ai="chatgpt"]')
  ]);
  expect(popup.url()).toContain('chatgpt.com/?q=');
});
