import { test, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLDialogElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
dom.window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
dom.window.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
// jsdom has no layout. Every element counts as rendered and the image area measures 800 × 600.
dom.window.HTMLElement.prototype.getClientRects = function () { return [{}]; };
const stageSize = { width: 800, height: 600 };
dom.window.HTMLElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, ...stageSize, right: stageSize.width, bottom: stageSize.height });
const observers = new Set();
dom.window.ResizeObserver = class {
  constructor(callback) { this.callback = callback; }
  observe() { observers.add(this); this.callback([{ contentRect: { ...stageSize } }]); }
  unobserve() {}
  disconnect() { observers.delete(this); }
};
let natural = { width: 1600, height: 1200 };
Object.defineProperty(dom.window.HTMLImageElement.prototype, 'naturalWidth', { get: () => natural.width });
Object.defineProperty(dom.window.HTMLImageElement.prototype, 'naturalHeight', { get: () => natural.height });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { ImageViewer, LocaleProvider } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const urls = { live: new Map(), count: 0 };
URL.createObjectURL = blob => { const url = `blob:local/${++urls.count}`; urls.live.set(url, blob); return url; };
URL.revokeObjectURL = url => { urls.live.delete(url); };
const saved = [];
dom.window.HTMLAnchorElement.prototype.click = function () { saved.push({ name: this.download, blob: urls.live.get(this.href) }); };
beforeEach(() => {
  natural = { width: 1600, height: 1200 };
  Object.assign(stageSize, { width: 800, height: 600 });
  urls.live.clear();
  urls.count = 0;
  saved.length = 0;
  globalThis.fetch = () => { throw new Error('unexpected request'); };
});

const images = ['a', 'b', 'c'].map(name => ({ src: `/${name}.png`, name: `${name}.png`, alt: `${name} 이미지` }));
const file = name => new dom.window.File([name], name, { type: 'image/png' });

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  const f = {
    node,
    get dialog() { return node.querySelector('dialog'); },
    get image() { return node.querySelector('dialog img'); },
    get title() { return node.querySelector('dialog h2')?.textContent; },
    get status() { return node.querySelector('dialog [role="status"]:last-child')?.textContent; },
    /** Position, angle and scale of the image as the transform states them. jsdom drops a zero y. */
    get view() {
      const [, x, y, angle, scale] = f.image.style.transform.match(/translate\((-?[\d.e-]+)px(?:, (-?[\d.e-]+)px)?\) rotate\((\d+)deg\) scale\(([\d.]+)\)/);
      return { x: Number(x) + 0, y: Number(y ?? 0) + 0, angle: Number(angle), scale: Number(scale) };
    },
    button: name => [...node.querySelectorAll('dialog button')].find(button => (button.getAttribute('aria-label') ?? button.textContent) === name),
    render: element => act(async () => root.render(element)),
    async load() { await act(async () => f.image.dispatchEvent(new Event('load'))); },
    async focus(name) { await act(async () => f.button(name).focus()); },
    async click(name) { await act(async () => f.button(name).click()); },
    async key(key, init) {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
      await act(async () => document.activeElement.dispatchEvent(event));
      return event;
    },
    async dispose() { await act(async () => root.unmount()); node.remove(); },
  };
  return f;
}
const using = async (run) => { const f = fixture(); try { await run(f); } finally { await f.dispose(); } };

