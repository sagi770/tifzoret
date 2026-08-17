// Generates assets/og-image.png (1200×630) and assets/apple-touch-icon.png (180×180)
// from inline HTML templates, using the Playwright chromium already installed for tests.
// Run: npm run og
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const tiles = (size, gap, radius, border, font) => `
  <div style="display:flex;gap:${gap}px;direction:rtl">
    ${['ת','פ','ז','ו','ר','ת'].map((ch, i) => `
      <span style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;
        border:${border}px solid #1F2C45;border-radius:${radius}px;
        background:${i === 1 ? '#FFE06B' : '#fff'};
        font-family:Arial,sans-serif;font-weight:bold;font-size:${font}px;color:#1F2C45;
        transform:rotate(${i % 2 ? 2 : -2.5}deg)">${ch}</span>`).join('')}
  </div>`;

const ogHtml = `<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8">
<body style="margin:0;width:1200px;height:630px;display:flex;flex-direction:column;
  align-items:center;justify-content:center;gap:34px;color:#1F2C45;
  font-family:Arial,sans-serif;background-color:#FAFAF6;
  background-image:linear-gradient(#DFE9F4 1px,transparent 1px),linear-gradient(90deg,#DFE9F4 1px,transparent 1px);
  background-size:34px 34px">
  ${tiles(110, 14, 20, 5, 64)}
  <div style="font-size:58px;font-weight:bold">מחולל התפזורות</div>
  <div style="font-size:30px;color:#5D6B85">מדביקים רשימת מילים — מקבלים דף עבודה מוכן להדפסה</div>
  <div style="font-size:26px;font-weight:bold;background:#FFE06B;border:3px solid #1F2C45;
    border-radius:999px;padding:10px 34px">tifzoret.x-technologies.co.il</div>
</body></html>`;

const iconHtml = `<!doctype html><meta charset="utf-8">
<body style="margin:0;width:180px;height:180px;display:flex;align-items:center;justify-content:center;
  background:#FFE06B">
  <span style="font-family:Arial,sans-serif;font-weight:bold;font-size:120px;color:#1F2C45">ת</span>
</body></html>`;

const browser = await chromium.launch();
for (const [file, html, width, height] of [
  ['assets/og-image.png', ogHtml, 1200, 630],
  ['assets/apple-touch-icon.png', iconHtml, 180, 180]
]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(html);
  await page.screenshot({ path: path.join(root, file) });
  await page.close();
  console.log('wrote', file);
}
await browser.close();
