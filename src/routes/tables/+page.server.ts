import { data } from '#lib/server/data.ts';
import type { CompanyRow, CouncilRow, Filtered, Meta, StreetRow } from '#lib/types.ts';

export async function load() {
  const [{ councils }, streets, companies, councilRows] = await Promise.all([
    data<Meta>('meta'),
    data<Filtered<StreetRow>>('tables/streets'),
    data<Record<string, CompanyRow[]>>('tables/companies'),
    data<Filtered<CouncilRow>>('tables/councils')
  ]);
  return {
    names: councils,
    streets: { all: { all: streets.all.all } } as Filtered<StreetRow>,
    companies: { all: companies.all } as Record<string, CompanyRow[]>,
    councils: { all: { all: councilRows.all.all } } as Filtered<CouncilRow>
  };
}
