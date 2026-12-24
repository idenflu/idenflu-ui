import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'esbuild';
import * as icons from '../dist/icons/index.js';
import { fillIconNames, Icon, iconNames } from '../dist/index.js';
import { generateIcons } from '../scripts/generate-icons.mjs';

const sprite = await readFile(new URL('../assets/icons/icons.svg', import.meta.url), 'utf8');
const parse = text => new JSDOM(text, { contentType: 'image/svg+xml' }).window.document;
const nameOf = id => id.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join('') + 'Icon';

test('every symbol produces a component preserving drawing elements and attributes', () => {
  const symbols = [...parse(sprite).documentElement.children];
  assert.equal(Object.keys(icons).length, symbols.length);
  for (const symbol of symbols) {
    const name = nameOf(symbol.id), component = icons[name];
    assert.ok(component, name);
    const rendered = parse(renderToStaticMarkup(React.createElement(component))).documentElement;
    const originalNodes = [symbol, ...symbol.querySelectorAll('*')];
    const renderedNodes = [rendered, ...rendered.querySelectorAll('*')];
    assert.equal(originalNodes.length, renderedNodes.length, name);
    originalNodes.forEach((node, index) => {
      const result = renderedNodes[index];
      if (index) assert.equal(result.localName, node.localName, name);
      for (const attr of node.attributes) {
        if (index === 0 && attr.name === 'id') continue;
        const actual = result.getAttribute(attr.name);
        if (attr.name === 'id') assert.ok(actual.endsWith('-' + attr.value), name);
        else if (attr.value.includes('url(#')) assert.ok(actual.includes('-' + attr.value.slice(5)), name);
        else assert.equal(actual, attr.value, `${name}: ${attr.name}`);
      }
    });
  }
});

