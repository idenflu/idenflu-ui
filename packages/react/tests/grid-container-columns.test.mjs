import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import * as React from 'react';
import {renderToString} from 'react-dom/server';
import {Grid} from '../dist/index.js';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {url:'http://localhost/', pretendToBeVisual:true});
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent']) {
  Object.defineProperty(globalThis, name, {configurable:true, value:dom.window[name]});
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const {createRoot, hydrateRoot} = await import('react-dom/client');
const {act, createElement:h} = React;
after(() => dom.window.close());

// jsdom has no layout. An inline width stands in for the measurement at mount,
// and this observer delivers the content sizes a browser would report afterwards.
const observers = new Set();
dom.window.ResizeObserver = class {
  constructor(callback) { this.callback = callback; this.targets = new Set(); }
  observe(target) { this.targets.add(target); observers.add(this); }
  unobserve(target) { this.targets.delete(target); }
  disconnect() { this.targets.clear(); observers.delete(this); }
};
const observing = target => [...observers].filter(observer => observer.targets.has(target));
const resize = (target, width, height = 40) => act(async () => {
  for (const observer of observing(target)) observer.callback([{target, contentRect:{width, height}}], observer);
});
// All grids in a document share the same rem measurement.
const remBoxes = () => [...document.body.children].filter(node => node.getAttribute('aria-hidden') === 'true' && node.style.width === '1rem');
const rootFont = async size => {
  document.documentElement.style.fontSize = size;
  for (const box of remBoxes()) await resize(box, parseFloat(size) || 16, 0);
};

