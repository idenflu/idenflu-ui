import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { Box } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

function fixture() {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  return {
    container,
    async render(element) { await act(async () => root.render(element)); },
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}

test('Box renders a plain div without classes or inline styles by default', async () => {
  const f = fixture();
  try {
    await f.render(h(Box, null, '내용'));
    const box = f.container.firstElementChild;
    assert.equal(box.tagName, 'DIV');
    assert.equal(box.getAttribute('class'), null);
    assert.equal(box.getAttribute('style'), null);
    assert.equal(box.textContent, '내용');
  } finally { await f.dispose(); }
});

test('Box renders the requested tag and forwards its ref to that element', async () => {
  const f = fixture(); const ref = React.createRef();
  try {
    for (const as of ['section', 'main', 'aside', 'span', 'ul']) {
      await f.render(h(Box, { as, ref, 'aria-label': '영역' }));
      const box = f.container.firstElementChild;
      assert.equal(box.tagName, as.toUpperCase());
      assert.equal(ref.current, box);
      assert.equal(box.hasAttribute('as'), false);
    }
    await f.render(null);
    assert.equal(ref.current, null);
  } finally { await f.dispose(); }
});

test('Box turns CSS props into inline styles with pixel numbers and removes them from attributes', async () => {
  const f = fixture();
  const props = {
    boxSizing: 'border-box', display: 'flex', width: 320, minWidth: 10, maxWidth: '100%',
    height: '50vh', minHeight: 40, maxHeight: 400, margin: 4, marginBlock: 6, marginInline: 'auto',
    padding: 16, paddingBlock: 8, paddingInline: 12, gap: 8, rowGap: 4, columnGap: 2,
    alignItems: 'center', alignSelf: 'stretch', justifyContent: 'space-between', justifyItems: 'start',
    justifySelf: 'end', flex: '1 1 auto', flexBasis: 120, flexDirection: 'column', flexGrow: 1,
    flexShrink: 0, flexWrap: 'wrap', gridTemplateColumns: '1fr 2fr', gridTemplateRows: 'auto',
    gridColumn: '1 / -1', gridRow: 'span 2', backgroundColor: 'white', color: 'black',
    border: '1px solid red', borderRadius: 4, overflow: 'hidden', overflowX: 'auto', overflowY: 'scroll',
  };
  try {
    await f.render(h(Box, props));
    const box = f.container.firstElementChild;
    const expected = {
      boxSizing: 'border-box', display: 'flex', width: '320px', minWidth: '10px', maxWidth: '100%',
      height: '50vh', minHeight: '40px', maxHeight: '400px', marginBlock: '6px', marginInline: 'auto',
      paddingBlock: '8px', paddingInline: '12px', rowGap: '4px', columnGap: '2px',
      alignItems: 'center', alignSelf: 'stretch', justifyContent: 'space-between', justifyItems: 'start',
      justifySelf: 'end', flexBasis: '120px', flexDirection: 'column', flexGrow: '1',
      flexShrink: '0', flexWrap: 'wrap', gridTemplateColumns: '1fr 2fr', gridTemplateRows: 'auto',
      gridColumn: '1 / -1', gridRow: 'span 2', backgroundColor: 'white', color: 'black',
      borderRadius: '4px', overflowX: 'auto', overflowY: 'scroll',
    };
    for (const [name, value] of Object.entries(expected)) assert.equal(box.style[name], value, name);
    // Longhands follow their shorthand, so the shorthand reports their values.
    assert.match(box.style.gap, /^(8px|4px 2px)$/);
    assert.match(box.style.overflow, /^(hidden|auto scroll)$/);
    assert.match(box.getAttribute('style'), /margin: 4px/);
    assert.match(box.getAttribute('style'), /padding: 16px/);
    assert.match(box.getAttribute('style'), /flex: 1 (1 auto|0 120px)/);
    assert.match(box.getAttribute('style'), /border: 1px solid red/);
    for (const name of Object.keys(props)) assert.equal(box.hasAttribute(name.toLowerCase()), false, name);
  } finally { await f.dispose(); }
});

test('Box spacing aliases map to physical sides and explicit style entries win', async () => {
  const f = fixture();
  try {
    await f.render(h(Box, { pt: 1, pr: 2, pb: 3, pl: 4, mt: 5, mr: '6px', mb: 7, ml: 'auto' }));
    const box = f.container.firstElementChild;
    assert.deepEqual(
      ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft'].map(name => box.style[name]),
      ['1px', '2px', '3px', '4px', '5px', '6px', '7px', 'auto'],
    );
    for (const name of ['pt', 'pr', 'pb', 'pl', 'mt', 'mr', 'mb', 'ml']) assert.equal(box.hasAttribute(name), false);

    await f.render(h(Box, { display: 'grid', width: 100, pt: 8, style: { display: 'block', paddingTop: '2px', opacity: 0.5 } }));
    assert.equal(box.style.display, 'block');
    assert.equal(box.style.paddingTop, '2px');
    assert.equal(box.style.width, '100px');
    assert.equal(box.style.opacity, '0.5');
  } finally { await f.dispose(); }
});

test('Box removes styles from props that are dropped on rerender', async () => {
  const f = fixture();
  try {
    // jsdom cannot clear side longhands such as marginTop, so this checks clearable properties.
    await f.render(h(Box, { padding: 16, display: 'flex', width: 200, gap: 8 }));
    const box = f.container.firstElementChild;
    assert.equal(box.style.display, 'flex');
    await f.render(h(Box, { display: 'grid' }));
    assert.equal(f.container.firstElementChild, box);
    assert.equal(box.getAttribute('style'), 'display: grid;');
  } finally { await f.dispose(); }
});

test('Box forwards className, ARIA, data attributes and events', async () => {
  const f = fixture(); const clicks = [];
  try {
    await f.render(h(Box, {
      as: 'section', id: 'summary', className: 'summary', role: 'region', 'aria-label': '프로젝트 정보',
      'data-state': 'ready', tabIndex: -1, onClick: () => clicks.push('box'), padding: 8,
    }, h('button', { type: 'button' }, '열기')));
    const box = f.container.querySelector('#summary');
    assert.equal(box.tagName, 'SECTION');
    assert.equal(box.className, 'summary');
    assert.equal(box.getAttribute('role'), 'region');
    assert.equal(box.getAttribute('aria-label'), '프로젝트 정보');
    assert.equal(box.dataset.state, 'ready');
    assert.equal(box.tabIndex, -1);
    await act(async () => box.querySelector('button').click());
    assert.deepEqual(clicks, ['box']);
  } finally { await f.dispose(); }
});

test('Box server markup keeps the tag, inline styles and native attributes', () => {
  const markup = new JSDOM(renderToString(h(Box, { as: 'main', 'aria-label': '본문', padding: 16, pt: 4, style: { color: 'red' } }, '내용')));
  try {
    const box = markup.window.document.querySelector('main');
    assert.equal(box.getAttribute('aria-label'), '본문');
    assert.equal(box.style.paddingRight, '16px');
    assert.equal(box.style.paddingBottom, '16px');
    assert.equal(box.style.paddingTop, '4px');
    assert.equal(box.style.color, 'red');
    assert.equal(box.hasAttribute('padding'), false);
    assert.equal(box.textContent, '내용');
  } finally { markup.window.close(); }
});
