// The suggestion form must always write a file that passes the data rules, whatever people type.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'yaml';
import { slug, toYaml, newFileUrl } from '../src/suggest.ts';
import { appProblems } from './data.test.mjs';

const line = { sign: '+', text: 'Free: "unlimited" users # really', source: 'https://example.com/docs' };
const typed = {
  name: ' Éxample: Sign! ', cluster: 'crm', replaces: 'HubSpot, Sales: force, ', summary: 'A "quoted" \\ line\nwith: colons',
  website: 'https://example.com', repo: 'https://github.com/example/example',
  licence: { value: 'MIT', kind: 'osi', source: 'https://example.com/licence' },
  lines: [line, line, { ...line, sign: '-' }],
};

test('a suggestion becomes a valid app file, special characters included', () => {
  const text = toYaml(typed, '2027-01-02');
  const data = parse(text);
  assert.deepEqual(appProblems({ text, data }), []);
  assert.equal(data.name, 'Éxample: Sign!');
  assert.deepEqual(data.replaces, ['HubSpot', 'Sales: force']);
  assert.equal(data.summary, 'A "quoted" \\ line with: colons');
  assert.deepEqual(data.reality.map((l) => l.sign), ['+', '+', '-']);
});

test('the GitHub link names the file and carries its text', () => {
  const u = new URL(newFileUrl('https://github.com/o/r', slug(typed.name), 'a: "b & c"\n'));
  assert.equal(u.pathname, '/o/r/new/main/src/data/apps');
  assert.equal(u.searchParams.get('filename'), 'example-sign.yaml');
  assert.equal(u.searchParams.get('value'), 'a: "b & c"\n');
});
