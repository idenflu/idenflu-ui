import test from 'node:test';
import { evaluateToken } from '../packages/react/scripts/css-tokens.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  checkTokenDocumentation,
  readColorSources,
  renderColorRoleTable,
  renderStyleColorTable,
  renderStyleScaleTable,
  rootTokens,
  scaleRoles,
  styleRoles,
  syncTokenDocumentation,
} from '../scripts/sync-token-docs.mjs';
import { checkSiteGuide, countDocuments, renderDocumentCount, syncSiteGuide } from '../scripts/sync-site-guide.mjs';

const sources = await readColorSources(fileURLToPath(new URL('../packages/react/', import.meta.url)));
const markdown = await readFile(new URL('../docs/reference/react-components.md', import.meta.url), 'utf8');
const routes = JSON.parse(await readFile(new URL('../site/routes.json', import.meta.url), 'utf8'));
const guide = await readFile(new URL('../docs/guides/site-guide.md', import.meta.url), 'utf8');
const ownedBlock = name => new RegExp(`<!-- generated:${name}:start -->\\n([\\s\\S]*?)\\n<!-- generated:${name}:end -->`);
const tableRows = table => table.split('\n').slice(2).map(row => row.split('|').slice(1, -1).map(cell => cell.trim().replace(/^`|`$/g, '')));

test('published color and scale defaults match styles.css', () => {
  assert.doesNotThrow(() => checkTokenDocumentation(sources, markdown));
});

test('the styles.css color table lists every documented role', () => {
  const rows = tableRows(markdown.match(ownedBlock('style-colors'))[1]);
  assert.deepEqual(rows.map(row => row[0]), styleRoles.map(([name]) => name));
  assert.deepEqual(rows.find(row => row[0] === '--ids-canvas').slice(1, 3), ['#FFFFFF', '#141414']);
});

test('the public color role list names exactly the roles colors.css declares', () => {
  assert.match(markdown.match(ownedBlock('color-roles'))[1], /\| 배경·표면 \| `--ids-canvas` · /);
  const added = { ...sources, colorCss: `${sources.colorCss}\n:where(:root) { --surface-extra: #ffffff; }` };
  assert.throws(() => renderColorRoleTable(added), /목록에 없습니다: --surface-extra/);
  const removed = { ...sources, styleCss: sources.styleCss.replace(/^\s*--ids-focus-on-danger:.*$/gm, '') };
  assert.throws(() => renderColorRoleTable(removed), /styles\.css에 없습니다: --ids-focus-on-danger/);
  // Removed in 0.18.0: duplicates and roles that only one theme declared.
  for (const name of ['--disabled', '--divider', '--selected-surface', '--inverse-canvas', '--canvas-inverse', '--text-inverse', '--border-inverse']) {
    assert.equal(rootTokens(sources.styleCss).dark.has(name), false, name);
  }
});

test('tinted steps move toward the canvas in both themes and dark primary states differ', () => {
  const tokens = rootTokens(sources.styleCss);
  // A tint can be a palette step, a literal or a mix. Check the rendered lightness.
  const luminance = (theme, name) => {
    const { value } = evaluateToken(tokens[theme], name, 'color');
    return value.slice(1).match(/../g).reduce((sum, hex, i) => {
      const c = parseInt(hex, 16) / 255;
      return sum + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    }, 0);
  };
  for (const role of ['primary', 'info', 'success', 'warning', 'danger']) {
    const names = ['', '-light', '-lighter', '-lightest'].map(suffix => `--ids-${role}${suffix}`);
    for (const theme of ['light', 'dark']) {
      const canvas = luminance(theme, '--ids-canvas');
      const distances = names.map(name => Math.abs(luminance(theme, name) - canvas));
      assert.ok(distances.slice(1).every((value, i) => value < distances[i]), theme + ' ' + role);
    }
  }
  assert.notEqual(tokens.dark.get('--ids-primary-hover'), tokens.dark.get('--ids-primary'));
  assert.notEqual(tokens.dark.get('--ids-primary-pressed'), tokens.dark.get('--ids-primary-hover'));
});

test('the styles.css table resolves both themes with the root cascade', () => {
  const tokens = rootTokens(sources.styleCss);
  // colors.css uses :where() defaults, so the dark overrides apply on top of the light roles.
  assert.equal(tokens.light.get('--ids-canvas'), 'var(--ids-color-white)');
  assert.equal(tokens.dark.get('--ids-canvas'), '#141414');
  const css = `:root { --a: #111111; }\n:where(:root) { --a: #222222; --b: #333333; }\n:where([data-theme="dark"]) { --a: #444444; --b: #555555; }\n:root[data-theme="dark"] { --c: var(--b); }`;
  const resolved = rootTokens(css);
  assert.equal(resolved.light.get('--a'), '#111111');
  // A plain :root declaration also wins over a zero-specificity dark default.
  assert.equal(resolved.dark.get('--a'), '#111111');
  assert.equal(resolved.dark.get('--b'), '#555555');
  assert.equal(resolved.dark.get('--c'), 'var(--b)');
});