test('ImageViewer server markup hydrates and loads no image until it opens', async () => {
  const element = open => h(LocaleProvider, { locale: 'en' }, h(ImageViewer, { images, open, onOpenChange() {}, id: 'viewer', 'data-kind': 'photo' }));
  const node = document.createElement('div');
  node.innerHTML = renderToString(element(false));
  document.body.append(node);
  assert.equal(node.querySelector('img, button'), null);
  const errors = [];
  let root;
  await act(async () => { root = hydrateRoot(node, element(false), { onRecoverableError: error => errors.push(error) }); });
  try {
    assert.deepEqual(errors, []);
    await act(async () => root.render(element(true)));
    const dialog = node.querySelector('dialog#viewer[data-kind="photo"]');
    assert.equal(document.getElementById(dialog.getAttribute('aria-labelledby')).textContent, 'a.png');
    assert.equal(dialog.querySelector('img').alt, 'a 이미지');
    assert.ok(dialog.querySelector('button[aria-label="Next image"]'));
    await act(async () => root.render(element(false)));
    assert.equal(node.querySelector('img'), null);
  } finally { await act(async () => root.unmount()); node.remove(); }

  // An initially open viewer renders the same first view on both sides.
  const opened = document.createElement('div');
  opened.innerHTML = renderToString(h(ImageViewer, { images: [{ src: file('x.png'), name: 'x.png' }], defaultOpen: true }));
  document.body.append(opened);
  await act(async () => { root = hydrateRoot(opened, h(ImageViewer, { images: [{ src: file('x.png'), name: 'x.png' }], defaultOpen: true }), { onRecoverableError: error => errors.push(error) }); });
  assert.deepEqual(errors, []);
  await act(async () => root.unmount());
  opened.remove();
});

test('buttons and arrow keys move between images, stop at both ends and start each image from the first view', () => using(async f => {
  const seen = [];
  await f.render(h(ImageViewer, { images, defaultOpen: true, onIndexChange: index => seen.push(index) }));
  await f.load();
  assert.deepEqual(f.view, { x: 0, y: 0, angle: 0, scale: 0.5 });
  assert.equal(f.button('이전 이미지').disabled, true);
  await f.key('ArrowLeft');
  assert.deepEqual(seen, []);

  await f.click('확대');
  await f.click('오른쪽으로 90° 회전');
  assert.equal(f.view.angle, 90);
  await f.key('ArrowRight');
  assert.equal(f.title, 'b.png');
  await f.load();
  assert.deepEqual(f.view, { x: 0, y: 0, angle: 0, scale: 0.5 });
  assert.match(f.status, /b\.png/);
  assert.match(f.node.querySelector('dialog').textContent, /2 \/ 3/);

  // The pressed button is disabled at the end, so its opposite keeps the focus and the keys.
  await f.focus('다음 이미지');
  await f.click('다음 이미지');
  assert.equal(f.button('다음 이미지').disabled, true);
  assert.equal(document.activeElement, f.button('이전 이미지'));
  await f.key('ArrowRight');
  assert.deepEqual(seen, [1, 2]);

  // One image needs no navigation.
  await f.render(h(ImageViewer, { images: images.slice(0, 1), defaultOpen: true }));
  assert.equal(f.title, 'a.png');
  assert.equal(f.button('다음 이미지'), undefined);
}));

const firstView = { x: 0, y: 0, angle: 0, scale: 0.5 };

test('returning to an image starts from the first view whether or not the images between were adjusted', () => using(async f => {
  const adjust = async () => {
    await f.click('확대');
    await f.click('오른쪽으로 90° 회전');
    assert.notDeepEqual(f.view, firstView);
  };
  await f.render(h(ImageViewer, { images, defaultOpen: true }));
  await f.load();
  for (const between of [async () => {}, adjust]) {
    await adjust();
    await f.key('ArrowRight');
    await f.load();
    assert.deepEqual(f.view, firstView);
    await between();
    await f.key('ArrowLeft');
    await f.load();
    assert.deepEqual(f.view, firstView);
  }
}));

