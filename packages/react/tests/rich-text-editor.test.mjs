import { test, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'InputEvent', 'DOMParser', 'FileReader', 'FormData'])
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { Dialog, RichTextEditor, LocaleProvider, isRichTextEmpty, richTextFromHtml, richTextToHtml, richTextToText } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const p = (text, marks) => ({ type: 'paragraph', content: text ? [{ text, ...marks }] : [] });
const item = (text, depth = 0, list = 'bullet') => ({ type: 'listItem', list, depth, content: [{ text }] });
const image = { type: 'image', src: '/a.png', alt: '현장' };
const table = (rows, headerRow = false) => ({ type: 'table', headerRow, rows: rows.map(row => row.map(text => (text ? [{ text }] : []))) });
const doc = (...blocks) => ({ blocks });
const html = value => richTextToHtml(value);

const roots = [];
afterEach(async () => {
  for (const { root, node } of roots.splice(0)) { await act(async () => root.unmount()); node.remove(); }
});
async function mount(props = {}, wrap = element => element) {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  roots.push({ root, node });
  const f = {
    node, changes: [],
    get text() { return node.querySelector('[role="textbox"], [role="group"][id]'); },
    get last() { return f.changes.at(-1); },
    /** What the page shows, without the wrappers and fillers the editor adds. */
    get html() { return html(richTextFromHtml(f.text.innerHTML)); },
    button: name => node.querySelector(`button[aria-label^="${name}"]`),
    render: next => act(async () => root.render(wrap(h(RichTextEditor, { label: '본문', onValueChange: value => f.changes.push(value), ...props, ...next })))),
    focus: () => act(async () => f.text.focus()),
    /** Puts the selection in the text of the nth paragraph, item or cell. */
    async select(index, start, end = start, last = index) {
      const place = (i, offset) => {
        const element = f.text.querySelectorAll('p, h2, h3, h4, td, th')[i];
        const walker = document.createTreeWalker(element, 4);
        while (walker.nextNode()) {
          if (offset <= walker.currentNode.length) return [walker.currentNode, offset];
          offset -= walker.currentNode.length;
        }
        return [element, 0];
      };
      await act(async () => {
        f.text.focus();
        document.getSelection().setBaseAndExtent(...place(index, start), ...place(last, end));
        document.dispatchEvent(new Event('selectionchange'));
      });
    },
    async input(inputType, data = null) {
      const event = new InputEvent('beforeinput', { inputType, data, bubbles: true, cancelable: true });
      await act(async () => f.text.dispatchEvent(event));
      return event.defaultPrevented;
    },
    type: async text => { for (const letter of text) await f.input('insertText', letter); },
    async key(key, init = {}) {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
      await act(async () => document.activeElement.dispatchEvent(event));
      return event.defaultPrevented;
    },
    click: name => act(async () => f.button(name).click()),
    async paste(data, files = []) {
      const event = new Event('paste', { bubbles: true, cancelable: true });
      event.clipboardData = { files, getData: type => data[type] ?? '' };
      await act(async () => f.text.dispatchEvent(event));
    },
  };
  await f.render();
  return f;
}
const file = (name, type = 'image/png', size = 4) => new dom.window.File([new Uint8Array(size)], name, { type });
const settle = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });

test('HTML keeps supported structure and drops scripts, handlers, styles and unsafe addresses', () => {
  const read = source => html(richTextFromHtml(source));
  assert.equal(
    read('<h1>제목</h1><p onclick="x()" style="color:red">가 <b>나</b><script>alert(1)</script></p><blockquote><p>인용</p></blockquote>'),
    '<h2>제목</h2><p>가 <strong>나</strong></p><blockquote><p>인용</p></blockquote>');
  for (const address of ['javascript:alert(1)', 'java\nscript:alert(1)', ' JAVASCRIPT:x', 'data:text/html,x', 'vbscript:x', '//evil.test', '/\\evil.test', 'file:///etc/passwd'])
    assert.equal(read(`<p><a href="${address}">링크</a></p>`), '<p>링크</p>', address);
  for (const address of ['https://example.com/a?b=1', 'mailto:a@b.co', 'tel:+821012345678', '/docs/1', '#part'])
    assert.match(read(`<p><a href="${address}">링크</a></p>`), /<a href=/, address);
  for (const source of ['javascript:x', 'data:image/svg+xml;base64,PHN2Zz4=', 'data:image/png;base64,"onerror=', 'blob:http://a/1'])
    assert.equal(isRichTextEmpty(richTextFromHtml(`<img src='${source}'>`)), true, source);
  assert.equal(read('<svg><a href="https://a.co"><text>x</text></a></svg><iframe src="https://a.co"></iframe><p>끝</p>'), '<p>끝</p>');
  // Text is written as text, whatever it looks like.
  const code = '<img src=x onerror="alert(1)">&';
  assert.equal(html(doc(p(code))), '<p>&lt;img src=x onerror=&quot;alert(1)&quot;&gt;&amp;</p>');
  assert.deepEqual(richTextFromHtml(html(doc(p(code)))), doc(p(code)));
});

test('values from outside are reduced to the document model', () => {
  const dirty = {
    blocks: [
      { type: 'paragraph', content: [{ text: '가', bold: 'yes', color: 'red', link: 'javascript:x' }, { text: '나' }, null, { text: 3 }] },
      { type: 'listItem', list: 'x', depth: 9, content: [{ text: '항목' }] },
      { type: 'script', content: [{ text: 'x' }] }, null, 'x',
      { type: 'image', src: 'javascript:x' },
      { type: 'table', rows: [[[{ text: 'a' }]], [[], []]] },
    ],
  };
  assert.equal(html(dirty), '<p>가나</p><ul><li>항목</li></ul><table><tbody><tr><td>a</td><td><br></td></tr><tr><td><br></td><td><br></td></tr></tbody></table><p><br></p>');
  for (const value of [undefined, null, {}, { blocks: 'x' }, []]) assert.equal(isRichTextEmpty(value), true);
  assert.equal(isRichTextEmpty(doc(p(' '), p(''))), true);
  assert.equal(isRichTextEmpty(doc(image)), false);
});

