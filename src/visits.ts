// The visit total when the site was built, so the number is on the page before (or without) the live update.
// A GET only reads the total; the page's own POST is what counts a visit.
let cached: Promise<number | null> | undefined;
export const visitsAtBuild = () =>
  (cached ??= fetch('https://c.opensourcealternative.xyz/', {
    headers: { origin: 'https://opensourcealternative.xyz' },
    signal: AbortSignal.timeout(5_000),
  })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((d: { visits?: unknown }) => (typeof d.visits === 'number' ? d.visits : null))
    .catch((e: Error) => { console.warn(`visit count skipped: ${e.message}`); return null; }));
