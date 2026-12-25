// Builds the Cloudflare Pages upload in build/pages: the frontend, the API Worker and its routes.
// The Worker is bundled here, not from a functions/ folder, because wrangler's Pages bundler ignores
// the compatibility date and replaces node:http's server, which Express needs, with a stub.
import { writeFile } from 'node:fs/promises';
import { build as buildWorker } from 'esbuild';
import { build as buildFrontend } from 'vite';

const outDir = 'build/pages';

await buildFrontend({ build: { outDir } });

await buildWorker({
  entryPoints: ['cloudflare/worker.ts'],
  outfile: `${outDir}/_worker.js`,
  bundle: true,
  format: 'esm',
  target: 'es2022',
  platform: 'node',
  conditions: ['workerd', 'worker', 'browser'],
  external: ['cloudflare:*'],
  // Express loads Node built-ins with require(), which ES modules don't have. Resolving them at
  // runtime also keeps wrangler from swapping them for stubs when it processes this file.
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire('/');" },
  logLevel: 'info',
});

// Static files and page loads skip the Worker.
await writeFile(`${outDir}/_routes.json`, JSON.stringify({ version: 1, include: ['/api/*'], exclude: [] }));

// Without a scoped 404, Pages serves the SPA's HTML with status 200 for missing JS chunks.
await writeFile(`${outDir}/assets/404.html`, 'Asset not found.\n');
// Revalidate the entry page so it points at the current deployment's hashed assets.
await writeFile(`${outDir}/_headers`, `/
  Cache-Control: no-cache, must-revalidate
/index.html
  Cache-Control: no-cache, must-revalidate
`);
