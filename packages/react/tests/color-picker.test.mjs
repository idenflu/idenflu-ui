import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'PointerEvent', 'FocusEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1024 });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { ColorPicker } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return {
    node,
    render: async element => act(async () => root.render(element)),
    dispose: async () => { await act(async () => root.unmount()); node.remove(); },
  };
}
const click = element => act(async () => element.click());
const focus = element => act(async () => element.focus());
const blur = element => act(async () => element.blur());
const key = (element, name) => act(async () => {
  element.dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
});
const set = (element, value) => act(async () => {
  Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(element, value);
  element.dispatchEvent(new window.Event('input', { bubbles: true }));
});
/** Types a code and confirms it with Enter. */
const enter = async (element, value) => {
  await focus(element);
  await set(element, value);
  await key(element, 'Enter');
};
const parts = node => ({
  input: node.querySelector('input[type=text]'),
  hidden: node.querySelector('input[type=hidden]'),
  trigger: node.querySelector('.idsColorPicker-trigger'),
  popup: node.querySelector('[role=dialog]'),
  preview: node.querySelector('.idsColorPicker-preview .idsColorPicker-color'),
  error: node.querySelector('.idsField-error'),
  slider: node.querySelector('input[type=range]'),
});
const option = (node, name) => [...node.querySelectorAll('.idsColorPicker-option')]
  .find(element => element.getAttribute('aria-label') === name);
const recentCodes = node => {
  const heading = [...node.querySelectorAll('.idsColorPicker-sectionTitle')].find(element => element.textContent === '최근 사용 색');
  return heading ? [...heading.parentElement.querySelectorAll('button')].map(element => element.title) : [];
};
const palette = [{ value: '#FF0000', label: '빨강' }, '#00ff00'];

test('ColorPicker shows one committed value for palette, recent and typed colors', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(ColorPicker, { label: '분류 색', name: 'color', palette, onValueChange: value => changes.push(value) }));
    const { input, hidden, trigger, popup, preview } = parts(f.node);
    const same = code => {
      assert.equal(input.value, code);
      assert.equal(hidden.value, code);
      assert.equal(parts(f.node).preview.getAttribute('style'), preview.getAttribute('style'));
    };
    assert.equal(trigger.getAttribute('aria-label'), '분류 색 색상 목록 열기');
    assert.equal(popup.getAttribute('aria-label'), '분류 색 색상 선택');
    await click(trigger);
    await click(option(f.node, '빨강 #ff0000'));
    same('#ff0000');
    assert.equal(popup.hidden, true);
    assert.equal(preview.style.backgroundColor, 'rgb(255, 0, 0)');
    assert.equal(option(f.node, '빨강 #ff0000').getAttribute('aria-pressed'), 'true');

    await enter(input, ' ABC ');
    same('#aabbcc');
    assert.equal(preview.style.backgroundColor, 'rgb(170, 187, 204)');
    assert.equal(popup.querySelector('output').textContent, '#aabbcc');

    await click(trigger);
    assert.deepEqual(recentCodes(f.node), ['#aabbcc', '#ff0000']);
    await click(option(f.node, '#ff0000'));
    same('#ff0000');
    assert.equal(popup.querySelector('output').textContent, '빨강 #ff0000');
    assert.deepEqual(recentCodes(f.node), ['#ff0000', '#aabbcc']);
    assert.deepEqual(changes, ['#ff0000', '#aabbcc', '#ff0000']);
  } finally { await f.dispose(); }
});