test('HTML and documents convert both ways without losing structure', () => {
  const value = doc(
    { type: 'heading', level: 3, content: [{ text: '요약' }] },
    { type: 'paragraph', content: [{ text: '굵은', bold: true }, { text: '  두 칸\n다음 줄 ' }, { text: '링', link: 'https://a.co/' }, { text: '크', bold: true, link: 'https://a.co/' }] },
    item('하나'), item('둘', 1, 'ordered'), item('셋', 1, 'ordered'), item('넷'),
    image, table([['가', '나'], ['1', '']], true), p('끝'));
  assert.deepEqual(richTextFromHtml(html(value)), value);
  assert.match(html(value), /<ul><li>하나<ol><li>둘<\/li><li>셋<\/li><\/ol><\/li><li>넷<\/li><\/ul>/);
  assert.equal(html(value).match(/<a /g).length, 1);
  assert.equal(richTextToText(value), '요약\n굵은  두 칸\n다음 줄 링크\n하나\n둘\n셋\n넷\n현장\n가\t나\n1\t\n끝');
});

test('content from Word, Google Docs and mail keeps its lists and marks', () => {
  assert.deepEqual(richTextFromHtml('<b style="font-weight:normal"><p><span style="font-weight:700">가</span><span style="font-style:italic">나</span></p></b>'),
    doc({ type: 'paragraph', content: [{ text: '가', bold: true }, { text: '나', italic: true }] }));
  const word = (level, marker, text) => `<p class=MsoListParagraph style='mso-list:l0 level${level} lfo1'><span><span style='mso-list:Ignore'>${marker}<span>&nbsp;&nbsp;</span></span></span>${text}</p>`;
  assert.deepEqual(richTextFromHtml(word(1, '1.', '하나') + word(2, '·', '둘')), doc(item('하나', 0, 'ordered'), item('둘', 1)));
  // A table that only places content is not a table of the document.
  assert.deepEqual(richTextFromHtml('<table><tr><td><p>인사</p><p>본문</p></td></tr></table>'), doc(p('인사'), p('본문')));
  assert.deepEqual(richTextFromHtml('<table><tr><td colspan="2">합계</td></tr><tr><td>1</td><td>2</td></tr></table>').blocks[0], table([['합계', ''], ['1', '2']]));
});

test('typing, splitting and deleting change the document and the page together', async () => {
  const f = await mount();
  await f.focus();
  assert.equal(await f.input('insertText', '가'), true);
  await f.type('나다');
  await f.input('insertParagraph');
  await f.type('👨‍👩‍👧'.match(/[^]+/));
  assert.deepEqual(f.last, doc(p('가나다'), p('👨‍👩‍👧')));
  await f.input('deleteContentBackward');
  assert.deepEqual(f.last, doc(p('가나다'), p('')));
  await f.input('deleteContentBackward');
  await f.select(0, 1, 2);
  await f.input('insertText', '-');
  assert.deepEqual(f.last, doc(p('가-다')));
  await f.input('insertLineBreak');
  assert.deepEqual(f.last, doc(p('가-\n다')));
  assert.equal(f.html, html(f.last));
});

test('undo steps back over a run of typing, and redo returns it', async () => {
  const f = await mount({ defaultValue: doc(p('처음')) });
  assert.equal(f.button('실행 취소').disabled, true);
  await f.select(0, 2);
  await f.type(' 글');
  await f.key('b', { metaKey: true });
  await f.input('insertParagraph');
  await f.type('둘');
  await f.key('z', { ctrlKey: true });
  await f.key('z', { ctrlKey: true });
  assert.deepEqual(f.last, doc(p('처음 글')));
  await f.click('실행 취소');
  assert.deepEqual(f.last, doc(p('처음')));
  assert.equal(document.activeElement, f.text);
  await f.key('ㅋ', { ctrlKey: true, code: 'KeyZ', shiftKey: true });
  await f.click('다시 실행');
  await f.input('historyRedo');
  assert.deepEqual(f.last.blocks.length, 2);
  assert.equal(f.button('다시 실행').disabled, true);
});

test('marks apply to a selection, to the next letters and show in the toolbar', async () => {
  const f = await mount({ defaultValue: doc(p('가나다'), p('라마')) });
  await f.select(0, 1, 1, 1);
  await f.click('굵게');
  assert.equal(html(f.last), '<p>가<strong>나다</strong></p><p><strong>라</strong>마</p>');
  assert.equal(f.button('굵게').getAttribute('aria-pressed'), 'true');
  await f.key('i', { metaKey: true });
  assert.match(html(f.last), /<strong><em>나다/);
  await f.click('굵게');
  await f.select(1, 2);
  assert.equal(f.button('굵게').getAttribute('aria-pressed'), 'false');
  await f.click('밑줄');
  await f.type('바사');
  assert.match(html(f.last), /마<u>바사<\/u>/);
});

