export function getBasePath(): string {
  const raw = import.meta.env.BASE_URL || '/';
  if (raw === '/') return '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

export function withBase(path: string): string {
  if (!path) return getBasePath();
  if (/^(https?:|mailto:|tel:|#)/.test(path)) return path;
  const base = getBasePath();
  const clean = path.startsWith('/') ? path.slice(1) : path;
  if (!clean) return base;
  return base === '/' ? `/${clean}` : `${base}${clean}`;
}

export function canonicalUrl(path: string, siteUrl?: URL | string): string {
  const origin = siteUrl
    ? new URL(siteUrl.toString()).origin
    : 'https://altoslab-offical.github.io';
  return new URL(withBase(path), origin).toString();
}