test('the component sprite contains outline symbols with the common stroke settings', () => {
  const symbols = [...parse(sprite).documentElement.children];
  assert.ok(symbols.length > 0);
  for (const symbol of symbols) {
    assert.doesNotMatch(symbol.id, /-fill$/);
    for (const [name, value] of Object.entries({viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', 'stroke-width':'1.5', 'stroke-linecap':'square', 'stroke-linejoin':'miter'})) {
      assert.equal(symbol.getAttribute(name), value, `${symbol.id}: ${name}`);
    }
  }
});

test('size, accessible label, color inheritance and isolated mask IDs work', () => {
  const doc = parse(`<root>${renderToStaticMarkup(React.createElement(React.Fragment, null,
    React.createElement(icons.PinOffIcon, { size: 20, label: '고정 해제', 'data-test': 'one' }),
    React.createElement(icons.PinOffIcon), React.createElement(icons.PlusIcon)))}</root>`);
  const [first, second, add] = doc.documentElement.children;
  assert.equal(first.getAttribute('width'), '20');
  assert.equal(first.getAttribute('aria-label'), '고정 해제');
  assert.equal(first.getAttribute('role'), 'img');
  assert.equal(first.getAttribute('data-test'), 'one');
  assert.equal(second.getAttribute('aria-hidden'), 'true');
  assert.equal(add.getAttribute('stroke'), 'currentColor');
  const a = first.querySelector('mask').id, b = second.querySelector('mask').id;
  assert.notEqual(a, b);
  assert.equal(first.querySelector('[mask]').getAttribute('mask'), `url(#${a})`);
  assert.equal(second.querySelector('[mask]').getAttribute('mask'), `url(#${b})`);
});

test('generator rejects unresolved references and duplicate names', () => {
  assert.throws(() => generateIcons('<svg xmlns="http://www.w3.org/2000/svg"><symbol id="x"><path mask="url(#missing)"/></symbol></svg>'), /Missing ID/);
  assert.throws(() => generateIcons('<svg xmlns="http://www.w3.org/2000/svg"><symbol id="x"/><symbol id="x"/></svg>'), /duplicate symbol/);
});

test('a single icon import excludes unrelated drawings', async () => {
  const result = await build({ stdin: { contents: "export { PlusIcon } from '@idenflu/idf-ui-react/icons'", resolveDir: new URL('..', import.meta.url).pathname }, bundle: true, write: false, format: 'esm', external: ['react', 'react/jsx-runtime'] });
  assert.match(result.outputFiles[0].text, /M5 12h14/);
  assert.doesNotMatch(result.outputFiles[0].text, /BookmarkIcon|PinOffIcon/);
});

test('iconNames and fillIconNames list every public name once in alphabetical order', async () => {
  const ids = text => [...parse(text).documentElement.children].map(symbol => symbol.id).sort();
  assert.deepEqual(iconNames, ids(sprite));
  assert.deepEqual(fillIconNames, ids(await readFile(new URL('../assets/icons/icons-fill.svg', import.meta.url), 'utf8')));
  assert.ok(fillIconNames.every(name => iconNames.includes(name)));
  // The icons entry keeps exporting components only, so apps can still iterate over it.
  assert.deepEqual(Object.keys(icons).sort(), iconNames.map(nameOf).sort());
  const empty = generateIcons('<svg xmlns="http://www.w3.org/2000/svg"><symbol id="b"/><symbol id="a"/></svg>').get('../icon-names.ts');
  assert.match(empty, /export const iconNames: readonly IconName\[\] = \["a", "b"\];/);
  assert.match(empty, /export const fillIconNames: readonly FillIconName\[\] = \[\];/);
});

test('apps that only render Icon do not bundle the name lists', async () => {
  const bundle = async name => (await build({ stdin: { contents: `export { ${name} } from '@idenflu/idf-ui-react'`, resolveDir: new URL('..', import.meta.url).pathname }, bundle: true, write: false, format: 'esm', external: ['react', 'react-dom', 'react/jsx-runtime'] })).outputFiles[0].text;
  assert.match(await bundle('iconNames'), /conveyor-junction/);
  assert.doesNotMatch(await bundle('Icon'), /conveyor-junction/);
});

test('renamed and removed icons expose only their intended component names', () => {
  for (const name of ['PlusIcon', 'XIcon', 'XCircleIcon', 'VisibilityOffIcon', 'ExcelIcon', 'RotateIcon', 'MinusIcon', 'TrashIcon', 'UserIcon', 'ArrowRightLeftIcon', 'AsteriskSquareIcon', 'CalendarClockIcon', 'CropIcon', 'FilePenIcon', 'FolderInputIcon', 'FolderOutputIcon', 'LineHeightIcon', 'ListIcon', 'PenLineIcon', 'PlayDisabledIcon', 'RestartIcon', 'RotateAsteriskIcon', 'TableIcon', 'Table2Icon', 'TextIcon', 'TreeIcon']) assert.ok(icons[name], name);
  for (const name of ['AddIcon', 'CloseIcon', 'CloseCircleIcon', 'ErrorCircleIcon', 'EyeOffIcon', 'MicrosoftExcelIcon', 'RefreshIcon', 'RemoveIcon', 'Trash2Icon', 'BriefcaseIcon', 'CartIcon', 'CreditCardIcon', 'CrownIcon', 'IdCardIcon', 'ReceiptIcon', 'PersonIcon']) assert.equal(icons[name], undefined, name);
});

test('name-based icons and CSS masks cover the same final sprite symbols', async () => {
  const symbols = [...parse(sprite).documentElement.children];
  const names = await readFile(new URL('../src/icons/icon-names.ts', import.meta.url), 'utf8');
  const css = await readFile(new URL('../src/components/icon/icon.css', import.meta.url), 'utf8');
  for (const symbol of symbols) {
    assert.ok(names.includes(JSON.stringify(symbol.id)), symbol.id);
    const rule = css.split('\n').find(line => line.startsWith(`.icon-${symbol.id} {`));
    assert.ok(rule, symbol.id);
    const encoded = rule.match(/data:image\/svg\+xml,([^" ]+)/)?.[1];
    assert.ok(encoded, symbol.id);
    const mask = parse(decodeURIComponent(encoded)).documentElement;
    assert.equal(mask.localName, 'svg');
    assert.equal(mask.querySelectorAll('*').length, symbol.querySelectorAll('*').length, symbol.id);
  }
  assert.doesNotMatch(css, /assets\/icons\//);
});

test('equipment and logistics icons are public by name and as components with readable small shapes', async () => {
  const added = ['motor', 'sensor', 'roller', 'gear', 'valve', 'pump', 'robot-arm', 'agv', 'amr', 'lift', 'sorter',
    'conveyor-belt', 'conveyor-roller', 'conveyor-chain', 'conveyor-curve', 'conveyor-junction',
    'forklift', 'pallet', 'storage-rack', 'platform-cart', 'cargo-container',
    'inbound', 'outbound', 'picking', 'sorting', 'packing', 'returns',
    'emergency-stop', 'preventive-maintenance', 'fault', 'vibration', 'pressure'];
  assert.equal(new Set(added).size, 32);
  const symbols = new Map([...parse(sprite).documentElement.children].map(symbol => [symbol.id, symbol]));
  const names = await readFile(new URL('../src/icons/icon-names.ts', import.meta.url), 'utf8');
  const drawings = new Set();
  // Existing names and public paths stay available next to the new detailed variants.
  for (const name of ['conveyor', 'package', 'barcode', 'qr-code', 'scan-line', 'truck', 'warehouse', 'wrench']) {
    assert.ok(symbols.has(name), name);
    assert.ok(icons[nameOf(name)], name);
  }
  for (const name of added) {
    const symbol = symbols.get(name);
    assert.ok(symbol, name);
    assert.ok(names.includes(JSON.stringify(name)), name);
    const component = icons[nameOf(name)];
    assert.ok(component, nameOf(name));
    const decorative = parse(renderToStaticMarkup(React.createElement(component))).documentElement;
    assert.equal(decorative.getAttribute('aria-hidden'), 'true', name);
    assert.equal(decorative.getAttribute('width'), '16', name);
    const labelled = parse(renderToStaticMarkup(React.createElement(component, { size: 24, label: name }))).documentElement;
    assert.equal(labelled.getAttribute('role'), 'img', name);
    assert.equal(labelled.getAttribute('aria-label'), name);
    assert.equal(labelled.getAttribute('width'), '24', name);
    const span = parse(`<root>${renderToStaticMarkup(React.createElement(Icon, { name, size: 24 }))}</root>`).documentElement.firstElementChild;
    assert.equal(span.getAttribute('class'), `idsIcon-root idsIcon icon-${name}`);
    assert.equal(span.getAttribute('aria-hidden'), 'true');
    // A drawing must not reuse another icon's shapes, so similar pairs such as agv/amr stay distinct.
    const drawing = symbol.innerHTML.replace(/\s+/g, ' ').trim();
    assert.ok(!drawings.has(drawing), name);
    drawings.add(drawing);
    for (const node of symbol.querySelectorAll('*')) {
      for (const attr of ['stroke-width']) if (node.hasAttribute(attr) && node.closest('mask') === null) assert.equal(node.getAttribute(attr), '1.5', `${name}: ${attr}`);
      // Every drawing stays inside the 24×24 canvas including the 1.5px stroke.
      for (const attr of ['x', 'cx']) if (node.hasAttribute(attr) && node.closest('mask') === null) assert.ok(Number(node.getAttribute(attr)) >= 0.75, `${name}: ${attr}`);
    }
  }
  for (const [first, second] of [['agv', 'amr'], ['inbound', 'outbound'], ['conveyor-belt', 'conveyor-chain'], ['conveyor-belt', 'conveyor'], ['packing', 'package'], ['sorter', 'sorting']]) {
    assert.notEqual(symbols.get(first).innerHTML.replace(/\s+/g, ''), symbols.get(second).innerHTML.replace(/\s+/g, ''), `${first}/${second}`);
  }
});
