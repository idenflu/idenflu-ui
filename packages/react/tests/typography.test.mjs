import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as UI from '../dist/index.js';

const ts = createRequire(import.meta.url)('typescript');
const { Heading, Text, Caption } = UI;
const render = element => JSDOM.fragment(renderToStaticMarkup(element)).firstElementChild;

test('each component renders its default element and classes', () => {
  for (const [Component, tag, classes] of [
    [Heading, 'H2', 'idsHeading-root idsHeading-md idsTypography-default'],
    [Text, 'SPAN', 'idsText-root idsText-regular idsTypography-default'],
    [Caption, 'SPAN', 'idsCaption-root idsTypography-secondary'],
  ]) {
    const node = render(h(Component, null, '내용'));
    assert.equal(node.tagName, tag);
    assert.equal(node.className, classes);
    assert.deepEqual(node.getAttributeNames().sort(), ['class', 'data-ids-typography']);
    assert.equal(node.getAttribute('data-ids-typography'), 'true');
    assert.equal(node.textContent, '내용');
  }
});

test('as changes the element without changing the size', () => {
  for (const as of ['h1', 'h2', 'h3', 'h4', 'h5', 'h6']) {
    const node = render(h(Heading, { as }, '제목'));
    assert.equal(node.localName, as);
    assert.ok(node.classList.contains('idsHeading-md'));
  }
  for (const as of ['span', 'p', 'strong', 'em']) assert.equal(render(h(Text, { as }, '본문')).localName, as);
  for (const as of ['span', 'p', 'small']) assert.equal(render(h(Caption, { as }, '설명')).localName, as);
});

test('size, weight, color and align map to classes and never reach the DOM as attributes', () => {
  for (const size of ['sm', 'md', 'lg']) assert.ok(render(h(Heading, { size })).classList.contains(`idsHeading-${size}`));
  for (const weight of ['regular', 'medium', 'semibold', 'bold']) {
    // An explicit weight also wins over the strong default.
    for (const as of ['span', 'strong']) {
      const node = render(h(Text, { as, weight }));
      assert.deepEqual([...node.classList].filter(name => /^idsText-(?!root)/.test(name)), [`idsText-${weight}`]);
    }
  }
  assert.ok(render(h(Text, { as: 'strong' })).classList.contains('idsText-semibold'));
  for (const Component of [Heading, Text, Caption]) {
    for (const color of ['default', 'secondary', 'accent', 'danger']) {
      const node = render(h(Component, { color }));
      assert.deepEqual([...node.classList].filter(name => name.startsWith('idsTypography-')), [`idsTypography-${color}`]);
    }
    for (const align of ['start', 'center', 'end']) assert.ok(render(h(Component, { align })).classList.contains(`idsTypography-${align}`));
    const node = render(h(Component, { align: 'end', truncate: true, tabularNums: true, color: 'accent' }));
    assert.ok(node.classList.contains('idsTypography-tabularNums'));
    assert.deepEqual(node.getAttributeNames().sort(), ['class', 'data-ids-typography']);
    assert.equal(node.getAttribute('data-ids-typography'), 'true');
  }
});

test('truncate and lineClamp give inline elements a box of their own', () => {
  const names = (Component, props) => [...render(h(Component, props)).classList]
    .filter(name => /^idsTypography-(truncate|lineClamp|inlineBox)$/.test(name)).sort();
  for (const [option, name] of [[{ truncate: true }, 'idsTypography-truncate'], [{ lineClamp: 2 }, 'idsTypography-lineClamp']]) {
    for (const [Component, as] of [[Heading, 'h3'], [Text, 'p'], [Caption, 'p']]) assert.deepEqual(names(Component, { as, ...option }), [name]);
    for (const [Component, as] of [[Text, 'span'], [Text, 'strong'], [Text, 'em'], [Caption, 'span'], [Caption, 'small']]) {
      assert.deepEqual(names(Component, { as, ...option }), ['idsTypography-inlineBox', name].sort());
    }
  }
  assert.deepEqual(names(Text, { truncate: false }), []);
});

test('a positive integer lineClamp wins over truncate and other values are ignored', () => {
  const clamped = render(h(Text, { as: 'p', truncate: true, lineClamp: 3, style: { opacity: 0.5 } }));
  assert.ok(clamped.classList.contains('idsTypography-lineClamp'));
  assert.equal(clamped.classList.contains('idsTypography-truncate'), false);
  assert.match(clamped.getAttribute('style'), /-webkit-line-clamp:3(?:;|$)/);
  assert.match(clamped.getAttribute('style'), /opacity:0\.5/);
  for (const lineClamp of [0, -1, 1.5, NaN, Infinity, undefined]) {
    const plain = render(h(Text, { as: 'p', lineClamp }));
    assert.equal(plain.className, 'idsText-root idsText-regular idsTypography-default', String(lineClamp));
    assert.equal(plain.hasAttribute('style'), false);
    const truncated = render(h(Text, { as: 'p', lineClamp, truncate: true }));
    assert.ok(truncated.classList.contains('idsTypography-truncate'), String(lineClamp));
  }
});

test('native attributes, className and style reach the element', () => {
  for (const [Component, root] of [[Heading, 'idsHeading-root'], [Text, 'idsText-root'], [Caption, 'idsCaption-root']]) {
    const node = render(h(Component, {
      id: 'copy', className: 'app-copy', style: { marginTop: 4 }, title: '전체 이름', lang: 'ko',
      'aria-describedby': 'hint', 'data-row': 3,
    }, '내용'));
    assert.equal(node.id, 'copy');
    assert.equal(node.classList[0], root);
    assert.equal([...node.classList].at(-1), 'app-copy');
    assert.equal(node.style.marginTop, '4px');
    assert.equal(node.title, '전체 이름');
    assert.equal(node.lang, 'ko');
    assert.equal(node.getAttribute('aria-describedby'), 'hint');
    assert.equal(node.dataset.row, '3');
  }
});

test('styles.css publishes the typography rules and shared root defaults', async () => {
  const css = await readFile(new URL('../dist/styles.css', import.meta.url), 'utf8');
  assert.match(css, /--ids-font-size-page-title: calc\(var\(--ids-font-size-base\) \+ 10px\);/);
  assert.match(css, /--ids-line-height-page-title: calc\(var\(--ids-line-height-base\) \+ 10px\);/);
  const roots = css.match(/:where\(\s*\.idsAccordion-root,[^)]*\)/)?.[0] ?? '';
  for (const name of ['idsHeading-root', 'idsText-root', 'idsCaption-root']) assert.ok(roots.includes(`.${name}`), name);
  // Every class that the components can render has a rule.
  const markup = [
    ...['sm', 'md', 'lg'].map(size => h(Heading, { size })),
    ...['regular', 'medium', 'semibold', 'bold'].map(weight => h(Text, { weight })),
    ...['default', 'secondary', 'accent', 'danger'].map(color => h(Caption, { color })),
    ...['start', 'center', 'end'].map(align => h(Text, { align, tabularNums: true })),
    h(Text, { truncate: true }), h(Text, { lineClamp: 2 }),
  ].flatMap(element => [...render(element).classList]);
  for (const name of new Set(markup)) assert.match(css, new RegExp(`\\.${name}(?![\\w-])`), name);
});

test('props and refs are typed by component', () => {
  const program = ts.createProgram([fileURLToPath(new URL('./typography.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n',
  }));
});