test('blocks change kind, and Enter and Backspace leave a list step by step', async () => {
  const f = await mount({ defaultValue: doc(p('하나'), p('둘')) });
  await f.select(0, 0, 1, 1);
  await f.click('번호 목록');
  assert.equal(html(f.last), '<ol><li>하나</li><li>둘</li></ol>');
  await f.select(1, 1);
  assert.equal(await f.key('Tab'), true);
  assert.equal(html(f.last), '<ol><li>하나<ol><li>둘</li></ol></li></ol>');
  // At the deepest level Tab leaves the editor.
  assert.equal(await f.key('Tab'), false);
  await f.input('insertParagraph');
  await f.input('insertParagraph');
  assert.equal(f.last.blocks[2].depth, 0);
  await f.input('insertParagraph');
  assert.equal(f.last.blocks[2].type, 'paragraph');
  await f.key('2', { ctrlKey: true, altKey: true, code: 'Digit2' });
  assert.deepEqual([f.last.blocks[2].type, f.last.blocks[2].level], ['heading', 3]);
  await f.input('deleteContentBackward');
  assert.equal(f.last.blocks[2].type, 'paragraph');
  await f.select(1, 0);
  await f.key('Tab', { shiftKey: true });
  assert.equal(f.last.blocks[1].depth, 0);
  await f.key('Escape');
  assert.equal(await f.key('Tab'), false);
});

test('tables are inserted, walked with Tab and changed from their menu', async () => {
  const f = await mount({ defaultValue: doc(p('표')) });
  await f.select(0, 1);
  await f.click('표 삽입');
  assert.equal(document.activeElement.tagName, 'INPUT');
  assert.equal(await f.key('Enter'), true);
  assert.deepEqual([f.last.blocks[1].rows.length, f.last.blocks[1].rows[0].length, f.last.blocks[1].headerRow, f.last.blocks[2].type], [3, 3, true, 'paragraph']);
  await f.type('가');
  await f.key('Tab');
  await f.type('나');
  await f.input('insertParagraph');
  await f.type('다');
  assert.deepEqual(f.last.blocks[1].rows[0], [[{ text: '가' }], [{ text: '나\n다' }], []]);
  assert.equal(f.button('글머리 기호 목록').disabled, true);
  const choose = async name => {
    await f.click('표 편집');
    await act(async () => [...f.node.querySelectorAll('[role="menuitem"]')].find(entry => entry.textContent === name).click());
  };
  await choose('뒤에 열 추가');
  await choose('행 삭제');
  assert.deepEqual([f.last.blocks[1].rows.length, f.last.blocks[1].rows[0].length], [2, 4]);
  await choose('표 삭제');
  assert.deepEqual(f.last.blocks.map(block => block.type), ['paragraph', 'paragraph', 'paragraph']);
  assert.equal(document.activeElement, f.text);
});

test('deleting across a table empties its cells, and removes it when all of it is selected', async () => {
  const value = doc(p('앞'), table([['가', '나'], ['다', '라']]), p('뒤'));
  const f = await mount({ defaultValue: value });
  await f.select(2, 0, 1, 5);
  await f.input('deleteContentBackward');
  assert.deepEqual(f.last, doc(p('앞'), table([['가', ''], ['', '']]), p('')));
  await f.key('z', { ctrlKey: true });
  await f.key('a', { ctrlKey: true });
  await f.input('deleteContentBackward');
  assert.deepEqual(f.last, doc(p('')));
  await f.key('z', { ctrlKey: true });
  assert.deepEqual(f.last, value);
});

test('links check their address, edit in place and come off', async () => {
  const f = await mount({ defaultValue: doc(p('문서 보기')) });
  await f.select(0, 0, 2);
  await f.key('k', { ctrlKey: true });
  const field = () => document.activeElement;
  const write = text => act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(field(), text);
    field().dispatchEvent(new Event('input', { bubbles: true }));
  });
  await write('javascript:alert(1)');
  await f.key('Enter');
  assert.equal(field().getAttribute('aria-invalid'), 'true');
  assert.equal(f.changes.length, 0);
  await write('example.com/a');
  await f.key('Enter');
  assert.deepEqual(f.last.blocks[0].content, [{ text: '문서', link: 'https://example.com/a' }, { text: ' 보기' }]);
  assert.equal(document.activeElement, f.text);
  // A caret inside the link edits all of it.
  await f.select(0, 1);
  await f.click('링크');
  assert.equal(field().value, 'https://example.com/a');
  await act(async () => [...f.node.querySelectorAll('[role="dialog"] button')].find(entry => entry.textContent === '링크 해제').click());
  assert.deepEqual(f.last, doc(p('문서 보기')));
});

test('pasted content is cleaned and joined with the text around it', async () => {
  const f = await mount({ defaultValue: doc(p('앞뒤')) });
  await f.select(0, 1);
  await f.paste({ 'text/html': '<p>하나 <b onclick="x">둘</b></p><ul><li>셋</li></ul><img src="javascript:x">', 'text/plain': '하나 둘' });
  assert.equal(html(f.last), '<p>앞하나 <strong>둘</strong></p><ul><li>셋뒤</li></ul>');
  assert.match(f.node.querySelector('[role="alert"]').textContent, /제외했습니다/);
  await f.key('z', { ctrlKey: true });
  await f.select(0, 0, 1);
  await f.paste({ 'text/plain': 'https://example.com' });
  assert.deepEqual(f.last.blocks[0].content, [{ text: '앞', link: 'https://example.com' }, { text: '뒤' }]);
  await f.select(0, 2);
  await f.paste({ 'text/plain': '1\r\n2' });
  assert.deepEqual(f.last.blocks.map(block => richTextToText(doc(block))), ['앞뒤1', '2']);
});

