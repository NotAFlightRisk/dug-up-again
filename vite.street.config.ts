import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { daysTo } from './src/lib/format.ts';
import { data } from './src/lib/server/data.ts';
import type { Meta } from './src/lib/types.ts';
import { env } from './vite.config.ts';

/** Fills in the month the data goes up to, and how many days that makes the timelines */
const upTo = {
  name: 'up-to',
  enforce: 'pre' as const,
  async transform(code: string, id: string) {
    if (!/app\.css$|street\/client\.ts$/.test(id)) return;
    const { month } = await data<Meta>('meta');
    return code
      .replace(/--span: \d+/, `--span: ${daysTo(month)}`)
      .replace('import.meta.env.MONTH', JSON.stringify(month));
  }
};

/** Keeps the styles of components that only render on the server, which Vite takes to be unused */
const styles = {
  name: 'styles',
  transform: (code: string, id: string) =>
    id.includes('.svelte')
      ? { code, map: null, moduleSideEffects: true, meta: { vite: {} } }
      : undefined
};

/** Builds /street.js and /street.css. The stored pages know them by name, so nothing in them can be hashed */
export default defineConfig({
  define: env,
  plugins: [
    svelte({
      configFile: false,
      compilerOptions: { cssHash: ({ name }) => `s-${name.toLowerCase()}` }
    }),
    upTo,
    styles
  ],
  publicDir: false,
  build: {
    outDir: 'build',
    emptyOutDir: false,
    cssCodeSplit: false,
    rollupOptions: {
      external: /^\/fonts\//,
      input: { street: 'src/street/client.ts' },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: '_app/immutable/street/[hash].js',
        assetFileNames: 'street[extname]'
      }
    }
  }
});
