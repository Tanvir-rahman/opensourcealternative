import type { APIRoute } from 'astro';
import { BRAND, abs } from '../site';
import { changeLog } from '../changes';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// RSS 2.0 feed of the same reader-facing lines as the home page log.
export const GET: APIRoute = async ({ site }) => {
  const days = await changeLog(30);
  const items = days.flatMap((d) => d.lines.map((l) => {
    const link = new URL(l.href, site).href;
    return `    <item>
      <title>${esc(`${l.label}: ${l.what}`)}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="false">${esc(`${d.date}/${l.key}`)}</guid>
      <pubDate>${new Date(`${d.date}T00:00:00Z`).toUTCString()}</pubDate>
    </item>`;
  }));
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(`${BRAND}: recently changed`)}</title>
    <link>${abs('/', site)}</link>
    <description>New app pages and re-checked facts on ${esc(BRAND)}.</description>
    <language>en</language>
    <atom:link href="${abs('/changes.xml', site)}" rel="self" type="application/rss+xml" />${days[0] ? `
    <lastBuildDate>${new Date(`${days[0].date}T00:00:00Z`).toUTCString()}</lastBuildDate>` : ''}
${items.join('\n')}
  </channel>
</rss>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
