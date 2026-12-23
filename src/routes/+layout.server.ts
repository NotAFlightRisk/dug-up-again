import { daysTo } from '#lib/format.ts';
import { data } from '#lib/server/data.ts';
import type { Meta } from '#lib/types.ts';

export async function load() {
  const { month, years } = await data<Meta>('meta');
  return { month, years, days: daysTo(month) };
}
