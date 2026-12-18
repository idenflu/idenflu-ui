import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browserAliases, packageRoot, requirePackage, studioRoot } from './runtime.mjs';
import { componentStyleFiles } from './styles.mjs';

const { build } = requirePackage('esbuild');

export async function buildExamples(destination = resolve(studioRoot, 'examples/dist')) {
  await mkdir(destination, { recursive: true });
  await build({
    entryPoints: [resolve(studioRoot, 'examples/app.tsx')],
    outfile: resolve(destination, 'app.js'),
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2020',
    alias: {
      ...browserAliases,
      ...Object.fromEntries(['normalize.css', ...componentStyleFiles].map(name =>
        [`@idenflu/idf-ui-react/${name}`, resolve(packageRoot, 'dist', name)])),
    },
    nodePaths: [resolve(packageRoot, 'node_modules')],
    loader: { '.woff2': 'file', '.svg': 'file' },
    assetNames: 'assets/[name]-[hash]',
  });
  return destination;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log('React 단독 예제 빌드 완료', await buildExamples());
}
