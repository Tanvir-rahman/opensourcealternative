import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { BRAND, abs } from '../site';

// The whole dataset in one file, so people and answer engines can reuse and cite it. CC BY 4.0.
export const GET: APIRoute = async ({ site }) => {
  const apps = (await getCollection('apps')).sort((a, b) => a.id.localeCompare(b.id));
  const body = {
    name: `${BRAND} self-hosting facts`,
    licence: 'https://creativecommons.org/licenses/by/4.0/',
    attribution: `${BRAND}, ${abs('/', site)}`,
    legend: { '+': 'free when self-hosted', '-': 'paid or missing when self-hosted' },
    apps: apps.map((a) => ({ id: a.id, page: abs(`/apps/${a.id}/`, site), ...a.data })),
  };
  return new Response(JSON.stringify(body, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
