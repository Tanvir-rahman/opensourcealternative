// "Recently changed": reads git history of src/data and hands it to the pure summarizer in changelog.ts.
// Shared by the home page log and the RSS feed (changes.xml).
import { execFileSync } from 'node:child_process';
import { getCollection } from 'astro:content';
import { url } from './site';
import { GIT_LOG_ARGS, summarize, fallbackLog, type Change, type Day } from './changelog';

export async function changeLog(maxDays = 5): Promise<{ date: string; lines: (Change & { href: string })[] }[]> {
  const apps = await getCollection('apps');
  const compares = await getCollection('compare');
  let days: Day[] = [];
  try {
    const out = execFileSync('git', GIT_LOG_ARGS, { encoding: 'utf8' });
    days = summarize(
      out,
      new Map(apps.map((a) => [a.id, a.data.name])),
      new Map(compares.map((c) => [c.id, [c.data.a.id, c.data.b.id] as [string, string]])),
      maxDays,
    );
  } catch { /* no git: fall back below */ }
  if (!days.length) days = fallbackLog(new Map(apps.map((a) => [a.id, { name: a.data.name, updated: a.data.updated }])), maxDays);
  return days.map((d) => ({ ...d, lines: d.lines.map((l) => ({ ...l, href: url(l.path) })) }));
}
