import { readFile, readdir, access } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { documentStyles } from './styles.mjs';
import { checkTokenDocumentation, readColorSources } from './sync-token-docs.mjs';
import { checkSiteGuide } from './sync-site-guide.mjs';
import { checkRepositorySiteLinks } from './check-site-links.mjs';
import { checkRepositoryDocumentIndex } from './check-docs-index.mjs';
import { checkPackageStyles, checkStyleAssets, checkStyleTokens, undeclaredTokens } from '../packages/react/scripts/check-styles.mjs';
import { checkStylePolicy } from '../packages/react/scripts/style-policy.mjs';
import { checkStyleDocs } from './check-style-docs.mjs';
import { syncTokenJson } from '../packages/react/scripts/generate-tokens.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = resolve(root, 'packages/react');
const site = resolve(root, 'site');
const html = await readFile(resolve(root, 'index.html'), 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
const unique = new Set(ids);
if (unique.size !== ids.length) throw new Error('Duplicate HTML IDs');
for (const match of html.matchAll(/\b(?:for|aria-controls|aria-labelledby|aria-describedby|aria-errormessage)="([^"]+)"/g)) {
  for (const id of match[1].split(/\s+/)) if (!unique.has(id)) throw new Error(`Missing ARIA/label target: ${id}`);
}
for (const match of html.matchAll(/(?:src|href)="\.\/([^"?#]+)(?:[?#][^"]*)?"/g)) {
  if (match[1].startsWith('docs-dist/')) continue;
  // Public site assets are generated; validate their authoritative sources on a clean checkout.
  if (match[1].startsWith('assets/')) {
    await access(resolve(packageRoot, match[1])).catch(() => access(resolve(site, match[1])));
  } else await access(resolve(root, match[1]));
}
if (!html.includes('id="root"') || !html.includes('type="module" src="./docs-dist/app.js"')) throw new Error('Missing canonical React entry');
const packageSheets = await checkPackageStyles();
await checkStylePolicy(undeclaredTokens);
await checkStyleDocs();
const cssPaths = documentStyles.map(file => resolve(site, 'styles', file)).concat(resolve(site, 'styles/site.css'));
const documentSheets = await Promise.all(cssPaths.map(async file => ({ file, text: await readFile(file, 'utf8') })));
checkTokenDocumentation(
  await readColorSources(packageRoot),
  await readFile(resolve(root, 'docs/reference/react-components.md'), 'utf8'),
);
// tokens.json must match the styles.css inputs; a stale file lists the changed token names.
await syncTokenJson({ check: true, packageDirectory: packageRoot });
for (const sheet of documentSheets) await checkStyleAssets([sheet], dirname(sheet.file));
// Values that scripts write on the document root; the docs CSS reads them with a fallback.
const documentRuntimeTokens = [
  { reason: 'The docs shell measures its header height for anchor offsets.', names: ['--docs-topbar-height'] },
  { reason: 'The package Dialog scroll lock writes the scrollbar width for fixed elements.', names: ['--ids-scroll-lock-left', '--ids-scroll-lock-right'] },
];
checkStyleTokens([...packageSheets, ...documentSheets, { file: 'index.html', text: html }], { allow: documentRuntimeTokens });
const routes = JSON.parse(await readFile(resolve(site, 'routes.json'), 'utf8'));
if (routes[0]?.route !== 'overview' || new Set(routes.map(item => item.route)).size !== routes.length) throw new Error('Invalid document routes');
for (const item of routes) {
  if (!item.route || !item.title || !item.group || !item.description) throw new Error(`Incomplete route: ${item.route}`);
  if (/^patterns\/(layout|page)\//.test(item.route)) throw new Error(`Excluded pattern: ${item.route}`);
}
checkSiteGuide(routes, await readFile(resolve(root, 'docs/guides/site-guide.md'), 'utf8'));
await checkRepositoryDocumentIndex(root);
const siteLinkCount = await checkRepositorySiteLinks(root);
let scripts = 0;
for (const directory of [site, resolve(site, 'scripts'), resolve(site, 'tests'), resolve(root, 'tests'), resolve(root, 'scripts')]) {
  for (const file of await readdir(directory)) if (/\.(?:m?js)$/.test(file)) { execFileSync(process.execPath, ['--check', resolve(directory, file)]); scripts++; }
}
const siteFiles = await readdir(site);
for (const directory of ['components', 'pages']) {
  const files = await readdir(resolve(site, directory), { recursive: true });
  siteFiles.push(...files.map(name => `${directory}/${name}`));
}
for (const name of siteFiles) {
  if (!/\.tsx?$/.test(name)) continue;
  const file = resolve(site, name);
  const text = await readFile(file, 'utf8');
  for (const match of text.matchAll(/\b(?:from\s*|import\s*(?:\(\s*)?)['"]([^'"]+)['"]/g)) {
    if (match[1].startsWith('.') && resolve(dirname(file), match[1]).startsWith(resolve(packageRoot, 'src') + '/')) {
      throw new Error(`Docs site must use public package imports: ${name}: ${match[1]}`);
    }
  }
}
console.log(`${routes.length} routes, ${siteLinkCount} docs site links, ${ids.length} unique IDs, CSS tokens/assets and ${scripts} scripts checked`);
