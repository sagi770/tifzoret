// @ts-check
const { test, expect } = require('@playwright/test');

/** Collects the solution cells of placed word `i`, in DOM (row-major) order,
 *  and returns the letters they contain joined into one string. */
async function placedWordLetters(page, i) {
  return page.evaluate((idx) => {
    const cells = [...document.querySelectorAll('#grid .cell')];
    return cells
      .filter(c => (c.dataset.w || '').split(' ').includes(String(idx)))
      .map(c => c.textContent)
      .join('');
  }, i);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/index.html');
});

test('page loads in Hebrew RTL with empty state', async ({ page }) => {
  await expect(page.locator('html')).toHaveAttribute('lang', 'he');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('#emptyState')).toBeVisible();
  await expect(page.locator('#sheetBody')).toBeHidden();
});

test('generates a puzzle from a simple word list', async ({ page }) => {
  await page.fill('#words', 'פסח\nסוכות\nחנוכה');
  await page.click('#btnGen');
  await expect(page.locator('#sheetBody')).toBeVisible();
  // auto size for these words is 10 → 100 cells
  await expect(page.locator('#grid .cell')).toHaveCount(100);
  await expect(page.locator('#bank .chip')).toHaveCount(3);
  await expect(page.locator('#bank')).toContainText('פסח');
  await expect(page.locator('#msg')).toContainText('הוצבו 3 מתוך 3');
});

test('smart format sets title, size and words', async ({ page }) => {
  await page.fill('#words', 'כותרת: חגי ישראל\nגודל: 12\nמילים: פסח, סוכות, חנוכה');
  await page.click('#btnGen');
  await expect(page.locator('#title')).toHaveValue('חגי ישראל');
  await expect(page.locator('#size')).toHaveValue('12');
  await expect(page.locator('#sheetTitle')).toHaveText('חגי ישראל');
  await expect(page.locator('#grid .cell')).toHaveCount(144);
});

test('smart format is detected on paste with a toast', async ({ page, context, browserName }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() =>
    navigator.clipboard.writeText('כותרת: בדיקה\nגודל: 10\nמילים: שמש, ירח, כוכב'));
  await page.click('#words');
  await page.keyboard.press('ControlOrMeta+V');
  await expect(page.locator('#toast')).toContainText('זוהה פורמט חכם');
  await expect(page.locator('#title')).toHaveValue('בדיקה');
});

test('JSON input is parsed', async ({ page }) => {
  await page.fill('#words', '{"title": "מערכת השמש", "size": 11, "words": ["שמש", "ירח", "מאדים"]}');
  await page.click('#btnGen');
  await expect(page.locator('#title')).toHaveValue('מערכת השמש');
  await expect(page.locator('#grid .cell')).toHaveCount(121);
  await expect(page.locator('#bank .chip')).toHaveCount(3);
});

test('final letters are normalized in the grid, original shown in bank', async ({ page }) => {
  await page.fill('#words', 'שלום');
  await page.click('#btnGen');
  // In the grid ם must appear as מ
  expect(await placedWordLetters(page, 0)).toBe('שלומ');
  await expect(page.locator('#bank .chip').first()).toHaveText('שלום');
});

test('niqqud and quote marks are stripped, duplicates filtered', async ({ page }) => {
  await page.fill('#words', 'ט״ו בשבט\nטו בשבט\nשָׁלוֹם');
  await page.click('#btnGen');
  // the two variants of טו בשבט collapse into one word
  await expect(page.locator('#bank .chip')).toHaveCount(2);
  expect(await placedWordLetters(page, 1)).toBe('שלומ');
});

test('every placed word appears letter-by-letter along its solution cells', async ({ page }) => {
  await page.fill('#words', 'ירושלים, תל אביב, חיפה, באר שבע, אילת, צפת');
  await page.click('#btnGen');
  // chip i shows the display form of placed word i (data-w="i" on its cells)
  const chips = await page.locator('#bank .chip').allTextContents();
  expect(chips.length).toBe(6);
  const FINALS = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  for (let i = 0; i < chips.length; i++) {
    const expected = [...chips[i].replace(/\s/g, '')].map(ch => FINALS[ch] || ch).join('');
    // default directions have no reversed words → row-major cell order = word order
    expect(await placedWordLetters(page, i)).toBe(expected);
  }
});

test('word longer than the grid shows a warning as unplaced', async ({ page }) => {
  await page.selectOption('#size', '8');
  await page.fill('#words', 'אנציקלופדיות\nשמש');
  await page.click('#btnGen');
  await expect(page.locator('#msg .warn')).toContainText('אנציקלופדיות');
  await expect(page.locator('#msg')).toContainText('הוצבו 1 מתוך 2');
});

