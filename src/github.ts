// GitHub numbers for each app's repository, read once per build: one GraphQL request, plus one
// REST request per repository for contributors, which GraphQL does not offer.
// No token or a failed request means no numbers on the page, never a made-up or zero value.
export interface RepoStats {
  stars: number;
  forks: number;
  openIssues: number | null; // null: the project does not take issues on GitHub
  openPulls: number;
  contributors: number | null; // GitHub accounts with a commit; null: could not be read
  lastUpdate: string | null; // latest commit on the main branch, YYYY-MM-DD
  archived: boolean;
}

export function parseRepo(repo: string): { owner: string; name: string } | null {
  const m = /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(repo);
  return m ? { owner: m[1], name: m[2] } : null;
}

const HEADERS = { 'user-agent': 'opensourcealternative-build' };

// One contributor per page, so the number of the last page is the number of contributors.
async function contributors(owner: string, name: string, token: string, fetchFn: typeof fetch): Promise<number | null> {
  try {
    const res = await fetchFn(`https://api.github.com/repos/${owner}/${name}/contributors?per_page=1`, {
      headers: { ...HEADERS, authorization: `bearer ${token}` },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const last = /[?&]page=(\d+)[^>]*>; rel="last"/.exec(res.headers.get('link') ?? '');
    return last ? Number(last[1]) : ((await res.json()) as unknown[]).length;
  } catch (e) {
    console.warn(`contributors skipped for ${owner}/${name}: ${(e as Error).message}`);
    return null;
  }
}

export async function fetchStats(repos: string[], token: string | undefined, fetchFn: typeof fetch = fetch) {
  const out = new Map<string, RepoStats>();
  const found = repos.flatMap((repo) => {
    const p = parseRepo(repo);
    return p ? [{ repo, ...p }] : [];
  });
  if (!token || found.length === 0) return out;
  const fields = 'stargazerCount forkCount isArchived defaultBranchRef { target { ... on Commit { committedDate } } } hasIssuesEnabled issues(states: OPEN) { totalCount } pullRequests(states: OPEN) { totalCount }';
  const query = `{ ${found.map((r, i) => `r${i}: repository(owner: "${r.owner}", name: "${r.name}") { ${fields} }`).join(' ')} }`;
  try {
    const res = await fetchFn('https://api.github.com/graphql', {
      method: 'POST',
      headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', ...HEADERS },
      body: JSON.stringify({ query }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { data } = (await res.json()) as { data?: Record<string, any> };
    await Promise.all(found.map(async (r, i) => {
      const d = data?.[`r${i}`];
      if (!d) return console.warn(`github stats: nothing returned for ${r.repo}`);
      out.set(r.repo, {
        stars: d.stargazerCount,
        forks: d.forkCount,
        openIssues: d.hasIssuesEnabled ? d.issues.totalCount : null,
        openPulls: d.pullRequests.totalCount,
        contributors: await contributors(r.owner, r.name, token, fetchFn),
        lastUpdate: d.defaultBranchRef?.target?.committedDate?.slice(0, 10) ?? null,
        archived: d.isArchived,
      });
    }));
  } catch (e) {
    console.warn(`github stats skipped: ${(e as Error).message}`);
  }
  return out;
}

export const count = (n: number) => n.toLocaleString('en-US');
export const short = (n: number) => n.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 1 }).toLowerCase();
export const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
