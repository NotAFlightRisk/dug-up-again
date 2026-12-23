import { data } from '#lib/server/data.ts';
import { read } from '#lib/street/read.ts';
import type { CompanyRow, Filtered, Meta, RawStreet, StreetRow } from '#lib/types.ts';

export async function load() {
  const [meta, busiest, streets, companies] = await Promise.all([
    data<Meta>('meta'),
    data<RawStreet>('busiest'),
    data<Filtered<StreetRow>>('tables/streets'),
    data<Record<string, CompanyRow[]>>('tables/companies')
  ]);
  return {
    works: meta.works,
    councils: meta.councils,
    busiest: read(busiest),
    top: streets.all.all.slice(0, 10),
    companies: companies.all.slice(0, 10)
  };
}
