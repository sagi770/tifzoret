// @ts-check
const { test, expect } = require('@playwright/test');

const SITE = 'https://tifzoret.x-technologies.co.il/';

test('index has canonical, description, and Open Graph tags', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', SITE);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /תפזורות/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /.+/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', `${SITE}assets/og-image.png`);
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'he_IL');
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
});

test('index JSON-LD parses as WebApplication + FAQPage', async ({ page }) => {
  await page.goto('/index.html');
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const types = blocks.map(b => JSON.parse(b)['@type']);
  expect(types).toContain('WebApplication');
  expect(types).toContain('FAQPage');
  const faq = JSON.parse(blocks[types.indexOf('FAQPage')]);
  expect(faq.mainEntity.length).toBeGreaterThanOrEqual(3);
  for (const q of faq.mainEntity) {
    expect(q.name).toBeTruthy();
    expect(q.acceptedAnswer.text).toBeTruthy();
  }
});

test('index has a visible FAQ section matching the structured data', async ({ page }) => {
  await page.goto('/index.html');
  const faqSection = page.locator('.seo-content');
  await expect(faqSection).toContainText('שאלות נפוצות');
  await expect(faqSection.locator('details')).toHaveCount(4);
});

test('help page has its own canonical and OG tags', async ({ page }) => {
  await page.goto('/help.html');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}help.html`);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', `${SITE}help.html`);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);
});

test('robots.txt, sitemap.xml and llms.txt are served', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.ok()).toBe(true);
  expect(await robots.text()).toContain(`Sitemap: ${SITE}sitemap.xml`);

  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBe(true);
  const xml = await sitemap.text();
  expect(xml).toContain(`<loc>${SITE}</loc>`);
  expect(xml).toContain(`<loc>${SITE}help.html</loc>`);

  const llms = await request.get('/llms.txt');
  expect(llms.ok()).toBe(true);
  expect(await llms.text()).toContain('כותרת:');
});

test('footer has author credit and GitHub link', async ({ page }) => {
  for (const path of ['/index.html', '/help.html']) {
    await page.goto(path);
    const footer = page.locator('footer');
    await expect(footer).toContainText('Built with ❤️ by Sagi Tawil');
    await expect(footer.locator('a[href="https://github.com/sagi770/tifzoret"]'))
      .toContainText('GitHub');
    await expect(footer.locator('a[href="https://x-technologies.co.il/"]'))
      .toContainText('Sagi Tawil');
  }
});

test('favicon and 404 page exist', async ({ request }) => {
  expect((await request.get('/assets/favicon.svg')).ok()).toBe(true);
  const nf = await request.get('/404.html');
  expect(nf.ok()).toBe(true);
  expect(await nf.text()).toContain('404');
});