test('solution toggle highlights and hides', async ({ page }) => {
  await page.fill('#words', 'פסח, סוכות');
  await page.click('#btnGen');
  await expect(page.locator('#sheet')).not.toHaveClass(/show-sol/);
  await page.click('#btnSol');
  await expect(page.locator('#sheet')).toHaveClass(/show-sol/);
  await expect(page.locator('#btnSol')).toHaveAttribute('aria-pressed', 'true');
  await page.click('#btnSol');
  await expect(page.locator('#sheet')).not.toHaveClass(/show-sol/);
});

test('clicking a word chip marks its cells in the grid', async ({ page }) => {
  await page.fill('#words', 'שמש, ירח');
  await page.click('#btnGen');
  const chip = page.locator('#bank .chip').first();
  await chip.click();
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  const marked = await page.evaluate(() =>
    [...document.querySelectorAll('#grid .cell.hl')].length);
  expect(marked).toBeGreaterThanOrEqual(3); // שמש → at least its 3 cells
  await chip.click();
  await expect(chip).toHaveAttribute('aria-pressed', 'false');
});

test('shuffle produces a new layout for the same words', async ({ page }) => {
  await page.fill('#words', 'פסח, סוכות, חנוכה, פורים');
  await page.click('#btnGen');
  const before = await page.locator('#grid').innerText();
  await page.click('#btnShuffle');
  const after = await page.locator('#grid').innerText();
  expect(after).not.toBe(before);
  await expect(page.locator('#bank .chip')).toHaveCount(4);
});

test('sample loads and generates a 15×15 puzzle', async ({ page }) => {
  await page.click('#btnSample');
  await expect(page.locator('#title')).toHaveValue('חגי ישראל');
  await expect(page.locator('#size')).toHaveValue('15');
  await expect(page.locator('#grid .cell')).toHaveCount(225);
});

test('clear resets everything back to the empty state', async ({ page }) => {
  await page.click('#btnSample');
  await expect(page.locator('#sheetBody')).toBeVisible();
  await page.click('#btnClear');
  await expect(page.locator('#emptyState')).toBeVisible();
  await expect(page.locator('#sheetBody')).toBeHidden();
  await expect(page.locator('#words')).toHaveValue('');
  await expect(page.locator('#title')).toHaveValue('');
});

test('empty input shows an error message', async ({ page }) => {
  await page.click('#btnGen');
  await expect(page.locator('#msg .err')).toContainText('לא נמצאו מילים');
});

test('English word list flips the grid to LTR', async ({ page }) => {
  await page.fill('#words', 'APPLE, BANANA, ORANGE');
  await page.click('#btnGen');
  await expect(page.locator('#grid')).toHaveAttribute('dir', 'ltr');
});

test('a word that does not fit is shown the way it was typed, never as HTML', async ({ page }) => {
  await page.selectOption('#size', '8');
  await page.fill('#words', 'שמש\n<i id=injected>longerthaneight</i>');
  await page.click('#btnGen');
  await expect(page.locator('#msg .warn b')).toHaveText('<i id=injected>longerthaneight</i>');
  await expect(page.locator('#injected')).toHaveCount(0);
});

/* ---------- one-page print fit ---------- */

// A4 content height minus @page margins (1cm each) minus the safety allowance, in CSS px
const PAGE_BUDGET_PX = (27.7 - 1.2) * 96 / 2.54;

/** Replaces window.print with a stub that fires the before/afterprint events,
 *  so the fit logic runs end-to-end without opening a real print dialog. */
async function stubPrint(page) {
  await page.evaluate(() => {
    window.print = () => {
      window.dispatchEvent(new Event('beforeprint'));
      window.dispatchEvent(new Event('afterprint'));
    };
  });
}

const HOLIDAY_WORDS_20 =
  'כותרת: חגי ישראל\nגודל: 15\nמילים: ' +
  'ראש השנה, יום הכיפורים, סוכות, שמחת תורה, חנוכה, טו בשבט, פורים, פסח, ' +
  'לג בעומר, שבועות, הושענא רבה, שמיני עצרת, ארבעת המינים, אוזני המן, ' +
  'מצה, אפיקומן, סופגניות, סביבון, שופר, ביכורים';

test('pickPrintScale returns the first step that fits, or the last with fits:false', async ({ page }) => {
  const fitting = await page.evaluate(() =>
    pickPrintScale(s => 1100 - s * 150, { pageHeightCm: 22, safetyCm: 0, pxPerCm: 96 / 2.54, steps: 4 }));
  // maxPx ≈ 831.5; heights 1100, 950, 800 → step 2 is the first that fits
  expect(fitting).toEqual({ step: 2, fits: true });

  const impossible = await page.evaluate(() =>
    pickPrintScale(() => 5000, { pageHeightCm: 22, safetyCm: 0, pxPerCm: 96 / 2.54, steps: 4 }));
  expect(impossible).toEqual({ step: 3, fits: false });
});

