import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { abs, HUB_MIN } from '../site';
import { clusters } from '../content.config';

// Indexable pages only (noindex pages stay out). lastmod only where we know it truly: the data's
// "updated" date. Google ignores priority/changefreq, so they are left out.
export const GET: APIRoute = async ({ site }) => {
  const apps = await getCollection('apps');
  const compares = await getCollection('compare');
  const newest = [...apps, ...compares].reduce((m, x) => (x.data.updated > m ? x.data.updated : m), '');
  const rows: [string, string?][] = [
    ['/', newest],
    ...apps.map((a): [string, string] => [`/apps/${a.id}/`, a.data.updated]),
    ...compares.map((c): [string, string] => [`/compare/${c.id}/`, c.data.updated]),
    ...clusters
      .map((c) => ({ c, dates: apps.filter((a) => a.data.cluster === c).map((a) => a.data.updated).sort() }))
      .filter(({ dates }) => dates.length >= HUB_MIN)
      .map(({ c, dates }): [string, string] => [`/c/${c}/`, dates.at(-1)!]),
    ['/method/'], ['/about/'], ['/corrections/'], ['/contribute/'],
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rows.map(([p, m]) => `  <url><loc>${abs(p, site)}</loc>${m ? `<lastmod>${m}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
