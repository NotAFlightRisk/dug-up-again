export const DATA = process.env.DUG_DATA ?? 'https://dugup.peng.ly/data';

/** One of the files the pipeline publishes, by its name without the .json */
export async function data<T>(name: string): Promise<T> {
  const response = await fetch(`${DATA}/${name}.json`);
  if (!response.ok) throw new Error(`${name}.json answered ${response.status}`);
  return response.json();
}