test('ColorPicker keeps the committed value and recent colors after cancelled or invalid input', async () => {
  const f = fixture(), changes = [], validity = [];
  try {
    await f.render(h('form', null, h(ColorPicker, {
      label: '분류 색', name: 'color', defaultValue: '#123456', palette,
      onValueChange: value => changes.push(value), onValidityChange: (valid, message) => validity.push([valid, message]),
    })));
    const { input, hidden, preview } = parts(f.node);
    const form = f.node.querySelector('form'), before = preview.getAttribute('style');
    const unchanged = () => {
      assert.equal(hidden.value, '#123456');
      assert.equal(parts(f.node).preview.getAttribute('style'), before);
      assert.deepEqual(changes, []);
      assert.deepEqual(recentCodes(f.node), []);
    };
    await focus(input);
    await set(input, '#ff0000');
    assert.equal(input.value, '#ff0000');
    unchanged();
    await key(input, 'Escape');
    assert.equal(input.value, '#123456');
    unchanged();

    for (const wrong of ['blue', '#12', '#12345678', '#1234']) {
      await focus(input);
      await set(input, wrong);
      await blur(input);
      assert.equal(input.value, wrong, 'the text stays so it can be corrected');
      assert.equal(parts(f.node).error.textContent, '#RGB 또는 #RRGGBB 형식으로 입력해주세요.');
      assert.equal(input.getAttribute('aria-invalid'), 'true');
      assert.ok(input.getAttribute('aria-describedby').includes(parts(f.node).error.id));
      assert.equal(form.checkValidity(), false);
      unchanged();
    }
    assert.equal(validity.at(-1)[0], false);
    await key(input, 'Escape');
    assert.equal(input.value, '#123456');
    assert.equal(parts(f.node).error, null);
    assert.equal(form.checkValidity(), true);
    assert.equal(validity.at(-1)[0], true);
  } finally { await f.dispose(); }
});

test('ColorPicker accepts and submits HEX in the form that matches alpha', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(ColorPicker, {
      label: '배경 색', name: 'color', alpha: true, palette, onValueChange: value => changes.push(value),
    })));
    const { input, trigger, popup, slider } = parts(f.node);
    const submitted = () => new window.FormData(f.node.querySelector('form')).get('color');
    assert.equal(input.placeholder, '#RRGGBBAA');
    assert.equal(slider.disabled, true, 'there is no color to make transparent');
    for (const [typed, code] of [['#1F6FEB', '#1f6febff'], ['0000', '#00000000'], ['#ffffffff', '#ffffffff'], ['#1f6feb80', '#1f6feb80']]) {
      await enter(input, typed);
      assert.equal(input.value, code);
      assert.equal(submitted(), code);
    }
    await click(trigger);
    assert.equal(slider.value, '50');
    await set(slider, '0');
    assert.equal(submitted(), '#1f6feb00');
    await set(slider, '100');
    assert.equal(submitted(), '#1f6febff');
    await set(slider, '25');
    assert.equal(submitted(), '#1f6feb40');
    // A suggested color without its own transparency keeps the chosen one.
    await click(option(f.node, '빨강 #ff0000'));
    assert.equal(submitted(), '#ff000040');
    assert.equal(popup.hidden, false, 'the popup stays for the opacity');
    await enter(input, '#12345');
    assert.equal(parts(f.node).error.textContent, '#RGB, #RRGGBB, #RGBA, #RRGGBBAA 중 하나의 형식으로 입력해주세요.');
    assert.equal(submitted(), '#ff000040');
    await enter(input, '');
    assert.equal(submitted(), '');

    await f.render(h('form', null, h(ColorPicker, { key: 'opaque', label: '배경 색', name: 'color', value: '#11223344' })));
    assert.equal(parts(f.node).input.value, '#11223344');
    assert.equal(parts(f.node).hidden.value, '');
    assert.equal(f.node.querySelector('form').checkValidity(), false, 'an opaque field cannot hold transparency');
    assert.equal(parts(f.node).slider, null);
  } finally { await f.dispose(); }
});

test('ColorPicker follows form reset, disabled, read-only and required', async () => {
  const f = fixture(), changes = [];
  const view = props => h('form', null,
    h(ColorPicker, { label: '분류 색', name: 'color', onValueChange: value => changes.push(value), ...props }),
    h('button', { type: 'reset' }, '초기화'));
  const data = () => new window.FormData(f.node.querySelector('form'));
  const tick = () => act(async () => new Promise(resolve => setTimeout(resolve, 10)));
  try {
    await f.render(view({ defaultValue: '#123456' }));
    await enter(parts(f.node).input, '#abcdef');
    await set(parts(f.node).input, 'wrong');
    await click([...f.node.querySelectorAll('button')].find(element => element.textContent === '초기화'));
    await tick();
    assert.equal(parts(f.node).input.value, '#123456');
    assert.equal(data().get('color'), '#123456');
    assert.equal(parts(f.node).error, null);
    assert.deepEqual(changes, ['#abcdef']);
    assert.deepEqual(recentCodes(f.node), ['#abcdef'], 'recent colors are a history, not a form value');

    await f.render(view({ defaultValue: '#123456', disabled: true }));
    assert.equal(data().has('color'), false);
    assert.equal(parts(f.node).input.disabled, true);
    assert.equal(parts(f.node).trigger.disabled, true);

    await f.render(view({ defaultValue: '#123456', readOnly: true }));
    assert.equal(data().get('color'), '#123456');
    assert.equal(parts(f.node).input.readOnly, true);
    assert.equal(parts(f.node).trigger.disabled, true);
    await focus(parts(f.node).input);
    await blur(parts(f.node).input);
    assert.deepEqual(changes, ['#abcdef']);

    await f.render(h('form', null, h(ColorPicker, { key: 'required', label: '분류 색', name: 'color', required: true })));
    const { input } = parts(f.node);
    assert.equal(f.node.querySelector('form').checkValidity(), false);
    await focus(input);
    await blur(input);
    assert.equal(parts(f.node).error.textContent, '색상을 입력해주세요.');
    await enter(input, 'fff');
    assert.equal(f.node.querySelector('form').checkValidity(), true);
    assert.equal(parts(f.node).error, null);
  } finally { await f.dispose(); }
});

