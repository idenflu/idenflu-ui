import { readFile, readdir, mkdir, writeFile, rm, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentStyleFiles, documentStyles } from './styles.mjs';
import { browserAliases, packageModules, packageRequire, packageRoot, siteRoot as site } from './runtime.mjs';
import { createCompleteExamples } from './complete-examples.mjs';
import { readDesignPrinciples } from './design-principles.mjs';
import { generateTokenUsages } from './token-usages.mjs';
import { checkCompleteExamples, checkExampleClasses } from './check-complete-examples.mjs';
import { collectDemoSources, collectInlineExamples } from './inline-examples.mjs';
import { generateSearchIndex } from './search-index.mjs';
import { createTemplateMetadata, createTemplateModules, readTemplates } from './template-projects.mjs';
const { build } = packageRequire('esbuild');
const { JSDOM } = packageRequire('jsdom');
const system = resolve(site, '..');
const packageAssets = resolve(packageRoot, 'dist/assets');

async function buildAssets(destination) {
  // Site URLs stay stable while package and documentation assets have separate owners.
  for (const source of [packageAssets, resolve(site, 'assets')]) {
    const overlap = relative(source, destination);
    if (!overlap || (!overlap.startsWith('..') && !overlap.startsWith('/'))) throw new Error('Asset output overlaps source assets');
    const parentOverlap = relative(destination, source);
    if (!parentOverlap || (!parentOverlap.startsWith('..') && !parentOverlap.startsWith('/'))) throw new Error('Asset output contains source assets');
  }
  await rm(destination, { recursive: true, force: true });
  async function merge(source, output) {
    await mkdir(output, { recursive: true });
    for (const entry of await readdir(source, { withFileTypes: true })) {
      const from = resolve(source, entry.name), to = resolve(output, entry.name);
      if (entry.isDirectory()) await merge(from, to);
      else await cp(from, to, { force: false, errorOnExist: true });
    }
  }
  for (const source of [packageAssets, resolve(site, 'assets')]) {
    await merge(source, destination);
  }
}

/** Folders of the packages only the documentation bundles, such as the code editor of the playgrounds. */
function documentPackages(metafile) {
  const root = resolve(system, 'node_modules') + '/';
  const used = Object.values(metafile.outputs).flatMap(output => Object.entries(output.inputs))
    .filter(([, input]) => input.bytesInOutput > 0).map(([file]) => resolve(file)).filter(file => file.startsWith(root));
  return [...new Set(used.map(file => root + /^(?:@[^/]+\/)?[^/]+/.exec(file.slice(root.length))[0]))].sort();
}

