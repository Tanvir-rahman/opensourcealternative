import { test } from 'node:test';
import assert from 'node:assert/strict';
import { url, abs } from '../src/site.ts';
import { summarize, fallbackLog, GIT_LOG_ARGS } from '../src/changelog.ts';

test('url joins the base path and a page path with exactly one slash', () => {
  assert.equal(url('/apps/x/', '/'), '/apps/x/');
  assert.equal(url('apps/x/', '/'), '/apps/x/');
  assert.equal(url('/apps/x/', '/repo/'), '/repo/apps/x/');
  assert.equal(url('/apps/x/', '/repo'), '/repo/apps/x/');
  assert.equal(url('/', '/repo/'), '/repo/');
});

test('abs builds absolute URLs on the site, under the base path', () => {
  const site = new URL('https://example.org');
  assert.equal(abs('/apps/x/', site, '/'), 'https://example.org/apps/x/');
  assert.equal(abs('/sitemap.xml', site, '/repo/'), 'https://example.org/repo/sitemap.xml');
});

const apps = new Map([['plane', 'Plane'], ['openproject', 'OpenProject']]);
const compares = new Map([['openproject-vs-plane', ['openproject', 'plane']]]);
const log = [
  '@@2027-01-03',
  '',
  'M\tsrc/data/apps/plane.yaml',
  'A\tsrc/data/compare/openproject-vs-plane.yaml',
  'M\tsrc/data/apps/removed-app.yaml',
  '',
  '@@2027-01-02',
  '',
  'A\tsrc/data/apps/openproject.yaml',
  'R100\tsrc/data/apps/old-name.yaml\tsrc/data/apps/plane.yaml',
  '@@2027-01-01',
  'A\tsrc/data/apps/plane.yaml',
  'M\tsrc/data/apps/plane.yaml',
  '',
].join('\n');

test('summarize: newest day first, new before updated, unknown files skipped, renames use the new path', () => {
  const days = summarize(log, apps, compares);
  assert.deepEqual(days.map((d) => d.date), ['2027-01-03', '2027-01-02', '2027-01-01']);
  assert.deepEqual(days[0].lines, [
    { key: 'openproject-vs-plane', label: 'OpenProject vs Plane', path: '/compare/openproject-vs-plane/', what: 'new comparison' },
    { key: 'plane', label: 'Plane', path: '/apps/plane/', what: 'page updated' },
  ]);
  assert.deepEqual(days[1].lines.map((l) => [l.key, l.what]), [['openproject', 'new page'], ['plane', 'page updated']]);
  assert.equal(days[2].lines[0].what, 'new page, updated the same day');
});

test('summarize keeps only the newest maxDays days and handles empty output', () => {
  assert.equal(summarize(log, apps, compares, 1).length, 1);
  assert.deepEqual(summarize('', apps, compares), []);
});

test('fallbackLog lists apps by their updated date when there is no git history', () => {
  const days = fallbackLog(new Map([['plane', { name: 'Plane', updated: '2027-01-01' }]]));
  assert.deepEqual(days, [{ date: '2027-01-01', lines: [{ key: 'plane', label: 'Plane', path: '/apps/plane/', what: 'page updated' }] }]);
});

test('the git command marks commits the way summarize expects', () => {
  assert.ok(GIT_LOG_ARGS.includes('--format=@@%ad') && GIT_LOG_ARGS.includes('--name-status'));
});
