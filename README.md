# 🐶 Screaming Snofy — Free SEO Crawler (Chrome Extension)

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![100% Free](https://img.shields.io/badge/Price-100%25%20Free-brightgreen.svg)](#)
[![No Tracking](https://img.shields.io/badge/Tracking-None-blue.svg)](#privacy)

A **100% free Screaming Frog alternative** that runs inside Chrome. No paid options, no account,
no 500-URL free limit, no tracking. Unlimited crawl within your browser's limits.

![Dashboard](store/screenshots/screenshot-1-dashboard-1280x800.png)
![Issues & Popup](store/screenshots/screenshot-2-issues-popup-1280x800.png)

## Features (all free)
- **Page Audit** (one click): title/meta length, H1–H6, canonical, robots, lang, viewport,
  Open Graph/Twitter, JSON-LD schema, word count, image alt audit, internal/external links, SEO score.
- **Site Crawl**: same-origin BFS — status code, title, meta, H1, canonical, indexability,
  depth, inlinks, response time, content type, redirect info. Pause/stop, concurrency control.
- **Issues view**: broken links (4xx/5xx), missing/duplicate title & meta, missing/multiple H1,
  missing alt text, redirect chains, noindex, thin content, length problems, missing canonical/OG/schema.
- **Images & Links views**, **sitemap.xml + robots.txt** fetch/parse/compare.
- **Export CSV + JSON unlimited**, copy summary report. Search/filter/sort everywhere.

## Install (free, 1 minute)
1. Download `screaming-snofy.zip` from this repo (or clone it).
2. Unzip it.
3. Open `chrome://extensions` → enable **Developer mode** (top right).
4. **Load unpacked** → select the unzipped `extension` folder.
5. Pin 🐶 Screaming Snofy and click it on any website.

Chrome Web Store listing: prepared and ready to submit (see `store/`).

## Privacy
No data is collected, sent, or sold. No analytics. Crawling happens in your browser;
results are stored only in `chrome.storage.local` on your device. See [privacy policy](store/privacy-policy.md).

## Permissions — why?
- `activeTab` + `scripting`: audit the page you are viewing, only when you click.
- `storage`: save your last crawl locally. `tabs`: open the dashboard, read current tab URL.
- Host access `<all_urls>`: a crawler must fetch pages of whichever site **you** choose to crawl.
  Nothing is fetched until you start a crawl/audit.

## Honest limitations
- Crawl reads server HTML; JS-rendered content is fully visible only in Page Audit of the open tab.
- Very large sites crawl slower than desktop software (browser limits). That's the trade for free + in-browser.

## Development
Vanilla JS/CSS/HTML, Manifest V3, no build step, no dependencies.
Tests: `node tests/core.test.js` (pure logic: URL normalization, extraction, issues, sitemap/robots, CSV, score).

## ⭐ Support
If Screaming Snofy saved you money, a GitHub star helps other SEOs find it. Issues & PRs welcome.

MIT © Jarif Hasan Sagor
