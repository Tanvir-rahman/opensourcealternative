import type { APIRoute } from 'astro';
import { abs } from '../site';

// Everyone may crawl, including search and answer-engine crawlers (OAI-SearchBot, Claude-SearchBot,
// PerplexityBot). Blocking AI *training* bots is an owner decision: see the project owner.
export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${abs('/sitemap.xml', site)}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
