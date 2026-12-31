import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { renderToStaticMarkup } from 'react-dom/server';
import { annotatePureCalls } from '../scripts/pure-calls.mjs';
import { compareSizeBudget, iconPickerLimit, measureSizeSamples, readSizeBudget, sizeBudgetHint, sizeRoutes, writeSizeBudget } from './bundle-size.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const pure = '/* @__PURE__ */ ';

test('only module-level factories imported from React and cva are annotated', () => {
  const source = `import * as React from 'react';
import { createContext as context, memo, useMemo } from "react";
import { cva } from 'class-variance-authority';
import { forwardRef as local } from './local';
import type { forwardRef } from 'react';
export const Button = React.forwardRef<HTMLButtonElement, Props>(function Button(props, ref) {
  const inner = React.forwardRef(() => null);
  return <button ref={ref} className={cva('x')()} />;
});
const Context = context<Value | null>(null), Memo = memo(Button) as typeof Button;
const classes = cva('root', { variants: { size: { sm: 'sm' } } });
const value = useMemo(() => 1, []);
const custom = local(() => null);
const icon = /*#__PURE__*/ React.forwardRef(() => null);
React.createContext(null);
`;
  const { code, count } = annotatePureCalls(source, 'Example.tsx');
  assert.equal(count, 4);
  assert.match(code, /export const Button = \/\* @__PURE__ \*\/ React\.forwardRef<HTMLButtonElement, Props>\(/);
  assert.ok(code.includes(`const Context = ${pure}context<Value | null>(null), Memo = ${pure}memo(Button) as typeof Button;`));
  assert.ok(code.includes(`const classes = ${pure}cva('root'`));
  for (const line of ["const inner = React.forwardRef(", "className={cva('x')()}", 'const value = useMemo(', 'const custom = local(', '\nReact.createContext(null);']) {
    assert.ok(code.includes(line), `${line} stays unchanged`);
  }
  assert.ok(code.includes('const icon = /*#__PURE__*/ React.forwardRef('), 'existing annotations are not duplicated');
  assert.equal(annotatePureCalls(code, 'Example.tsx').count, 0, 'annotating twice is stable');
  assert.equal(code.replaceAll(pure, ''), source, 'only comments are inserted');
});

test('Button and TextField sources keep their component factories annotatable', async () => {
  for (const [file, expected] of [['src/components/button/Button.tsx', 2], ['src/components/text-field/TextField.tsx', 1]]) {
    const path = resolve(root, file);
    assert.ok(annotatePureCalls(await readFile(path, 'utf8'), path).count >= expected, file);
  }
});

// Same conditions as an app bundle: browser ESM, ES2022, minified, React external.
async function bundle(contents, options = {}) {
  const result = await build({
    stdin: { contents, resolveDir: root, loader: 'js' },
    bundle: true, write: false, minify: true, treeShaking: true, metafile: true,
    format: 'esm', target: 'es2022', platform: 'browser', external: ['react', 'react-dom'], logLevel: 'silent',
    ...options,
  });
  const code = result.outputFiles[0].text;
  // metafile.inputs lists every parsed file; only output inputs with bytes were kept.
  const kept = Object.values(result.metafile.outputs).flatMap(output =>
    Object.entries(output.inputs).filter(([, input]) => input.bytesInOutput > 0).map(([file]) => file));
  return { code, gzip: gzipSync(code).length, kept, classes: new Set(code.match(/\bids[A-Z][A-Za-z]*/g)) };
}
const app = names => `import { ${names.join(', ')} } from './dist/index.js';
import { createElement } from 'react';
globalThis.app = [${names.map(name => `createElement(${name}, null, '저장')`).join(', ')}];`;

test('published ESM lets apps drop unused components', async () => {
  const all = await bundle(`import * as ui from './dist/index.js'; globalThis.app = ui;`);
  const button = await bundle(app(['Button']));
  const form = await bundle(app(['Button', 'TextField', 'Select']));
  const grid = await bundle(app(['DataGrid']));
  assert.ok(all.kept.some(file => file.endsWith('dist/highlight-code.js')), 'CodeBlock keeps its separate grammar module');
  for (const [name, result] of Object.entries({ button, form, grid })) {
    assert.ok(!result.kept.some(file => file.endsWith('highlight-code.js')), `${name}: CodeBlock grammars stay out of the bundle`);
    for (const unused of ['idsImageViewer', 'idsSplitter', 'idsSplitButton', 'idsColorPicker', 'idsKanbanBoard', 'idsGanttChart', 'idsTransferList', 'idsRichTextEditor']) {
      assert.ok(all.classes.has(unused), `${unused} is in the full package`);
      assert.ok(!result.classes.has(unused), `${name}: ${unused} stays out of the bundle`);
    }
  }
  for (const group of ['data-grid', 'color-picker', 'split-button']) {
    const used = sample => sample.kept.some(file => file.endsWith(`/locale/${group}-messages.js`));
    assert.ok(used(all), `${group} has a locale module in the full package`);
    assert.ok(!used(form), `a plain form drops ${group} translations`);
    assert.equal(used(grid), group === 'data-grid', `DataGrid only needs its own text from ${group}`);
  }
  // Button renders its own spinner while loading. Any other component class
  // means unrelated initialisation leaked into a Button-only app.
  assert.deepEqual([...button.classes].sort(), ['idsButton', 'idsControl', 'idsSpinner']);
  for (const key of ['rangeStatus', 'showAllSeries', 'fileNamePrompt', 'imageViewer', 'kanbanBoard', 'ganttChart', 'transferList', 'richTextEditor']) {
    assert.ok(all.code.includes(key), `${key} is in the full translation dictionary`);
    assert.ok(!button.code.includes(key), `Button drops the translation dictionary, including ${key}`);
  }
  // A table or RegExp built at module level stays in every app, since a bundler cannot tell the call is pure.
  for (const [name, text] of [['typeahead keys', 'hk ho hl'], ['AM and PM forms', '[ap]\\.?m']]) {
    assert.ok(all.code.includes(text), `${name} are in the full package`);
    assert.ok(!button.code.includes(text), `${name} stay out of a Button app`);
  }
  for (const leaked of ['idsDatePicker', 'idsTimePicker', 'idsDialog', 'idsTree', 'idsTreeSelect', 'idsFilterBar', 'idsDataGrid', 'idsToast']) {
    assert.ok(!form.classes.has(leaked), `form app excludes ${leaked}`);
  }
  for (const used of ['idsButton', 'idsField', 'idsSelect']) assert.ok(form.classes.has(used), `form app keeps ${used}`);
  for (const leaked of ['idsTree', 'idsTreeSelect', 'idsFilterBar', 'idsToast', 'idsSlides']) assert.ok(!grid.classes.has(leaked), `DataGrid app excludes ${leaked}`);
  assert.ok(grid.classes.has('idsDataGrid'));
  assert.ok(button.gzip * 5 < all.gzip, `Button app ${button.gzip} B gzip stays far below the full package ${all.gzip} B`);
  assert.ok(form.gzip < grid.gzip && grid.gzip < all.gzip);
});

test('the text of large components stays out of screens without them', async () => {
  const text = { GanttChart: '작업 연결을 바꾸지 않았습니다.', KanbanBoard: '카드는 원래 위치에 있습니다.', RichTextEditor: '서식 도구 모음' };
  const form = await bundle(app(['Button', 'TextField', 'Select', 'LocaleProvider']), { charset: 'utf8' });
  assert.ok(form.code.includes('검색어를 입력하세요.'), 'shared text is still built in');
  for (const [name, sentence] of Object.entries(text)) {
    assert.ok(!form.code.includes(sentence), `${name} text stays out of a form app`);
    const own = await bundle(app([name]), { charset: 'utf8' });
    assert.ok(own.code.includes(sentence), `${name} brings its text`);
  }
});

test('ESM and CommonJS export the same names, and server entries stay apart', async () => {
  const esm = await import('../dist/index.js');
  assert.deepEqual(Object.keys(esm).sort(), Object.keys(require('../dist/index.cjs')).sort());
  assert.match(await readFile(resolve(root, 'dist/index.js'), 'utf8'), /^"use client";/);
  // Both entries draw icons with the same module, so the package has one copy of its state.
  const shared = await bundle(`import { CheckIcon } from './dist/icons/index.js'; import { Checkbox } from './dist/index.js'; globalThis.app = [CheckIcon, Checkbox];`);
  assert.equal(shared.kept.filter(file => file.endsWith('svg-icon.js')).length, 1);
});

test('a tree-shaken Button app still renders the component and icon', async () => {
  const { code } = await bundle(`import { Button } from './dist/index.js';
import { SearchIcon } from './dist/icons/index.js';
import { createElement } from 'react';
export const element = createElement(Button, { loading: false }, createElement(SearchIcon, { label: '검색' }), '검색');`, { format: 'cjs', platform: 'node' });
  const module = { exports: {} };
  new Function('require', 'module', 'exports', code)(require, module, module.exports);
  const markup = renderToStaticMarkup(module.exports.element);
  assert.match(markup, /^<button[^>]+class="[^"]*\bidsButton-root\b/);
  assert.match(markup, /<svg[^>]+aria-label="검색"/);
  assert.match(markup, /검색<\/button>$/);
});

