import { defineConfig } from 'astro/config';

// Host-agnostic: set SITE_URL / BASE_PATH in CI (e.g. GitHub Pages project path). Custom domain => BASE_PATH unset.
export default defineConfig({
  site: process.env.SITE_URL || 'https://opensourcealternative.xyz',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
});
