// @ts-check
const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.goto('/help.html');
});

test('help page loads with guide sections', async ({ page }) => {
  await expect(page.locator('h1')).toHaveText('מדריך שימוש');
  await expect(page.locator('#promptFull')).toContainText('צור עבורי רשימת מילים לתפזורת');
  await expect(page.locator('#llm')).toContainText('הנחיות למודל שפה');
});

test('copy button copies the ready-made prompt', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.click('button.copy[data-copy="promptFull"]');
  await expect(page.locator('#toast')).toContainText('הועתק');
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toContain('צור עבורי רשימת מילים לתפזורת');
});

test('AI share buttons carry the guide prompt', async ({ page }) => {
  const href = await page.locator('#aiBtns a[data-ai="claude"]').getAttribute('href');
  expect(href.startsWith('https://claude.ai/new?q=')).toBe(true);
  const prompt = decodeURIComponent(href.split('?q=')[1]);
  expect(prompt).toContain('צור עבורי רשימת מילים לתפזורת');
  expect(prompt).toContain('https://tifzoret.x-technologies.co.il/');
});

test('example answer from the guide actually generates a puzzle', async ({ page }) => {
  const example = await page.locator('#exampleOut').innerText();
  await page.goto('/index.html');
  await page.fill('#words', example);
  await page.click('#btnGen');
  await expect(page.locator('#title')).toHaveValue('חגי ישראל');
  await expect(page.locator('#grid .cell')).toHaveCount(400); // גודל: 20
  await expect(page.locator('#bank .chip')).toHaveCount(20);
});

test('navigation between the two pages works', async ({ page }) => {
  await page.click('a.back');
  await expect(page).toHaveURL(/index\.html$|\/$/);
  await page.click('a.help-link');
  await expect(page).toHaveURL(/help\.html$/);
});
