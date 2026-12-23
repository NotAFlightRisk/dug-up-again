import { data } from '#lib/server/data.ts';
import { listing, PER_FILE } from '#lib/server/sitemap.ts';

export const prerender = true;

type Streets = [usrn: number, slug: string][];

export async function entries() {
  const streets = await data<Streets>('sitemap');
  return Array.from({ length: Math.ceil(streets.length / PER_FILE) }, (_, i) => ({
    file: String(i + 1)
  }));
}

export async function GET({ params }) {
  const from = (Number(params.file) - 1) * PER_FILE;
  const streets = (await data<Streets>('sitemap')).slice(from, from + PER_FILE);
  return listing(streets.map(([usrn, slug]) => `/street/${usrn}/${slug}`));
}
