import { realpath } from 'node:fs/promises';
import { dirname, posix, relative, resolve, sep } from 'node:path';
import { build } from 'esbuild';

/**
 * Writes the ESM package as linked modules instead of one file. An app's bundler never splits a
 * file between its chunks, so one file sends a component that only a lazy route uses to the
 * first screen of every app that also imports a Button there.
 *
 * A module stays a file when it has more than one importer, is re-exported by an entry or is loaded with
 * import(). A helper of a single module is written into that module, which keeps the number of
 * files that Node reads low and never duplicates state.
 *
 * `entries` are source paths under `source`. `external` maps an absolute source path to an output
 * file that another build writes.
 */
export async function buildModules({ source, output, entries, packages, external = {}, plugins = [], target, tsconfig }) {
  const root = await realpath(source);
  const entryPaths = entries.map(entry => resolve(root, entry));
  const options = {
    absWorkingDir: root, bundle: true, format: 'esm', platform: 'neutral', target, logLevel: 'warning',
    // Without this, files that a plugin resolved would lose the JSX setting.
    tsconfig, mainFields: ['module', 'main'], external: packages,
  };
  const outside = {
    name: 'outside',
    setup(plugin) {
      plugin.onResolve({ filter: /^\./ }, async args => {
        if (args.pluginData === outside || args.kind === 'entry-point') return;
        const found = await plugin.resolve(args.path, { kind: args.kind, importer: args.importer, resolveDir: args.resolveDir, pluginData: outside });
        if (found.path in external) return { path: found.path, external: true };
      });
    },
  };
  const { metafile } = await build({ ...options, entryPoints: entryPaths, outdir: output, splitting: true, write: false, metafile: true, plugins: [outside, ...plugins] });
  const importers = new Map();
  const files = new Set(entryPaths);
  for (const [file, { imports }] of Object.entries(metafile.inputs)) {
    const from = resolve(root, file);
    for (const item of imports) {
      const path = resolve(root, item.path);
      if (item.external || !/\.tsx?$/.test(path) || !path.startsWith(root + sep)) continue;
      if (!importers.has(path)) importers.set(path, new Set());
      importers.get(path).add(from);
      // Everything an entry re-exports stays apart, since apps use different parts of it.
      if (item.kind === 'dynamic-import' || entryPaths.includes(from)) files.add(path);
    }
  }
  for (const [path, from] of importers) if (from.size > 1) files.add(path);
  const outputOf = path => external[path] ?? relative(root, path).split(sep).join('/').replace(/\.tsx?$/, '.js');
  const fileOf = path => {
    while (!files.has(path)) [path] = importers.get(path);
    return path;
  };
  const link = {
    name: 'link-modules',
    setup(plugin) {
      plugin.onResolve({ filter: /^\./ }, async args => {
        if (args.pluginData === link || args.kind === 'entry-point' || !args.importer.startsWith(root + sep)) return;
        const found = await plugin.resolve(args.path, { kind: args.kind, importer: args.importer, resolveDir: args.resolveDir, pluginData: link });
        if (found.errors.length || !(files.has(found.path) || found.path in external)) return;
        const path = posix.relative(dirname(outputOf(fileOf(args.importer))), outputOf(found.path));
        return { path: path.startsWith('.') ? path : `./${path}`, external: true };
      });
    },
  };
  await build({ ...options, entryPoints: [...files], outbase: root, outdir: output, plugins: [link, ...plugins] });
  return [...files].map(outputOf).sort();
}