test('images are read into the document, keep their order and can be described or removed', async () => {
  const f = await mount({ defaultValue: doc(p('글')), maxImageBytes: 100 });
  await f.select(0, 1);
  await f.paste({}, [file('하나.png'), file('둘.png'), file('셋.svg', 'image/svg+xml'), file('넷.png', 'image/png', 101)]);
  await settle();
  assert.deepEqual(f.last.blocks.map(block => block.alt ?? block.type), ['paragraph', '하나', '둘', 'paragraph']);
  assert.match(f.last.blocks[1].src, /^data:image\/png;base64,/);
  assert.equal(f.node.querySelectorAll('[role="alert"]').length, 2);
  await act(async () => f.text.querySelector('figure').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })));
  assert.equal(f.text.querySelector('figure').dataset.selected, 'true');
  await f.click('이미지 편집');
  assert.equal(document.activeElement.value, '하나');
  await act(async () => [...f.node.querySelectorAll('[role="dialog"] button')].find(entry => entry.textContent === '이미지 삭제').click());
  assert.deepEqual(f.last.blocks.map(block => block.alt ?? block.type), ['paragraph', 'paragraph', '둘', 'paragraph']);
});

test('uploads block the form, follow their place, retry after a failure and stop when cancelled', async () => {
  const requests = [], states = [];
  const f = await mount({
    defaultValue: doc(p('첫 줄'), p('둘째 줄')), name: 'body', onUploadingChange: busy => states.push(busy),
    onImageUpload: (source, { signal }) => new Promise((resolve, reject) => requests.push({ source, signal, resolve, reject })),
  }, element => h('form', null, element));
  const form = f.node.querySelector('form');
  await f.select(1, 0);
  await f.paste({}, [file('현장.png')]);
  await settle();
  assert.equal(form.checkValidity(), false);
  await f.select(0, 0);
  await f.input('insertParagraph');
  await act(async () => requests[0].reject(new Error('network')));
  await settle();
  assert.match(f.node.querySelector('[role="alert"]').textContent, /현장\.png/);
  await act(async () => [...f.node.querySelectorAll('button')].find(entry => entry.textContent === '다시 시도').click());
  await settle();
  await act(async () => requests[1].resolve({ src: '/files/1.png', alt: '점검 현장' }));
  await settle();
  assert.deepEqual(f.last.blocks.map(block => block.alt ?? richTextToText(doc(block))), ['', '첫 줄', '둘째 줄', '점검 현장', '']);
  assert.equal(form.checkValidity(), true);
  await f.paste({}, [file('취소.png')]);
  await settle();
  await act(async () => [...f.node.querySelectorAll('button')].find(entry => entry.textContent === '올리기 취소').click());
  assert.equal(requests[2].signal.aborted, true);
  const count = f.changes.length;
  await act(async () => requests[2].resolve({ src: '/files/2.png' }));
  await settle();
  assert.equal(f.changes.length, count);
  assert.deepEqual(states, [true, false, true, false, true, false]);
});

/** Finds the editor's set of followed places, which nothing on the page shows. */
function watchPlaces(t) {
  const { add } = Set.prototype;
  const watch = { places: undefined };
  t.mock.method(Set.prototype, 'add', function (value) {
    if (value && typeof value === 'object' && Object.keys(value).join() === 'block') watch.places = this;
    return add.call(this, value);
  });
  return watch;
}

test('failed files with the same name are retried and dismissed one by one', async t => {
  const watch = watchPlaces(t);
  const requests = [];
  const f = await mount({
    defaultValue: doc(p('첫 줄'), p('둘째 줄')),
    onImageUpload: source => new Promise((resolve, reject) => requests.push({ source, resolve, reject })),
  });
  const alerts = () => f.node.querySelectorAll('[role="alert"]').length;
  const press = (name, index) => act(async () => [...f.node.querySelectorAll('button')]
    .filter(entry => (entry.getAttribute('aria-label') ?? entry.textContent) === name)[index].click());
  const fail = async (...indexes) => {
    await act(async () => { for (const index of indexes) requests[index].reject(new Error('network')); });
    await settle();
  };
  const files = [file('사진.png', 'image/png', 1), file('사진.png', 'image/png', 2), file('사진.png', 'image/png', 3)];
  await f.select(0, 0);
  await f.paste({}, files);
  await settle();
  await fail(0, 1, 2);
  assert.equal(alerts(), 3);
  assert.equal(watch.places.size, 3);

  await press('다시 시도', 1);
  await settle();
  assert.equal(requests[3].source, files[1]);
  assert.equal(alerts(), 2);
  await fail(3);
  assert.equal(alerts(), 3);
  assert.equal(watch.places.size, 3);

  // The retried file is last now, so the first two are the first and third picked.
  await press('알림 닫기', 0);
  assert.equal(alerts(), 2);
  assert.equal(watch.places.size, 2);
  await press('다시 시도', 0);
  await settle();
  assert.equal(requests[4].source, files[2]);
  await act(async () => requests[4].resolve({ src: '/files/3.png', alt: '셋째' }));
  await settle();
  assert.deepEqual(f.last.blocks.map(block => block.alt ?? richTextToText(doc(block))), ['첫 줄', '셋째', '둘째 줄']);
  assert.equal(alerts(), 1);
  assert.equal(watch.places.size, 1);
  await press('알림 닫기', 0);
  assert.equal(alerts(), 0);
  assert.equal(watch.places.size, 0);
});

