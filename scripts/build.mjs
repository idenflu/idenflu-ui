import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { buildSite } from '../site/scripts/build-site.mjs';
import { packageRequire } from '../site/scripts/runtime.mjs';
import { packagePath, tagName } from './release-plan.mjs';

const execFileAsync = promisify(execFile);

export const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export { componentStyles } from './styles.mjs';
const digest = (value) => createHash('sha256').update(value).digest('hex').slice(0, 12);
const checkVersion = (version) => {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('게시 버전 형식을 확인하세요.');
};
const checkSource = (source) => {
  if (!/^[0-9a-f]{40}$/.test(source)) throw new Error('문서 기준 커밋 형식을 확인하세요.');
};

/*
 * A package's public surface: every subpath in package.json exports and, for code entries,
 * the names they export. The package build compiles src/<entry>.ts to dist/<entry>.js, so a
 * code entry is read from its source and its local re-exports are followed.
 * `read(file)` returns a file under the package folder, or undefined when it does not exist.
 */
export async function packageSurface(read) {
  const ts = packageRequire('typescript');
  const load = async (base) => {
    for (const file of [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]) {
      const text = await read(file);
      if (text !== undefined) return { file, text };
    }
    throw new Error(`${base} 모듈을 찾을 수 없습니다.`);
  };
  async function exportedNames(entry) {
    const names = new Set();
    const visited = new Set();
    const visit = async (base, star) => {
      const { file, text } = await load(base);
      if (visited.has(file)) return;
      visited.add(file);
      const kind = file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
      for (const statement of ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, kind).statements) {
        const modifiers = ts.canHaveModifiers(statement) ? ts.getModifiers(statement) ?? [] : [];
        const has = (keyword) => modifiers.some((modifier) => modifier.kind === keyword);
        if (ts.isExportDeclaration(statement)) {
          const clause = statement.exportClause;
          const from = statement.moduleSpecifier?.text;
          // Names re-exported from other packages are not this package's, so only local modules are followed.
          if (!clause) {
            if (from?.startsWith('.')) await visit(posix.join(posix.dirname(file), from.replace(/\.js$/, '')), true);
          } else if (ts.isNamespaceExport(clause)) names.add(clause.name.text);
          else for (const element of clause.elements) names.add(element.name.text);
        } else if (ts.isExportAssignment(statement) || has(ts.SyntaxKind.ExportKeyword) && has(ts.SyntaxKind.DefaultKeyword)) {
          // export * never re-exports a default export.
          if (!star) names.add('default');
        } else if (has(ts.SyntaxKind.ExportKeyword)) {
          if (ts.isVariableStatement(statement)) {
            for (const { name } of statement.declarationList.declarations) if (ts.isIdentifier(name)) names.add(name.text);
          } else if (statement.name && ts.isIdentifier(statement.name)) names.add(statement.name.text);
        }
      }
    };
    await visit(entry, false);
    return [...names].sort();
  }
  const manifest = await read('package.json');
  if (manifest === undefined) throw new Error('package.json을 찾을 수 없습니다.');
  const { name, exports: subpaths = {} } = JSON.parse(manifest);
  const targets = (value) => typeof value === 'string' ? [value] : Object.values(value ?? {}).flatMap(targets);
  const exports = {};
  for (const [subpath, target] of Object.entries(subpaths)) {
    const script = targets(target).find((file) => /^\.\/dist\/.+\.js$/.test(file));
    exports[subpath] = script ? await exportedNames(`src/${script.slice('./dist/'.length, -'.js'.length)}`) : [];
  }
  return { name, exports };
}

const folderReader = (folder) => async (file) => {
  try {
    return await readFile(resolve(folder, file), 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return undefined;
    throw error;
  }
};

/** The surface of the package in a checkout, which the documentation is built from. */
export const sourceSurface = (root = project) => packageSurface(folderReader(resolve(root, packagePath)));

/** The surface of a published version, read from its release tag instead of inferred from the number. */
export async function tagSurface(version, root = project) {
  checkVersion(version);
  const tag = tagName(version);
  const ref = `refs/tags/${tag}`;
  const git = async (...args) => (await execFileAsync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })).stdout;
  let listing;
  try {
    listing = await git('ls-tree', '-r', '-z', '--full-name', '--name-only', ref, '--', packagePath);
  } catch (error) {
    throw new Error(`게시 태그(${tag})를 찾을 수 없습니다. 태그를 함께 가져왔는지 확인하세요.`, { cause: error });
  }
  const prefix = `${packagePath}/`;
  const files = new Set(listing.split('\0').filter(Boolean).map((path) => path.slice(prefix.length)));
  return packageSurface(async (file) => files.has(file) ? git('show', `${ref}:${prefix}${file}`) : undefined);
}

