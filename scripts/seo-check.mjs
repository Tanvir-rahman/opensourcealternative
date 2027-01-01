// SEO check over the built site (dist/). Runs at the end of `npm run build`; exits 1 on any error.
// Checks: one title / description / canonical / h1 per page, unique titles and descriptions,
// canonical matches the page, JSON-LD parses (and has no ratings/reviews: we never invent them),
// every internal link and asset resolves, sitemap lists exactly the indexable pages, robots, RSS, OG image.
// Regex parsing is deliberate: we only read our own generated HTML.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const SITE = (process.env.SITE_URL || 'https://opensourcealternative.xyz').replace(/\/$/, '');
const BASE = ('/' + (process.env.BASE_PATH || '/').replace(/^\/|\/$/g, '') + '/').replace('//', '/');
const errors = [];
const warns = [];
const err = (f, m) => errors.push(`${f}: ${m}`);

const walk = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? (n === 'pagefind' ? [] : walk(p)) : [p];
});
const pages = walk(DIST).filter((p) => p.endsWith('.html'));
const all = (re, s) => [...s.matchAll(re)].map((m) => m[1]);
const pagePath = (file) => BASE + relative(DIST, file).replace(/index\.html$/, '').replace(/\\/g, '/');

// A site path ("/base/apps/x/#y") or an absolute URL on our own host -> does a built file serve it?
const resolves = (href) => {
  if (href.startsWith(SITE + '/')) href = href.slice(SITE.length);
  const p = decodeURI(href.split(/[?#]/)[0]);
  if (!p.startsWith(BASE)) return false;
  const rel = p.slice(BASE.length);
  return [rel, join(rel, 'index.html')].some((r) => existsSync(join(DIST, r)) && statSync(join(DIST, r)).isFile());
};

const seenTitle = new Map();
const seenDesc = new Map();
const indexable = new Set();

for (const file of pages) {
  const f = relative(DIST, file);
  const html = readFileSync(file, 'utf8');
  const noindex = /<meta name="robots" content="[^"]*noindex/.test(html);
  const titles = all(/<title>([^<]*)<\/title>/g, html);
  const descs = all(/<meta name="description" content="([^"]*)"/g, html);
  const canons = all(/<link rel="canonical" href="([^"]*)"/g, html);
  const h1s = html.match(/<h1[\s>]/g) || [];
  const h1Text = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1]?.replace(/<[^>]+>/g, '').trim() ?? '';
  const visible = (html.match(/<main[\s\S]*<\/main>/) || [''])[0].replace(/<[^>]+>/g, ' ');
  if (titles.length !== 1 || !titles[0].trim()) err(f, `needs exactly one non-empty <title> (found ${titles.length})`);
  if (descs.length !== 1 || !descs[0].trim()) err(f, `needs exactly one meta description (found ${descs.length})`);
  if (h1s.length !== 1) err(f, `needs exactly one <h1> (found ${h1s.length})`);
  // Indexable: exactly one canonical. Noindex: none (a canonical would send mixed signals).
  if (canons.length !== (noindex ? 0 : 1)) err(f, `needs ${noindex ? 'no' : 'exactly one'} canonical (found ${canons.length})`);

  if (!noindex && f !== '404.html') {
    const want = SITE + pagePath(file);
    if (canons[0] !== want) err(f, `canonical ${canons[0]} should be ${want}`);
    indexable.add(want);
    const t = titles[0] ?? '';
    const d = descs[0] ?? '';
    if (seenTitle.has(t)) err(f, `duplicate title (also ${seenTitle.get(t)})`); else seenTitle.set(t, f);
    if (seenDesc.has(d)) err(f, `duplicate description (also ${seenDesc.get(d)})`); else seenDesc.set(d, f);
    if (t.length > 70) warns.push(`${f}: title ${t.length} chars, may be cut in results`);
    if (d.length < 70 || d.length > 170) warns.push(`${f}: description ${d.length} chars (aim 70-170)`);
    if (!/<meta property="og:image" content="[^"]+"/.test(html)) err(f, 'missing og:image');
    const ogUrl = (html.match(/<meta property="og:url" content="([^"]*)"/) || [])[1];
    if (ogUrl !== canons[0]) err(f, `og:url ${ogUrl} should equal the canonical`);
    if (!/type="application\/ld\+json"/.test(html)) err(f, 'indexable page has no JSON-LD');
  }

  for (const raw of all(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, html)) {
    let j;
    try { j = JSON.parse(raw); } catch (e) { err(f, `JSON-LD does not parse: ${e.message}`); continue; }
    if (j['@context'] !== 'https://schema.org') err(f, 'JSON-LD missing @context https://schema.org');
    if (/"(aggregateRating|reviews?|reviewCount|rating\w*|offers|price\w*)"/.test(raw)) err(f, 'JSON-LD has ratings, reviews or prices: we have none, never invent them');
    for (const node of j['@graph'] ?? [j]) {
      // Structured data must match what the reader sees.
      if (node.dateModified && !visible.includes(node.dateModified)) err(f, `JSON-LD dateModified ${node.dateModified} not shown on the page`);
      if (node['@type'] === 'Article' && h1Text && node.headline && !node.headline.includes(h1Text)) err(f, `Article headline "${node.headline}" does not contain the h1 "${h1Text}"`);
      if (node['@type'] === 'WebPage' && node.about?.name && !h1Text.includes(node.about.name) && !visible.includes(node.about.name)) err(f, `about.name ${node.about.name} not on the page`);
      if (node['@type'] === 'BreadcrumbList') {
        const items = node.itemListElement ?? [];
        if (items.length < 2) err(f, 'BreadcrumbList needs 2+ items');
        items.forEach((it, i) => { if (it.position !== i + 1 || !it.name || !it.item) err(f, `BreadcrumbList item ${i + 1} incomplete`); });
        if (items.length && items.at(-1).item !== canons[0]) err(f, 'last breadcrumb should be this page (its canonical)');
      }
    }
  }

  for (const href of all(/\s(?:href|src)=["']([^"']+)["']/g, html)) {
    if (/^(mailto:|data:|#)/.test(href) || href.startsWith('//')) continue;
    if (/^https?:/.test(href) && !href.startsWith(SITE + '/')) continue; // other sites: not checked here
    if (!resolves(href)) err(f, `broken internal link ${href}`);
  }
}

// Sitemap = indexable pages, nothing more, nothing less.
const sm = existsSync(join(DIST, 'sitemap.xml')) ? readFileSync(join(DIST, 'sitemap.xml'), 'utf8') : '';
if (!sm) err('sitemap.xml', 'missing');
const locs = new Set(all(/<loc>([^<]+)<\/loc>/g, sm));
for (const u of indexable) if (!locs.has(u)) err('sitemap.xml', `missing indexable page ${u}`);
for (const u of locs) if (!indexable.has(u)) err('sitemap.xml', `lists ${u}, which is not an indexable page`);
for (const m of all(/<lastmod>([^<]+)<\/lastmod>/g, sm)) if (!/^\d{4}-\d{2}-\d{2}$/.test(m)) err('sitemap.xml', `bad lastmod ${m}`);

const robots = existsSync(join(DIST, 'robots.txt')) ? readFileSync(join(DIST, 'robots.txt'), 'utf8') : '';
if (!robots.includes(`Sitemap: ${SITE}${BASE}sitemap.xml`)) err('robots.txt', 'missing or wrong Sitemap line');
// Blocking AI *training* bots is allowed (owner's choice); blocking everyone or a search/answer bot is not.
const SEARCH_BOTS = ['*', 'googlebot', 'bingbot', 'oai-searchbot', 'claude-searchbot', 'perplexitybot', 'applebot', 'duckduckbot'];
for (const group of robots.split(/\n\s*\n/)) {
  const agents = all(/^user-agent:\s*(\S+)/gim, group).map((a) => a.toLowerCase());
  if (agents.some((a) => SEARCH_BOTS.includes(a)) && /^disallow:\s*\/\s*$/im.test(group)) err('robots.txt', `blocks a search crawler: ${agents.join(', ')}`);
}

const rss = existsSync(join(DIST, 'changes.xml')) ? readFileSync(join(DIST, 'changes.xml'), 'utf8') : '';
if (!/<channel>[\s\S]*<title>[^<]+<\/title>[\s\S]*<link>[^<]+<\/link>[\s\S]*<description>[^<]+<\/description>/.test(rss)) err('changes.xml', 'RSS channel needs title, link, description');
if (!existsSync(join(DIST, 'og.png'))) err('og.png', 'missing share image');
for (const [file, text] of [['changes.xml', rss], ['llms.txt', existsSync(join(DIST, 'llms.txt')) ? readFileSync(join(DIST, 'llms.txt'), 'utf8') : '']]) {
  for (const u of text.match(/https?:\/\/[^\s<>)"']+/g) ?? []) if (u.startsWith(SITE + '/') && !resolves(u)) err(file, `broken link ${u}`);
}

for (const w of warns) console.log(`seo-check warn  ${w}`);
for (const e of errors) console.log(`seo-check ERROR ${e}`);
console.log(`seo-check: ${pages.length} pages, ${indexable.size} indexable, ${errors.length} errors, ${warns.length} warnings`);
process.exit(errors.length ? 1 : 0);
