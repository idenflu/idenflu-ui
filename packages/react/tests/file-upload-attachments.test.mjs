import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
}
// jsdom has no DataTransfer constructor. Back it with a real FileList so input.files and FormData see the files.
const { implForWrapper } = createRequire(import.meta.url)('jsdom/lib/generated/idl/webidl2js-api.js');
class DataTransfer {
  constructor() {
    const holder = document.createElement('input');
    holder.type = 'file';
    this.files = holder.files;
    this.items = { add:file => { implForWrapper(this.files).push(implForWrapper(file)); } };
  }
}
Object.defineProperty(globalThis, 'DataTransfer', { configurable:true, value:DataTransfer });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { FileUpload } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

const sized = (name, bytes) => new dom.window.File(['x'.repeat(bytes)], name, { type:'application/pdf', lastModified:1 });
const saved = [
  { id:'a', name:'계약서.pdf', size:400 },
  { id:'b', name:'도면.pdf', size:300 },
];
function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return {
    node,
    get input() { return node.querySelector('input[type="file"]'); },
    get form() { return node.querySelector('form'); },
    render:element => act(async () => root.render(element)),
    dispose:async () => { await act(async () => root.unmount()); node.remove(); },
  };
}
/** Owns the attachments like an edit screen: a delete removes the row until the app restores it. */
function Owner({ initial = saved, log = [], ...props }) {
  const [attachments, setAttachments] = React.useState(initial);
  Owner.set = setAttachments;
  return h('form', null, h(FileUpload, {
    label:'증빙 자료', name:'evidence', multiple:true, append:true, ...props,
    attachments,
    onAttachmentRemove:item => { log.push(`saved:${item.id}`); setAttachments(list => list.filter(entry => entry.id !== item.id)); },
    onFilesChange:files => log.push(`files:${files.map(file => file.name).join(',')}`),
  }));
}
async function choose(input, files) {
  const transfer = new DataTransfer();
  files.forEach(file => transfer.items.add(file));
  input.files = transfer.files;
  await act(async () => input.dispatchEvent(new Event('change', { bubbles:true })));
}
const rows = node => [...node.querySelectorAll('li')].map(row =>
  `${row.querySelector('strong').textContent} | ${row.querySelector('.idsFileUpload-fileMeta')?.textContent}`);
const button = (node, name, index = 0) => node.querySelectorAll(`button[aria-label="${name}"]`)[index];
const press = element => act(async () => { element.focus(); element.click(); });
const alertText = node => node.querySelector('[role="alert"]')?.textContent ?? '';
const usage = node => node.querySelector('.idsFileUpload-usage')?.textContent ?? '';
const names = input => Array.from(input.files).map(file => file.name);
const submitted = form => new dom.window.FormData(form).getAll('evidence').map(file => file.name).filter(Boolean);

test('saved attachments and new files share one list and are removed through separate callbacks', async () => {
  const f = fixture(), log = [];
  try {
    await f.render(h(Owner, { log }));
    // The same name as a saved attachment is another file.
    await choose(f.input, [sized('계약서.pdf', 100)]);
    assert.deepEqual(rows(f.node), ['계약서.pdf | 저장됨 · 400 B', '도면.pdf | 저장됨 · 300 B', '계약서.pdf | 새 파일 · 100 B']);
    assert.equal(f.node.querySelector('ul').getAttribute('aria-label'), '첨부 목록');
    log.length = 0;
    await press(button(f.node, '계약서.pdf 제거'));
    assert.deepEqual(log, ['files:']);
    assert.deepEqual(rows(f.node), ['계약서.pdf | 저장됨 · 400 B', '도면.pdf | 저장됨 · 300 B']);
    await choose(f.input, [sized('계약서.pdf', 100)]);
    log.length = 0;
    await press(button(f.node, '저장된 계약서.pdf 삭제'));
    assert.deepEqual(log, ['saved:a']);
    assert.deepEqual(rows(f.node), ['도면.pdf | 저장됨 · 300 B', '계약서.pdf | 새 파일 · 100 B']);
    assert.deepEqual(names(f.input), ['계약서.pdf']);
    assert.equal(f.node.innerHTML.includes('data-attachment-id'), false, 'app ids stay out of the DOM');
    // Without a handler or with removable false there is nothing to press.
    await f.render(h(FileUpload, { label:'읽기 전용', attachments:saved }));
    assert.equal(f.node.querySelectorAll('li button').length, 0);
    await f.render(h(FileUpload, { key:'fixed', label:'일부', attachments:[{ ...saved[0], removable:false }, saved[1]], onAttachmentRemove() {} }));
    assert.equal(f.node.querySelectorAll('li button').length, 1);
  } finally { await f.dispose(); }
});

