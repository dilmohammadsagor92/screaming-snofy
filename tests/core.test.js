/* Screaming Snofy unit tests — node tests/core.test.js */
'use strict';
const assert = require('assert');
const C = require('../extension/lib/core.js');
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok -', name); };

t('normalizeUrl strips fragment + tracking', () => {
  assert.strictEqual(C.normalizeUrl('/a?utm_source=x&b=1#frag', 'https://ex.com/'), 'https://ex.com/a?b=1');
  assert.strictEqual(C.normalizeUrl('mailto:a@b.c', 'https://ex.com/'), null);
});
t('isHtmlUrl', () => {
  assert.ok(C.isHtmlUrl('https://ex.com/page'));
  assert.ok(!C.isHtmlUrl('https://ex.com/img.png'));
});
const html = `<html lang="en"><head><title>Test Page Title Here</title>
<meta name="description" content="A test description for SEO audit purposes here.">
<link rel="canonical" href="https://ex.com/test">
<meta name="viewport" content="width=device-width">
<meta property="og:title" content="OG Test">
<script type="application/ld+json">{"@type":"Article","headline":"x"}</script></head>
<body><h1>Main Heading</h1><h2>Sub</h2><p>${'word '.repeat(250)}</p>
<a href="/about">About</a><a href="https://other.com/x">Ext</a><a href="#top">skip</a>
<img src="/a.jpg" alt="A photo"><img src="/b.jpg"></body></html>`;
t('extractPage', () => {
  const p = C.extractPage(html, 'https://ex.com/test');
  assert.strictEqual(p.title, 'Test Page Title Here');
  assert.strictEqual(p.h1, 'Main Heading');
  assert.strictEqual(p.canonical, 'https://ex.com/test');
  assert.strictEqual(p.lang, 'en'); assert.ok(p.viewport);
  assert.deepStrictEqual(p.schemaTypes, ['Article']);
  assert.strictEqual(p.internalLinks.length, 1);
  assert.strictEqual(p.externalLinks.length, 1);
  assert.strictEqual(p.imagesMissingAlt, 1);
  assert.ok(p.wordCount >= 250);
  assert.ok(p.indexable);
});
t('detectIssues finds problems', () => {
  const bad = C.extractPage('<html><head></head><body><p>hi</p><img src="/x.jpg"></body></html>', 'https://ex.com/bad');
  bad.status = 200; bad.headings = bad.headings || { h1: [] };
  const types = C.detectIssues([bad]).map(i => i.type);
  ['Missing title','Missing meta description','Missing H1','Images missing alt text','Missing canonical','No schema (JSON-LD)','Thin content']
    .forEach(x => assert.ok(types.includes(x), 'missing issue: ' + x));
  const broken = { ...bad, url: 'https://ex.com/404', status: 404 };
  assert.ok(C.detectIssues([broken]).some(i => i.severity === 'error' && /Broken/.test(i.type)));
  const dup = [1,2].map(i => { const p = C.extractPage(html, 'https://ex.com/p' + i); p.status = 200; return p; });
  assert.ok(C.detectIssues(dup).some(i => i.type === 'Duplicate title'));
});
t('seoScore bounds', () => {
  const good = C.extractPage(html, 'https://ex.com/test'); good.status = 200;
  const s = C.seoScore([good], C.detectIssues([good]));
  assert.ok(s >= 80 && s <= 100, 'score ' + s);
  assert.strictEqual(C.seoScore([], []), 0);
});
t('parseSitemap + index', () => {
  const sm = C.parseSitemap('<urlset><url><loc>https://ex.com/a</loc></url><url><loc>https://ex.com/b</loc></url></urlset>');
  assert.deepStrictEqual(sm.urls, ['https://ex.com/a', 'https://ex.com/b']);
  assert.ok(!sm.isIndex);
  assert.ok(C.parseSitemap('<sitemapindex><sitemap><loc>https://ex.com/s1.xml</loc></sitemap></sitemapindex>').isIndex);
});
t('parseRobots', () => {
  const r = C.parseRobots('User-agent: *\nDisallow: /admin/\nAllow: /admin/public\nSitemap: https://ex.com/sitemap.xml\n# comment');
  assert.strictEqual(r.rules.length, 2);
  assert.deepStrictEqual(r.sitemaps, ['https://ex.com/sitemap.xml']);
});
t('CSV export escapes + headers', () => {
  const p = C.extractPage(html, 'https://ex.com/test'); p.status = 200; p.depth = 0;
  p.title = 'Hello, "World"';
  const csv = C.pagesToCsv([p]);
  assert.ok(csv.startsWith('url,status,title,'));
  assert.ok(csv.includes('"Hello, ""World"""'));
  assert.ok(C.issuesToCsv(C.detectIssues([p])).startsWith('severity,type,url,detail'));
});
console.log(`\n${n}/${n} tests passed`);