test('changing a public primitive invalidates the document until regeneration without changing API text', () => {
  const nextCss = `${sources.styleCss}\n:where([data-theme="dark"]) {\n--ids-canvas: var(--documentation-test-canvas);\n--documentation-test-canvas: var(--documentation-test-color);\n--documentation-test-color: #123456;\n}`;
  const next = { ...sources, styleCss: nextCss };
  assert.throws(() => checkTokenDocumentation(next, markdown), /npm run docs:tokens/);
  const generated = syncTokenDocumentation(next, markdown);
  assert.match(generated, /\| `--ids-canvas` \| `#FFFFFF` \| `#123456` \| 페이지 배경 \|/);
  assert.doesNotThrow(() => checkTokenDocumentation(next, generated));
  const outside = value => value.replace(/<!-- generated:style-colors:start -->[\s\S]*?<!-- generated:style-colors:end -->/g, 'TABLE');
  assert.equal(outside(generated), outside(markdown));
});

test('the scale table lists layers, motion and shadows from styles.css for both themes', () => {
  const rows = tableRows(markdown.match(ownedBlock('style-scales'))[1]);
  assert.deepEqual(rows.map(row => row[0]), scaleRoles.map(([name]) => name));
  const value = name => rows.find(row => row[0] === name).slice(1, 3);
  // Popups stay above app sticky regions, then dialogs, toasts and tooltips.
  const order = ['--ids-z-focus', '--ids-z-sticky', '--ids-z-dropdown', '--ids-z-dialog', '--ids-z-toast', '--ids-z-tooltip'].map(name => Number(value(name)[0]));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.equal(new Set(order).size, order.length);
  assert.deepEqual(value('--ids-z-popover'), value('--ids-z-dropdown'));
  for (const name of ['--ids-shadow-popup', '--ids-shadow-toast', '--ids-shadow-dialog']) {
    const [light, dark] = value(name);
    assert.notEqual(light, dark, `${name} has a dark value`);
  }
  const next = `${sources.styleCss}\n:where(:root) { --ids-z-toast: var(--documentation-test-layer); --documentation-test-layer: 7; }`;
  assert.match(renderStyleScaleTable(next), /\| `--ids-z-toast` \| `7` \| `7` \| Toast \|/);
  assert.throws(() => checkTokenDocumentation({ ...sources, styleCss: next }, markdown), /npm run docs:tokens/);
  assert.throws(() => renderStyleScaleTable(`${sources.styleCss}\n:root { --ids-z-toast: var(--missing); }`), /문서 단계 토큰이 없습니다/);
  assert.throws(() => renderStyleScaleTable(`${sources.styleCss}\n:root { --ids-z-toast: calc(var(--ids-z-dialog) + 1); }`), /단계 토큰 형식/);
});

test('invalid aliases and absent or duplicate ownership markers fail explicitly', () => {
  assert.throws(() => renderStyleColorTable(`${sources.styleCss}\n:root {--ids-canvas: var(--missing);}`), /문서 색상 토큰이 없습니다/);
  assert.throws(() => renderStyleColorTable(`${sources.styleCss}\n:root {--ids-canvas: var(--ids-canvas);}`), /순환 토큰 참조/);
  assert.throws(() => renderStyleColorTable(`${sources.styleCss}\n:root {--ids-canvas: color-mix(in srgb, white 50%, black);}`), /토큰 형식/);
  assert.throws(() => syncTokenDocumentation(sources, '# API'), /마커/);
  assert.throws(() => syncTokenDocumentation(sources, `${markdown}\n<!-- generated:style-colors:end -->`), /마커/);
  assert.throws(() => syncTokenDocumentation(sources, `${markdown}\n<!-- generated:style-scales:start -->`), /마커/);
});

test('the docs site guide states the registered document count by group', () => {
  assert.doesNotThrow(() => checkSiteGuide(routes, guide));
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

test('adding a route invalidates the docs site guide until regeneration', () => {
  const next = [...routes, { route: 'components/example', title: 'Example', group: 'Components', description: '예시', searchTerms: '' }];
  assert.throws(() => checkSiteGuide(next, guide), /npm run docs:tokens/);
  const generated = syncSiteGuide(next, guide);
  assert.match(generated, new RegExp(`총 ${routes.length + 1}개 문서입니다`));
  assert.equal(renderDocumentCount([
    { group: 'Getting started' }, { group: 'Patterns' }, { group: 'Patterns / Form' }, { group: 'Patterns / Form' },
  ]), 'Getting started 1개, Patterns 3개(Form 2개 포함)로 총 4개 문서입니다.');
  assert.throws(() => syncSiteGuide(routes, '# 문서 사이트'), /마커/);
});
