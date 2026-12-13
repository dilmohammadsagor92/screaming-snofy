/* Screaming Snofy dashboard + crawler. MIT. */
'use strict';
const $ = id => document.getElementById(id);
const C = SnofyCore;
let pages = [], issues = [], sitemapData = null, robotsData = null;
let view = 'internal', sortKey = 'url', sortDir = 1;
let crawling = false, paused = false, stopFlag = false;

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
  c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statusCls = s => s >= 400 ? 'err' : s >= 300 ? 'warn' : s >= 200 ? 'ok' : '';

async function fetchPage(url, depth) {
  const t0 = performance.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(url, { redirect: 'follow', signal: ctrl.signal, credentials: 'omit' });
    const ms = Math.round(performance.now() - t0);
    const ctype = res.headers.get('content-type') || '';
    const chain = res.redirected && res.url !== url ? [url, res.url] : [];
    let page = { url, depth, status: res.status, finalUrl: res.url, redirectChain: chain,
      responseMs: ms, contentType: ctype, inlinks: 0, title: '', metaDescription: '', h1: '',
      canonical: '', indexable: true, images: [], imagesMissingAlt: 0, schemaTypes: [],
      wordCount: 0, links: [], internalLinks: [], externalLinks: [], headings: {h1:[]} };
    if (/text\/html/i.test(ctype) && res.status < 400) {
      const html = await res.text();
      Object.assign(page, C.extractPage(html, res.url), { url, depth, status: res.status,
        finalUrl: res.url, redirectChain: chain, responseMs: ms, contentType: ctype, inlinks: 0 });
    } else { try { await res.body.cancel(); } catch (e) {} }
    return page;
  } catch (e) {
    return { url, depth, status: 0, error: e.name === 'AbortError' ? 'Timeout (20s)' : String(e.message || e),
      responseMs: Math.round(performance.now() - t0), contentType: '', inlinks: 0, title: '',
      metaDescription: '', h1: '', canonical: '', indexable: true, images: [], imagesMissingAlt: 0,
      schemaTypes: [], wordCount: 0, links: [], internalLinks: [], externalLinks: [], headings: {h1:[]} };
  } finally { clearTimeout(timer); }
}

