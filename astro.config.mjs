import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const rawSite = (process.env.SITE_URL || 'https://altoslab-offical.github.io/flowcost-lab').trim();
const normalizedSite = rawSite.endsWith('/') ? rawSite.slice(0, -1) : rawSite;
const parsedUrl = new URL(normalizedSite);
const siteOrigin = `${parsedUrl.protocol}//${parsedUrl.host}`;

function normalizeBase(value) {
  const trimmed = (value ?? '').trim();
  if (!trimmed || trimmed === '/') return '/';
  const withLead = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLead.endsWith('/') ? withLead : `${withLead}/`;
}

const rawBase =
  process.env.BASE_PATH !== undefined
    ? process.env.BASE_PATH
    : parsedUrl.pathname && parsedUrl.pathname !== '/'
      ? parsedUrl.pathname
      : '/';
const base = normalizeBase(rawBase);

export default defineConfig({
  site: siteOrigin,
  base,
  output: 'static',
  trailingSlash: 'always',
  build: {
    inlineStylesheets: 'always',
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/go/'),
    }),
  ],
});
