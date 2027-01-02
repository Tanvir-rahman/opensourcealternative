import { getCollection } from 'astro:content';
import { fetchStats } from './github';

let cached: ReturnType<typeof fetchStats> | undefined;

// One request per build, shared by every page.
export const repoStats = () =>
  (cached ??= getCollection('apps').then((apps) => fetchStats(apps.map((a) => a.data.repo), process.env.GITHUB_TOKEN)));

export const today = new Date().toISOString().slice(0, 10);
