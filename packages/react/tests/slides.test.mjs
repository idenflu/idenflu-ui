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
const { renderToStaticMarkup } = await import('react-dom/server');
const { Slides } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const fixture = () => {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return {
    node,
    render: async element => act(async () => root.render(element)),
    dispose: async () => { await act(async () => root.unmount()); node.remove(); },
  };
};
const slides = ['첫 번째', '두 번째', '세 번째'];
const button = (node, name) => [...node.querySelectorAll('button')].find(item => item.textContent === name);
const content = node => node.querySelector('.idsSlides-content').textContent;
const position = node => node.querySelector('.idsSlides-index').textContent.replace(/\s+/g, '');
const click = async element => { assert.ok(element); await act(async () => element.click()); };

test('Slides starts at defaultIndex and keeps its own position without index', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(Slides, { slides, defaultIndex: 1, onIndexChange: next => changes.push(next) }));
    assert.equal(content(f.node), '두 번째');
    assert.equal(position(f.node), '2/3');
    await click(button(f.node, '다음'));
    assert.equal(content(f.node), '세 번째');
    assert.ok(button(f.node, '다음').disabled, 'the last slide disables the next button');
    await click(button(f.node, '이전'));
    await click(button(f.node, '이전'));
    assert.equal(content(f.node), '첫 번째');
    assert.ok(button(f.node, '이전').disabled, 'the first slide disables the previous button');
    assert.deepEqual(changes, [2, 1, 0]);
  } finally { await f.dispose(); }
});

test('Slides follows a controlled index and only reports requests', async () => {
  const f = fixture(), changes = [];
  const render = index => f.render(h(Slides, { slides, index, onIndexChange: next => changes.push(next) }));
  try {
    await render(0);
    await click(button(f.node, '다음'));
    assert.deepEqual(changes, [1]);
    assert.equal(content(f.node), '첫 번째', 'the parent has not accepted the request yet');
    await render(1);
    assert.equal(content(f.node), '두 번째');
    await render(2);
    assert.equal(content(f.node), '세 번째', 'the parent can move to any slide');
    assert.equal(position(f.node), '3/3');
    await click(button(f.node, '이전'));
    assert.deepEqual(changes, [1, 1]);
  } finally { await f.dispose(); }
});

test('Slides keeps an out-of-range or invalid index within the slides', () => {
  const read = props => new JSDOM(renderToStaticMarkup(h(Slides, { slides, ...props }))).window.document;
  assert.equal(read({ index: 9 }).querySelector('.idsSlides-content').textContent, '세 번째');
  assert.equal(read({ index: -4 }).querySelector('.idsSlides-content').textContent, '첫 번째');
  assert.equal(read({ index: Number.NaN }).querySelector('.idsSlides-content').textContent, '첫 번째');
  assert.equal(read({ defaultIndex: 1.8 }).querySelector('.idsSlides-content').textContent, '두 번째');
  assert.equal(renderToStaticMarkup(h(Slides, { slides: [], index: 0 })), '');
});

test('Slides with a height scrolls a new slide back to the top for buttons and controlled changes', async () => {
  const f = fixture();
  try {
    const render = index => f.render(h(Slides, { slides, height: 120, index, onIndexChange: render }));
    await render(0);
    const region = f.node.querySelector('.idsSlides-content');
    assert.equal(region.getAttribute('role'), 'region');
    region.scrollTop = 40;
    await click(button(f.node, '다음'));
    assert.equal(content(f.node), '두 번째');
    assert.equal(region.scrollTop, 0);
    region.scrollTop = 40;
    await render(2);
    assert.equal(region.scrollTop, 0);
    region.scrollTop = 40;
    await render(2);
    assert.equal(region.scrollTop, 40, 'rerendering the same slide keeps the reading position');
  } finally { await f.dispose(); }
});

// Enter and Space activate a focused button; the click handler sees it as the active element.
const press = async element => { assert.ok(element); element.focus(); await act(async () => element.click()); };

test('issue #92: the first and last slides hand focus to the opposite button', async () => {
  const f = fixture();
  try {
    await f.render(h(Slides, { slides }));
    await press(button(f.node, '다음'));
    assert.equal(position(f.node), '2/3');
    assert.equal(document.activeElement, button(f.node, '다음'), 'a middle slide keeps focus on the pressed button');
    await press(button(f.node, '다음'));
    assert.equal(position(f.node), '3/3');
    assert.ok(button(f.node, '다음').disabled);
    assert.equal(document.activeElement, button(f.node, '이전'), 'the last slide moves focus to previous');
    await press(button(f.node, '이전'));
    assert.equal(document.activeElement, button(f.node, '이전'));
    await press(button(f.node, '이전'));
    assert.equal(position(f.node), '1/3');
    assert.ok(button(f.node, '이전').disabled);
    assert.equal(document.activeElement, button(f.node, '다음'), 'the first slide moves focus to next');
  } finally { await f.dispose(); }
});

test('issue #92: Slides leaves focus alone after the user moves away or the parent moves the slide', async () => {
  const f = fixture();
  const outside = document.createElement('button');
  document.body.append(outside);
  const render = index => f.render(h(Slides, { slides, index, onIndexChange: () => {} }));
  try {
    await render(1);
    await press(button(f.node, '다음'));
    outside.focus();
    await render(2);
    assert.ok(button(f.node, '다음').disabled);
    assert.equal(document.activeElement, outside, 'focus that moved on stays where the user put it');

    await render(1);
    outside.focus();
    await render(0);
    assert.equal(document.activeElement, outside, 'a parent change does not pull focus into the slides');

    await render(1);
    document.activeElement.blur();
    await act(async () => button(f.node, '다음').click());
    await render(2);
    assert.equal(document.activeElement, document.body, 'a press that never focused the button is not tracked');
  } finally { outside.remove(); await f.dispose(); }
});
