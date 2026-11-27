import type { APIRoute } from 'astro';
import { withBase, canonicalUrl } from '../lib/url';

export const GET: APIRoute = ({ site }) => {
  const goDisallow = withBase('/go/');
  const sitemapUrl = canonicalUrl('/sitemap-index.xml', site);
  const body = `User-agent: *
Allow: /
Disallow: ${goDisallow}

Sitemap: ${sitemapUrl}
`;
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
