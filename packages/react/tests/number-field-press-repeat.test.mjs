import { test, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { NumberField } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

async function fixture(props, wrap = element => element) {
  mock.timers.enable({ apis: ['setTimeout'] });
  let now = 0;
  mock.method(performance, 'now', () => now);
  const node = document.createElement('div'), changes = [];
  document.body.append(node);
  const root = createRoot(node);
  const render = (next, around = wrap) => act(async () => root.render(around(h(NumberField, {
    label: '수량', onValueChange: value => changes.push(value), ...next,
  }))));
  await render(props);
  const input = node.querySelector('input');
  const [increase, decrease] = node.querySelectorAll('.idsNumberField-step');
  const send = (target, Type, type, init) => act(async () => {
    target.dispatchEvent(new dom.window[Type](type, { bubbles: true, cancelable: true, ...init }));
  });
  const pointer = (target, type, init) => send(target, 'PointerEvent', type, {
    pointerId: 1, isPrimary: true, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, ...init,
  });
  return {
    node, changes, render, input, increase, decrease, send, pointer,
    press: (button = increase, init) => pointer(button, 'pointerdown', init),
    async release(button = increase, init) {
      await pointer(button, 'pointerup', init);
      await send(button, 'MouseEvent', 'click', { detail: 1 });
    },
    // One millisecond at a time, so the clock reads the time each step was planned for.
    async wait(ms) {
      for (let passed = 0; passed < ms; passed++) await act(async () => { now++; mock.timers.tick(1); });
    },
    async dispose() {
      await act(async () => root.unmount());
      node.remove();
      mock.timers.reset();
      mock.restoreAll();
    },
  };
}

const run = (name, props, body, wrap) => test(name, async () => {
  const f = await fixture(props, wrap);
  try { await body(f); } finally { await f.dispose(); }
});

run('a short press steps once on release', { defaultValue: '5' }, async f => {
  await f.press();
  await f.wait(380);
  assert.deepEqual(f.changes, []);
  await f.release();
  await f.wait(1000);
  assert.deepEqual(f.changes, ['6']);
  assert.equal(f.input.value, '6');
});

run('a held button repeats and its release adds no step', { defaultValue: '5' }, async f => {
  await f.press();
  await f.wait(400);
  assert.deepEqual(f.changes, ['6']);
  await f.wait(240);
  assert.deepEqual(f.changes, ['6', '7', '8']);
  await f.release();
  await f.wait(1000);
  assert.deepEqual(f.changes, ['6', '7', '8']);
  // A keyboard or screen reader click has no click count and still steps.
  await f.send(f.increase, 'MouseEvent', 'click', { detail: 0 });
  assert.equal(f.input.value, '9');
  // The next short press is not mistaken for the release of the hold.
  await f.press(f.decrease);
  await f.release(f.decrease);
  assert.equal(f.input.value, '8');
});

run('a longer hold steps faster and a new press starts slowly again', { defaultValue: '0', step: '10' }, async f => {
  let time = 0;
  const at = async (ms, steps) => {
    await f.wait(ms - time);
    time = ms;
    assert.equal(f.changes.length, steps, `${ms}ms`);
  };
  await f.press();
  // Under 1s every 120ms, under 2s every 80ms, then every 50ms.
  for (const [ms, steps] of [[399, 0], [400, 1], [519, 1], [520, 2], [999, 5], [1000, 6], [1079, 6], [1080, 7],
    [1999, 18], [2039, 18], [2040, 19], [2089, 19], [2090, 20], [3090, 40]]) await at(ms, steps);
  assert.equal(f.input.value, '400');
  await f.release();
  assert.equal(f.changes.length, 40);
  time = 0;
  await f.press();
  for (const [ms, steps] of [[399, 40], [400, 41], [519, 41], [520, 42]]) await at(ms, steps);
});

run('only the primary button of the primary pointer repeats', { defaultValue: '5' }, async f => {
  for (const init of [{ button: 2, buttons: 2 }, { button: 1, buttons: 4 }, { isPrimary: false, pointerId: 2 }]) {
    await f.press(f.increase, init);
    await f.wait(1000);
  }
  assert.deepEqual(f.changes, []);
});

for (const [name, stop] of [
  ['the pointer leaves', f => f.pointer(f.increase, 'pointerout', { relatedTarget: document.body })],
  ['a captured touch moves outside', f => f.pointer(f.increase, 'pointermove', { clientX: 10 })],
  ['the button was released unnoticed', f => f.pointer(f.increase, 'pointermove', { buttons: 0 })],
  ['the touch turns into a scroll', f => f.pointer(f.increase, 'pointercancel', {})],
  ['the window loses focus', f => act(async () => { window.dispatchEvent(new Event('blur')); })],
  ['a right click opens a menu', f => f.send(f.increase, 'MouseEvent', 'contextmenu', {})],
  ['the pointer is released elsewhere', f => f.pointer(document.body, 'pointerup', {})],
]) run(`a hold stops when ${name}`, { defaultValue: '5' }, async f => {
  await f.press();
  await f.wait(520);
  await stop(f);
  await f.wait(1000);
  assert.deepEqual(f.changes, ['6', '7']);
  // Stopping keeps the value reached so far.
  assert.equal(f.input.value, '7');
});

run('a long touch press opens no menu and keeps repeating', { defaultValue: '5' }, async f => {
  await f.press(f.increase, { pointerType: 'touch' });
  await f.wait(520);
  const menu = new window.PointerEvent('contextmenu', { bubbles: true, cancelable: true, pointerType: 'touch' });
  await act(async () => { f.increase.dispatchEvent(menu); });
  assert.equal(menu.defaultPrevented, true);
  const rightClick = new window.PointerEvent('contextmenu', { bubbles: true, cancelable: true, pointerType: 'mouse' });
  await act(async () => { f.decrease.dispatchEvent(rightClick); });
  assert.equal(rightClick.defaultPrevented, false);
  await f.wait(120);
  assert.deepEqual(f.changes, ['6', '7', '8']);
});

run('moving focus between elements does not end a hold', { defaultValue: '5' }, async f => {
  await act(async () => f.input.focus());
  await f.press();
  await act(async () => f.input.blur());
  await f.wait(400);
  assert.deepEqual(f.changes, ['6']);
});

run('repeating stops at a bound without going past it', { defaultValue: '5', min: '2', max: '8', step: '2' }, async f => {
  await f.press();
  await f.wait(2000);
  assert.deepEqual(f.changes, ['7', '8']);
  assert.equal(f.increase.disabled, true);
  await f.pointer(f.increase, 'pointerup', {});
  await f.press(f.decrease);
  await f.wait(2000);
  assert.deepEqual(f.changes, ['7', '8', '6', '4', '2']);
});

for (const [name, change] of [
  ['disabled', { disabled: true }],
  ['readOnly', { readOnly: true }],
]) run(`a field that becomes ${name} stops repeating`, { defaultValue: '5' }, async f => {
  await f.press();
  await f.wait(400);
  await f.render({ defaultValue: '5', ...change });
  await f.wait(1000);
  await f.render({ defaultValue: '5' });
  await f.wait(1000);
  assert.deepEqual(f.changes, ['6']);
});

run('an unmounted field reports nothing more', { defaultValue: '5' }, async f => {
  await f.press();
  await f.wait(400);
  await f.render({}, () => null);
  await f.wait(1000);
  assert.deepEqual(f.changes, ['6']);
});

{
  const never = new Promise(() => {});
  const Suspend = ({ when }) => { if (when) throw never; return null; };
  const around = suspended => element => h(React.Suspense, { fallback: '대기' }, element, h(Suspend, { when: suspended }));
  run('a field hidden by Suspense stops repeating', { defaultValue: '5' }, async f => {
    await f.press();
    await f.wait(400);
    await f.render({ defaultValue: '5' }, around(true));
    await f.wait(1000);
    await f.render({ defaultValue: '5' }, around(false));
    await f.wait(1000);
    assert.deepEqual(f.changes, ['6']);
  }, around(false));
}

run('a controlled value that is not accepted stays and is offered again', { value: '5' }, async f => {
  await f.press();
  await f.wait(640);
  assert.deepEqual(f.changes, ['6', '6', '6']);
  assert.equal(f.input.value, '5');
});

test('each repeated step of a controlled field follows the value the owner applied', async () => {
  const changes = [];
  function Owner() {
    const [value, setValue] = React.useState('1.10');
    return h(NumberField, { label: '수량', value, decimals: 2, step: '0.05', max: '10', onValueChange: next => {
      changes.push(next);
      // The owner may correct the value; the next step starts from the correction.
      setValue(next === '1.2' ? '2' : next);
    } });
  }
  const f = await fixture({}, () => h(Owner));
  try {
    await f.press();
    await f.wait(640);
    assert.deepEqual(changes, ['1.15', '1.2', '2.05']);
    assert.equal(f.input.value, '2.05');
  } finally { await f.dispose(); }
});

run('invalid text shows the error and does not repeat', { defaultValue: '5' }, async f => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(f.input, 'abc');
    f.input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await f.press();
  await f.wait(2000);
  assert.equal(f.input.getAttribute('aria-invalid'), 'true');
  assert.equal(f.input.value, 'abc');
  assert.deepEqual(f.changes, []);
});
