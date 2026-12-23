import { data } from '#lib/server/data.ts';
import { listing } from '#lib/server/sitemap.ts';
import type { Meta } from '#lib/types.ts';

export const prerender = true;

export async function GET() {
  const { councils, companies } = await data<Meta>('meta');
  return listing([
    '/',
    '/tables',
    '/about',
    ...councils.map(([, slug]) => `/council/${slug}`),
    ...companies.map(([, slug]) => `/company/${slug}`)
  ]);
}
