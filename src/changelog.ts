// Pure part of the "recently changed" log: turns `git log --name-status` output into reader-facing
// lines. No Astro or git imports, so it runs under plain `node --test` (see test/changelog.test.mjs).
// Only whether a file was added or edited is used: commit messages and hashes are internal.

export type Change = { key: string; label: string; path: string; what: string };
export type Day = { date: string; lines: Change[] };
type Entry = { label: string; path: string; added: boolean; edited: boolean };

// The git command whose output `summarize` reads. `@@` marks the start of each commit.
export const GIT_LOG_ARGS = ['log', '-n', '200', '--date=short', '--name-status', '--format=@@%ad', '--', 'src/data'];

export function summarize(
  gitLog: string,
  apps: Map<string, string>, // app id -> name
  compares: Map<string, [string, string]>, // comparison id -> [app id a, app id b]
  maxDays = 5,
): Day[] {
  const days = new Map<string, Map<string, Entry>>();
  const note = (date: string, key: string, label: string, path: string, status: string) => {
    if (!days.has(date)) days.set(date, new Map());
    const day = days.get(date)!;
    const e = day.get(key) ?? { label, path, added: false, edited: false };
    if (status.startsWith('A')) e.added = true; else e.edited = true;
    day.set(key, e);
  };
  for (const chunk of gitLog.split('@@').filter((c) => c.trim())) {
    const [date, ...rows] = chunk.trim().split('\n');
    for (const row of rows) {
      const cols = row.split('\t');
      const file = cols.at(-1); // renames ("R100\told\tnew") list the new path last
      const app = file?.match(/apps\/([^/]+)\.yaml$/)?.[1];
      const cmp = file?.match(/compare\/([^/]+)\.yaml$/)?.[1];
      if (app && apps.has(app)) note(date, app, apps.get(app)!, `/apps/${app}/`, cols[0]);
      else if (cmp && compares.has(cmp)) {
        const [a, b] = compares.get(cmp)!;
        note(date, cmp, `${apps.get(a) ?? a} vs ${apps.get(b) ?? b}`, `/compare/${cmp}/`, cols[0]);
      }
    }
  }
  const kind = (path: string) => (path.startsWith('/compare/') ? 'comparison' : 'page');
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
          path: e.path,
          // ponytail: "updated", not "re-checked": an edit is not proof of a re-check. Detect changed
          // `checked:` dates in the diff if readers need that distinction.
          what: e.added && e.edited ? `new ${kind(e.path)}, updated the same day`
            : e.added ? `new ${kind(e.path)}` : 'page updated',
        })),
    }));
}

// No git history (e.g. a download without .git): one line per app from its `updated` date.
export const fallbackLog = (updated: Map<string, { name: string; updated: string }>, maxDays = 5) =>
  summarize(
    [...updated].map(([id, a]) => `@@${a.updated}\nM\tsrc/data/apps/${id}.yaml\n`).join(''),
    new Map([...updated].map(([id, a]) => [id, a.name])),
    new Map(),
    maxDays,
  );