test('reading an image lets go of its signal when it loads, fails or is cancelled', async t => {
  const watch = watchPlaces(t);
  const signals = [], readers = [];
  const { AbortController: NativeController, FileReader: NativeReader } = globalThis;
  t.after(() => {
    globalThis.AbortController = NativeController;
    Object.defineProperty(globalThis, 'FileReader', { configurable: true, value: NativeReader });
  });
  globalThis.AbortController = class extends NativeController { constructor() { super(); signals.push(this.signal); } };
  Object.defineProperty(globalThis, 'FileReader', { configurable: true, value: class {
    constructor() { readers.push(this); }
    readAsDataURL() {}
    end(kind) { this[`on${kind}`]?.(); this.onloadend?.(); }
    abort() { this.aborted = true; this.end('abort'); }
  } });
  const listeners = () => signals.reduce((count, signal) => count + getEventListeners(signal, 'abort').length, 0);
  const f = await mount({ defaultValue: doc(p('글')) });
  await f.select(0, 1);
  await f.paste({}, [file('하나.png'), file('둘.png')]);
  await settle();
  assert.equal(listeners(), 2);
  readers[0].result = 'data:image/png;base64,AAAA';
  await act(async () => { readers[0].end('load'); readers[1].end('error'); });
  await settle();
  assert.equal(listeners(), 0);
  assert.equal(f.last.blocks.filter(block => block.type === 'image').length, 1);
  assert.equal(f.node.querySelectorAll('[role="alert"]').length, 1);

  await f.paste({}, [file('셋.png')]);
  await settle();
  assert.equal(listeners(), 1);
  // The upload gives its place back only after its promise has ended.
  const released = t.mock.method(watch.places, 'delete');
  await act(async () => [...f.node.querySelectorAll('button')].find(entry => entry.textContent === '올리기 취소').click());
  await settle();
  assert.equal(readers[2].aborted, true);
  assert.equal(listeners(), 0);
  assert.equal(released.mock.callCount(), 1);
  assert.equal(f.node.querySelectorAll('[role="alert"]').length, 0);
});

test('a controlled owner can accept, refuse and replace the document', async () => {
  const f = await mount({ value: doc(p('가')) });
  await f.select(0, 1);
  await f.type('나');
  assert.deepEqual(f.last, doc(p('가나')));
  assert.equal(f.html, '<p>가</p>');
  assert.equal(f.button('실행 취소').disabled, true);
  await f.input('insertText', '나');
  await f.render({ value: doc(p('새 문서')) });
  assert.equal(f.html, '<p>새 문서</p>');
  assert.equal(f.button('실행 취소').disabled, true);
});

test('an accepted controlled value keeps the caret and the history, even as a copy', async () => {
  function Owner() {
    const [value, setValue] = React.useState(doc(p('가')));
    return h(RichTextEditor, { label: '본문', value, onValueChange: next => setValue(JSON.parse(JSON.stringify(next))) });
  }
  const f = await mount({}, () => h(Owner));
  await f.select(0, 1);
  await f.type('나다');
  assert.equal(f.html, '<p>가나다</p>');
  await f.key('z', { ctrlKey: true });
  assert.equal(f.html, '<p>가</p>');
});

