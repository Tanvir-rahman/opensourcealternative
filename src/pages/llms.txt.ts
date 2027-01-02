import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { BRAND, CLUSTER_LABEL, HUB_MIN, TAGLINE, abs, clusters } from '../site';

// llms.txt (llmstxt.org). Optional and unproven: Google says it ignores it. Cheap, so generated from data.
export const GET: APIRoute = async ({ site }) => {
  const apps = (await getCollection('apps')).sort((a, b) => a.data.name.localeCompare(b.data.name));
  const compares = await getCollection('compare');
  const name = (id: string) => apps.find((a) => a.id === id)?.data.name ?? id;
  const body = `# ${BRAND}

> ${TAGLINE} Each app page lists what is free and what is paid or missing when you host it yourself. Every fact links its source and the date it was read; unconfirmed facts say "not checked".

## Apps
${apps.map((a) => `- [${a.data.name}](${abs(`/apps/${a.id}/`, site)}): ${a.data.cluster}, replaces ${a.data.replaces.join(', ')}. Checked ${a.data.updated}.`).join('\n')}

## Categories
${clusters.filter((c) => apps.filter((a) => a.data.cluster === c).length >= HUB_MIN).map((c) => `- [${CLUSTER_LABEL[c]}](${abs(`/c/${c}/`, site)}): alternatives to ${[...new Set(apps.filter((a) => a.data.cluster === c).flatMap((a) => a.data.replaces))].join(', ')}`).join('\n')}

## Comparisons
${compares.map((c) => `- [${name(c.data.a.id)} vs ${name(c.data.b.id)}](${abs(`/compare/${c.id}/`, site)})`).join('\n')}

## About
- [How facts are checked](${abs('/method/', site)})
- [All facts as JSON, CC BY 4.0](${abs('/data.json', site)})
- [About](${abs('/about/', site)})
- [Corrections](${abs('/corrections/', site)})
- [Contribute](${abs('/contribute/', site)})
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