test('ColorPicker keeps recent colors unique, bounded and controllable', async () => {
  const f = fixture(), lists = [];
  try {
    function Stored() {
      const [recent, setRecent] = React.useState(['#111111', '#111111', 'broken', '#22222280']);
      return h(ColorPicker, {
        label: '분류 색', recentColors: recent, maxRecentColors: 2,
        onRecentColorsChange: next => { lists.push(next); setRecent(next); },
      });
    }
    await f.render(h(Stored));
    assert.deepEqual(recentCodes(f.node), ['#111111']);
    const { input } = parts(f.node);
    await enter(input, '#333333');
    await enter(input, '#444444');
    assert.deepEqual(recentCodes(f.node), ['#444444', '#333333']);
    await enter(input, '#333');
    assert.deepEqual(recentCodes(f.node), ['#333333', '#444444']);
    assert.deepEqual(lists, [['#333333', '#111111'], ['#444444', '#333333'], ['#333333', '#444444']]);

    const refused = [];
    await f.render(h(ColorPicker, { key: 'refused', label: '분류 색', value: '#000000', onValueChange: value => refused.push(value) }));
    await enter(parts(f.node).input, '#ffffff');
    assert.deepEqual(refused, ['#ffffff']);
    assert.equal(parts(f.node).input.value, '#000000');
    assert.deepEqual(recentCodes(f.node), [], 'a refused color is not recent');

    await f.render(h(ColorPicker, { key: 'none', label: '분류 색', maxRecentColors: 0, palette: [] }));
    await enter(parts(f.node).input, '#ffffff');
    assert.equal(f.node.querySelector('.idsColorPicker-section'), null);
  } finally { await f.dispose(); }
});

test('ColorPicker opens the palette by keyboard and returns focus to its button', async () => {
  const f = fixture(), visits = [];
  try {
    await f.render(h(ColorPicker, {
      label: '분류 색', palette, onFocus: () => visits.push('focus'), onBlur: () => visits.push('blur'),
    }));
    const { input, trigger, popup } = parts(f.node);
    await focus(input);
    await focus(trigger);
    await click(trigger);
    assert.equal(popup.hidden, false);
    await focus(option(f.node, '#00ff00'));
    await click(option(f.node, '#00ff00'));
    assert.equal(popup.hidden, true);
    assert.equal(document.activeElement, trigger);
    await click(trigger);
    await focus(option(f.node, '빨강 #ff0000'));
    await key(option(f.node, '빨강 #ff0000'), 'Escape');
    assert.equal(popup.hidden, true);
    assert.equal(document.activeElement, trigger);
    assert.equal(input.value, '#00ff00');
    assert.deepEqual(visits, ['focus'], 'moving between the input and the popup is one visit');
  } finally { await f.dispose(); }
});

test('ColorPicker server markup hydrates', async () => {
  const element = h(ColorPicker, { label: '분류 색', name: 'color', defaultValue: '#123456', alpha: true });
  const node = document.createElement('div');
  node.innerHTML = renderToString(element);
  document.body.append(node);
  const errors = [];
  let root;
  try {
    await act(async () => { root = hydrateRoot(node, element, { onRecoverableError: error => errors.push(String(error)) }); });
    assert.deepEqual(errors, []);
    assert.equal(parts(node).hidden.value, '#123456ff');
  } finally {
    await act(async () => root?.unmount());
    node.remove();
  }
});
