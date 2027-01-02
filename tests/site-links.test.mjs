import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  checkComponentIndex,
  checkRepositorySiteLinks,
  checkSiteLinks,
  explicitIds,
  pageFolders,
  readSectionIds,
  siteLinks,
} from '../scripts/check-site-links.mjs';
import { checkDocumentIndex, checkRepositoryDocumentIndex } from '../scripts/check-docs-index.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const routes = JSON.parse(await readFile(new URL('../site/routes.json', import.meta.url), 'utf8'));
const reference = await readFile(new URL('../docs/reference/react-components.md', import.meta.url), 'utf8');

test('repository documents link only to registered docs routes and explicit sections', async () => {
  assert.ok(await checkRepositorySiteLinks(root) > routes.filter(item => item.group.startsWith('Components / ')).length);
});

test('site links keep the route and the section query', () => {
  assert.deepEqual(siteLinks('[A](https://idenflu.github.io/idenflu-ui/#/components/badge?section=badge-api-title) [B](https://idenflu.github.io/idenflu-ui/)'), [
    { href: 'https://idenflu.github.io/idenflu-ui/#/components/badge?section=badge-api-title', route: 'components/badge', section: 'badge-api-title' },
    { href: 'https://idenflu.github.io/idenflu-ui/', route: undefined, section: undefined },
  ]);
  assert.equal(siteLinks('<https://idenflu.github.io/idenflu-ui/#/>')[0].route, 'overview');
});

test('page folders and explicit IDs come from the page registry and sources', () => {
  const folders = pageFolders(`import { InstallationPage } from "./getting-started/installation/page";
import { ColorDemos, usage as colorUsage } from "./foundations/colors/page";
export const documentPages = { "installation": { Page: InstallationPage }, "foundations/colors": { Page: ColorDemos, usage: colorUsage } };`);
  assert.deepEqual([...folders], [['installation', 'getting-started/installation'], ['foundations/colors', 'foundations/colors']]);
  assert.deepEqual(explicitIds(`<Section id="a-api" /><Section id={'b'} />{ id: "c" }<div data-id="d" />`), ['a-api', 'b', 'c']);
});

test('template documents registered through the catalog have their sections', async () => {
  const sections = await readSectionIds(fileURLToPath(new URL('../site', import.meta.url)));
  const documents = routes.filter(item => item.route.startsWith('templates/')).map(item => item.route);
  assert.ok(documents.length > 0);
  for (const route of documents) assert.ok(sections.get(route)?.has(`${route.slice('templates/'.length)}-example`), route);
});

test('unknown routes and sections fail with the document name', () => {
  const sections = new Map([['components/badge', new Set(['badge-api'])]]);
  const documents = text => [{ file: 'README.md', text }];
  const base = 'https://idenflu.github.io/idenflu-ui/#/';
  assert.doesNotThrow(() => checkSiteLinks(documents(`${base}components/badge?section=badge-api-title ${base}components/badge?section=badge-api`), routes, sections));
  // Sections named as examples in routes.json are accepted although the page map does not list them.
  assert.doesNotThrow(() => checkSiteLinks(documents(`${base}patterns/form/basic?section=form-profile`), routes, sections));
  assert.throws(() => checkSiteLinks(documents(`${base}patterns/form/basic?section=form-profil`), routes, sections), /patterns\/form\/basic 문서에 없는 섹션/);
  assert.throws(() => checkSiteLinks(documents(`${base}components/badges`), routes, sections), /README\.md: 문서 사이트에 없는 경로/);
  assert.throws(() => checkSiteLinks(documents(`${base}components/badge?section=badge-props-title`), routes, sections), /components\/badge 문서에 없는 섹션/);
});

test('the component reference links every component document', () => {
  assert.doesNotThrow(() => checkComponentIndex(reference, routes));
  const next = [...routes, { route: 'components/example', title: 'Example', group: 'Components / 입력', description: '예시', searchTerms: '' }];
  assert.throws(() => checkComponentIndex(reference, next), /components\/example/);
});

test('the documentation index lists every Markdown file under docs', async () => {
  await checkRepositoryDocumentIndex(root);
  const index = '[가이드](guides/a.md) · [절](qa/b.md#절) · [외부](https://example.com/docs/c.md) · [루트](../CHANGELOG.md)';
  checkDocumentIndex(index, ['README.md', 'guides/a.md', 'qa/b.md']);
  assert.throws(() => checkDocumentIndex(index, ['guides/a.md', 'qa/c.md', 'migrations/grid.md']), /문서 목록에 없는 문서입니다: qa\/c\.md, migrations\/grid\.md/);
});
