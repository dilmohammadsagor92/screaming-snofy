# Chrome Web Store Listing — Screaming Snofy (ready to submit)

**Name:** Screaming Snofy — Free SEO Crawler
**Short description (132 chars max):** Free SEO crawler & broken link checker. Unlimited site crawl, meta/title audit, issues, sitemap check, CSV export. No paid plan.
**Category:** Developer Tools (alt: Productivity)
**Language:** English
**Homepage:** https://github.com/dilmohammadsagor92/screaming-snofy
**Support URL:** https://github.com/dilmohammadsagor92/screaming-snofy/issues
**Privacy policy URL:** https://github.com/dilmohammadsagor92/screaming-snofy/blob/main/store/privacy-policy.md
(or enable GitHub Pages on repo → use store/privacy.html URL)
**Package:** screaming-snofy.zip (extension files at zip root)
**Screenshots:** store/screenshots/screenshot-1-dashboard-1280x800.png, screenshot-2-issues-popup-1280x800.png
**Promo tile:** store/screenshots/promo-tile-440x280.png · **Marquee:** marquee-1400x560.png
**Icon:** extension/icons/icon128.png

## Detailed description
Screaming Snofy is a 100% free SEO crawler and website auditor for Chrome — a free
Screaming Frog alternative with NO paid options, NO account, and NO 500-URL free limit.

Crawl any website and find SEO issues in minutes:
• Broken link checker — 404/5xx pages and redirect chains
• Title & meta description audit — missing, duplicate, too long/short
• H1/H2 heading structure, canonical, robots/noindex, lang, viewport checks
• Image alt text audit, internal/external link analysis
• Open Graph, Twitter cards and JSON-LD schema detection
• Sitemap.xml + robots.txt fetch, parse and compare with crawled URLs
• Thin content detection, word count, response time, crawl depth, inlinks
• SEO score with errors / warnings / notices
• Export everything to CSV or JSON — unlimited, free forever
• One-click Page Audit for the tab you are viewing (sees JS-rendered content)

Perfect for SEO freelancers, digital marketers, bloggers and developers who need a
fast technical SEO audit without expensive desktop software.

Privacy first: no data collection, no analytics, no tracking. Everything runs and
stays in your browser.

Honest limits: crawl reads server HTML (JS-rendered content is fully visible in Page
Audit of the open tab); very large sites crawl slower than desktop tools.

## Single-purpose statement
Screaming Snofy has one purpose: auditing websites for SEO issues — crawling a
user-chosen site, reporting technical SEO problems, and exporting the results.

## Permission justifications
- activeTab: audit the current page when the user clicks the extension.
- scripting: inject a one-time read of the current page DOM for Page Audit (user action only).
- storage: save the last crawl/audit locally on the user's device.
- tabs: read the active tab URL for the popup and open the dashboard tab.
- Host permissions <all_urls>: the crawler must fetch pages of whichever website the
  user chooses to crawl; no fetching happens until the user starts a crawl/audit.

## Data-use disclosure
No user data is collected, transmitted, sold, or shared. No analytics, no ads,
no remote code. All processing is local in the browser.

## ⚠️ ONE USER STEP TO PUBLISH
Chrome Web Store publishing requires YOUR developer account: one-time $5 registration
fee + identity verification at https://chrome.google.com/webstore/devconsole
(we never pay on your behalf). After registering: New Item → upload screaming-snofy.zip →
paste this listing → submit for review (typically 1–3 business days).