export async function buildSite(destination = resolve(system, 'docs-dist'), { hashed = false } = {}) {
  const metadata = resolve(site, 'dist');
  const templates = await readTemplates();
  const routes = JSON.parse(await readFile(resolve(site, 'routes.json'), 'utf8'));
  if (routes[0]?.route !== 'overview' || new Set(routes.map(item => item.route)).size !== routes.length) throw new Error('문서 경로 목록을 확인해주세요.');
  await mkdir(metadata, { recursive: true });
  const usage = await generateTokenUsages();
  await writeFile(resolve(metadata, 'token-usages.json'), JSON.stringify(usage));
  await writeFile(resolve(metadata, 'token-names.json'), JSON.stringify(Object.keys(usage.tokens)));
  await writeFile(resolve(metadata, 'design-principles.json'), JSON.stringify(await readDesignPrinciples(), null, 2));
  await writeFile(resolve(metadata, 'routes.json'), JSON.stringify(routes, null, 2));
  await writeFile(resolve(metadata, 'navigation.json'), JSON.stringify(routes.map(item => item.route), null, 2));
  // Section search entries come from the page sources; the shell loads them on the first search.
  await writeFile(resolve(metadata, 'search-index.json'), JSON.stringify(await generateSearchIndex()));
  const sprite = new JSDOM(await readFile(resolve(packageAssets, 'icons/icons.svg'), 'utf8'), { contentType: 'image/svg+xml' });
  const spriteIcons = [...sprite.window.document.documentElement.children].map(symbol => symbol.getAttribute('id')).sort();
  sprite.window.close();
  await writeFile(resolve(metadata, 'sprite-icons.json'), JSON.stringify(spriteIcons, null, 2));
  const examples=await createCompleteExamples();
  // Inline copy code in pages is checked with the generated examples against the public types.
  const demos=await collectDemoSources();
  checkCompleteExamples({ ...examples, ...demos, ...await collectInlineExamples() });
  checkExampleClasses(examples);
  await writeFile(resolve(metadata, 'demo-sources.json'), JSON.stringify(demos, null, 2));
  await writeFile(resolve(metadata, 'complete-examples.json'), JSON.stringify(examples, null, 2));
  for (const [name, value] of Object.entries(await createTemplateMetadata(templates))) await writeFile(resolve(metadata, name), JSON.stringify(value));
  for (const [name, source] of Object.entries(createTemplateModules(templates))) await writeFile(resolve(metadata, name), source);
  const result = await build({
    entryPoints: [resolve(site, 'app.tsx')], outdir: destination, bundle: true, write: false,
    splitting: true, chunkNames: 'part-[hash]',
    format: 'esm', target: 'es2020', minify: hashed,
    nodePaths: [packageModules],
    metafile: true,
    // Documentation consumes the same public build as an installed application.
    alias: browserAliases,
  });
  const componentSheets = await Promise.all(['normalize.css', ...componentStyleFiles].map(name =>
    readFile(resolve(packageRoot, 'dist', name), 'utf8')));
  const components = componentSheets.join('\n').replaceAll('./assets/', '../assets/');
  const docs = (await Promise.all(documentStyles.map(name => readFile(resolve(site, 'styles', name), 'utf8')))).join('\n') + '\n' + await readFile(resolve(site, 'styles/site.css'), 'utf8');
  const packageNotices = await readFile(resolve(packageRoot, 'dist/THIRD_PARTY_NOTICES.txt'), 'utf8');
  // React is external in the npm package but bundled into the documentation app.
  const documentNotices = await Promise.all([
    ...['react', 'react-dom', 'scheduler'].map(name => resolve(packageModules, name)),
    ...documentPackages(result.metafile),
  ].map(async folder => {
    const pkg = JSON.parse(await readFile(resolve(folder, 'package.json'), 'utf8'));
    const { name } = pkg;
    const file = (await readdir(folder)).find(entry => /^licen[cs]e(\.(md|txt))?$/i.test(entry));
    const license = file ? await readFile(resolve(folder, file), 'utf8') : '';
    if (!license.trim()) throw new Error(`${name} LICENSE가 비어 있습니다.`);
    return `${name} ${pkg.version}\n\n${license}`;
  }));
  await rm(destination, { recursive: true, force: true });
  await mkdir(destination, { recursive: true });
  await writeFile(resolve(destination, 'THIRD_PARTY_NOTICES.txt'), [packageNotices, ...documentNotices].join('\n\n-----\n\n'));
  const files = {};
  const app = result.outputFiles.find(file => file.path === resolve(destination, 'app.js'));
  for (const file of result.outputFiles) {
    if (file !== app) await writeFile(file.path, file.contents);
  }
  for (const [name, extension, content] of [['app', 'js', app.text], ['components', 'css', components], ['docs', 'css', docs]]) {
    const hash = hashed ? '.' + createHash('sha256').update(content).digest('hex').slice(0, 12) : '';
    files[name] = `${name}${hash}.${extension}`;
    await writeFile(resolve(destination, files[name]), content);
  }
  for (const file of ['app.js', 'app.js.map']) await rm(resolve(metadata, file), { force: true });
  await buildAssets(resolve(destination, '../assets'));
  return files;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log('React 문서 빌드 완료', await buildSite());
}
