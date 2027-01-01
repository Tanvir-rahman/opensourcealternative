// Reads the YAML data files the same way the site does (one file per app / comparison, id = file name).
// Used by the README generator and the tests; the site itself loads them through Astro content collections.
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';

export const ROOT = new URL('../', import.meta.url);
const load = (dir) =>
  readdirSync(new URL(dir, ROOT))
    .filter((f) => f.endsWith('.yaml'))
    .sort()
    .map((f) => {
      const text = readFileSync(new URL(dir + f, ROOT), 'utf8');
      return { id: f.slice(0, -'.yaml'.length), file: dir + f, text, data: parse(text) };
    });

export const loadApps = () => load('src/data/apps/');
export const loadCompares = () => load('src/data/compare/');
