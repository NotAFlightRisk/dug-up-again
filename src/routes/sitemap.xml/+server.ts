import { data } from '#lib/server/data.ts';
import { index, PER_FILE } from '#lib/server/sitemap.ts';

export const prerender = true;

export async function GET() {
  const streets = await data<unknown[]>('sitemap');
  const files = Array.from({ length: Math.ceil(streets.length / PER_FILE) }, (_, i) => i + 1);
  return index(['/sitemap-pages.xml', ...files.map((file) => `/sitemap-streets-${file}.xml`)]);
}
