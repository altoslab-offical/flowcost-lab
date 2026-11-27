const UPSTREAM_BASE = 'https://raw.githubusercontent.com/altoslab-offical/flowcost-lab/cf-dist';

const SHORT_REDIRECTS = {
  '/calc': '/calculator/',
  '/calc/': '/calculator/',
  '/docker': '/docker-generator/',
  '/docker/': '/docker-generator/',
  '/vps': '/hosting/',
  '/vps/': '/hosting/',
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
};

function getContentType(path) {
  const dot = path.lastIndexOf('.');
  if (dot === -1) return 'application/octet-stream';
  const ext = path.slice(dot).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

function buildHeaders(assetPath, isImmutable, isNotFound = false) {
  const headers = new Headers();
  headers.set('Content-Type', getContentType(assetPath));
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  headers.set(
    'Cache-Control',
    isNotFound
      ? 'public, max-age=60'
      : isImmutable
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=120, s-maxage=300',
  );
  return headers;
}

export default {
  async fetch(request) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
    }

    const url = new URL(request.url);
    let decodedPath;
    try {
      decodedPath = decodeURIComponent(url.pathname);
    } catch {
      return new Response('Bad Request', { status: 400 });
    }

    if (decodedPath.includes('..') || decodedPath.includes('\\')) {
      return new Response('Bad Request', { status: 400 });
    }

    const redirectTarget = SHORT_REDIRECTS[url.pathname];
    if (redirectTarget) {
      return Response.redirect(new URL(`${redirectTarget}${url.search}`, url.origin).toString(), 301);
    }

    const lastSegment = url.pathname.split('/').filter(Boolean).pop() || '';
    if (!url.pathname.endsWith('/') && !lastSegment.includes('.')) {
      return Response.redirect(new URL(`${url.pathname}/${url.search}`, url.origin).toString(), 301);
    }

    const assetPath = url.pathname.endsWith('/') ? `${url.pathname}index.html` : url.pathname;
    const isImmutable = assetPath.startsWith('/_astro/');

    const upstream = await fetch(`${UPSTREAM_BASE}${assetPath}`, {
      cf: { cacheEverything: true, cacheTtl: isImmutable ? 31536000 : 120 },
    });

    if (upstream.status === 404) {
      const notFoundResp = await fetch(`${UPSTREAM_BASE}/404.html`, {
        cf: { cacheEverything: true, cacheTtl: 120 },
      });
      const headers = buildHeaders('/404.html', false, true);
      if (!notFoundResp.ok) {
        return new Response('Not Found', { status: 404, headers });
      }
      return new Response(request.method === 'HEAD' ? null : notFoundResp.body, {
        status: 404,
        headers,
      });
    }

    const headers = buildHeaders(assetPath, isImmutable);
    return new Response(request.method === 'HEAD' ? null : upstream.body, {
      status: upstream.status,
      headers,
    });
  },
};
