import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Every fact carries its own source and checked date, or says "not checked".
const NOT_CHECKED = 'not checked';
const link = z.string().url().regex(/^https?:\/\//, 'links must start with http(s)://');
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'checked must be YYYY-MM-DD');
const fact = z
  .object({
    value: z.string().min(1),
    source: link.optional(),
    checked: date.optional(),
  })
  .refine((f) => f.value === NOT_CHECKED || (f.source && f.checked), {
    message: `a fact needs source + checked, or value "${NOT_CHECKED}"`,
  });

// One line of the self-host reality check diff.
const line = z.object({
  sign: z.enum(['+', '-']), // + free when self-hosted, - paid or missing
  text: z.string().min(1),
  source: link,
  checked: date,
});

const clusters = ['e-signature', 'scheduling', 'support-chat', 'crm', 'forms', 'project-tracking'] as const;

const apps = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/data/apps' }),
  schema: z.object({
    name: z.string(),
    cluster: z.enum(clusters),
    replaces: z.array(z.string()).min(1),
    summary: z.string().min(1),
    edition: z.string().optional(), // name of the self-hostable edition when it differs (e.g. Cal.diy)
    caveat: z.string().optional(), // must restate a sourced reality line; shown in the opening answer
    website: link,
    repo: link,
    licence: fact.and(z.object({ kind: z.enum(['osi', 'open-core', 'source-available', NOT_CHECKED]) })),
    reality: z.array(line).min(3),
    requirements: fact,
    running_cost: fact,
    import_path: fact,
    last_release: fact,
    updated: date,
  }),
});

const compare = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/data/compare' }),
  schema: z.object({
    a: reference('apps'),
    b: reference('apps'),
    verdict: z.string().min(1),
    pick_a_if: z.string().min(1),
    pick_b_if: z.string().min(1),
    updated: date,
  }),
});

export const collections = { apps, compare, };
export { clusters, NOT_CHECKED };
