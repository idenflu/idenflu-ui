import { cp, mkdir, readdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'tsup';
import { execFileSync } from 'node:child_process';
import { componentStyles, documentStyleFiles } from './styles.mjs';
import { checkPackageStyles } from './check-styles.mjs';
import { buildModules } from './esm-modules.mjs';
import { pureCallsPlugin } from './pure-calls.mjs';
import { syncTokenJson, tokenJsonPath } from './generate-tokens.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const assets = resolve(root, 'assets');
const output = resolve(root, 'dist');
// esbuild reports real paths, so a symlinked checkout must compare real paths too.
const sources = await realpath(resolve(root, 'src')) + sep;
let pureCalls = 0;

execFileSync(process.execPath, [resolve(root, 'scripts/generate-icons.mjs'), '--check'], { stdio: 'inherit' });
await checkPackageStyles();
// tokens.json is generated from the styles.css inputs and committed; a stale file stops the build.
await syncTokenJson({ check: true });
const entries = {
  // Icon names are data that servers read too, so they stay apart from the components and React.
  entry: {
    index: resolve(root, 'src/index.ts'),
    theme: resolve(root, 'src/theme.ts'),
    'icons/index': resolve(root, 'src/icons/index.ts'),
    'icons/dynamic': resolve(root, 'src/icons/dynamic.tsx'),
    'icons/names': resolve(root, 'src/icons/names.ts'),
  },
  outDir: output,
};
// Mark module-level forwardRef/memo/createContext/cva calls as pure so an app
// importing Button does not keep every other component's initialisation.
const pure = pureCallsPlugin({ include: path => path.startsWith(sources), onFile: (_, count) => { pureCalls += count; } });
await build({
  ...entries,
  format: ['cjs'],
  clean: true,
  external: ['react', 'react-dom'],
  // CommonJS needs the ESM-only grammars bundled.
  noExternal: ['refractor'],
  esbuildPlugins: [pure],
  outExtension: () => ({ js: '.cjs' }),
});
await build({ ...entries, format: ['esm', 'cjs'], dts: { only: true } });
const { dependencies, peerDependencies } = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
await buildModules({
  source: resolve(root, 'src'),
  output,
  entries: ['index.ts', 'theme.ts', 'icons/index.ts', 'icons/dynamic.tsx', 'icons/names.ts'],
  packages: Object.keys({ ...dependencies, ...peerDependencies }),
  // Built below with its grammars, so bundlers can omit all grammar initialization when CodeBlock is unused.
  external: { [sources + ['components', 'code-block', 'highlight-code.tsx'].join(sep)]: 'highlight-code.js' },
  plugins: [pure],
  target: 'es2020',
  tsconfig: resolve(root, 'tsconfig.json'),
});
if (!pureCalls) throw new Error('No module-level component factories were marked as pure.');
await build({
  entry: { 'highlight-code': resolve(root, 'src/components/code-block/highlight-code.tsx') },
  format: ['esm'],
  outDir: output,
  external: ['react'],
  noExternal: ['refractor'],
});
await mkdir(output, { recursive: true });
await cp(resolve(root, '../../LICENSE'), resolve(output, 'LICENSE'));
const styles = await Promise.all(componentStyles.map(async (name) =>
  `/* ${name} */\n${await readFile(resolve(root, name), 'utf8')}`));
await writeFile(resolve(output, 'styles.css'), styles.join('\n'));
await cp(resolve(root, tokenJsonPath), resolve(output, 'tokens.json'));
const runtimeNotices = [];
const libraries = new Set(['@tanstack/react-virtual', '@tanstack/virtual-core', 'refractor']);
for (const name of libraries) {
  const folder = resolve(root, 'node_modules', name);
  const pkg = JSON.parse(await readFile(resolve(folder, 'package.json'), 'utf8'));
  for (const dependency of Object.keys(pkg.dependencies ?? {})) {
    if (!dependency.startsWith('@types/')) libraries.add(dependency);
  }
  const file = (await readdir(folder)).find(name => /^license(?:\.\w+)?$/i.test(name));
  if (!file) throw new Error(`Missing license for ${name}`);
  const license = await readFile(resolve(folder, file), 'utf8');
  runtimeNotices.push(`${name} ${pkg.version}\n\n${license}`);
}
await writeFile(resolve(output, 'THIRD_PARTY_NOTICES.txt'), runtimeNotices.join('\n\n-----\n\n'));
await Promise.all(Object.entries(documentStyleFiles).map(([name, source]) =>
  cp(resolve(root, source), resolve(output, name))));
await cp(assets, resolve(output, 'assets'), { recursive: true });
