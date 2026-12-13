# Screaming Snofy — Free SEO Chrome Extension

User order 2026-12-13 20:02: free Screaming Frog alternative Chrome extension, NO paid options anywhere, name "Screaming Snofy", upload as developer GitHub project, preview FIRST, build only after approval.

## Product
Chrome Extension Manifest V3. 100% free, unlimited crawl (browser limits only), no account, no paywall, no locked features.
Design: dark pro-tool UI, emerald/teal accent, original branding — not Screaming Frog's assets. **Icon: DOG (user change 2026-12-13 20:05, replaces frog).** Data-dense tables like a real SEO crawler.

## Features (all free)
- One-click audit of current tab: title/meta description length checks, H1-H6 structure, canonical, robots meta, lang, viewport, Open Graph/Twitter, schema JSON-LD detection, word count, image alt audit, internal/external link counts.
- Site crawl (same-origin BFS from start URL, user-set max pages/depth, concurrency control, pause/stop): per-URL status code, title, meta, H1, canonical, indexability, depth, inlinks, response time, content type, redirect chain.
- Issues view: missing/duplicate title & meta, missing H1/multiple H1, missing alt, broken links (4xx/5xx), redirect chains, noindex pages, thin content, long/short title/meta, missing canonical/OG/schema.
- Sitemap.xml + robots.txt fetch & parse, compare sitemap URLs vs crawled.
- Export CSV + JSON (all data, no limit), copy report summary.
- Filters/search/sort on results table, issue severity (Error/Warning/Notice) with counts + score.

## Tech / limits (honest)
- MV3 service worker + popup + full-page dashboard (chrome-extension page).
- fetch-based crawl: sees server HTML; JS-rendered content only for the active tab via content script. CORS: host_permissions <all_urls> with user consent on install.
- GitHub: developer project repo (public, MIT) with README, screenshots, install-from-source guide; Chrome Web Store listing later (needs his dev account, $5 one-time — flag, never pay ourselves).
- No data leaves browser; no analytics/tracking.
