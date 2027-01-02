import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRepo, fetchStats } from '../src/github.ts';

const repo = 'https://github.com/owner/app';
const link = '<https://api.github.com/repositories/1/contributors?per_page=1&page=2>; rel="next", <https://api.github.com/repositories/1/contributors?per_page=1&page=214>; rel="last"';
const people = async () => ({ ok: true, status: 200, headers: new Headers({ link }), json: async () => [{}] });
const reply = (body, ok = true, contributors = people) => async (u) =>
  String(u).includes('/contributors') ? contributors() : { ok, status: ok ? 200 : 403, json: async () => body };
const node = { stargazerCount: 1200, forkCount: 3, isArchived: false, defaultBranchRef: { target: { committedDate: '2027-01-01T10:00:00Z' } }, hasIssuesEnabled: true, issues: { totalCount: 7 }, pullRequests: { totalCount: 2 } };

test('only plain GitHub repository links are looked up', () => {
  assert.deepEqual(parseRepo(`${repo}.git`), { owner: 'owner', name: 'app' });
  assert.equal(parseRepo('https://gitlab.com/owner/app'), null);
  assert.equal(parseRepo('https://github.com/owner/app") { x }'), null);
});

test('open issues exclude pull requests', async () => {
  const stats = await fetchStats([repo], 't', reply({ data: { r0: node } }));
  assert.deepEqual(stats.get(repo), { stars: 1200, forks: 3, openIssues: 7, openPulls: 2, contributors: 214, lastUpdate: '2027-01-01', archived: false });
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

test('contributors: one page means one person, a failure means unknown while the other numbers stay', async () => {
  const body = { data: { r0: node } };
  const one = await fetchStats([repo], 't', reply(body, true, async () => ({ ok: true, headers: new Headers(), json: async () => [{}] })));
  assert.equal(one.get(repo).contributors, 1);
  const failed = await fetchStats([repo], 't', reply(body, true, async () => ({ ok: false, status: 403 })));
  assert.equal(failed.get(repo).contributors, null);
  assert.equal(failed.get(repo).stars, 1200);
});
