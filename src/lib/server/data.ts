const DATA = process.env.DUG_DATA ?? 'https://dugup.peng.ly/data';
// skips whatever the CDN has kept, since builds come straight after new data does
const fresh = Date.now();
const files = new Map<string, Promise<unknown>>();

async function read(name: string) {
  const response = await fetch(`${DATA}/${name}.json?${fresh}`);
  if (!response.ok) throw new Error(`${name}.json answered ${response.status}`);
  return response.json();
}

/** One of the files the pipeline publishes, by its name without the .json */
export function data<T>(name: string) {
  const file = files.get(name) ?? read(name);
  files.set(name, file);
  return file as Promise<T>;
}