/**
 * Public import paths and named exports the documentation source has and the release lacks,
 * keyed by import specifier. Only the API is compared, so a release whose commit differs from
 * the documentation by documentation changes alone lacks nothing.
 */
export function unpublishedSurface(source, release) {
  const paths = [];
  const names = {};
  for (const [subpath, exported] of Object.entries(source.exports)) {
    const specifier = source.name + subpath.slice(1);
    const published = release.exports[subpath];
    if (!Array.isArray(published)) {
      paths.push(specifier);
      continue;
    }
    const missing = exported.filter((name) => !published.includes(name));
    if (missing.length) names[specifier] = missing;
  }
  return { paths, names };
}

/**
 * Head markup for the docs site: the version `npm install` gives, the documentation commit and,
 * when the release was read from its tag, what the documentation uses that the release lacks.
 * A development build has no version, so it never records a comparison.
 */
export function publicationHead({ version, source, unpublished } = {}) {
  if (version !== undefined) checkVersion(version);
  if (source !== undefined) checkSource(source);
  const record = { ...(source && { source }), ...(version && unpublished && { unpublished }) };
  // The record sits in a script element, so `<` is escaped to keep `</script>` out of it.
  const script = Object.keys(record).length
    ? `<script type="application/json" id="idenflu-ui-publication">${JSON.stringify(record).replaceAll('<', '\\u003c')}</script>`
    : '';
  return (version ? `<meta name="idenflu-ui-published-version" content="${version}" />` : '') + script;
}

/**
 * Builds the static site. `published` is the registry version Pages deploys with and `release`
 * the surface of that version's tag (see tagSurface); without a release the site shows the
 * version but cannot mark the examples it lacks. `source` is the documentation commit.
 */
export async function build(destination = resolve(project, 'dist'), published = process.env.PUBLISHED_VERSION, {
  release,
  source = process.env.DOCS_SOURCE_SHA || undefined,
} = {}) {
  if (published !== undefined) checkVersion(published);
  if (source !== undefined) checkSource(source);
  if (release && published === undefined) throw new Error('게시 버전 없이 게시본 구성을 받았습니다.');
  const unpublished = release ? unpublishedSurface(await sourceSurface(), release) : undefined;
  const html = await readFile(resolve(project, 'index.html'), 'utf8');
  const reactRoot = resolve(project, 'packages/react');
  await execFileAsync(process.execPath, [resolve(reactRoot, 'scripts/build.mjs')], { cwd: reactRoot });
  await rm(destination, { recursive: true, force: true });
  await mkdir(destination, { recursive: true });
  await cp(resolve(project, 'LICENSE'), resolve(destination, 'LICENSE'));
  async function bundle(names, extension, prefix) {
    const chunks = await Promise.all(names.map(async (name) => `/* ${name} */\n${await readFile(resolve(project, 'site', name), 'utf8')}`));
    const text = chunks.join(extension === 'js' ? '\n;\n' : '\n');
    const file = `${prefix}.${digest(text)}.${extension}`;
    await writeFile(resolve(destination, file), text);
    return file;
  }
  const files = {
    theme: await bundle(['theme.js'], 'js', 'theme'),
    preferences: await bundle(['preferences.js'], 'js', 'preferences'),
  };
  const site = await buildSite(resolve(destination, 'docs-dist'), { hashed: true });
  Object.assign(files, { docsStyles: `docs-dist/${site.docs}`, docsComponents: `docs-dist/${site.components}`, docs: `docs-dist/${site.app}` });
  const document = html.replace('./site/theme.js', `./${files.theme}`)
    .replace('./site/preferences.js', `./${files.preferences}`)
    .replace('./docs-dist/components.css', `./${files.docsComponents}`)
    .replace('./docs-dist/docs.css', `./${files.docsStyles}`)
    .replace('./docs-dist/app.js', `./${files.docs}`);
  const head = publicationHead({ version: published, source, unpublished });
  await writeFile(resolve(destination, 'index.html'), document.replace('</head>', head + '</head>'));
  const manifest = { name: 'idenflu-ui', version: published ?? null, source: source ?? null, unpublished: unpublished ?? null, files };
  await writeFile(resolve(destination, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const published = process.env.PUBLISHED_VERSION;
  // Pages names the registry's latest version; its release tag shows which documented imports it has.
  const release = published === undefined ? undefined : await tagSurface(published);
  console.log(JSON.stringify(await build(undefined, published, { release }), null, 2));
}
