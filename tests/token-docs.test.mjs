import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  checkTokenDocumentation,
  readColorSources,
  renderStyleColorTable,
  renderTokenColorTable,
  rootTokens,
  styleRoles,
  syncTokenDocumentation,
} from '../scripts/sync-token-docs.mjs';
import { checkStudioGuide, countDocuments, renderDocumentCount, syncStudioGuide } from '../scripts/sync-studio-guide.mjs';

const sources = await readColorSources(fileURLToPath(new URL('../packages/react/', import.meta.url)));
const markdown = await readFile(new URL('../docs/reference/react-components.md', import.meta.url), 'utf8');
const routes = JSON.parse(await readFile(new URL('../systems/idenflu-mono/studio/routes.json', import.meta.url), 'utf8'));
const guide = await readFile(new URL('../docs/guides/studio-guide.md', import.meta.url), 'utf8');
const ownedBlock = name => new RegExp(`<!-- generated:${name}:start -->\\n([\\s\\S]*?)\\n<!-- generated:${name}:end -->`);
const tableRows = table => table.split('\n').slice(2).map(row => row.split('|').slice(1, -1).map(cell => cell.trim().replace(/^`|`$/g, '')));

test('published color defaults match styles.css and the tokens.css compatibility values', () => {
  assert.doesNotThrow(() => checkTokenDocumentation(sources, markdown));
});

test('the installed styles.css table comes first and the compatibility table is separate', () => {
  const styles = markdown.indexOf('<!-- generated:style-colors:start -->');
  const compatibility = markdown.indexOf('<!-- generated:token-colors:start -->');
  assert.ok(styles > 0 && compatibility > styles);
  const between = markdown.slice(styles, compatibility);
  assert.match(between, /### tokens\.css 호환 값/);
  const rows = tableRows(markdown.match(ownedBlock('style-colors'))[1]);
  assert.deepEqual(rows.map(row => row[0]), styleRoles.map(([name]) => name));
  // The default installation path uses the dark canvas from colors.css, not the separate artifact.
  assert.deepEqual(rows.find(row => row[0] === '--canvas').slice(1, 3), ['#FFFFFF', '#1D1D1D']);
  const legacy = tableRows(markdown.match(ownedBlock('token-colors'))[1]);
  assert.deepEqual(legacy.find(row => row[0] === '--canvas').slice(1, 4), ['#FFFFFF', '#161616', 'Dark `#1D1D1D']);
});

test('the styles.css table resolves both themes with the root cascade', () => {
  const tokens = rootTokens(sources.styleCss);
  // colors.css uses :where() defaults, so the dark overrides apply on top of the light roles.
  assert.equal(tokens.light.get('--canvas'), 'var(--color-white)');
  assert.equal(tokens.dark.get('--canvas'), 'var(--color-neutral-900)');
  const css = `:root { --a: #111111; }\n:where(:root) { --a: #222222; --b: #333333; }\n:where(:root[data-theme="dark"]) { --a: #444444; --b: #555555; }\n:root[data-theme="dark"] { --c: var(--b); }`;
  const resolved = rootTokens(css);
  assert.equal(resolved.light.get('--a'), '#111111');
  // A plain :root declaration also wins over a zero-specificity dark default.
  assert.equal(resolved.dark.get('--a'), '#111111');
  assert.equal(resolved.dark.get('--b'), '#555555');
  assert.equal(resolved.dark.get('--c'), 'var(--b)');
});

test('changing a public primitive invalidates the document until regeneration without changing API text', () => {
  const nextCss = `${sources.styleCss}\n:where(:root[data-theme="dark"]) {\n--canvas: var(--documentation-test-canvas);\n--documentation-test-canvas: var(--documentation-test-color);\n--documentation-test-color: #123456;\n}`;
  const next = { ...sources, styleCss: nextCss };
  assert.throws(() => checkTokenDocumentation(next, markdown), /npm run docs:tokens/);
  const generated = syncTokenDocumentation(next, markdown);
  assert.match(generated, /\| `--canvas` \| `#FFFFFF` \| `#123456` \| 페이지 배경 \|/);
  assert.match(generated, /\| `--canvas` \| `#FFFFFF` \| `#161616` \| Dark `#123456` \|/);
  assert.doesNotThrow(() => checkTokenDocumentation(next, generated));
  const outside = value => value.replace(/<!-- generated:(?:style|token)-colors:start -->[\s\S]*?<!-- generated:(?:style|token)-colors:end -->/g, 'TABLE');
  assert.equal(outside(generated), outside(markdown));
});

test('invalid aliases and absent or duplicate ownership markers fail explicitly', () => {
  assert.throws(() => renderStyleColorTable(`${sources.styleCss}\n:root {--canvas: var(--missing);}`), /문서 색상 토큰이 없습니다/);
  assert.throws(() => renderStyleColorTable(`${sources.styleCss}\n:root {--canvas: var(--canvas);}`), /순환 토큰 참조/);
  assert.throws(() => renderStyleColorTable(`${sources.styleCss}\n:root {--canvas: color-mix(in srgb, white 50%, black);}`), /토큰 형식/);
  assert.throws(() => renderTokenColorTable(`${sources.tokenCss}\n:root {--canvas: var(--missing);}`, sources.styleCss), /문서 색상 토큰이 없습니다/);
  assert.throws(() => syncTokenDocumentation(sources, '# API'), /마커/);
  assert.throws(() => syncTokenDocumentation(sources, `${markdown}\n<!-- generated:token-colors:start -->`), /마커/);
  assert.throws(() => syncTokenDocumentation(sources, `${markdown}\n<!-- generated:style-colors:end -->`), /마커/);
});

test('the Studio guide states the registered document count by group', () => {
  assert.doesNotThrow(() => checkStudioGuide(routes, guide));
  const { total, groups } = countDocuments(routes);
  assert.equal(total, routes.length);
  assert.equal(groups.reduce((sum, group) => sum + group.count, 0), total);
  for (const group of groups) {
    assert.equal(group.count, routes.filter(route => route.group === group.name || route.group.startsWith(`${group.name} / `)).length, group.name);
  }
  assert.deepEqual(groups.map(group => group.name), [...new Set(routes.map(route => route.group.split(' / ')[0]))]);
  assert.equal(guide.match(ownedBlock('document-count'))[1], renderDocumentCount(routes));
  assert.match(guide.match(ownedBlock('document-count'))[1], new RegExp(`총 ${routes.length}개 문서입니다\\.$`));
});

test('adding a route invalidates the Studio guide until regeneration', () => {
  const next = [...routes, { route: 'components/example', title: 'Example', group: 'Components', description: '예시', searchTerms: '' }];
  assert.throws(() => checkStudioGuide(next, guide), /npm run docs:tokens/);
  const generated = syncStudioGuide(next, guide);
  assert.match(generated, new RegExp(`총 ${routes.length + 1}개 문서입니다`));
  assert.equal(renderDocumentCount([
    { group: 'Getting started' }, { group: 'Patterns' }, { group: 'Patterns / Form' }, { group: 'Patterns / Form' },
  ]), 'Getting started 1개, Patterns 3개(Form 2개 포함)로 총 4개 문서입니다.');
  assert.throws(() => syncStudioGuide(routes, '# Studio'), /마커/);
});