test('the app switching the index or only the source also starts from the first view', () => using(async f => {
  const one = file('one.png'), two = file('two.png');
  const render = (src, index = 0) => f.render(h(ImageViewer, { images: [{ src, name: 'same.png' }, { src, name: 'same.png' }], index, open: true, onOpenChange() {} }));
  const adjust = async () => {
    await f.load();
    await f.click('확대');
    await f.click('오른쪽으로 90° 회전');
    assert.notDeepEqual(f.view, firstView);
  };
  for (const [first, second] of [['/one.png', '/two.png'], [one, two]]) {
    await render(first);
    await adjust();
    // Another source under the same index, untouched, and back.
    for (const src of [second, first]) {
      await render(src);
      await f.load();
      assert.deepEqual(f.view, firstView);
    }
    await adjust();
    // The same source under another index, and back.
    for (const index of [1, 0]) {
      await render(first, index);
      await f.load();
      assert.deepEqual(f.view, firstView);
    }
    // A render that changes neither keeps the view.
    await adjust();
    const { view } = f;
    await render(first);
    assert.deepEqual(f.view, view);
  }
}));

test('the app owns a controlled index and values outside the list show the closest image', () => using(async f => {
  const seen = [];
  const render = (index, list = images) => f.render(h(ImageViewer, { images: list, index, open: true, onOpenChange() {}, onIndexChange: value => seen.push(value) }));
  await render(1);
  await f.key('ArrowRight');
  assert.deepEqual(seen, [2]);
  assert.equal(f.title, 'b.png');
  await render(9);
  assert.equal(f.title, 'c.png');
  await render(-3);
  assert.equal(f.title, 'a.png');
  await render(Number.NaN);
  assert.equal(f.title, 'a.png');
  // Files removed while the viewer is open.
  await render(2);
  await render(2, images.slice(0, 2));
  assert.equal(f.title, 'b.png');
  await render(2, []);
  assert.match(f.dialog.textContent, /표시할 이미지가 없습니다/);
  assert.equal(f.dialog.contains(document.activeElement), true);
  assert.equal(f.button('확대'), undefined);
  await render(0);
  assert.equal(f.title, 'a.png');
  assert.deepEqual(seen, [2]);
}));

test('zoom steps stop at 100%, stay within their limits and keys follow the same steps', () => using(async f => {
  await f.render(h(ImageViewer, { images, defaultOpen: true }));
  await f.load();
  assert.equal(f.button('축소').disabled, true);
  const scales = [];
  for (let step = 0; step < 12; step++) { await f.key('+'); scales.push(f.view.scale); }
  assert.ok(scales.includes(1));
  assert.equal(scales.at(-1), 4);
  assert.ok(scales.every((scale, index) => !index || scale >= scales[index - 1]));
  assert.equal(f.button('확대').disabled, true);
  assert.match(f.status, /400%/);
  await f.key('-');
  assert.ok(f.view.scale < 4);
  await f.click('실제 크기 1:1');
  assert.equal(f.view.scale, 1);
  assert.equal((await f.key('0')).defaultPrevented, true);
  assert.equal(f.view.scale, 0.5);
  // Browser shortcuts are left alone.
  assert.equal((await f.key('+', { ctrlKey: true })).defaultPrevented, false);
  assert.equal((await f.key('ArrowRight', { altKey: true })).defaultPrevented, false);
  assert.equal(f.title, 'a.png');
}));

test('no pan, turn, zoom or resize moves the image out of view', () => using(async f => {
  natural = { width: 2400, height: 600 };
  await f.render(h(ImageViewer, { images, defaultOpen: true }));
  await f.load();
  let moved = 0;
  const covered = () => {
    const { x, y, angle, scale } = f.view;
    moved = Math.max(moved, Math.abs(x), Math.abs(y));
    const sideways = angle % 180 !== 0;
    const width = (sideways ? natural.height : natural.width) * scale, height = (sideways ? natural.width : natural.height) * scale;
    // Along each axis the image fills the area or is centered in it.
    assert.ok(Math.abs(x) <= Math.max(0, (width - stageSize.width) / 2) + 0.01, `x ${x} of ${width}`);
    assert.ok(Math.abs(y) <= Math.max(0, (height - stageSize.height) / 2) + 0.01, `y ${y} of ${height}`);
  };
  const steps = [['+'], ['+'], ['ArrowRight', { shiftKey: true }], ['ArrowDown', { shiftKey: true }], ['-'], ['ArrowLeft', { shiftKey: true }]];
  for (let turn = 0; turn < 5; turn++) {
    for (const [key, init] of steps) for (let repeat = 0; repeat < 6; repeat++) { await f.key(key, init); covered(); }
    await f.click('오른쪽으로 90° 회전');
    covered();
    Object.assign(stageSize, turn % 2 ? { width: 800, height: 600 } : { width: 320, height: 380 });
    await act(async () => { for (const observer of observers) observer.callback([{ contentRect: { ...stageSize } }]); });
    covered();
  }
  assert.ok(moved > 500, `moved ${moved}`);
  await f.click('처음 상태로');
  assert.deepEqual({ ...f.view, angle: f.view.angle % 360, scale: 0 }, { x: 0, y: 0, angle: 0, scale: 0 });
}));

