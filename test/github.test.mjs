import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRepo, fetchStats } from '../src/github.ts';

const repo = 'https://github.com/owner/app';
const reply = (body, ok = true) => async () => ({ ok, status: ok ? 200 : 403, json: async () => body });
const node = { stargazerCount: 1200, forkCount: 3, isArchived: false, pushedAt: '2027-01-01T10:00:00Z', hasIssuesEnabled: true, issues: { totalCount: 7 }, pullRequests: { totalCount: 2 } };

test('only plain GitHub repository links are looked up', () => {
  assert.deepEqual(parseRepo(`${repo}.git`), { owner: 'owner', name: 'app' });
  assert.equal(parseRepo('https://gitlab.com/owner/app'), null);
  assert.equal(parseRepo('https://github.com/owner/app") { x }'), null);
});

test('open issues exclude pull requests', async () => {
  const stats = await fetchStats([repo], 't', reply({ data: { r0: node } }));
  assert.deepEqual(stats.get(repo), { stars: 1200, forks: 3, openIssues: 7, openPulls: 2, lastPush: '2027-01-01', archived: false });
});

test('disabled issues are reported as unknown, not zero', async () => {
  const stats = await fetchStats([repo], 't', reply({ data: { r0: { ...node, hasIssuesEnabled: false } } }));
  assert.equal(stats.get(repo).openIssues, null);
});

test('no token or a failed request gives no numbers', async () => {
  assert.equal((await fetchStats([repo], undefined, reply({}))).size, 0);
  assert.equal((await fetchStats([repo], 't', reply({}, false))).size, 0);
  assert.equal((await fetchStats([repo], 't', reply({ data: { r0: null } }))).size, 0);
});
