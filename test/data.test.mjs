// Rules for src/data beyond the Astro schema (which the build enforces): https only, every fact sourced
// and dated, no dates in the future, unique names, comparisons point at real apps, README table in sync.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { ROOT, loadApps, loadCompares } from '../scripts/data.mjs';
import { appTable, readmeTable } from '../scripts/readme-table.mjs';
import { clusters, CLUSTER_LABEL } from '../src/site.ts';

const NOT_CHECKED = 'not checked';
const FACTS = ['licence', 'requirements', 'running_cost', 'import_path', 'last_release'];
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// "Today" on the calendar furthest ahead (UTC+14), so a date written today anywhere on earth is never
// rejected by a CI runner still on yesterday in UTC.
const today = new Date(Date.now() + 14 * 3600e3).toISOString().slice(0, 10);
const realDate = (d) => !Number.isNaN(Date.parse(d + 'T00:00:00Z')) && new Date(d + 'T00:00:00Z').toISOString().startsWith(d);

const isHttps = (u) => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };
const strings = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);

// Problems shared by app and comparison files: links and dates anywhere in the file.
function common(text, data) {
  const out = [];
  for (const s of strings(data)) for (const u of s.match(/\bhttps?:\/\/\S+/g) ?? []) if (!u.startsWith('https://')) out.push(`link is not https: ${u}`);
  for (const [d] of text.matchAll(/\b\d{4}-\d{2}-\d{2}\b/g)) {
    if (!realDate(d)) out.push(`not a real date: ${d}`);
    else if (d > today) out.push(`date in the future: ${d}`);
  }
  return out;
}

export function appProblems({ text, data: a }) {
  const out = common(text, a);
  if (!clusters.includes(a.cluster)) out.push(`unknown cluster ${a.cluster}`);
  for (const k of ['website', 'repo']) if (!isHttps(a[k])) out.push(`${k} must be an https URL`);
  for (const k of FACTS) {
    const f = a[k];
    if (!f?.value) out.push(`${k}: missing value`);
    else if (f.value !== NOT_CHECKED && !(isHttps(f.source) && f.checked)) out.push(`${k}: needs an https source and a checked date, or value "${NOT_CHECKED}"`);
  }
  if (!Array.isArray(a.reality) || a.reality.length < 3) out.push('reality: needs at least 3 lines');
  for (const [i, l] of (a.reality ?? []).entries()) {
    if (!['+', '-'].includes(l.sign)) out.push(`reality ${i + 1}: sign must be "+" or "-"`);
    if (!isHttps(l.source) || !l.checked) out.push(`reality ${i + 1}: needs an https source and a checked date`);
  }
  return out;
}

const apps = loadApps();
const compares = loadCompares();

test('the rules catch bad data (so a pass means something)', () => {
  const good = readFileSync(new URL('src/data/apps/EXAMPLE.yaml.txt', ROOT), 'utf8');
  assert.deepEqual(appProblems({ text: good, data: parse(good) }), [], 'the contributor template must pass');
  const bad = good
    .replace('https://example.com/pricing', 'http://example.com/pricing')
    .replace('v1.2.3, released 2026-12-10', 'v1.2.3, released 2999-01-01');
  const data = parse(bad);
  delete data.requirements.source;
  const found = appProblems({ text: bad, data }).join('\n');
  assert.match(found, /not https: http:\/\/example.com\/pricing/);
  assert.match(found, /future: 2999-01-01/);
  assert.match(found, /requirements: needs an https source/);
});

for (const app of apps) {
  test(`app ${app.file}`, () => {
    assert.match(app.id, ID, 'file name: lowercase letters, digits and hyphens');
    assert.deepEqual(appProblems(app), []);
  });
}

test('app names are unique', () => {
  const seen = new Map();
  for (const { id, data } of apps) {
    const key = data.name.toLowerCase();
    assert.ok(!seen.has(key), `${id} and ${seen.get(key)} are both named "${data.name}"`);
    seen.set(key, id);
  }
});

for (const c of compares) {
  test(`comparison ${c.file}`, () => {
    const ids = new Set(apps.map((a) => a.id));
    const { a, b } = c.data;
    assert.deepEqual(common(c.text, c.data), []);
    assert.ok(ids.has(a), `a: no app file src/data/apps/${a}.yaml`);
    assert.ok(ids.has(b), `b: no app file src/data/apps/${b}.yaml`);
    assert.notEqual(a, b, 'an app cannot be compared with itself');
    assert.equal(c.id, `${a}-vs-${b}`, 'file name must be <a>-vs-<b>.yaml');
    for (const k of ['verdict', 'pick_a_if', 'pick_b_if', 'updated']) assert.ok(c.data[k], `${k} is required`);
  });
}

test('each pair of apps is compared at most once', () => {
  const pairs = compares.map((c) => [c.data.a, c.data.b].sort().join(' '));
  assert.equal(new Set(pairs).size, pairs.length);
});

test('every category has a label', () => {
  assert.deepEqual(Object.keys(CLUSTER_LABEL).sort(), [...clusters].sort());
});

// A reminder, not a failure: people who add an app in the browser on GitHub cannot run npm.
test('README app table matches src/data (fix: npm run readme)', (t) => {
  assert.ok(readmeTable(), 'README.md lost its apps:start ... apps:end block');
  if (readmeTable() !== appTable(apps)) t.diagnostic('README.md app table is out of date. Maintainer: run npm run readme');
});