test('a File gets one local address while it is shown and strings get none', () => using(async f => {
  const files = [file('one.png'), file('two.png')];
  const render = open => f.render(h(ImageViewer, { images: files.map(src => ({ src, name: src.name })), open, onOpenChange() {}, defaultIndex: 0 }));
  await render(false);
  assert.equal(urls.count, 0);
  await render(true);
  assert.deepEqual([...urls.live.values()], [files[0]]);
  // New objects for the same files, as in a map() during render, keep the address and the view.
  await f.load();
  await f.click('확대');
  const address = f.image.src;
  await render(true);
  assert.equal(f.image.src, address);
  assert.ok(f.view.scale > 0.5);
  await f.key('ArrowRight');
  assert.deepEqual([...urls.live.values()], [files[1]]);
  assert.equal(urls.live.has(f.image.src), true);
  await render(false);
  assert.equal(urls.live.size, 0);

  await f.render(h(React.StrictMode, null, h(ImageViewer, { key: 'strict', images: [{ src: files[0], name: 'one.png' }], defaultOpen: true })));
  assert.equal(urls.live.size, 1);
  assert.equal(urls.live.has(f.image.src), true);
  const created = urls.count;
  await f.render(h(ImageViewer, { key: 'text', images, defaultOpen: true }));
  assert.equal(urls.live.size, 0);
  assert.equal(urls.count, created);
}));

test('a broken image explains itself, retries its address and leaves the other images usable', () => using(async f => {
  await f.render(h(ImageViewer, { images, defaultOpen: true }));
  const fail = () => act(async () => f.image.dispatchEvent(new Event('error')));
  await f.focus('확대');
  await fail();
  assert.equal(f.image, null);
  assert.match(f.node.querySelector('[role="alert"]').textContent, /이미지를 표시할 수 없습니다/);
  assert.equal(f.button('확대').disabled, true);
  assert.equal(f.dialog.contains(document.activeElement), true);
  await f.click('다시 시도');
  assert.equal(new URL(f.image.src).pathname, '/a.png');
  await f.load();
  assert.equal(f.button('확대').disabled, false);
  await f.key('ArrowRight');
  await fail();
  await f.key('ArrowLeft');
  await f.load();
  assert.equal(f.node.querySelector('[role="alert"]'), null);
  // A damaged file reads the same the second time.
  await f.render(h(ImageViewer, { key: 'file', images: [{ src: file('broken.png'), name: 'broken.png' }], defaultOpen: true }));
  await fail();
  assert.equal(f.button('다시 시도'), undefined);
}));

