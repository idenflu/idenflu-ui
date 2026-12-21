import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import * as React from 'react';
import {renderToString} from 'react-dom/server';
import {Grid, GridItem} from '../dist/index.js';

// Issue #118: containerColumns={{base:1, '26rem':2, '40rem':3}} picks columns by the Grid's own content width.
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
// The 1rem box each Grid with a rem key adds to the document, outside the Grid.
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
const breakpoints = ['base','sm','md','lg','xl'];
const columns = grid => breakpoints.map(bp => grid.style.getPropertyValue(`--grid-columns-${bp}`));
const every = count => Array(5).fill(String(count));
const filter = {base:1, '26rem':2, '40rem':3};

test('containerColumns renders base on the server, ignores columns and hydrates to the measured width', async () => {
  const view = h(Grid, {containerColumns:{base:2, '26rem':3, '40rem':4}, columns:{base:5, lg:6}, style:{width:'640px'}},
    h(GridItem, {colSpan:3}, h('input', {name:'period', defaultValue:'2026-12'})));
  const descriptors = new Map(['window','document'].map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  let server;
  try {
    for (const name of descriptors.keys()) delete globalThis[name];
    server = renderToString(view);
  } finally {
    for (const [name, descriptor] of descriptors) Object.defineProperty(globalThis, name, descriptor);
  }
  assert.equal(renderToString(view), server);
  assert.equal(server.includes('containercolumns'), false);
  assert.equal(server.includes('aria-hidden'), false);

  const container = document.createElement('div'); document.body.append(container);
  container.innerHTML = server;
  const grid = container.firstElementChild, input = grid.querySelector('input');
  assert.deepEqual(columns(grid), every(2));
  const errors = [], original = console.error;
  console.error = (...args) => errors.push(args.join(' '));
  let root;
  try {
    await act(async () => { root = hydrateRoot(container, view); });
    assert.deepEqual(errors, []);
    // Same nodes, now measured: 640px reaches 40rem.
    assert.equal(container.firstElementChild, grid);
    assert.equal(grid.querySelector('input'), input);
    assert.deepEqual(columns(grid), every(4));
    assert.equal(grid.firstElementChild.style.getPropertyValue('--grid-item-column-base'), 'span min(3, var(--grid-columns, 1))');
  } finally {
    console.error = original;
    await act(async () => root?.unmount());
    container.remove();
  }
  assert.equal(observers.size, 0);
  assert.deepEqual(remBoxes(), []);
});

test('the widest minimum the content width reaches decides the columns at exact decimal boundaries', async () => {
  const f = fixture();
  const cases = [[320,1],[415,1],[415.75,1],[415.99,1],[416,2],[416.25,2],[639,2],[639.75,2],[640,3],[1440,3],[0,1]];
  // The same widths in rem, in pixels, in another key order and mixed.
  const shapes = [filter, {'40rem':3, '26rem':2, base:1}, {base:1, '416px':2, '640px':3}, {'640px':3, base:1, '26.0rem':2}];
  try {
    for (const containerColumns of shapes) {
      await f.render(h(Grid, {key:JSON.stringify(containerColumns), containerColumns, columns:{base:4, xl:6}}, h(GridItem, {colSpan:2}, '기간')));
      const grid = f.container.firstElementChild;
      // Not measured yet: base, not the viewport columns.
      assert.deepEqual(columns(grid), every(1));
      for (const [width, expected] of cases) {
        await resize(grid, width);
        assert.deepEqual(columns(grid), every(expected), `${JSON.stringify(containerColumns)} at ${width}px`);
      }
      // GridItem keeps its span limit; the inherited --grid-columns now follows the container.
      assert.equal(grid.firstElementChild.style.getPropertyValue('--grid-item-column-xl'), 'span min(2, var(--grid-columns, 1))');
    }
    await f.render(h(Grid, {key:'decimal', containerColumns:{base:1, '25.5rem':2, '408.5px':3, '.5rem':4, '1e3px':5}}));
    const grid = f.container.firstElementChild;
    for (const [width, expected] of [[7.99,1],[8,4],[407.99,4],[408,2],[408.25,2],[408.5,3],[999.99,3],[1000,5]]) {
      await resize(grid, width);
      assert.deepEqual(columns(grid), every(expected), `decimal keys at ${width}px`);
    }
  } finally {await f.dispose();}
});

test('the first measurement reads the content width without padding and border before any resize', async () => {
  const f = fixture();
  const view = style => h(Grid, {key:JSON.stringify(style), containerColumns:filter, style});
  try {
    for (const [style, expected] of [
      [{width:'415.75px'}, 1],
      [{width:'416px'}, 2],
      [{width:'416px', padding:'0 16px', border:'1px solid'}, 2],
      [{width:'450px', boxSizing:'border-box', paddingLeft:'16px', paddingRight:'16px', borderLeft:'1px solid', borderRight:'1px solid'}, 2],
      [{width:'449px', boxSizing:'border-box', paddingLeft:'16px', paddingRight:'16px', borderLeft:'1px solid', borderRight:'1px solid'}, 1],
      [{width:'672px', boxSizing:'border-box', padding:'0 16px'}, 3],
      // Percentages and auto are not measurements: base until the observer reports a size.
      [{width:'80%'}, 1],
      [{}, 1],
    ]) {
      await f.render(view(style));
      assert.deepEqual(columns(f.container.firstElementChild), every(expected), JSON.stringify(style));
    }
  } finally {await f.dispose();}
});

test('rem minimums follow the document root font size while the Grid keeps its size', async () => {
  const f = fixture();
  try {
    await f.render(h(React.Fragment, null,
      h(Grid, {id:'rem', containerColumns:filter, style:{width:'450px'}}),
      h(Grid, {id:'px', containerColumns:{base:1, '416px':2, '640px':3}, style:{width:'450px'}})));
    const [rem, px] = f.container.children;
    assert.deepEqual([columns(rem), columns(px)], [every(2), every(2)]);
    // 26rem is 520px at 20px: only the rem grid changes, with no resize of the grid itself.
    await rootFont('20px');
    assert.deepEqual([columns(rem), columns(px)], [every(1), every(2)]);
    await resize(rem, 519.75); assert.deepEqual(columns(rem), every(1));
    await resize(rem, 520); assert.deepEqual(columns(rem), every(2));
    await resize(rem, 799.75); assert.deepEqual(columns(rem), every(2));
    await resize(rem, 800); assert.deepEqual(columns(rem), every(3));
    await resize(rem, 450);
    await rootFont('16px');
    assert.deepEqual([columns(rem), columns(px)], [every(2), every(2)]);
    await rootFont('10px');
    assert.deepEqual(columns(rem), every(3));
    // A grid mounted under another root font size measures with it from the start.
    await rootFont('20px');
    await f.render(h(Grid, {key:'late', containerColumns:filter, style:{width:'519px'}}));
    assert.deepEqual(columns(f.container.firstElementChild), every(1));
  } finally {
    await f.dispose();
    document.documentElement.style.fontSize = '';
  }
});

test('only grids with containerColumns are observed, each on its own, and the rem box is removed with them', async () => {
  const f = fixture();
  try {
    await f.render(h(Grid, {columns:{base:1, sm:2}}, h(GridItem, null, '기본')));
    assert.equal(observers.size, 0);
    assert.deepEqual(remBoxes(), []);

    await f.render(h(Grid, {containerColumns:{base:2}}));
    assert.deepEqual(columns(f.container.firstElementChild), every(2));
    assert.equal(observers.size, 0);

    await f.render(h(Grid, {containerColumns:{base:1, '416px':2}}));
    assert.equal(observing(f.container.firstElementChild).length, 1);
    assert.equal(observers.size, 1);
    // Pixel minimums need no rem box.
    assert.deepEqual(remBoxes(), []);

    const bodyBefore = document.body.children.length;
    await f.render(h(React.Fragment, null,
      h(Grid, {key:'a', containerColumns:filter}, h('span', null, '하나'), h('span', null, '둘')),
      h(Grid, {key:'b', containerColumns:{base:2, '30rem':4}}, h('span', null, '셋'))));
    const [a, b] = f.container.children;
    assert.equal(observers.size, 2);
    assert.equal(remBoxes().length, 2);
    assert.equal(document.body.children.length, bodyBefore + 2);
    // The rem box lives in the document, not among the Grid children.
    assert.deepEqual([...a.children].map(node => node.textContent), ['하나', '둘']);
    assert.equal(b.children.length, 1);
    for (const box of remBoxes()) {
      assert.equal(box.parentElement, document.body);
      assert.equal(box.getAttribute('aria-hidden'), 'true');
      assert.equal(box.style.visibility, 'hidden');
      assert.equal(box.style.position, 'fixed');
      assert.equal(box.childNodes.length, 0);
    }
    assert.equal(document.querySelectorAll('style').length, 0);

    await resize(a, 700);
    assert.deepEqual([columns(a), columns(b)], [every(3), every(2)]);
    await resize(b, 480);
    assert.deepEqual([columns(a), columns(b)], [every(3), every(4)]);
    await resize(a, 300);
    assert.deepEqual([columns(a), columns(b)], [every(1), every(4)]);

    // Removing one grid leaves the other measured.
    await f.render(h(React.Fragment, null, h(Grid, {key:'b', containerColumns:{base:2, '30rem':4}}, h('span', null, '셋'))));
    assert.equal(f.container.firstElementChild, b);
    assert.equal(observers.size, 1);
    assert.equal(remBoxes().length, 1);
    assert.deepEqual(columns(b), every(4));
    await resize(b, 479);
    assert.deepEqual(columns(b), every(2));

    await f.render(null);
    assert.equal(observers.size, 0);
    assert.deepEqual(remBoxes(), []);
    assert.equal(document.body.children.length, bodyBefore);
  } finally {await f.dispose();}
});

test('keys that are not px or rem lengths are ignored and column counts use the Grid fallbacks', async () => {
  const f = fixture();
  try {
    await f.render(h(Grid, {containerColumns:{
      base:1, '26em':9, '50%':9, wide:9, sm:9, px:9, rem:9, ' px':9, '-10px':9, 'NaNpx':9, 'Infinityrem':9,
      '26rem ':9, '26vw':9, '10pxrem':9, '0x10px':9, '20 px':9, '': 9, '300':9, '500px':undefined, '600px':null, '416px':2,
    }}));
    const grid = f.container.firstElementChild;
    for (const [width, expected] of [[300,1],[415,1],[416,2],[700,2],[5000,2]]) {
      await resize(grid, width);
      assert.deepEqual(columns(grid), every(expected), `invalid keys at ${width}px`);
    }
    // None of the ignored keys counted as rem.
    assert.deepEqual(remBoxes(), []);

    // Counts fall back like columns: fractions floor, anything else becomes 1.
    await f.render(h(Grid, {key:'counts', containerColumns:{base:0, '100px':2.9, '200px':-3, '300px':NaN, '400px':'4', '0px':3}}));
    const counts = f.container.firstElementChild;
    for (const [width, expected] of [[0,3],[99,3],[100,2],[200,1],[300,1],[400,1]]) {
      await resize(counts, width);
      assert.deepEqual(columns(counts), every(expected), `counts at ${width}px`);
    }

    // A missing base is one column; equal minimums keep the most columns in any order.
    for (const containerColumns of [{'416px':2, '26rem':3}, {'26rem':3, '416px':2}]) {
      await f.render(h(Grid, {key:JSON.stringify(containerColumns), containerColumns}));
      const tied = f.container.firstElementChild;
      assert.deepEqual(columns(tied), every(1));
      await resize(tied, 416);
      assert.deepEqual(columns(tied), every(3));
    }

    // Not an object: the viewport columns stay in charge and nothing is observed.
    for (const containerColumns of [null, undefined, 3, 'base', false]) {
      await f.render(h(Grid, {key:String(containerColumns), containerColumns, columns:{base:2, md:4}}));
      assert.deepEqual(columns(f.container.firstElementChild), ['2','2','4','4','4']);
      assert.equal(observers.size, 0);
    }
  } finally {await f.dispose();}
});

test('resizing within the same columns and rerendering equal values neither rerenders nor observes again', async () => {
  const f = fixture();
  let commits = 0;
  const view = containerColumns => h(React.Profiler, {id:'grid', onRender:() => { commits++; }}, h(Grid, {containerColumns}, h('input', {defaultValue:'담당자'})));
  try {
    await f.render(view({base:1, '26rem':2, '40rem':3}));
    const grid = f.container.firstElementChild, [observer] = observing(grid), [box] = remBoxes();
    assert.equal(commits, 1);
    // Base again, sizes inside one range and repeated notifications: no render.
    for (const width of [320, 100, 415.75, 320]) await resize(grid, width);
    await resize(box, 16, 0);
    assert.equal(commits, 1);
    await resize(grid, 416);
    assert.equal(commits, 2);
    for (const width of [500, 639.75, 416, 500]) await resize(grid, width);
    await resize(box, 16, 0);
    assert.equal(commits, 2);
    await resize(grid, 640);
    assert.equal(commits, 3);
    assert.deepEqual(columns(grid), every(3));

    // A new object with the same content, in another order, keeps the observer, the rem box and the columns.
    await f.render(view({'40rem':3, base:1, '26.0rem':2}));
    assert.equal(commits, 4);
    assert.deepEqual(observing(grid), [observer]);
    assert.deepEqual(remBoxes(), [box]);
    assert.equal(observers.size, 1);
    assert.deepEqual(columns(grid), every(3));
    await resize(grid, 640);
    assert.equal(commits, 4);
  } finally {await f.dispose();}
});

test('changing, removing and restoring containerColumns keeps the element, ref, focus and input state', async () => {
  const f = fixture(), ref = React.createRef();
  const view = props => h(Grid, {ref, gap:{base:8, md:16}, alignItems:'end', ...props},
    h('input', {name:'project', defaultValue:'초기값'}), h(GridItem, {colSpan:{base:2, lg:'full'}}, '기간'));
  try {
    await f.render(view({containerColumns:filter, columns:{base:2, md:4}, style:{width:'700px'}}));
    const grid = f.container.firstElementChild, input = grid.firstElementChild, item = grid.lastElementChild;
    assert.equal(ref.current, grid);
    assert.deepEqual(columns(grid), every(3));
    input.value = '입력 중'; input.focus();
    assert.equal(document.activeElement, input);
    const gaps = () => breakpoints.map(bp => grid.style.getPropertyValue(`--grid-row-gap-${bp}`));
    const same = () => {
      assert.equal(f.container.firstElementChild, grid);
      assert.equal(ref.current, grid);
      assert.equal(grid.firstElementChild, input);
      assert.equal(input.value, '입력 중');
      assert.equal(document.activeElement, input);
      // Gaps, alignment and item spans stay on the viewport breakpoints.
      assert.deepEqual(gaps(), ['8px','8px','16px','16px','16px']);
      assert.equal(grid.style.getPropertyValue('--grid-align-xl'), 'end');
      assert.equal(item.style.getPropertyValue('--grid-item-column-base'), 'span min(2, var(--grid-columns, 1))');
      assert.equal(item.style.getPropertyValue('--grid-item-column-xl'), '1 / -1');
      assert.equal(grid.hasAttribute('containercolumns'), false);
    };
    same();
    await resize(grid, 300);
    assert.deepEqual(columns(grid), every(1));
    same();

    // New minimums are measured again at the current width.
    await f.render(view({containerColumns:{base:2, '500px':5, '50rem':6}, columns:{base:2, md:4}, style:{width:'700px'}}));
    assert.deepEqual(columns(grid), every(5));
    same();
    await f.render(view({containerColumns:{base:2, '800px':5}, columns:{base:2, md:4}, style:{width:'700px'}}));
    assert.deepEqual(columns(grid), every(2));
    assert.deepEqual(remBoxes(), []);
    same();

    // Without the prop the viewport columns return and nothing stays observed.
    await f.render(view({columns:{base:2, md:4}, style:{width:'700px'}}));
    assert.deepEqual(columns(grid), ['2','2','4','4','4']);
    assert.equal(observers.size, 0);
    same();
    await f.render(view({style:{width:'700px'}}));
    assert.deepEqual(columns(grid), every(1));
    same();

    await f.render(view({containerColumns:filter, columns:{base:2, md:4}, style:{width:'416px'}}));
    assert.deepEqual(columns(grid), every(2));
    assert.equal(observing(grid).length, 1);
    assert.equal(remBoxes().length, 1);
    same();

    // The caller's inline variable still has the last word, as with columns.
    await f.render(view({containerColumns:filter, style:{width:'416px', '--grid-columns-base':7}}));
    assert.deepEqual(columns(grid), ['7','2','2','2','2']);
    same();

    await f.render(null);
    assert.equal(ref.current, null);
    assert.equal(observers.size, 0);
    assert.deepEqual(remBoxes(), []);
  } finally {await f.dispose();}
});

test('a hidden grid keeps its columns until it is shown, and nested grids measure themselves', async () => {
  const f = fixture();
  try {
    await f.render(h(Grid, {id:'outer', containerColumns:filter},
      h(GridItem, {colSpan:2}, h(Grid, {id:'inner', containerColumns:{base:1, '200px':2, '20rem':4}}, h(GridItem, {colSpan:3}, '안쪽'))),
      h(Grid, {id:'plain', columns:{base:2, lg:3}})));
    const outer = f.container.firstElementChild, inner = outer.querySelector('#inner'), plain = outer.querySelector('#plain');
    await resize(outer, 640); await resize(inner, 250);
    assert.deepEqual([columns(outer), columns(inner)], [every(3), every(2)]);
    // The outer grid narrows; the inner one changes only with its own width.
    await resize(outer, 320);
    assert.deepEqual([columns(outer), columns(inner)], [every(1), every(2)]);
    await resize(inner, 320);
    assert.deepEqual([columns(outer), columns(inner)], [every(1), every(4)]);
    await resize(inner, 199.75);
    assert.deepEqual([columns(outer), columns(inner)], [every(1), every(1)]);
    assert.deepEqual(columns(plain), ['2','2','2','3','3']);
    assert.equal(observing(plain).length, 0);

    // display: none reports an empty box. The columns stay, then follow the width it is shown at.
    await resize(outer, 640); await resize(inner, 320);
    await resize(outer, 0, 0); await resize(inner, 0, 0);
    assert.deepEqual([columns(outer), columns(inner)], [every(3), every(4)]);
    await resize(outer, 640); await resize(inner, 320);
    assert.deepEqual([columns(outer), columns(inner)], [every(3), every(4)]);
    await resize(outer, 0, 0); await resize(inner, 0, 0);
    await resize(outer, 420); await resize(inner, 180);
    assert.deepEqual([columns(outer), columns(inner)], [every(2), every(1)]);
    // An empty width with content height is a real, zero-width box.
    await resize(outer, 0, 24);
    assert.deepEqual(columns(outer), every(1));
  } finally {await f.dispose();}
});

test('a document without ResizeObserver keeps the width measured at mount', async () => {
  const f = fixture(), Observer = dom.window.ResizeObserver;
  delete dom.window.ResizeObserver;
  try {
    await f.render(h(Grid, {containerColumns:filter, style:{width:'640px'}}));
    assert.deepEqual(columns(f.container.firstElementChild), every(3));
    assert.equal(observers.size, 0);
    assert.deepEqual(remBoxes(), []);
    await f.render(h(Grid, {containerColumns:filter}));
    assert.deepEqual(columns(f.container.firstElementChild), every(3));
    await f.render(h(Grid, {containerColumns:{base:2, '700px':5}, style:{width:'640px'}}));
    assert.deepEqual(columns(f.container.firstElementChild), every(2));
  } finally {
    dom.window.ResizeObserver = Observer;
    await f.dispose();
  }
});
