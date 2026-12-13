/* Screaming Snofy popup. MIT. */
'use strict';
const $ = id => document.getElementById(id);
let tab = null;

async function init() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  tab = tabs[0] || null;
  $('tabUrl').textContent = tab && tab.url ? tab.url : 'No active tab';
}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function kv(k, v, cls) { return `<div class="kv"><span class="muted">${k}</span><b class="${cls||''}">${esc(v)}</b></div>`; }

async function pageAudit() {
  $('audit').innerHTML = '<div class="muted">Auditing page…</div>';
  try {
    if (!tab || !/^https?:/.test(tab.url || '')) throw new Error('Open a website tab first (http/https page).');
    const [res] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({ html: document.documentElement.outerHTML, url: location.href })
    });
    const p = SnofyCore.extractPage(res.result.html, res.result.url);
    p.status = 200; p.depth = 0; p.inlinks = 0;
    const issues = SnofyCore.detectIssues([p]);
    const score = SnofyCore.seoScore([p], issues);
    $('scoreNum').textContent = score;
    $('ring').style.background = `conic-gradient(var(--accent) 0 ${score}%,#1d3a2a ${score}% 100%)`;
    $('cErr').textContent = issues.filter(i => i.severity === 'error').length;
    $('cWarn').textContent = issues.filter(i => i.severity === 'warning').length;
    $('cNotice').textContent = issues.filter(i => i.severity === 'notice').length;
    $('audit').innerHTML =
      kv('Title (' + p.title.length + ' chars)', p.title || '— missing —', p.title ? '' : 'err') +
      kv('Meta desc (' + p.metaDescription.length + ')', p.metaDescription || '— missing —', p.metaDescription ? '' : 'warn') +
      kv('H1', p.h1 || '— missing —', p.h1 ? '' : 'warn') +
      kv('Headings', ['h1','h2','h3','h4','h5','h6'].map(h => h.toUpperCase() + ':' + p.headings[h].length).join('  ')) +
      kv('Canonical', p.canonical || '— missing —') +
      kv('Indexable', p.indexable ? 'Yes' : 'No (noindex)', p.indexable ? 'ok' : 'warn') +
      kv('Lang / Viewport', (p.lang || '—') + ' / ' + (p.viewport ? 'yes' : 'missing')) +
      kv('Open Graph', p.ogTitle || p.ogImage ? 'present' : 'missing') +
      kv('Schema', p.schemaTypes.join(', ') || 'none') +
      kv('Word count', p.wordCount) +
      kv('Images (missing alt)', p.images.length + ' (' + p.imagesMissingAlt + ')', p.imagesMissingAlt ? 'warn' : 'ok') +
      kv('Links int/ext', p.internalLinks.length + ' / ' + p.externalLinks.length) +
      (issues.length ? '<div style="margin-top:9px"><b>Issues</b>' + issues.map(i =>
        `<div class="issue ${i.severity}"><b class="${i.severity === 'error' ? 'err' : i.severity === 'warning' ? 'warn' : 'notice'}">${esc(i.type)}</b>${i.detail ? ' — ' + esc(i.detail) : ''}</div>`).join('') + '</div>'
        : '<div class="ok" style="margin-top:9px">✓ No issues found on this page</div>');
    chrome.storage.local.set({ snofyLastAudit: { at: Date.now(), url: p.url, score } });
  } catch (e) {
    $('audit').innerHTML = '<div class="err">' + esc(e.message || e) + '</div>';
  }
}
$('auditBtn').addEventListener('click', pageAudit);
$('dashBtn').addEventListener('click', () =>
  chrome.runtime.sendMessage({ type: 'open-dashboard', startUrl: tab ? tab.url : '' }));
$('crawlBtn').addEventListener('click', () =>
  chrome.runtime.sendMessage({ type: 'open-dashboard', startUrl: tab ? tab.url : '', autocrawl: true }));
init();