test('download saves the original under its name and reports refused addresses and responses', () => using(async f => {
  const local = file('local.png');
  const list = [
    { src: local, name: '현장.png' },
    { src: '/thumb.png', downloadSrc: '/original.png', name: '원본.png' },
    { src: 'https://other.example/a.png', name: 'other.png' },
    { src: '/x.png', downloadSrc: 'javascript:alert(1)', name: 'script.png' },
  ];
  await f.render(h(ImageViewer, { images: list, defaultOpen: true }));
  assert.equal(f.button('원본 다운로드'), undefined);
  await f.render(h(ImageViewer, { images: list, defaultOpen: true, downloadable: true }));
  await f.click('원본 다운로드');
  assert.deepEqual(saved, [{ name: '현장.png', blob: local }]);

  const requests = [];
  let respond = () => new Response('png', { headers: { 'content-type': 'image/png' } });
  globalThis.fetch = async (url, init) => { requests.push([url, init.cache]); return respond(); };
  await f.key('ArrowRight');
  await f.click('원본 다운로드');
  assert.deepEqual(requests, [['http://localhost/original.png', 'default']]);
  assert.equal(saved.at(-1).name, '원본.png');

  // A sign-in page answers 200 with HTML.
  respond = () => new Response('<html>', { headers: { 'content-type': 'text/html; charset=utf-8' } });
  await f.click('원본 다운로드');
  assert.match(f.node.querySelector('[role="alert"]').textContent, /원본/);
  respond = () => new Response('', { status: 403 });
  await f.key('ArrowRight');
  assert.equal(f.node.querySelector('[role="alert"]'), null);
  await f.click('원본 다운로드');
  assert.deepEqual(requests.at(-1), ['https://other.example/a.png', 'no-store']);
  assert.ok(f.node.querySelector('[role="alert"]'));
  const count = requests.length;
  await f.key('ArrowRight');
  await f.click('원본 다운로드');
  assert.ok(f.node.querySelector('[role="alert"]'));
  assert.equal(requests.length, count);
  assert.equal(saved.length, 2);
}));

test('onDownload replaces the default, runs once while pending and may be retried after a rejection', () => using(async f => {
  const calls = [];
  let settle;
  await f.render(h(ImageViewer, {
    images, defaultOpen: true, downloadable: true,
    onDownload: image => { calls.push(image); return new Promise((resolve, reject) => { settle = { resolve, reject }; }); },
  }));
  await f.focus('원본 다운로드');
  await f.click('원본 다운로드');
  await f.click('원본 다운로드');
  assert.deepEqual(calls, [images[0]]);
  assert.equal(f.button('원본 다운로드').getAttribute('aria-busy'), 'true');
  assert.equal(document.activeElement, f.button('원본 다운로드'));
  // The result belongs to the image it was asked for.
  await f.key('ArrowRight');
  assert.equal(f.button('원본 다운로드').getAttribute('aria-busy'), 'false');
  await act(async () => settle.reject(new Error('expired')));
  assert.equal(f.node.querySelector('[role="alert"]'), null);
  await f.key('ArrowLeft');
  assert.ok(f.node.querySelector('[role="alert"]'));
  await f.click('원본 다운로드');
  assert.equal(f.node.querySelector('[role="alert"]'), null);
  await act(async () => settle.resolve());
  assert.equal(f.node.querySelector('[role="alert"]'), null);
  assert.equal(calls.length, 2);
  assert.deepEqual(saved, []);
}));

test('Escape and the close button return focus to the opener and the next opening starts over', () => using(async f => {
  function App() {
    const [open, setOpen] = React.useState(false);
    return h(React.Fragment, null,
      h('button', { id: 'opener', onClick: () => setOpen(true) }, '열기'),
      h(ImageViewer, { images, open, onOpenChange: setOpen }));
  }
  await f.render(h(App));
  const opener = f.node.querySelector('#opener');
  const open = () => act(async () => { opener.focus(); opener.click(); });
  await open();
  assert.equal(document.activeElement, f.button('닫기'));
  await f.load();
  await f.key('ArrowRight');
  await f.load();
  await f.click('확대');
  await f.key('Escape');
  assert.equal(f.dialog.open, false);
  assert.equal(document.activeElement, opener);
  await open();
  await f.load();
  assert.equal(f.title, 'b.png');
  assert.equal(f.view.scale, 0.5);
  await f.click('닫기');
  assert.equal(document.activeElement, opener);
}));