test('20 holiday words are scaled to fit a single printed page', async ({ page }) => {
  await page.fill('#words', HOLIDAY_WORDS_20);
  await page.click('#btnGen');
  await expect(page.locator('#bank .chip')).toHaveCount(20);
  await stubPrint(page);
  await page.click('#btnPrint');
  await expect(page.locator('body')).toHaveAttribute('data-print-scale', /^[0-3]$/);
  // re-measure at the chosen scale exactly the way the app does (cm-based, viewport-independent)
  const height = await page.evaluate(() => {
    const sim = document.createElement('div');
    sim.className = 'sheet print-sim';
    sim.setAttribute('data-print-scale', document.body.getAttribute('data-print-scale'));
    const clone = document.getElementById('sheetBody').cloneNode(true);
    clone.hidden = false;
    sim.appendChild(clone);
    document.body.appendChild(sim);
    const h = sim.scrollHeight;
    sim.remove();
    return h;
  });
  expect(height).toBeLessThanOrEqual(PAGE_BUDGET_PX);
});

test('printing the same worksheet again picks the same scale', async ({ page }) => {
  await page.click('#btnSample');
  await expect(page.locator('#sheetBody')).toBeVisible();
  // a page that is a little too short for the sample at its full size
  await page.evaluate(() => { PRINT_FIT.pageHeightCm = 22; });
  await stubPrint(page);
  await page.click('#btnPrint');
  await expect(page.locator('body')).toHaveAttribute('data-print-scale', /^[1-3]$/);
  const first = await page.locator('body').getAttribute('data-print-scale');
  await page.click('#btnPrint');
  await expect(page.locator('body')).toHaveAttribute('data-print-scale', first || '');
});

test('a worksheet that an iPhone would print on two pages is made smaller', async ({ page }) => {
  // measured on iOS 27: at a layout width of 19cm, 26.5cm fit on an A4 page and 27cm do not
  const picked = await page.evaluate(() => pickPrintScale(s => [27, 24, 21, 19][s] * 96 / 2.54));
  expect(picked).toEqual({ step: 1, fits: true });
});

test('warns after printing when even the smallest scale overflows the page', async ({ page }) => {
  await page.click('#btnSample');
  await expect(page.locator('#sheetBody')).toBeVisible();
  await page.evaluate(() => { PRINT_FIT.pageHeightCm = 5; });
  await stubPrint(page);
  await page.click('#btnPrint');
  await expect(page.locator('body')).toHaveAttribute('data-print-scale', '3');
  await expect(page.locator('#toast')).toContainText('חורגת מעמוד אחד');
});

test('print-solution checkbox appends the solution sheet in print', async ({ page }) => {
  await page.click('#btnSample');
  await page.check('#printSol');
  await expect(page.locator('body')).toHaveClass(/print-sol/);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#solSheet')).toBeVisible();
  await expect(page.locator('#solTitle')).toContainText('פתרון');
  await page.emulateMedia({ media: 'screen' });
  await page.uncheck('#printSol');
  await expect(page.locator('body')).not.toHaveClass(/print-sol/);
});

test('the printed pupils page is clean even if the solution or words were marked on screen', async ({ page }) => {
  await page.click('#btnSample');
  await page.click('#btnSol');
  await expect(page.locator('#sheet')).toHaveClass(/show-sol/);
  await page.locator('#bank .chip').first().click();
  await expect(page.locator('#bank .chip').first()).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => { const t = document.getElementById('toast'); t.textContent = 'msg'; t.classList.add('show'); });

  const style = (sel, props) => page.locator(sel).first().evaluate((el, props) => {
    const cs = getComputedStyle(el);
    return Object.fromEntries(props.map(p => [p, cs[p]]));
  }, props);
  const plain = await style('#grid .cell:not(.sol)', ['backgroundColor', 'borderRadius']);
  const plainChip = await style('#bank .chip[aria-pressed="false"]', ['backgroundColor', 'textDecorationLine']);

  await page.emulateMedia({ media: 'print' });
  expect(await style('#grid .cell.sol', ['backgroundColor', 'borderRadius'])).toEqual(plain);
  expect(await style('#grid .cell.hl', ['backgroundColor', 'borderRadius'])).toEqual(plain);
  // chips fade their background over .15s, so wait for the end state
  await expect.poll(() => style('#bank .chip[aria-pressed="true"]', ['backgroundColor', 'textDecorationLine'])).toEqual(plainChip);
  await expect(page.locator('#toast')).toBeHidden();
  // the solution page keeps its marks
  const solCell = await style('#gridSol .cell.sol', ['backgroundColor']);
  expect(solCell.backgroundColor).not.toBe(plain.backgroundColor);

  await page.emulateMedia({ media: 'screen' });
  // on screen nothing changes after printing
  expect((await style('#grid .cell.sol', ['backgroundColor'])).backgroundColor).not.toBe(plain.backgroundColor);
  await expect(page.locator('#bank .chip').first()).toHaveCSS('text-decoration-line', 'line-through');
  await expect(page.locator('#sheet')).toHaveClass(/show-sol/);
});