async function crawl() {
  const startRaw = $('startUrl').value.trim();
  const start = C.normalizeUrl(/^https?:\/\//i.test(startRaw) ? startRaw : 'https://' + startRaw);
  if (!start) { alert('Valid start URL din (https://example.com/)'); return; }
  $('startUrl').value = start;
  const maxPages = Math.max(1, +$('maxPages').value || 500);
  const maxDepth = Math.max(0, +$('maxDepth').value || 10);
  const conc = Math.min(20, Math.max(1, +$('concurrency').value || 5));
  pages = []; issues = []; sitemapData = null; robotsData = null;
  crawling = true; paused = false; stopFlag = false;
  $('startBtn').disabled = true; $('pauseBtn').disabled = false; $('stopBtn').disabled = false;
  $('pauseBtn').textContent = 'Pause'; $('progressWrap').classList.remove('hidden');

  const origin = C.originOf(start);
  const queue = [{ url: start, depth: 0 }];
  const seen = new Set([start]);
  const inlinkCount = {};
  let done = 0;

  async function worker() {
    while (!stopFlag) {
      while (paused && !stopFlag) await new Promise(r => setTimeout(r, 250));
      const item = queue.shift();
      if (!item) {
        if (done >= seen.size || stopFlag) return;
        await new Promise(r => setTimeout(r, 120));
        if (!queue.length && done >= seen.size) return;
        continue;
      }
      if (pages.length >= maxPages) return;
      const page = await fetchPage(item.url, item.depth);
      pages.push(page); done++;
      (page.internalLinks || []).forEach(l => { inlinkCount[l] = (inlinkCount[l] || 0) + 1; });
      if (item.depth < maxDepth && page.status >= 200 && page.status < 300) {
        (page.internalLinks || []).forEach(l => {
          if (!seen.has(l) && C.isHtmlUrl(l) && seen.size < maxPages) {
            seen.add(l); queue.push({ url: l, depth: item.depth + 1 });
          }
        });
      }
      $('prog').value = Math.min(100, Math.round(done / Math.max(1, seen.size) * 100));
      $('progText').textContent = `Crawled ${done} / ${seen.size} queued · ${item.url}`;
      if (done % 5 === 0) render();
    }
  }
  await Promise.all(Array.from({ length: conc }, worker));
  pages.forEach(p => { p.inlinks = inlinkCount[p.url] || 0; });
  await loadSitemapRobots(origin);
  finish();
}

async function loadSitemapRobots(origin) {
  try {
    const r = await fetch(origin + '/robots.txt', { credentials: 'omit' });
    if (r.ok) robotsData = C.parseRobots(await r.text());
  } catch (e) {}
  const candidates = (robotsData && robotsData.sitemaps.length)
    ? robotsData.sitemaps : [origin + '/sitemap.xml'];
  let all = [];
  for (const sm of candidates.slice(0, 5)) {
    try {
      const r = await fetch(sm, { credentials: 'omit' });
      if (!r.ok) continue;
      const parsed = C.parseSitemap(await r.text());
      if (parsed.isIndex) {
        for (const child of parsed.urls.slice(0, 10)) {
          try {
            const cr = await fetch(child, { credentials: 'omit' });
            if (cr.ok) all = all.concat(C.parseSitemap(await cr.text()).urls);
          } catch (e) {}
        }
      } else all = all.concat(parsed.urls);
    } catch (e) {}
  }
  sitemapData = { urls: [...new Set(all.map(u => C.normalizeUrl(u)).filter(Boolean))] };
}

function finish() {
  crawling = false;
  $('startBtn').disabled = false; $('pauseBtn').disabled = true; $('stopBtn').disabled = true;
  $('prog').value = 100;
  $('progText').textContent = `Done — ${pages.length} URLs crawled.`;
  issues = C.detectIssues(pages);
  render();
  try {
    chrome.storage.local.set({ snofyLastCrawl: {
      at: Date.now(), startUrl: $('startUrl').value,
      pages: pages.map(p => ({ ...p, links: undefined, internalLinks: undefined, externalLinks: undefined }))
    }});
  } catch (e) {}
}

function statsHtml() {
  const ok = pages.filter(p => p.status >= 200 && p.status < 300).length;
  const broken = pages.filter(p => p.status >= 400 || p.error).length;
  const redir = pages.filter(p => p.status >= 300 && p.status < 400).length;
  const score = C.seoScore(pages, issues);
  const s = (v, l, cls) => `<div class="stat"><b class="${cls||''}">${v}</b><span>${l}</span></div>`;
  return s(pages.length, 'URLs Crawled') + s(ok, '200 OK', 'ok') + s(broken, 'Broken', 'err') +
    s(redir, 'Redirects', 'warn') + s(issues.length, 'Issues') + s(score + '/100', 'SEO Score');
}

function filtered(list, textFn) {
  const q = $('search').value.trim().toLowerCase();
  return q ? list.filter(x => textFn(x).toLowerCase().includes(q)) : list;
}

function render() {
  issues = C.detectIssues(pages);
  $('stats').innerHTML = pages.length ? statsHtml() : '';
  $('sevFilter').classList.toggle('hidden', view !== 'issues');
  const v = $('view');
  if (!pages.length) { v.innerHTML = '<div class="card muted">Start URL diye crawl shuru korun — sob feature free, kono limit nai.</div>'; return; }

  if (view === 'internal') {
    let rows = filtered([...pages], p => p.url + ' ' + p.title + ' ' + p.h1);
    rows.sort((a, b) => {
      const x = a[sortKey], y = b[sortKey];
      return (typeof x === 'number' ? x - y : String(x || '').localeCompare(String(y || ''))) * sortDir;
    });
    const th = (k, l) => `<th data-sort="${k}">${l}${sortKey === k ? (sortDir > 0 ? ' ▲' : ' ▼') : ''}</th>`;
    v.innerHTML = `<div class="scroll"><table><tr>${th('url','URL')}${th('status','Status')}${th('title','Title')}${th('h1','H1')}${th('indexable','Indexable')}${th('depth','Depth')}${th('inlinks','Inlinks')}${th('responseMs','ms')}${th('wordCount','Words')}</tr>` +
      rows.map(p => `<tr class="row" data-url="${esc(p.url)}"><td>${esc(p.url)}</td>
        <td class="${statusCls(p.status)}">${p.error ? 'ERR' : p.status}</td>
        <td>${esc(p.title) || '<span class="err">— missing —</span>'}</td><td>${esc(p.h1)}</td>
        <td>${p.indexable ? 'Yes' : '<span class="warn">No</span>'}</td><td>${p.depth}</td>
        <td>${p.inlinks || 0}</td><td>${p.responseMs}</td><td>${p.wordCount}</td></tr>`).join('') +
      '</table></div><div class="muted" style="margin-top:7px">' + rows.length + ' URLs · row click = details</div>';
    v.querySelectorAll('th[data-sort]').forEach(t => t.onclick = () => {
      const k = t.dataset.sort;
      if (sortKey === k) sortDir *= -1; else { sortKey = k; sortDir = 1; }
      render();
    });
    v.querySelectorAll('tr.row').forEach(r => r.onclick = () => showDetail(r.dataset.url));
  }
  else if (view === 'issues') {
    const sev = $('sevFilter').value;
    let rows = filtered(issues, i => i.type + ' ' + i.url + ' ' + i.detail);
    if (sev) rows = rows.filter(i => i.severity === sev);
    const counts = ['error','warning','notice'].map(s =>
      `<span class="${s === 'error' ? 'err' : s === 'warning' ? 'warn' : 'notice'}">● ${issues.filter(i => i.severity === s).length} ${s}s</span>`).join(' &nbsp; ');
    v.innerHTML = '<div style="margin-bottom:9px">' + counts + '</div>' +
      (rows.length ? rows.map(i => `<div class="issue ${i.severity}"><b>${esc(i.type)}</b> — ${esc(i.url)}${i.detail ? '<div class="muted">' + esc(i.detail) + '</div>' : ''}</div>`).join('')
        : '<div class="ok">✓ No issues match.</div>');
  }
  else if (view === 'images') {
    const imgs = [];
    pages.forEach(p => (p.images || []).forEach(im => imgs.push({ page: p.url, ...im })));
    const rows = filtered(imgs, i => i.src + ' ' + i.alt + ' ' + i.page);
    v.innerHTML = `<div class="scroll"><table><tr><th>Image</th><th>Alt text</th><th>On page</th></tr>` +
      rows.map(i => `<tr><td>${esc(i.src)}</td><td>${i.alt ? esc(i.alt) : '<span class="warn">— missing alt —</span>'}</td><td>${esc(i.page)}</td></tr>`).join('') +
      '</table></div><div class="muted" style="margin-top:7px">' + rows.length + ' images · ' +
      imgs.filter(i => !i.alt.trim()).length + ' missing alt</div>';
  }
  else if (view === 'links') {
    const byUrl = {}; pages.forEach(p => { byUrl[p.url] = p; });
    const rows = [];
    pages.forEach(p => {
      (p.internalLinks || []).forEach(l => rows.push({ from: p.url, to: l, type: 'internal',
        status: byUrl[l] ? byUrl[l].status : 'not crawled' }));
      (p.externalLinks || []).forEach(l => rows.push({ from: p.url, to: l, type: 'external', status: '—' }));
    });
    const f = filtered(rows, r => r.from + ' ' + r.to + ' ' + r.type);
    v.innerHTML = `<div class="scroll"><table><tr><th>From</th><th>To</th><th>Type</th><th>Status</th></tr>` +
      f.slice(0, 2000).map(r => `<tr><td>${esc(r.from)}</td><td>${esc(r.to)}</td><td>${r.type}</td>
        <td class="${statusCls(r.status)}">${r.status}</td></tr>`).join('') +
      '</table></div><div class="muted" style="margin-top:7px">' + f.length + ' links' +
      (f.length > 2000 ? ' (first 2000 shown, export for all)' : '') + '</div>';
  }
  else if (view === 'sitemap') {
    const crawled = new Set(pages.map(p => p.url));
    const sm = sitemapData ? sitemapData.urls : [];
    const notCrawled = sm.filter(u => !crawled.has(u));
    const notInSitemap = pages.filter(p => p.status === 200 && !sm.includes(p.url)).map(p => p.url);
    v.innerHTML =
      '<div class="card"><b>robots.txt</b>' + (robotsData
        ? '<pre>' + esc(robotsData.rules.map(r => r.agent + ': ' + r.type + ' ' + r.value).join('\n') || 'No rules') +
          (robotsData.sitemaps.length ? '\nSitemaps: ' + esc(robotsData.sitemaps.join(', ')) : '') + '</pre>'
        : '<div class="muted">robots.txt not found / not fetched yet.</div>') + '</div>' +
      '<div class="card" style="margin-top:11px"><b>Sitemap URLs: ' + sm.length + '</b>' +
      '<div class="muted" style="margin:7px 0">In sitemap but not crawled: ' + notCrawled.length +
      ' · Crawled (200) but not in sitemap: ' + notInSitemap.length + '</div>' +
      (notCrawled.length ? '<b>Not crawled</b><pre>' + esc(notCrawled.slice(0, 200).join('\n')) + '</pre>' : '') +
      (notInSitemap.length ? '<b>Not in sitemap</b><pre>' + esc(notInSitemap.slice(0, 200).join('\n')) + '</pre>' : '') +
      '</div>';
  }
}

function showDetail(url) {
  const p = pages.find(x => x.url === url); if (!p) return;
  const d = $('detail'); d.style.display = 'block';
  const kv = (k, val) => `<div style="display:flex;justify-content:space-between;gap:14px;border-top:1px solid var(--line);padding:6px 0;font-size:12px"><span class="muted">${k}</span><b style="text-align:right;word-break:break-all">${esc(val)}</b></div>`;
  d.innerHTML = '<b>' + esc(p.url) + '</b>' +
    kv('Status', p.error ? 'Error: ' + p.error : p.status) +
    kv('Final URL', p.finalUrl || p.url) +
    kv('Title (' + (p.title || '').length + ')', p.title || '—') +
    kv('Meta description (' + (p.metaDescription || '').length + ')', p.metaDescription || '—') +
    kv('H1', p.h1 || '—') + kv('Canonical', p.canonical || '—') +
    kv('Robots / Indexable', (p.robots || '—') + ' / ' + (p.indexable ? 'Yes' : 'No')) +
    kv('Lang / Viewport', (p.lang || '—') + ' / ' + (p.viewport ? 'yes' : 'missing')) +
    kv('Open Graph', p.ogTitle || p.ogImage ? 'present' : 'missing') +
    kv('Schema', (p.schemaTypes || []).join(', ') || 'none') +
    kv('Words / Images (no alt)', p.wordCount + ' / ' + (p.images ? p.images.length : 0) + ' (' + p.imagesMissingAlt + ')') +
    kv('Links int/ext', (p.internalLinks || []).length + ' / ' + (p.externalLinks || []).length) +
    kv('Depth / Inlinks / ms', p.depth + ' / ' + (p.inlinks || 0) + ' / ' + p.responseMs) +
    kv('Content type', p.contentType || '—');
  d.scrollIntoView({ behavior: 'smooth' });
}

function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
$('csvBtn').onclick = () => {
  if (!pages.length) return alert('Age crawl korun.');
  download('screaming-snofy-pages.csv', C.pagesToCsv(pages), 'text/csv');
  download('screaming-snofy-issues.csv', C.issuesToCsv(issues), 'text/csv');
};
$('jsonBtn').onclick = () => {
  if (!pages.length) return alert('Age crawl korun.');
  download('screaming-snofy-report.json', JSON.stringify({
    tool: 'Screaming Snofy', generatedAt: new Date().toISOString(),
    startUrl: $('startUrl').value, score: C.seoScore(pages, issues),
    pages, issues, sitemap: sitemapData, robots: robotsData
  }, null, 2), 'application/json');
};
$('copyBtn').onclick = async () => {
  if (!pages.length) return alert('Age crawl korun.');
  const txt = `🐶 Screaming Snofy SEO Report\nSite: ${$('startUrl').value}\nURLs crawled: ${pages.length}\n` +
    `SEO Score: ${C.seoScore(pages, issues)}/100\nIssues: ${issues.length} ` +
    `(errors ${issues.filter(i => i.severity === 'error').length}, warnings ${issues.filter(i => i.severity === 'warning').length}, notices ${issues.filter(i => i.severity === 'notice').length})\n` +
    `Broken: ${pages.filter(p => p.status >= 400 || p.error).length}`;
  await navigator.clipboard.writeText(txt);
  $('copyBtn').textContent = 'Copied ✓'; setTimeout(() => $('copyBtn').textContent = 'Copy Summary', 1600);
};
$('tabs').addEventListener('click', e => {
  const b = e.target.closest('[data-view]'); if (!b) return;
  view = b.dataset.view;
  document.querySelectorAll('#tabs .tab').forEach(t => t.classList.toggle('active', t === b));
  $('detail').style.display = 'none'; render();
});
$('search').addEventListener('input', render);
$('sevFilter').addEventListener('change', render);
$('startBtn').onclick = crawl;
$('pauseBtn').onclick = () => { paused = !paused; $('pauseBtn').textContent = paused ? 'Resume' : 'Pause'; };
$('stopBtn').onclick = () => { stopFlag = true; paused = false; };

(function init() {
  const q = new URLSearchParams(location.search);
  if (q.get('start')) $('startUrl').value = q.get('start');
  render();
  if (q.get('autocrawl') && q.get('start')) crawl();
})();
