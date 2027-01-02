// GitHub numbers for each app's repository, read once per build with one GraphQL request.
// No token or a failed request means no numbers on the page, never a made-up or zero value.
export interface RepoStats {
  stars: number;
  forks: number;
  openIssues: number | null; // null: the project does not take issues on GitHub
  openPulls: number;
  lastPush: string | null; // YYYY-MM-DD
  archived: boolean;
}

export function parseRepo(repo: string): { owner: string; name: string } | null {
  const m = /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(repo);
  return m ? { owner: m[1], name: m[2] } : null;
}

export async function fetchStats(repos: string[], token: string | undefined, fetchFn: typeof fetch = fetch) {
  const out = new Map<string, RepoStats>();
  const found = repos.flatMap((repo) => {
    const p = parseRepo(repo);
    return p ? [{ repo, ...p }] : [];
  });
  if (!token || found.length === 0) return out;
  const fields = 'stargazerCount forkCount isArchived pushedAt hasIssuesEnabled issues(states: OPEN) { totalCount } pullRequests(states: OPEN) { totalCount }';
  const query = `{ ${found.map((r, i) => `r${i}: repository(owner: "${r.owner}", name: "${r.name}") { ${fields} }`).join(' ')} }`;
  try {
    const res = await fetchFn('https://api.github.com/graphql', {
      method: 'POST',
      headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'opensourcealternative-build' },
      body: JSON.stringify({ query }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { data } = (await res.json()) as { data?: Record<string, any> };
    found.forEach((r, i) => {
      const d = data?.[`r${i}`];
      if (!d) return console.warn(`github stats: nothing returned for ${r.repo}`);
      out.set(r.repo, {
        stars: d.stargazerCount,
        forks: d.forkCount,
        openIssues: d.hasIssuesEnabled ? d.issues.totalCount : null,
        openPulls: d.pullRequests.totalCount,
        lastPush: d.pushedAt?.slice(0, 10) ?? null,
        archived: d.isArchived,
      });
    });
  } catch (e) {
    console.warn(`github stats skipped: ${(e as Error).message}`);
  }
  return out;
}

export const count = (n: number) => n.toLocaleString('en-US');