function fixture() {
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container);
  return {container, render:element => act(async () => root.render(element)), dispose:async () => {await act(async () => root.unmount()); container.remove();}};
}
const columns = grid => Number(grid.style.gridTemplateColumns.match(/repeat\((\d+)/)?.[1]);
const layout = {container:true, columns:{xs:1, sm:2, md:3, lg:4, xl:5}};

test('SSR and hydration preserve the field and ref while the first measurement excludes padding and borders', async () => {
  const ref = React.createRef(), errors = [];
  const view = h(React.StrictMode, null, h(Grid, {...layout, ref, style:{width:'450px',boxSizing:'border-box',padding:'0 16px',border:'1px solid'}},
    h(Grid, {size:2}, h('input',{defaultValue:'원본'}))));
  const host = document.createElement('div');
  document.body.append(host);
  host.innerHTML = renderToString(view);
  const grid = host.firstElementChild, input = host.querySelector('input');
  assert.equal(columns(grid),1);
  input.value = '입력 중';
  input.focus();
  let root;
  try {
    await act(async () => { root = hydrateRoot(host,view,{onRecoverableError:error => errors.push(error)}); });
    assert.deepEqual(errors, []);
    assert.equal(columns(grid),2);
    assert.equal(grid.firstElementChild.style.gridColumn,'span 2');
    assert.equal(ref.current,grid);
    assert.equal(observers.size,1);
    await resize(grid,415.75);
    assert.equal(grid.firstElementChild.style.gridColumn,'span 1');
    assert.equal(document.activeElement,input);
    assert.equal(input.value,'입력 중');
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
  assert.equal(ref.current,null);
  assert.equal(observers.size,0);
  assert.deepEqual(remBoxes(),[]);
});

test('columns and child sizes share exact inclusive minimums and carry each property forward', async () => {
  const f = fixture();
  try {
    await f.render(h(Grid, {...layout, gap:{xs:'space-02',md:16,lg:20},rowGap:{sm:'space-03'},columnGap:{xl:'2rem'},alignItems:{md:'center'}},
      h(Grid,{size:{xs:1,sm:2,md:3,lg:4,xl:5}, rowSpan:{sm:2,lg:3},alignSelf:{md:'end'}})));
    const grid = f.container.firstElementChild, item = grid.firstElementChild;
    for (const [width,n] of [[0,1],[415.75,1],[416,2],[639.75,2],[640,3],[959.75,3],[960,4],[1279.75,4],[1280,5],[320,1]]) {
      await resize(grid,width);
      assert.equal(columns(grid),n);
      assert.equal(grid.dataset.idsGridBreakpoint,['xs','sm','md','lg','xl'][n-1]);
      assert.equal(item.hasAttribute('data-ids-grid-breakpoint'),false);
      assert.equal(item.style.gridColumn,'span '+n);
      assert.equal(item.style.gridRow,'span '+(n>=4?3:n>=2?2:1));
      assert.equal(item.style.alignSelf,n>=3?'end':'auto');
      assert.equal(grid.style.alignItems,n>=3?'center':'stretch');
      assert.equal(grid.style.rowGap,n>=2?'var(--ids-space-03)':'var(--ids-space-02)');
      assert.equal(grid.style.columnGap,['var(--ids-space-02)','var(--ids-space-02)','16px','20px','2rem'][n-1]);
    }
  } finally { await f.dispose(); }
});

test('the measured breakpoint updates even when the column count stays the same', async () => {
  const f = fixture();
  try {
    await f.render(h(Grid, {container:true,columns:3}));
    const grid = f.container.firstElementChild;
    for (const [width, expected] of [[639,'sm'],[640,'md'],[960,'lg'],[1280,'xl']]) {
      await resize(grid,width);
      assert.equal(columns(grid),3);
      assert.equal(grid.dataset.idsGridBreakpoint,expected);
    }
  } finally { await f.dispose(); }
});

test('a nested container sizes itself in its parent but measures its own content for descendants', async () => {
  const f = fixture(), ref = React.createRef();
  try {
    await f.render(h(Grid,layout,h(Grid,{...layout,size:{xs:1,md:2}},h(Grid,{ref,size:{xs:1,sm:2}},'기간'))));
    const outer=f.container.firstElementChild, inner=outer.firstElementChild;
    assert.equal(observers.size,2);
    assert.equal(remBoxes().length,1);
    assert.equal(observing(ref.current).length,0);
    await resize(outer,900);
    await resize(inner,400);
    assert.deepEqual([columns(outer),inner.style.gridColumn,columns(inner),ref.current.style.gridColumn],[3,'span 2',1,'span 1']);
    await resize(inner,416);
    assert.deepEqual([columns(outer),columns(inner),ref.current.style.gridColumn],[3,2,'span 2']);
    await resize(outer,0,0);
    assert.equal(columns(outer),3);
    await resize(outer,450);
    await rootFont('20px');
    assert.deepEqual([columns(outer),columns(inner),inner.style.gridColumn],[1,1,'span 1']);
    await rootFont('16px');
    assert.deepEqual([columns(outer),columns(inner)],[2,2]);
    await f.render(h(Grid,layout));
    assert.equal(observers.size,1);
    assert.equal(remBoxes().length,1);
    await f.render(h(Grid,null,'항목'));
    assert.equal(observers.size,0);
    assert.equal(remBoxes().length,0);
  } finally { await f.dispose(); document.documentElement.style.fontSize=''; }
});

test('same-range resizes skip React commits, new prop objects keep the observer and the input', async () => {
  const f=fixture();
  let commits=0, clicks=0;
  const view = count => h(React.Profiler,{id:'grid',onRender:()=>commits++},
    h(Grid,{container:true,columns:{xs:1,sm:count}},h(Grid,{onClick:()=>clicks++},h('input'))));
  try {
    await f.render(view(2));
    const grid=f.container.firstElementChild, input=grid.querySelector('input'), [observer]=observing(grid);
    input.focus(); input.value='김민수'; input.click();
    assert.equal(clicks,1);
    for (const width of [320,415,415.75]) await resize(grid,width);
    assert.equal(commits,1);
    await resize(grid,416);
    assert.equal(commits,2);
    for (const width of [500,639.75,416,500]) await resize(grid,width);
    await resize(remBoxes()[0],16,0);
    assert.equal(commits,2);
    await f.render(view(3));
    assert.equal(columns(grid),3);
    assert.deepEqual(observing(grid),[observer]);
    assert.equal(document.activeElement,input);
    assert.equal(input.value,'김민수');
  } finally { await f.dispose(); }
});

test('a document without ResizeObserver keeps the width measured at mount', async () => {
  const f = fixture(), Observer = dom.window.ResizeObserver;
  delete dom.window.ResizeObserver;
  try {
    await f.render(h(Grid,{...layout,style:{width:'640px'}}));
    assert.equal(columns(f.container.firstElementChild),3);
    assert.equal(remBoxes().length,0);
  } finally { dom.window.ResizeObserver=Observer; await f.dispose(); }
});
