# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this is

Tifzoret (מחולל התפזורות) — a Hebrew word-search worksheet generator. Static site, deployed to Cloudflare Pages at **https://tifzoret.x-technologies.co.il/**. Hebrew-first, RTL, aimed at teachers/parents.

## Hard constraints

- **Zero-dependency runtime.** `index.html` and `help.html` are fully self-contained (inline CSS + JS). No frameworks, no bundler, no build step. npm/Playwright are dev-only for tests. Keep it that way.
- **Everything client-side.** No server calls, no analytics, no data collection — the privacy promise is stated on the site.
- **Hebrew/RTL first.** Pages use `lang="he" dir="rtl"`. The grid element flips to `dir="ltr"` only when an English word list is detected.

## Architecture of index.html

The single `<script>` is split in two clearly-marked parts:

- **Part A (חלק א׳) — pure logic**, no DOM access: `parseInput` (detects plain list / `כותרת:/גודל:/מילים:` block / JSON), `toLetters`, `generatePuzzle`, `autoSize`, `buildAiPrompt`, `AI_SERVICES`, `SITE_URL`. Testable without a browser; keep new logic here when possible.
- **Part B (חלק ב׳) — UI**, wrapped in `if (typeof document !== 'undefined')`: rendering, event wiring, toasts, print handling.

Hebrew text-handling rules that must not regress:
- Final letters are normalized in the grid via `FINAL_MAP` (ם→מ, ן→נ, ך→כ, ף→פ, ץ→צ); the word bank shows the original display form.
- Niqqud (U+0591–U+05C7) and geresh/quote marks are stripped; spaces are removed for grid placement; duplicates are filtered by normalized letters.

## The AI share feature

Buttons open an assistant with a ready-made Hebrew prompt via URL prefill (`encodeURIComponent`ed into `q`):
ChatGPT `chatgpt.com/?q=`, Claude `claude.ai/new?q=`, Gemini `gemini.google.com/app?q=`, Grok `grok.com/?q=`, Perplexity `perplexity.ai/search?q=`. The prompt is built by `buildAiPrompt(topic)` in index.html; help.html builds it from the visible `#promptFull` box. If you change the output format the prompt requests, also update: `parseInput`, help.html's examples and LLM section, and `llms.txt` — they must all describe the same format.

## SEO surface

Canonical/OG/Twitter tags + JSON-LD (`WebApplication`, `FAQPage`) live in each page's `<head>`; `sitemap.xml`, `robots.txt`, `llms.txt`, and Cloudflare `_headers` are at the root. All absolute URLs use `https://tifzoret.x-technologies.co.il/` — update all of them together if the domain ever changes. The visible FAQ section in index.html must stay in sync with the FAQPage JSON-LD.

## Tests

```bash
npm install && npx playwright install chromium   # once
npm test                                         # full suite
npx playwright test tests/generator.spec.js      # one file
```

Playwright serves the repo root via `http-server` (configured in `playwright.config.js`) and runs desktop + mobile-viewport projects. `tests/generator.spec.js` includes a placement-correctness check that reads the rendered grid and verifies every placed word letter-by-letter — run it after any change to the generation logic.
