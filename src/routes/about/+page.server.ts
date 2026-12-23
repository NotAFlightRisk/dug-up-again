import { data } from '#lib/server/data.ts';
import type { Meta } from '#lib/types.ts';

export const load = async () => ({ meta: await data<Meta>('meta') });