test('changing saved files resets validation even if an id contains separators', async () => {
  const f = fixture();
  try {
    await f.render(h(Owner, { maxFiles:2 }));
    await choose(f.input, [sized('new.pdf', 100)]);
    assert.match(alertText(f.node), /최대 2개/);
    await act(async () => Owner.set([{ id:'a\0' + '400\nb', name:'통합.pdf', size:300 }]));
    assert.equal(alertText(f.node), '');
    assert.equal(f.input.validity.customError, false);
  } finally { await f.dispose(); }
});

test('saved attachments count toward file and total size limits and unknown sizes are left out', async () => {
  for (const append of [true, false]) {
    const f = fixture(), log = [];
    try {
      await f.render(h(Owner, { log, append, maxFiles:3, maxTotalSizeBytes:1000 }));
      assert.equal(usage(f.node), '2/3개 · 700 B/1,000 B');
      await choose(f.input, [sized('a.pdf', 100), sized('b.pdf', 100)]);
      assert.match(alertText(f.node), /최대 3개/);
      assert.equal(f.input.validity.customError, true);
      await choose(f.input, [sized('large.pdf', 301)]);
      assert.match(alertText(f.node), /합계가 허용 범위/);
      await choose(f.input, [sized('new.pdf', 300)]);
      assert.equal(alertText(f.node), '');
      assert.equal(usage(f.node), '3/3개 · 1,000 B/1,000 B');
      // Restoring a deleted attachment can push the picked files over the limit.
      await act(async () => Owner.set([saved[0]]));
      await choose(f.input, [sized('new.pdf', 300), sized('more.pdf', 100)]);
      assert.equal(alertText(f.node), '');
      await act(async () => Owner.set(saved));
      assert.match(alertText(f.node), /최대 3개/);
      assert.equal(f.input.validity.customError, true);
      assert.equal(f.input.getAttribute('aria-invalid'), 'true');
      await act(async () => Owner.set([saved[0]]));
      assert.equal(alertText(f.node), '');
      assert.equal(f.input.validity.customError, false);
      await act(async () => Owner.set([{ id:'u', name:'이전 문서.pdf' }, { id:'v', name:'사진.png', size:100 }]));
      assert.match(usage(f.node), /크기를 알 수 없는 1개 제외/);
      assert.match(rows(f.node)[0], /크기 알 수 없음/);
    } finally { await f.dispose(); }
  }
});

test('saved attachments stay out of input.files and FormData and reset clears only new files', async () => {
  const f = fixture(), log = [];
  try {
    await f.render(h(Owner, { log }));
    assert.deepEqual(names(f.input), []);
    assert.deepEqual(submitted(f.form), []);
    await choose(f.input, [sized('new.pdf', 10)]);
    assert.deepEqual(names(f.input), ['new.pdf']);
    assert.deepEqual(submitted(f.form), ['new.pdf']);
    log.length = 0;
    await act(async () => { f.form.reset(); await Promise.resolve(); });
    assert.deepEqual(rows(f.node), ['계약서.pdf | 저장됨 · 400 B', '도면.pdf | 저장됨 · 300 B']);
    assert.deepEqual(log, [], 'reset asks nothing about saved attachments');
    // Omitting the prop keeps the earlier list markup.
    await f.render(h('form', { key:'plain' }, h(FileUpload, { label:'증빙', name:'evidence', files:[sized('new.pdf', 10)] })));
    assert.equal(f.node.querySelector('ul').getAttribute('aria-label'), '선택한 파일');
    assert.equal(f.node.querySelector('.idsFileUpload-fileMeta'), null);
    assert.equal(f.node.querySelector('li button').getAttribute('aria-describedby'), null);
  } finally { await f.dispose(); }
});

test('focus returns to a restored attachment and saved files satisfy required', async () => {
  const f = fixture(), log = [];
  try {
    await f.render(h(Owner, { log, required:true }));
    assert.equal(f.input.required, false);
    assert.equal(f.form.checkValidity(), true);
    await press(button(f.node, '저장된 도면.pdf 삭제'));
    assert.equal(document.activeElement, f.input);
    // A rejected delete brings the row back while focus is still where removal left it.
    await act(async () => Owner.set(saved));
    assert.equal(document.activeElement, button(f.node, '저장된 도면.pdf 삭제'));
    await press(button(f.node, '저장된 계약서.pdf 삭제'));
    await press(button(f.node, '저장된 도면.pdf 삭제'));
    assert.equal(f.input.required, true);
    assert.equal(f.form.checkValidity(), false);
    // Focus the app moved elsewhere stays there.
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();
    await act(async () => Owner.set(saved));
    assert.equal(document.activeElement, outside);
    outside.remove();
  } finally { await f.dispose(); }
});
