// Brand follows the domain name. Change it here only.
export const BRAND = 'OpenSourceAlternative';
export const TAGLINE = 'What you really get when you self-host the open source alternative.';
export const REPO_URL = 'https://github.com/Tanvir-rahman/opensourcealternative';
export const REPO_ISSUES = `${REPO_URL}/issues`;
export const CONTACT_EMAIL = ''; // optional; GitHub is the contact route
// The site URL lives in astro.config.mjs (SITE_URL env, default domain there). Nothing else hard-codes it.

// A category ("hub") page is indexed only once it has this many checked apps.
export const HUB_MIN = 3;

export const CLUSTER_LABEL: Record<string, string> = {
  'e-signature': 'e-signature',
  scheduling: 'scheduling',
  'support-chat': 'support-chat',
  crm: 'crm',
  forms: 'forms',
  'project-tracking': 'project-tracking',
};

export const url = (p: string) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${p.replace(/^\//, '')}`;

// Absolute URL for feeds, sitemap and structured data. `site` is Astro.site / context.site.
export const abs = (p: string, site: URL | undefined) => new URL(url(p), site).href;