// The installed-package check (npm run test:package) compares the same samples with this budget.
test('sample apps stay within their bundle size budget', async () => {
  const results = await measureSizeSamples({ build, resolveDir: root, from: {
    js: './dist/index.js', css: './dist/styles.css',
    icons: './dist/icons/index.js', dynamic: './dist/icons/dynamic.js', names: './dist/icons/names.js',
  } });
  const grammar = file => file.endsWith('dist/highlight-code.js');
  assert.ok(results['code-block'].kept.some(grammar), 'a CodeBlock app keeps the grammar module');
  assert.equal(results['code-block'].deferredGzip, 0, 'CodeBlock grammars load with the first screen');
  assert.ok(results['code-block-route'].kept.some(grammar));
  assert.deepEqual(results.styles.fonts.count, 1, 'styles.css emits one font file');
  const kept = name => results[name].kept.filter(file => !file.startsWith('size-sample:'));
  assert.deepEqual(kept('icon-names'), ['dist/icons/names.js'], 'a list of names brings neither drawings nor a renderer');
  assert.ok(!kept('icon-static').some(file => /icons\/(dynamic|names)\.js$/.test(file)));
  assert.ok(!kept('icon-dynamic').includes('dist/icons/names.js'));
  assert.ok(results['icon-static'].gzip < 1000, `one icon stays small: ${results['icon-static'].gzip} B gzip`);
  assert.ok(results['icon-picker'].gzip <= iconPickerLimit, `names with the dynamic Icon stay under 12 KB: ${results['icon-picker'].gzip} B gzip`);
  for (const [name, component] of Object.entries(sizeRoutes)) {
    const { gzip, deferredGzip, classes } = results[name];
    assert.ok(!classes.includes(`ids${component}`), `${name}: ${component} loads with its route`);
    // Helpers that both screens use may move to the first one, the component itself may not.
    assert.ok(gzip < results.form.gzip * 1.2, `${name}: the first screen grows from ${results.form.gzip} B to ${gzip} B gzip`);
    assert.ok(deferredGzip > 15_000, `${name}: ${component} is in the deferred files: ${deferredGzip} B gzip`);
  }
  if (process.env.UPDATE_BUNDLE_SIZE === '1') {
    await writeSizeBudget(results);
    return;
  }
  const { report, failures } = compareSizeBudget(results, await readSizeBudget());
  console.log(report.join('\n'));
  assert.deepEqual(failures, [], `번들 크기 기준 초과\n${failures.join('\n')}\n${sizeBudgetHint}`);
});