test('text composed by an input method is read from the page', async () => {
  const f = await mount({ defaultValue: doc(p('가')) });
  await f.select(0, 1);
  const compose = async text => {
    await act(async () => {
      f.text.dispatchEvent(new dom.window.CompositionEvent('compositionstart', { bubbles: true }));
      assert.equal(f.text.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertCompositionText', data: text, bubbles: true, cancelable: true })), true);
      const { anchorNode, anchorOffset } = document.getSelection();
      const node = anchorNode.nodeType === 3 ? anchorNode : anchorNode.insertBefore(document.createTextNode(''), anchorNode.childNodes[anchorOffset] ?? null);
      node.insertData(anchorNode.nodeType === 3 ? anchorOffset : 0, text);
      document.getSelection().collapse(node, (anchorNode.nodeType === 3 ? anchorOffset : 0) + text.length);
      f.text.dispatchEvent(new InputEvent('input', { inputType: 'insertCompositionText', data: text, bubbles: true }));
      // The value follows before the syllable is finished.
      assert.ok(richTextToText(f.last).includes(text));
      f.text.dispatchEvent(new dom.window.CompositionEvent('compositionend', { data: text, bubbles: true }));
    });
  };
  await compose('한');
  assert.deepEqual(f.last, doc(p('가한')));
  await f.click('굵게');
  await compose('글');
  assert.equal(html(f.last), '<p>가한<strong>글</strong></p>');
  assert.equal(f.text.textContent, '가한글');
  await f.input('insertParagraph');
  await compose('셋');
  assert.equal(richTextToText(f.last), '가한글\n셋');
});

test('the form gets JSON, checks required content and resets to the first document', async () => {
  const f = await mount({ name: 'body', required: true, defaultValue: doc(p(' ')), helperText: '도움말' }, element => h('form', null, element));
  const form = f.node.querySelector('form');
  assert.equal(new FormData(form).get('body'), '');
  await act(async () => form.checkValidity());
  assert.equal(f.text.getAttribute('aria-invalid'), 'true');
  assert.equal(f.text.getAttribute('aria-required'), 'true');
  const described = f.text.getAttribute('aria-describedby').split(' ').map(id => document.getElementById(id).textContent);
  assert.deepEqual(described, ['도움말', '내용을 입력하세요.', 'Alt+F10을 누르면 서식 도구 모음으로 이동합니다.']);
  await f.select(0, 0);
  await f.type('글');
  assert.equal(form.checkValidity(), true);
  assert.equal(f.text.hasAttribute('aria-invalid'), false);
  assert.deepEqual(JSON.parse(new FormData(form).get('body')), f.last);
  await act(async () => form.reset());
  await settle();
  assert.equal(new FormData(form).get('body'), '');
  assert.equal(f.button('실행 취소').disabled, true);
});

test('read-only and disabled editors do not change', async () => {
  const f = await mount({ name: 'body', readOnly: true, defaultValue: doc(p('글')) }, element => h('form', null, element));
  const form = f.node.querySelector('form');
  assert.equal(f.node.querySelector('[role="toolbar"]'), null);
  assert.equal(f.text.getAttribute('role'), 'group');
  assert.equal(f.text.tabIndex, 0);
  await f.focus();
  assert.equal(await f.input('insertText', '가'), true);
  await f.paste({ 'text/plain': '가' });
  assert.notEqual(new FormData(form).get('body'), null);
  await f.render({ readOnly: false, disabled: true });
  assert.equal(new FormData(form).get('body'), null);
  assert.equal(f.text.getAttribute('aria-disabled'), 'true');
  assert.ok([...f.node.querySelectorAll('[role="toolbar"] [data-ids-rich-text-tool]')].every(button => button.disabled));
  assert.equal(f.changes.length, 0);
  await f.render({ disabled: false, readOnly: false });
  await f.select(0, 1);
  await f.type('!');
  assert.deepEqual(f.last, doc(p('글!')));
});

test('the toolbar is one Tab stop that arrows, Alt+F10 and Escape move through', async () => {
  const f = await mount({ defaultValue: doc(p('글')) });
  await f.select(0, 1);
  await f.key('F10', { altKey: true });
  const stops = () => [...f.node.querySelectorAll('[role="toolbar"] button[tabindex="0"]')];
  assert.equal(stops().length, 1);
  assert.equal(document.activeElement, stops()[0]);
  await f.key('ArrowRight');
  assert.equal(document.activeElement, f.button('굵게'));
  assert.deepEqual(stops(), [f.button('굵게')]);
  await f.key('End');
  assert.equal(document.activeElement, f.button('표 삽입'));
  await f.key('ArrowRight');
  assert.equal(document.activeElement, f.button('문단 종류'));
  await f.key('Escape');
  assert.equal(document.activeElement, f.text);
});

test('it renders on a server, hydrates, translates and forwards its attributes', async () => {
  const ref = React.createRef();
  const element = h(LocaleProvider, { locale: 'en' }, h(React.StrictMode, null, h(RichTextEditor, {
    ref, label: 'Body', id: 'body', className: 'own', 'data-testid': 'text', placeholder: 'Write', defaultValue: doc(p('Hello'), image, table([['a']], true)),
    classNames: { label: 'l', toolbar: 't', input: 'i' },
  })));
  const markup = renderToString(element);
  assert.match(markup, /<p>Hello<\/p><figure/);
  const node = document.createElement('div');
  node.innerHTML = markup;
  document.body.append(node);
  const errors = [];
  let root;
  await act(async () => { root = hydrateRoot(node, element, { onRecoverableError: error => errors.push(error) }); });
  roots.push({ root, node });
  assert.deepEqual(errors, []);
  assert.equal(ref.current, node.querySelector('#body'));
  assert.equal(ref.current.dataset.testid, 'text');
  assert.equal(ref.current.querySelectorAll('p').length, 2);
  assert.ok(node.querySelector('.own .l') && node.querySelector('.t[role="toolbar"]') && ref.current.classList.contains('i'));
  assert.ok(node.querySelector('button[aria-label="Bold"]'));
  assert.equal(document.getElementById(ref.current.getAttribute('aria-labelledby')).textContent, 'Body');
});

/** An owner that keeps every change, and shows another document when `open` is called. */
function owned(first, props = {}, answer = value => value) {
  const owner = {};
  owner.App = function App() {
    const [value, setValue] = React.useState(first);
    owner.open = next => act(async () => setValue(next));
    owner.value = value;
    return h(RichTextEditor, { label: '본문', ...props, value, onValueChange: next => { owner.sent = next; answer(next, setValue); } });
  };
  return owner;
}
const keep = (next, set) => set(next);
const copy = value => JSON.parse(JSON.stringify(value));
const kinds = value => value.blocks.map(block => block.alt ?? richTextToText(doc(block)));
const pressText = (f, name) => act(async () => [...f.node.querySelectorAll('button')].find(entry => entry.textContent === name).click());

test('another document ends the uploads and retries of the one before', async () => {
  const requests = [], states = [];
  const owner = owned(doc(p('문서 A')), {
    onUploadingChange: busy => states.push(busy),
    onImageUpload: (source, { signal }) => new Promise((resolve, reject) => requests.push({ signal, resolve, reject })),
  }, keep);
  const f = await mount({}, () => h(owner.App));
  await f.select(0, 1);
  await f.paste({}, [file('실패.png'), file('늦음.png')]);
  await settle();
  await act(async () => requests[0].reject(new Error('network')));
  await settle();
  assert.equal(f.node.querySelectorAll('[role="alert"]').length, 1);
  await owner.open(doc(p('문서 B')));
  assert.equal(requests[1].signal.aborted, true);
  assert.equal(f.node.querySelectorAll('[role="alert"]').length, 0);
  assert.deepEqual(states, [true, false]);
  await act(async () => requests[1].resolve({ src: '/files/a.png' }));
  await settle();
  assert.equal(f.html, '<p>문서 B</p>');
  assert.deepEqual(owner.value, doc(p('문서 B')));
});

test('a value that echoes changes, even as a copy or late, keeps uploads and undo', async () => {
  for (const [name, answer] of [
    ['same object', keep],
    ['copy', (next, set) => set(copy(next))],
    ['late copy', (next, set) => setTimeout(() => set(copy(next)), 5)],
  ]) {
    const requests = [];
    const owner = owned(doc(p('가')), {
      onImageUpload: (source, { signal }) => new Promise(resolve => requests.push({ signal, resolve })),
    }, answer);
    const f = await mount({}, () => h(owner.App));
    await f.select(0, 1);
    await f.paste({}, [file('현장.png')]);
    await settle();
    // Zero-width letters are left out of values, so the copy still equals what was typed.
    await f.input('insertText', '나\u200b');
    await settle();
    assert.equal(f.html, '<p>가나</p>', name);
    assert.equal(requests[0].signal.aborted, false, name);
    await act(async () => requests[0].resolve({ src: '/files/a.png', alt: '현장' }));
    await settle();
    assert.deepEqual(kinds(owner.value), ['가나', '현장', ''], name);
    await f.click('실행 취소');
    await settle();
    await f.click('실행 취소');
    await settle();
    assert.equal(f.html, '<p>가</p>', name);
    assert.equal(f.button('다시 실행').disabled, false, name);
  }
});

test('an owner that refuses typing does not stop an upload', async () => {
  const requests = [];
  const f = await mount({
    value: doc(p('가')),
    onImageUpload: (source, { signal }) => new Promise(resolve => requests.push({ signal, resolve })),
  });
  await f.select(0, 1);
  await f.paste({}, [file('현장.png')]);
  await settle();
  await f.type('나다');
  await f.render({ value: doc(p('가')) });
  assert.equal(requests[0].signal.aborted, false);
  await act(async () => requests[0].resolve({ src: '/files/a.png' }));
  await settle();
  assert.deepEqual(kinds(f.last), ['가', '현장', '']);
});

test('merged cells keep the cells beside and below them in their columns', () => {
  const read = source => richTextFromHtml(`<table>${source}</table>`).blocks[0];
  assert.deepEqual(read('<tr><td rowspan="2">구역</td><td>1</td></tr><tr><td>2</td></tr><tr><td>끝</td><td>3</td></tr>'),
    table([['구역', '1'], ['', '2'], ['끝', '3']]));
  assert.deepEqual(read('<tr><td>a</td><td rowspan="2" colspan="2">b</td><td>c</td></tr><tr><td>d</td><td>e</td></tr>'),
    table([['a', 'b', '', 'c'], ['d', '', '', 'e']]));
  // A merged cell ends with its row group, and rowspan 0 reaches exactly that far.
  assert.deepEqual(read('<thead><tr><th rowspan="9">h</th><th>i</th></tr></thead><tbody><tr><td rowspan="0">a</td><td>b</td></tr><tr><td>c</td></tr></tbody><tbody><tr><td>d</td><td>e</td></tr></tbody>'),
    table([['h', 'i'], ['a', 'b'], ['', 'c'], ['d', 'e']], true));
  // A row that only continues merged cells is still a row.
  assert.deepEqual(read('<tr><td rowspan="2">a</td><td rowspan="2">b</td></tr><tr></tr><tr><td>c</td><td>d</td></tr>'),
    table([['a', 'b'], ['', ''], ['c', 'd']]));
  // Columns after a very wide cell are not cut at an arbitrary place.
  assert.equal(read('<tr><td colspan="60">a</td><td>b</td></tr>').rows[0][60][0].text, 'b');
});

test('small HTML cannot grow into a huge table, and large tables keep their text', () => {
  const cells = value => value.blocks.reduce((sum, block) => sum + (block.type === 'table' ? block.rows.length * block.rows[0].length : 0), 0);
  const wide = '<table>' + `<tr>${'<td colspan=1000>x'.repeat(20)}</tr>` + '<tr><td>y</tr>'.repeat(1900) + '</table>';
  assert.ok(wide.length < 28 * 1024);
  const read = richTextFromHtml(wide);
  assert.equal(cells(read), 0);
  assert.equal(read.blocks.length, 1901);
  assert.equal(richTextToText(read).split('\n')[0].split('\t').length, 20);
  // Many tables share one limit.
  const many = ('<table><tr><td>a<td rowspan=99 colspan=50>b</tr>' + '<tr><td>c</tr>'.repeat(98) + '</table>').repeat(18);
  assert.ok(many.length < 28 * 1024);
  assert.ok(cells(richTextFromHtml(many)) <= 10_000);
  // A total over every column does not make a long table wider than it is.
  const long = '<table>' + '<tr><td>a</td><td>b</td><td>c</td></tr>'.repeat(500) + '<tr><td colspan="99">합계</td></tr></table>';
  assert.equal(cells(richTextFromHtml(long)), 501 * 3);
  // A stored document reads back whole, whatever its size.
  const stored = doc(table(Array.from({ length: 1500 }, (_, row) => [`${row}`, 'b', 'c', 'd', 'e', 'f', 'g', 'h'])), p(''));
  assert.deepEqual(richTextFromHtml(html(stored)), stored);
});

test('a pasted table over the limit becomes lines of text', async () => {
  const f = await mount();
  await f.focus();
  await f.paste({ 'text/html': `<table>${'<tr><td>a</td><td>b</td></tr>'.repeat(1001)}</table>`, 'text/plain': 'a\tb' });
  assert.equal(f.last.blocks.length, 1001);
  assert.deepEqual(f.last.blocks[0], p('a\tb'));
});

test('images inside pasted HTML follow maxImageBytes, and those of the document stay', async () => {
  const data = (bytes, type = 'data:image/png') => `${type};base64,${Buffer.alloc(bytes, 1).toString('base64')}`;
  const large = { type: 'image', src: data(301), alt: '기존' };
  const f = await mount({ defaultValue: doc(p('글'), large, p('끝')), maxImageBytes: 300 });
  assert.equal(f.text.querySelectorAll('img').length, 1);
  await f.select(0, 1);
  const before = f.changes.length;
  await f.paste({ 'text/html': `<img src="${data(302)}">` });
  await f.paste({ 'text/html': `<img src="${data(302, 'DATA:image/PNG')}">` });
  assert.equal(f.changes.length, before);
  assert.match(f.node.querySelector('[role="alert"]').textContent, /이하의 이미지만.*image-1\.png/);
  for (const size of [298, 299, 300]) await f.paste({ 'text/html': `<img src="${data(size)}">` });
  assert.equal(f.last.blocks.filter(block => block.type === 'image').length, 4);
  // An image of the document can be cut and pasted, although it is over the limit.
  await f.key('a', { ctrlKey: true });
  const stored = html(f.last);
  await f.input('deleteContentBackward');
  await f.paste({ 'text/html': stored });
  assert.ok(f.last.blocks.some(block => block.src === large.src));
});

test('embedded images over the limit do not reach the upload', async () => {
  const files = [];
  const f = await mount({ maxImageBytes: 300, onImageUpload: async source => { files.push(source); return { src: '/files/a.png' }; } });
  await f.focus();
  const data = bytes => `data:image/png;base64,${Buffer.alloc(bytes, 1).toString('base64')}`;
  await f.paste({ 'text/html': `<img src="${data(301)}"><img src="${data(300)}">` });
  await settle();
  assert.deepEqual(files.map(source => [source.name, source.size, source.type]), [['image-2.png', 300, 'image/png']]);
  assert.match(f.node.querySelector('[role="alert"]').textContent, /image-1\.png/);
});

test('the form always submits the current document without giving it to the text area', async () => {
  const picture = { type: 'image', src: `data:image/png;base64,${'A'.repeat(2 * 1024 * 1024)}`, alt: '큰 사진' };
  const f = await mount({ name: 'body', required: true, defaultValue: doc(p('글'), picture, p('')) }, element =>
    h('form', null, h('input', { name: 'before', defaultValue: '1' }), h('fieldset', null, element), h('input', { name: 'after', defaultValue: '2' })));
  const form = f.node.querySelector('form');
  const sent = () => JSON.parse(new FormData(form).get('body'));
  assert.deepEqual(sent(), doc(p('글'), picture, p('')));
  assert.ok(f.node.querySelector('textarea').value.length < 10);
  await f.select(0, 1);
  // Read right after each change, without waiting for a pause.
  for (const letter of '나다') { await f.type(letter); assert.deepEqual(sent(), f.last); }
  await f.key('z', { ctrlKey: true });
  assert.deepEqual(sent(), doc(p('글'), picture, p('')));
  await f.click('다시 실행');
  assert.deepEqual(sent(), f.last);
  assert.deepEqual([...new FormData(form).keys()], ['before', 'body', 'after']);
  assert.equal(form.checkValidity(), true);
  form.querySelector('fieldset').disabled = true;
  assert.equal(new FormData(form).has('body'), false);
  form.querySelector('fieldset').disabled = false;
  await f.key('a', { ctrlKey: true });
  await f.input('deleteContentBackward');
  assert.deepEqual(new FormData(form).getAll('body'), ['']);
  assert.equal(form.checkValidity(), false);
  assert.equal(form.elements.namedItem('body').validity.valueMissing, true);
  await f.key('z', { ctrlKey: true });
  assert.equal(new FormData(form).getAll('body').length, 1);
  assert.equal(form.checkValidity(), true);
});

test('in a dialog Escape first releases Tab or leaves the toolbar, then closes', async t => {
  const { prototype } = dom.window.HTMLDialogElement;
  const { showModal, close } = prototype;
  t.after(() => Object.assign(prototype, { showModal, close }));
  prototype.showModal = function () { this.setAttribute('open', ''); };
  prototype.close = function () { this.removeAttribute('open'); };
  const closed = [];
  const f = await mount({ defaultValue: doc(p('글'), item('항목'), table([['가', '나']]), p('')) }, element =>
    h(Dialog, { open: true, onOpenChange: next => closed.push(next) }, element));
  const cell = [...f.text.querySelectorAll('p, td')].findIndex(entry => entry.textContent === '가');
  await f.select(cell, 1);
  assert.equal(await f.key('Escape'), true);
  assert.equal(closed.length, 0);
  // Shift goes down before Shift+Tab and does not take the release back.
  await f.key('Shift', { shiftKey: true });
  assert.equal(document.activeElement, f.text);
  await f.key('Escape');
  assert.equal(closed.length, 1);
  await f.key('F10', { altKey: true });
  await f.key('Escape');
  assert.equal(document.activeElement, f.text);
  assert.equal(closed.length, 1);
  // Link popup: only the popup closes.
  await f.select(0, 1);
  await f.key('k', { ctrlKey: true });
  assert.equal(document.activeElement.tagName, 'INPUT');
  await f.key('Escape');
  assert.equal(f.node.querySelector('[role="dialog"]:not([hidden]) input'), null);
  assert.equal(closed.length, 1);
  // Nothing to release in a paragraph, so one press closes.
  await f.select(0, 0);
  await f.key('Escape');
  assert.equal(closed.length, 2);
});

test('links of a disabled editor cannot take focus and come back when it is enabled', async () => {
  const value = doc({ type: 'paragraph', content: [{ text: '문서 ' }, { text: '기준', link: 'https://example.com/' }] });
  const element = disabled => h(RichTextEditor, { label: '본문', disabled, defaultValue: value });
  assert.doesNotMatch(renderToString(element(true)), /href/);
  const f = await mount({ defaultValue: value, disabled: true });
  const links = () => f.text.querySelectorAll('a[href]').length;
  assert.equal(links(), 0);
  assert.equal(f.text.textContent, '문서 기준');
  assert.equal(f.text.querySelectorAll('a').length, 1);
  await f.render({ disabled: false });
  assert.equal(links(), 1);
  await f.render({ disabled: true });
  assert.equal(links(), 0);
  await f.render({ disabled: false, readOnly: true });
  assert.equal(links(), 1);
  assert.equal(f.changes.length, 0);
  const controlled = await mount({ value, disabled: true });
  await controlled.render({ value: doc(p('새'), ...value.blocks) });
  assert.equal(controlled.text.querySelectorAll('a[href]').length, 0);
});
