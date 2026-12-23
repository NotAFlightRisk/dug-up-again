const files = new Map<string, Promise<unknown>>();

/** One of the published files, which only downloads the once unless it failed */
export function live<T>(name: string): Promise<T> {
  const known = files.get(name);
  if (known) return known as Promise<T>;
  const fresh = fetch(`/data/${name}.json`).then((response) => {
    if (!response.ok) throw new Error(`${name} answered ${response.status}`);
    return response.json();
  });
  fresh.catch(() => files.delete(name));
  files.set(name, fresh);
  return fresh;
}
