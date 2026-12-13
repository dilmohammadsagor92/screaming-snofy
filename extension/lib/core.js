/* Screaming Snofy core — pure logic, browser + Node (UMD). MIT. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SnofyCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function normalizeUrl(raw, base) {
    try {
      var u = new URL(raw, base);
      if (!/^https?:$/.test(u.protocol)) return null;
      u.hash = '';
      // drop common tracking params
      ['utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid','fbclid'].forEach(function(k){ u.searchParams.delete(k); });
      return u.href;
    } catch (e) { return null; }
  }
  function originOf(url) { try { return new URL(url).origin; } catch (e) { return ''; } }
  function isSameOrigin(a, b) { return originOf(a) !== '' && originOf(a) === originOf(b); }
  function isHtmlUrl(url) {
    try {
      var p = new URL(url).pathname.toLowerCase();
      return !/\.(png|jpe?g|gif|webp|svg|ico|css|js|json|xml|pdf|zip|mp4|mp3|woff2?|ttf|eot)$/.test(p);
    } catch (e) { return false; }
  }
  function stripTags(html) {
    return String(html || '')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
      .replace(/\s+/g, ' ').trim();
  }
  function attr(tag, name) {
    var m = new RegExp(name + '\\s*=\\s*"([^"]*)"', 'i').exec(tag) ||
            new RegExp(name + "\\s*=\\s*'([^']*)'", 'i').exec(tag);
    return m ? m[1] : '';
  }
  function metaContent(html, key, kind) {
    var re = /<meta\b[^>]*>/gi, m;
    while ((m = re.exec(html))) {
      var k = attr(m[0], kind || 'name').toLowerCase();
      if (k === key.toLowerCase()) return attr(m[0], 'content');
    }
    return '';
  }

  /* Extract SEO data from raw HTML. Works in browser + Node. */
  function extractPage(html, pageUrl) {
    html = String(html || '');
    var titleM = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
    var title = titleM ? stripTags(titleM[1]) : '';
    var canonical = '';
    var linkRe = /<link\b[^>]*>/gi, lm;
    while ((lm = linkRe.exec(html))) {
      if (/rel\s*=\s*["']canonical["']/i.test(lm[0])) canonical = attr(lm[0], 'href');
    }
    var htmlTag = (/<html\b[^>]*>/i.exec(html) || [''])[0];
    var headings = { h1: [], h2: [], h3: [], h4: [], h5: [], h6: [] };
    Object.keys(headings).forEach(function (h) {
      var re = new RegExp('<' + h + '\\b[^>]*>([\\s\\S]*?)</' + h + '>', 'gi'), m;
      while ((m = re.exec(html))) headings[h].push(stripTags(m[1]));
    });
    var links = [], seenL = {};
    var aRe = /<a\b[^>]*>/gi, am;
    while ((am = aRe.exec(html))) {
      var href = attr(am[0], 'href');
      if (!href || /^(mailto:|tel:|javascript:|#)/i.test(href)) continue;
      var abs = normalizeUrl(href, pageUrl);
      if (abs && !seenL[abs]) { seenL[abs] = 1; links.push(abs); }
    }
    var images = [], imgRe = /<img\b[^>]*>/gi, im;
    while ((im = imgRe.exec(html))) {
      var src = attr(im[0], 'src') || attr(im[0], 'data-src');
      images.push({ src: src ? (normalizeUrl(src, pageUrl) || src) : '', alt: attr(im[0], 'alt') });
    }
    var schemaTypes = [], ldRe = /<script[^>]+type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi, sm;
    while ((sm = ldRe.exec(html))) {
      try {
        var data = JSON.parse(sm[1].trim());
        (Array.isArray(data) ? data : [data]).forEach(function (d) {
          if (d && d['@type']) schemaTypes.push(String(d['@type']));
          if (d && Array.isArray(d['@graph'])) d['@graph'].forEach(function (g) { if (g['@type']) schemaTypes.push(String(g['@type'])); });
        });
      } catch (e) { schemaTypes.push('(invalid JSON-LD)'); }
    }
    var bodyM = /<body[^>]*>([\s\S]*?)<\/body>/i.exec(html);
    var text = stripTags(bodyM ? bodyM[1] : html);
    var robots = metaContent(html, 'robots');
    return {
      url: pageUrl,
      title: title,
      metaDescription: metaContent(html, 'description'),
      canonical: canonical ? (normalizeUrl(canonical, pageUrl) || canonical) : '',
      robots: robots,
      indexable: !/noindex/i.test(robots),
      lang: attr(htmlTag, 'lang'),
      viewport: !!metaContent(html, 'viewport'),
      ogTitle: metaContent(html, 'og:title', 'property'),
      ogDescription: metaContent(html, 'og:description', 'property'),
      ogImage: metaContent(html, 'og:image', 'property'),
      twitterCard: metaContent(html, 'twitter:card'),
      headings: headings,
      h1: headings.h1[0] || '',
      links: links,
      internalLinks: links.filter(function (l) { return isSameOrigin(l, pageUrl); }),
      externalLinks: links.filter(function (l) { return !isSameOrigin(l, pageUrl); }),
      images: images,
      imagesMissingAlt: images.filter(function (i) { return !i.alt.trim(); }).length,
      schemaTypes: schemaTypes,
      wordCount: text ? text.split(/\s+/).length : 0
    };
  }

  function detectIssues(pages) {
    var issues = [];
    function add(sev, type, url, detail) { issues.push({ severity: sev, type: type, url: url, detail: detail || '' }); }
    var titleMap = {}, metaMap = {};
    pages.forEach(function (p) {
      if (p.title) (titleMap[p.title] = titleMap[p.title] || []).push(p.url);
      if (p.metaDescription) (metaMap[p.metaDescription] = metaMap[p.metaDescription] || []).push(p.url);
    });
    pages.forEach(function (p) {
      if (p.status >= 400) add('error', 'Broken page (' + p.status + ')', p.url, 'HTTP ' + p.status);
      if (p.error) add('error', 'Fetch failed', p.url, p.error);
      if (p.redirectChain && p.redirectChain.length > 1)
        add('warning', 'Redirect chain', p.url, p.redirectChain.length + ' hops: ' + p.redirectChain.join(' → '));
      else if (p.status >= 300 && p.status < 400)
        add('notice', 'Redirect (' + p.status + ')', p.url, p.finalUrl || '');
      if (p.status >= 200 && p.status < 300) {
        if (!p.title) add('error', 'Missing title', p.url);
        else {
          if (p.title.length > 60) add('notice', 'Title too long', p.url, p.title.length + ' chars');
          if (p.title.length < 10) add('notice', 'Title too short', p.url, p.title.length + ' chars');
          if (titleMap[p.title] && titleMap[p.title].length > 1) add('warning', 'Duplicate title', p.url, titleMap[p.title].length + ' pages share this title');
        }
        if (!p.metaDescription) add('warning', 'Missing meta description', p.url);
        else {
          if (p.metaDescription.length > 160) add('notice', 'Meta description too long', p.url, p.metaDescription.length + ' chars');
          if (metaMap[p.metaDescription] && metaMap[p.metaDescription].length > 1) add('warning', 'Duplicate meta description', p.url);
        }
        if (!p.h1) add('warning', 'Missing H1', p.url);
        if (p.headings && p.headings.h1.length > 1) add('notice', 'Multiple H1', p.url, p.headings.h1.length + ' H1 tags');
        if (p.imagesMissingAlt > 0) add('warning', 'Images missing alt text', p.url, p.imagesMissingAlt + ' of ' + (p.images ? p.images.length : 0) + ' images');
        if (!p.canonical) add('notice', 'Missing canonical', p.url);
        if (!p.ogTitle && !p.ogImage) add('notice', 'Missing Open Graph tags', p.url);
        if (!p.schemaTypes || !p.schemaTypes.length) add('notice', 'No schema (JSON-LD)', p.url);
        if (!p.indexable) add('warning', 'Noindex page', p.url, p.robots || '');
        if (p.wordCount > 0 && p.wordCount < 200) add('notice', 'Thin content', p.url, p.wordCount + ' words');
        if (!p.lang) add('notice', 'Missing html lang', p.url);
        if (!p.viewport) add('warning', 'Missing viewport meta', p.url);
      }
    });
    return issues;
  }

  function seoScore(pages, issues) {
    if (!pages.length) return 0;
    var errors = issues.filter(function (i) { return i.severity === 'error'; }).length;
    var warnings = issues.filter(function (i) { return i.severity === 'warning'; }).length;
    var notices = issues.filter(function (i) { return i.severity === 'notice'; }).length;
    var penalty = (errors * 5 + warnings * 2 + notices * 0.5) / Math.max(1, pages.length);
    return Math.max(0, Math.min(100, Math.round(100 - penalty * 10)));
  }

  function parseSitemap(xml) {
    var urls = [], re = /<loc>\s*([^<\s]+)\s*<\/loc>/gi, m;
    while ((m = re.exec(String(xml || '')))) urls.push(m[1].trim());
    return { urls: urls, isIndex: /<sitemapindex/i.test(xml || '') };
  }
  function parseRobots(txt) {
    var rules = [], sitemaps = [], agent = '*';
    String(txt || '').split(/\r?\n/).forEach(function (line) {
      line = line.replace(/#.*$/, '').trim();
      if (!line) return;
      var idx = line.indexOf(':'); if (idx < 0) return;
      var k = line.slice(0, idx).trim().toLowerCase(), v = line.slice(idx + 1).trim();
      if (k === 'user-agent') agent = v;
      else if (k === 'sitemap') sitemaps.push(v);
      else if (k === 'disallow' || k === 'allow' || k === 'crawl-delay')
        rules.push({ agent: agent, type: k, value: v });
    });
    return { rules: rules, sitemaps: sitemaps };
  }

  function csvEscape(v) {
    v = v == null ? '' : String(v);
    return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  function pagesToCsv(pages) {
    var cols = ['url','status','title','titleLength','metaDescription','metaLength','h1','canonical','indexable','depth','inlinks','responseMs','contentType','wordCount','images','imagesMissingAlt','schema','finalUrl'];
    var lines = [cols.join(',')];
    pages.forEach(function (p) {
      var row = {
        url: p.url, status: p.status, title: p.title, titleLength: (p.title || '').length,
        metaDescription: p.metaDescription, metaLength: (p.metaDescription || '').length,
        h1: p.h1, canonical: p.canonical, indexable: p.indexable ? 'Yes' : 'No',
        depth: p.depth, inlinks: p.inlinks || 0, responseMs: p.responseMs,
        contentType: p.contentType, wordCount: p.wordCount,
        images: p.images ? p.images.length : 0, imagesMissingAlt: p.imagesMissingAlt,
        schema: (p.schemaTypes || []).join('|'), finalUrl: p.finalUrl || ''
      };
      lines.push(cols.map(function (c) { return csvEscape(row[c]); }).join(','));
    });
    return lines.join('\n');
  }
  function issuesToCsv(issues) {
    return ['severity,type,url,detail'].concat(issues.map(function (i) {
      return [i.severity, i.type, i.url, i.detail].map(csvEscape).join(',');
    })).join('\n');
  }

  return {
    normalizeUrl: normalizeUrl, originOf: originOf, isSameOrigin: isSameOrigin,
    isHtmlUrl: isHtmlUrl, stripTags: stripTags, extractPage: extractPage,
    detectIssues: detectIssues, seoScore: seoScore, parseSitemap: parseSitemap,
    parseRobots: parseRobots, pagesToCsv: pagesToCsv, issuesToCsv: issuesToCsv,
    csvEscape: csvEscape
  };
});
