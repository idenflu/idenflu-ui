import { assertIcon } from './assert-icon.mjs';
import { Icon } from '../dist/icons/dynamic.js';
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
const { Stepper } = await import('../dist/index.js');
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
const steps = ['기본 정보', '팀원 초대', '확인'];
// Per item: [aria-current, data-complete, counter text, has check icon].
const states = list => [...list.children].map(item => [
  item.getAttribute('aria-current'),
  item.hasAttribute('data-complete'),
  item.querySelector('.idsStepper-counter').textContent,
  item.querySelector('.idsStepper-counter svg') !== null,
]);

test('Stepper renders an ordered list with numbered, labelled steps', async () => {
  const f = fixture();
  try {
    await f.render(h(Stepper, { steps, currentStep: 0, 'aria-label': '프로젝트 생성 단계' }));
    const list = f.container.firstElementChild;
    assert.equal(list.tagName, 'OL');
    assert.equal(list.className, 'idsStepper-root');
    assert.equal(list.getAttribute('aria-label'), '프로젝트 생성 단계');
    const items = [...list.children];
    assert.equal(items.length, 3);
    for (const [index, item] of items.entries()) {
      assert.equal(item.tagName, 'LI');
      assert.equal(item.className, 'idsStepper-item');
      const [counter, label] = item.children;
      assert.equal(counter.className, 'idsStepper-counter');
      assert.equal(counter.getAttribute('aria-hidden'), 'true');
      assert.equal(label.className, 'idsStepper-label');
      assert.equal(label.textContent, steps[index]);
    }
    assert.deepEqual(states(list), [
      ['step', false, '1', false],
      [null, false, '2', false],
      [null, false, '3', false],
    ]);
    for (const name of ['steps', 'currentstep']) assert.equal(list.hasAttribute(name), false);
  } finally { await f.dispose(); }
});

test('Stepper marks earlier steps complete with a check and moves aria-current with the zero-based step', async () => {
  const f = fixture();
  try {
    await f.render(h(Stepper, { steps, currentStep: 1 }));
    const list = f.container.firstElementChild;
    assert.deepEqual(states(list), [
      [null, true, '', true],
      ['step', false, '2', false],
      [null, false, '3', false],
    ]);
    const check = list.querySelector('.idsStepper-counter svg');
    assert.equal(check.getAttribute('aria-hidden'), 'true');
    assert.equal(check.getAttribute('width'), '20');

    await f.render(h(Stepper, { steps, currentStep: 2 }));
    assert.equal(f.container.firstElementChild, list);
    assert.deepEqual(states(list), [
      [null, true, '', true],
      [null, true, '', true],
      ['step', false, '3', false],
    ]);
    assert.equal(list.querySelectorAll('[aria-current]').length, 1);

    await f.render(h(Stepper, { steps, currentStep: 0 }));
    assert.deepEqual(states(list).map(([current, complete]) => [current, complete]), [['step', false], [null, false], [null, false]]);
  } finally { await f.dispose(); }
});

test('Stepper shows every step complete when currentStep is past the last step', async () => {
  const f = fixture();
  try {
    await f.render(h(Stepper, { steps, currentStep: steps.length }));
    const list = f.container.firstElementChild;
    assert.equal(list.querySelector('[aria-current]'), null);
    assert.deepEqual(states(list).map(([, complete]) => complete), [true, true, true]);
  } finally { await f.dispose(); }
});

test('Stepper renders React node steps and an empty list without items', async () => {
  const f = fixture();
  try {
    await f.render(h(Stepper, {
      steps: [h('span', { key: 'a' }, h(Icon, { name: 'folder' }), '자료 준비'), h('strong', { key: 'b' }, '검토')],
      currentStep: 1,
    }));
    const labels = f.container.querySelectorAll('.idsStepper-label');
    assert.equal(assertIcon(labels[0].querySelector('svg'), 'folder').getAttribute('aria-hidden'), 'true');
    assert.equal(labels[0].textContent, '자료 준비');
    assert.equal(labels[1].firstElementChild.tagName, 'STRONG');

    await f.render(h(Stepper, { steps: [], currentStep: 0, 'aria-label': '단계 없음' }));
    const list = f.container.firstElementChild;
    assert.equal(list.tagName, 'OL');
    assert.equal(list.children.length, 0);
  } finally { await f.dispose(); }
});

test('Stepper forwards className, style and native list attributes', async () => {
  const f = fixture(); let clicks = 0;
  try {
    await f.render(h(Stepper, {
      steps, currentStep: 1, id: 'signup', className: 'signup-steps', style: { marginBottom: '16px' },
      'aria-labelledby': 'signup-title', 'data-flow': 'signup', onClick: () => clicks++,
    }));
    const list = f.container.querySelector('#signup');
    assert.equal(list.className, 'idsStepper-root signup-steps');
    assert.equal(list.style.marginBottom, '16px');
    assert.equal(list.getAttribute('aria-labelledby'), 'signup-title');
    assert.equal(list.dataset.flow, 'signup');
    await act(async () => list.querySelector('.idsStepper-label').click());
    assert.equal(clicks, 1);
  } finally { await f.dispose(); }
});

test('Stepper server markup marks completed and current steps', () => {
  const markup = new JSDOM(renderToString(h(Stepper, { steps, currentStep: 1, 'aria-label': '단계' })));
  try {
    const list = markup.window.document.querySelector('ol.idsStepper-root');
    assert.equal(list.getAttribute('aria-label'), '단계');
    assert.deepEqual(states(list), [
      [null, true, '', true],
      ['step', false, '2', false],
      [null, false, '3', false],
    ]);
  } finally { markup.window.close(); }
});
