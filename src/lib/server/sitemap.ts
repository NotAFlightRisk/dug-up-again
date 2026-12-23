import { SITE } from '../site.ts';

const SPACE = 'http://www.sitemaps.org/schemas/sitemap/0.9';

export const PER_FILE = 50_000;

function xml(wrapper: string, item: string, paths: string[]) {
  const items = paths.map((path) => `<${item}><loc>${SITE}${path}</loc></${item}>`).join('');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><${wrapper} xmlns="${SPACE}">${items}</${wrapper}>`,
    { headers: { 'Content-Type': 'application/xml' } }
  );
}

export const listing = (paths: string[]) => xml('urlset', 'url', paths);
export const index = (paths: string[]) => xml('sitemapindex', 'sitemap', paths);
