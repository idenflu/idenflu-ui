import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { buildSite } from '../site/scripts/build-site.mjs';
import { checkSource, checkVersion, packageChanged, publicationHead } from './publication.mjs';

const execFileAsync = promisify(execFile);

export const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export { componentStyles } from './styles.mjs';
const digest = (value) => createHash('sha256').update(value).digest('hex').slice(0, 12);

/**
 * Builds the static site. `published` is the registry version Pages deploys with and `changed`
 * whether the package source differs from that version (see packageChanged); without it the site
 * shows the version but no notice. `source` is the documentation commit.
 */
export async function build(destination = resolve(project, 'dist'), published = process.env.PUBLISHED_VERSION, {
  changed,
  source = process.env.DOCS_SOURCE_SHA || undefined,
} = {}) {
  if (published !== undefined) checkVersion(published);
  if (source !== undefined) checkSource(source);
  if (changed !== undefined && published === undefined) throw new Error('게시 버전 없이 게시본과의 비교 결과를 받았습니다.');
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
  const head = publicationHead({ version: published, source, changed });
  await writeFile(resolve(destination, 'index.html'), document.replace('</head>', head + '</head>'));
  const manifest = { name: 'idenflu-ui', version: published ?? null, source: source ?? null, packageChanged: changed ?? null, files };
  await writeFile(resolve(destination, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const published = process.env.PUBLISHED_VERSION;
  // Pages names the registry's latest version; its release tag tells whether the package changed since.
  const changed = published === undefined ? undefined : await packageChanged(published, process.env.DOCS_SOURCE_SHA || undefined);
  console.log(JSON.stringify(await build(undefined, published, { changed }), null, 2));
}
