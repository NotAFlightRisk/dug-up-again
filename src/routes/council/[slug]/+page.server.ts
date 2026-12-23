import { data } from '#lib/server/data.ts';
import type { CouncilPage, Filtered, Meta } from '#lib/types.ts';

export const entries = async () =>
  (await data<Meta>('meta')).councils.map(([, slug]) => ({ slug }));

/** Just what it was like over the whole time, as the other years can wait until they're asked for */
const overall = <T>(all: Filtered<T>) => ({ all: { all: all.all?.all ?? [] } }) as Filtered<T>;

export async function load({ params }) {
  const page = await data<CouncilPage>(`council/${params.slug}`);
  return {
    slug: params.slug,
    council: {
      ...page,
      totals: overall(page.totals),
      streets: overall(page.streets),
      companies: { all: page.companies.all ?? [] } as CouncilPage['companies']
    }
  };
}
