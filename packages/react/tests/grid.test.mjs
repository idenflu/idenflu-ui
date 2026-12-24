import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createElement as h} from 'react';
import {renderToString} from 'react-dom/server';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import * as UI from '../dist/index.js';

const {Grid} = UI;
const render = element => JSDOM.fragment(renderToString(element)).firstElementChild;

test('Grid alone renders a deterministic xs layout and keeps ordinary children in order', () => {
  assert.equal('GridItem' in UI, false);
  const view = h(Grid, {container:true, columns:{xs:2, sm:4}, 'aria-label':'프로젝트 정보'},
    h('input',{name:'name'}), h(Grid,{size:'full'},'설명'));
  assert.equal(renderToString(view), renderToString(view));
  const grid = render(view);
  assert.equal(grid.className, 'idsGrid-root idsGrid-container');
  assert.equal(grid.getAttribute('aria-label'), '프로젝트 정보');
  assert.equal(grid.getAttribute('role'), null);
  assert.equal(grid.children.length, 2);
  assert.equal(grid.firstElementChild.name, 'name');
  assert.equal(grid.lastElementChild.className, 'idsGrid-root');
  assert.equal(grid.lastElementChild.textContent, '설명');
  assert.equal(grid.lastElementChild.style.gridColumn, '1 / -1');
  assert.equal(grid.style.gridTemplateColumns, 'repeat(2, minmax(0px, 1fr))');
  assert.equal(render(h(Grid)).style.gridTemplateColumns, '');
});

test('default 12-column grids and nested items handle full, numeric and invalid spans', () => {
  const grid = render(h(Grid, {container:true},
    h(Grid), h(Grid,{size:99}), h(Grid,{size:-1,rowSpan:0}),
    h(Grid,{container:true,size:6.7,rowSpan:2,columns:2}, h(Grid,{size:3}))));
  assert.equal(grid.style.gridTemplateColumns, 'repeat(12, minmax(0px, 1fr))');
  assert.deepEqual([...grid.children].map(item => item.style.gridColumn), ['span 1','span 12','span 1','span 6']);
  assert.deepEqual([...grid.children].map(item => item.style.gridRow), ['span 1','span 1','span 1','span 2']);
  assert.equal(grid.lastElementChild.firstElementChild.style.gridColumn,'span 2');
  assert.equal(render(h(Grid,{container:true,columns:0})).style.gridTemplateColumns,'repeat(1, minmax(0px, 1fr))');
});

test('only space-01 through space-20 expand and explicit axis gaps override gap', () => {
  const style = props => render(h(Grid, {container:true, ...props})).style;
  assert.equal(style({}).rowGap, 'var(--ids-space-06)');
  for (let i = 1; i <= 20; i++) {
    const token = 'space-' + String(i).padStart(2, '0');
    const layout = style({gap:token});
    assert.equal(layout.rowGap, 'var(--ids-' + token + ')');
    assert.equal(layout.columnGap, layout.rowGap);
  }
  const gaps = style({gap:'space-03', rowGap:1.5, columnGap:'1rem'});
  assert.equal(gaps.rowGap, '1.5px');
  assert.equal(gaps.columnGap, '1rem');
  assert.equal(style({gap:0}).rowGap, '0px');
  assert.equal(style({gap:'var(--ids-space-04)'}).columnGap,'var(--ids-space-04)');
  for (const gap of ['space-00','space-21','space-1']) {
    assert.doesNotMatch(renderToString(h(Grid,{container:true,gap})),/var\(--ids-space-/);
  }
});

test('layout props stay out of the DOM and caller styles retain precedence', () => {
  const grid = render(h(Grid,{container:true, columns:3, gap:16, alignItems:'end', padding:16, gridTemplateColumns:'2fr 1fr',
    className:'example', style:{padding:4, columnGap:'2rem'}}, h(Grid,{size:2,rowSpan:2,alignSelf:'start',justifySelf:'end'})));
  assert.ok(grid.classList.contains('example'));
  assert.equal(grid.style.padding, '4px');
  assert.equal(grid.style.gridTemplateColumns,'2fr 1fr');
  assert.equal(grid.style.columnGap,'2rem');
  assert.equal(grid.style.alignItems,'end');
  const item = grid.firstElementChild;
  assert.equal(item.style.alignSelf,'start');
  assert.equal(item.style.justifySelf,'end');
  for (const prop of ['container','columns','size','rowspan','gap','alignitems','alignself','padding']) {
    assert.ok(!grid.hasAttribute(prop) && !item.hasAttribute(prop), prop);
  }
});
test('Grid types enforce the unified API and reject removed props and exports', () => {
  const ts = createRequire(import.meta.url)('typescript');
  const program = ts.createProgram([fileURLToPath(new URL('./grid.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n',
  }));
});
