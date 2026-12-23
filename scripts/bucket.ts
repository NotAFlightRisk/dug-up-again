import { setTimeout as sleep } from 'node:timers/promises';
import { AwsClient } from 'aws4fetch';

const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account } = process.env;
const TRIES = 5;

export type Keys = { accessKeyId: string; secretAccessKey: string; sessionToken: string };

export async function cloudflare<T>(path: string, body?: object): Promise<T> {
  const response = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body)
  });
  const { success, result, errors } = await response.json();
  if (!success) throw new Error(`Cloudflare said no to ${path}: ${JSON.stringify(errors)}`);
  return result;
}

/** Keys that only open one bucket, and stop working in a few hours */
export async function keysTo(bucket: string) {
  const { id } = await cloudflare<{ id: string }>('/user/tokens/verify');
  return cloudflare<Keys>(`/accounts/${account}/r2/temp-access-credentials`, {
    bucket,
    parentAccessKeyId: id,
    permission: 'object-read-write',
    ttlSeconds: 6 * 60 * 60
  });
}

export function open(bucket: string, keys: Keys) {
  const client = new AwsClient({ ...keys, service: 's3', region: 'auto' });

  async function send(method: string, key: string, init?: RequestInit) {
    const url = `https://${account}.r2.cloudflarestorage.com/${bucket}/${key}`;
    for (let turn = 1; ; turn++) {
      try {
        const response = await client.fetch(url, { method, ...init });
        const body = Buffer.from(await response.arrayBuffer());
        if (response.status === 404) return null;
        if (response.ok) return body;
        throw new Error(`R2 answered ${response.status} to ${method} ${key}: ${body}`);
      } catch (error) {
        if (turn === TRIES) throw error;
        await sleep(turn * 1000);
      }
    }
  }

  return {
    read: (key: string) => send('GET', key),
    remove: (key: string) => send('DELETE', key),
    write: (key: string, body: Buffer | string, headers: Record<string, string>) =>
      send('PUT', key, { body: new Uint8Array(Buffer.from(body)), headers })
  };
}

/** Works through a list, this many at a time */
export async function each<T>(
  items: Iterable<T>,
  many: number,
  job: (item: T) => Promise<unknown>
) {
  const queue = items[Symbol.iterator]();
  const hand = async () => {
    for (let next = queue.next(); !next.done; next = queue.next()) await job(next.value);
  };
  await Promise.all(Array.from({ length: many }, hand));
}
