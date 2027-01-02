// Brand follows the domain name. Change it here only.
export const BRAND = 'OpenSourceAlternative';
export const TAGLINE = 'What you really get when you self-host the open source alternative.';
export const REPO_URL = 'https://github.com/Tanvir-rahman/opensourcealternative';
export const REPO_ISSUES = `${REPO_URL}/issues`;
export const CONTACT_EMAIL = ''; // optional; GitHub is the contact route
// The site URL lives in astro.config.mjs (SITE_URL env, default domain there). Nothing else hard-codes it.

// A category ("hub") page is indexed only once it has this many checked apps: below two there is nothing to compare.
export const HUB_MIN = 2;

// Categories. Adding one: add it here and to CLUSTER_LABEL (a test checks both agree).
export const clusters = ['e-signature', 'scheduling', 'support-chat', 'crm', 'forms', 'project-tracking'] as const;

export const CLUSTER_LABEL: Record<string, string> = {
  'e-signature': 'E-signature',
  scheduling: 'Scheduling',
  'support-chat': 'Support chat',
  crm: 'CRM',
  forms: 'Forms',
  'project-tracking': 'Project tracking',
};

// Reader-facing names for licence.kind in the data files. Explained on the method page.
export const LICENCE_LABEL: Record<string, string> = {
  osi: 'Open source', 'open-core': 'Open core', 'source-available': 'Source available', 'not checked': 'Not checked',
};

// Site path under the configured base. `base` defaults to Astro's BASE_URL; tests pass it explicitly.
export const url = (p: string, base: string = import.meta.env.BASE_URL) => `${base.replace(/\/$/, '')}/${p.replace(/^\//, '')}`;

// Absolute URL for feeds, sitemap and structured data. `site` is Astro.site / context.site.
export const abs = (p: string, site: URL | undefined, base: string = import.meta.env.BASE_URL) => new URL(url(p, base), site).href;
