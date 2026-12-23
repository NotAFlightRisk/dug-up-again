import { data } from '#lib/server/data.ts';
import type { CompanyPage, Meta } from '#lib/types.ts';

export const entries = async () =>
  (await data<Meta>('meta')).companies.map(([, slug]) => ({ slug }));

export async function load({ params }) {
  const [{ councils }, page] = await Promise.all([
    data<Meta>('meta'),
    data<CompanyPage>(`company/${params.slug}`)
  ]);
  return {
    slug: params.slug,
    names: councils,
    company: {
      ...page,
      councils: { all: page.councils.all ?? [] } as CompanyPage['councils']
    }
  };
}
