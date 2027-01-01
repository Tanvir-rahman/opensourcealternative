// "Recently changed": one reader-facing line per app (or comparison) per day, from git history of the
// data files. Only whether a file was added or edited is used: commit messages and hashes are internal.
// Shared by the home page log and the RSS feed (changes.xml).
import { execSync } from 'node:child_process';
import { getCollection } from 'astro:content';
import { url } from './site';

export type Change = { key: string; label: string; href: string; what: string };
export type Day = { date: string; lines: Change[] };

export async function changeLog(maxDays = 5): Promise<Day[]> {
  const apps = await getCollection('apps');
  const byId = new Map(apps.map((a) => [a.id, a]));
  const compares = await getCollection('compare');
  const cmpById = new Map(compares.map((c) => [c.id, c]));
  const days = new Map<string, Map<string, { label: string; href: string; added: boolean; edited: boolean }>>();
  const note = (date: string, key: string, label: string, href: string, status: string) => {
    if (!days.has(date)) days.set(date, new Map());
    const day = days.get(date)!;
    const e = day.get(key) ?? { label, href, added: false, edited: false };
    if (status === 'A') e.added = true; else e.edited = true;
    day.set(key, e);
  };
  try {
    const out = execSync('git log -n 200 --date=short --name-status --format="@@%ad" -- src/data', { encoding: 'utf8' });
    for (const chunk of out.split('@@').filter(Boolean)) {
      const [date, ...rows] = chunk.trim().split('\n');
      for (const row of rows) {
        const [status, file] = row.split('\t');
        const app = file?.match(/apps\/([^/]+)\.yaml$/)?.[1];
        const cmp = file?.match(/compare\/([^/]+)\.yaml$/)?.[1];
        if (app && byId.has(app)) note(date, app, byId.get(app)!.data.name, url(`/apps/${app}/`), status);
        else if (cmp && cmpById.has(cmp)) {
          const [a, b] = [cmpById.get(cmp)!.data.a.id, cmpById.get(cmp)!.data.b.id];
          note(date, cmp, `${byId.get(a)?.data.name ?? a} vs ${byId.get(b)?.data.name ?? b}`, url(`/compare/${cmp}/`), status);
        }
      }
    }
  } catch { /* no git: fall back below */ }
  if (!days.size) for (const a of apps) note(a.data.updated, a.id, a.data.name, url(`/apps/${a.id}/`), 'M');
  const kind = (href: string) => (href.includes('/compare/') ? 'comparison' : 'page');
  return [...days]
    .sort(([x], [y]) => y.localeCompare(x))
    .slice(0, maxDays)
    .map(([date, day]) => ({
      date,
      lines: [...day]
        .sort(([, x], [, y]) => Number(y.added) - Number(x.added) || x.label.localeCompare(y.label))
        .map(([key, e]) => ({
          key,
          label: e.label,
          href: e.href,
          // ponytail: "updated", not "re-checked": an edit is not proof of a re-check. Detect changed
          // `checked:` dates in the diff if readers need that distinction.
          what: e.added && e.edited ? `new ${kind(e.href)}, updated the same day`
            : e.added ? `new ${kind(e.href)}` : 'page updated',
        })),
    }));
}
