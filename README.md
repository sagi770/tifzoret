# Tifzoret — מחולל התפזורות

**Free Hebrew word-search (תפזורת) worksheet generator — paste a word list, get a printable worksheet.**

🔗 **Live:** https://tifzoret.x-technologies.co.il/ · **Repo:** https://github.com/sagi770/tifzoret

Built with ❤️ by [Sagi Tawil](https://x-technologies.co.il/).

A single-page, zero-dependency web app for teachers and parents. Paste any word list — including an answer copied straight from ChatGPT, Claude, or Gemini — and get a print-ready worksheet: letter grid, word bank, and a separate solution page.

## Features

- **One-paste smart input** — auto-detects three formats: a plain word list, a `כותרת / גודל / מילים` block, or JSON.
- **One-click "ask an AI"** — type a topic and open ChatGPT, Claude, Gemini, Grok, or Perplexity with a ready-made prompt pre-filled (via the URL `q` parameter). Paste the answer back and generate.
- **Hebrew-aware** — strips niqqud and geresh marks, normalizes final letters (ם→מ, ן→נ, ך→כ, ף→פ, ץ→צ), removes spaces in phrases, filters duplicates. English word lists work too (grid flips to LTR).
- **Configurable puzzle** — grid sizes 8×8–30×30 or automatic sizing, word directions (horizontal / vertical / diagonal / reversed), reshuffle layout.
- **Print-ready** — worksheet with name/date line and word bank; optional solution page appended on print (or save as PDF from the print dialog).
- **Interactive solving** — click a word chip to highlight it in the grid; toggle the full solution overlay.
- **Private by design** — everything runs in the browser. No server, no accounts, no data collection.

## עברית בקצרה

מחולל תפזורות חינמי: מדביקים רשימת מילים (אפשר גם תשובה מ-ChatGPT / Claude / Gemini כמו שהיא), לוחצים „צור תפזורת” ומדפיסים — כולל דף פתרון. הכול רץ בדפדפן, בלי הרשמה ובלי שמירת מידע. מדריך מלא ופרומפטים מוכנים: [help.html](help.html).

## Project structure

```
index.html      The generator app (self-contained: styles + logic + UI)
help.html       Usage guide + ready-made AI prompts + LLM instructions
404.html        Not-found page (picked up automatically by Cloudflare Pages)
assets/         favicon.svg, og-image.png, apple-touch-icon.png
llms.txt        Machine-readable instructions for LLMs that visit the site
robots.txt, sitemap.xml, _headers   SEO + Cloudflare Pages headers
tests/          Playwright UI test suite
```

There is **no build step**. The runtime is plain HTML/CSS/JS; npm exists only for the test suite.

## Local development

Open `index.html` in a browser — that's it. For a local server (needed for clipboard tests and matching production behavior):

```bash
npx http-server -p 8080
```

## Running the UI tests

```bash
npm install
npx playwright install chromium
npm test
```

The suite covers puzzle generation and correctness (placed words are verified letter-by-letter against the grid), smart-paste formats, Hebrew normalization, the solution/print flows, the AI share links, the help page, and SEO tags. `npm run test:ui` opens the Playwright UI runner.

## Deploying to Cloudflare Pages

1. Push this repository to GitHub.
2. In the Cloudflare dashboard: **Workers & Pages → Create → Pages → Connect to Git**, pick the repo.
3. Build settings: **no build command**, output directory `/` (root). Deploy.
4. Custom domain: in the Pages project, **Custom domains → Set up a domain** → `tifzoret.x-technologies.co.il`. Since the zone `x-technologies.co.il` is on Cloudflare, the CNAME record is created automatically; otherwise add a `CNAME tifzoret → <project>.pages.dev` record yourself.
5. The `_headers` file applies security and caching headers automatically.

After the first deploy, submit `https://tifzoret.x-technologies.co.il/sitemap.xml` in [Google Search Console](https://search.google.com/search-console).

## License

[MIT](LICENSE)
