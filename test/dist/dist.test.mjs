// Checks on the built site (dist/). Runs at the end of `npm run build`, after scripts/seo-check.mjs,
// which already covers titles, canonicals, structured data, internal links and the sitemap.
// These tests tie the pages back to src/data: every app and fact made it onto the page it belongs to.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ROOT, loadApps, loadCompares } from '../../scripts/data.mjs';
import { clusters } from '../../src/site.ts';

const dist = (p) => new URL(`dist/${p}`, ROOT);
const page = (p) => {
  assert.ok(existsSync(dist(p)), `dist/${p} was not built`);
  return readFileSync(dist(p), 'utf8');
};
const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const hrefs = (html) => new Set([...html.matchAll(/href="([^"]*)"/g)].map((m) => unescape(m[1])));
const h1 = (html) => unescape(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]+>/g, '').trim() ?? '');
const endsWithPath = (links, path) => [...links].some((h) => h.endsWith(path));

const apps = loadApps();
const compares = loadCompares();

for (const { id, data: a } of apps) {
  test(`app page ${id}: named, and links every source in its data file`, () => {
    const html = page(`apps/${id}/index.html`);
    assert.equal(h1(html), a.name);
    const links = hrefs(html);
    const sources = [a.website, a.repo, ...a.reality.map((l) => l.source),
      ...['licence', 'requirements', 'running_cost', 'import_path', 'last_release'].map((k) => a[k].source)].filter(Boolean);
    for (const s of sources) assert.ok(links.has(s), `no link to ${s}`);
  });
}

for (const { id, data: c } of compares) {
  test(`comparison page ${id}: links both apps`, () => {
    const html = page(`compare/${id}/index.html`);
    const names = Object.fromEntries(apps.map((a) => [a.id, a.data.name]));
    assert.equal(h1(html), `${names[c.a]} vs ${names[c.b]}`);
    for (const app of [c.a, c.b]) assert.ok(endsWithPath(hrefs(html), `/apps/${app}/`), `no link to ${app}`);
  });
}

test('home page links every app and every category page is built', () => {
  const links = hrefs(page('index.html'));
  for (const { id } of apps) assert.ok(endsWithPath(links, `/apps/${id}/`), `home page does not link ${id}`);
  for (const c of clusters) page(`c/${c}/index.html`);
});

test('search index, feed, llms.txt and 404 page are built', () => {
  page('pagefind/pagefind.js');
  page('404.html');
  assert.match(page('changes.xml'), /<item>/);
  const llms = page('llms.txt');
  for (const { id } of apps) assert.ok(llms.includes(`/apps/${id}/`), `llms.txt does not list ${id}`);
});

test('data.json holds every app with its facts', () => {
  const { apps: out } = JSON.parse(page('data.json'));
  assert.deepEqual(out.map((a) => a.id).sort(), apps.map((a) => a.id).sort());
  for (const a of out) assert.ok(a.reality.every((l) => l.source && l.checked), a.id);
});

test('no page points at a local or plain-http address', () => {
  for (const p of ['index.html', ...apps.map((a) => `apps/${a.id}/index.html`), ...compares.map((c) => `compare/${c.id}/index.html`)]) {
    const html = page(p);
    assert.doesNotMatch(html, /localhost|127\.0\.0\.1/, p);
    for (const h of hrefs(html)) assert.ok(!h.startsWith('http:'), `${p}: plain http link ${h}`);
  }
});
