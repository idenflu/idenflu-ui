import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';

// Excel files, file names, the layout of pages and the button. tests/gantt-chart-export.spec.js draws PDF and PNG in a browser.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'DOMParser']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { GanttChart, LocaleProvider } = await import('../dist/index.js');
const { act, createElement: h } = React;

/** Modules that no app imports, straight from the source. */
const src = resolve(dirname(fileURLToPath(import.meta.url)), '../src');
const bundle = await build({
  stdin: {
    contents: `export { pdfLayout, pngLayout } from './components/gantt-chart/gantt-image';
      export { createPdf } from './components/gantt-chart/gantt-pdf';
      export { safeFileName } from './shared/file-name';
      export { exportTools } from './components/gantt-chart/gantt-export-tools';
      export { streamPng } from './shared/png-file';`,
    resolveDir: src, loader: 'ts',
  },
  bundle: true, write: false, format: 'esm', platform: 'neutral', external: ['react', 'react-dom'],
});
const { createPdf, exportTools, pdfLayout, pngLayout, safeFileName, streamPng } =
  await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString('base64')}`);

let saved, failing;
beforeEach(() => { saved = []; failing = false; });
URL.createObjectURL = blob => {
  if (failing) throw new Error('blocked');
  saved.push({ blob });
  return 'blob:gantt';
};
URL.revokeObjectURL = () => {};
dom.window.HTMLAnchorElement.prototype.click = function click() { saved.at(-1).name = this.download; };

async function mount(element) {
  const container = document.body.appendChild(document.createElement('div')), root = createRoot(container);
  const render = async next => { await act(async () => root.render(next)); };
  await render(element);
  const find = selector => container.querySelector(selector);
  const press = async node => { await act(async () => node.click()); };
  const until = async done => { for (let tries = 0; tries < 200 && !done(); tries += 1) await act(() => new Promise(resolve => setTimeout(resolve, 10))); assert.ok(done(), 'finished in time'); };
  return {
    container, render, find, press, until,
    button: () => find('.idsGanttChart-exportButton'),
    items: () => [...container.querySelectorAll('[role="menuitem"]')],
    async save(format) {
      await press(this.button());
      await press(this.items().find(item => item.textContent === format));
      await until(() => !this.button().hasAttribute('aria-busy'));
    },
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}

/** Parts of a ZIP without compression. */
async function unzip(blob) {
  const bytes = Buffer.from(await blob.arrayBuffer()), files = {};
  for (let at = 0; bytes.readUInt32LE(at) === 0x04034b50;) {
    const size = bytes.readUInt32LE(at + 18), name = bytes.readUInt16LE(at + 26), start = at + 30 + name;
    files[bytes.toString('utf8', at + 30, start)] = bytes.toString('utf8', start, start + size);
    at = start + size;
  }
  return files;
}
async function sheet(blob) {
  const files = await unzip(blob), parse = xml => {
    const parsed = new DOMParser().parseFromString(xml, 'application/xml');
    assert.equal(parsed.getElementsByTagName('parsererror').length, 0);
    return parsed;
  };
  Object.values(files).forEach(parse);
  const xml = files['xl/worksheets/sheet1.xml'], formats = [...parse(files['xl/styles.xml']).getElementsByTagName('cellXfs')[0].children];
  const rows = [...parse(xml).getElementsByTagName('row')].map(row => ({
    level: Number(row.getAttribute('outlineLevel') ?? 0),
    cells: Object.fromEntries([...row.children].map(cell => {
      const number = cell.getElementsByTagName('v')[0];
      return [cell.getAttribute('r').replace(/\d+/, ''), number ? Number(number.textContent) : cell.textContent];
    })),
    format: column => formats[Number([...row.children].find(cell => cell.getAttribute('r').startsWith(column)).getAttribute('s'))],
  }));
  const letter = name => Object.entries(rows[0].cells).find(([, value]) => value === name)?.[0];
  return { files, xml, rows, value: (row, name) => rows[row].cells[letter(name)], format: (row, name) => rows[row].format(letter(name)), headers: Object.values(rows[0].cells) };
}
const serial = date => Date.parse(`${date}T00:00:00Z`) / 86_400_000 + 25569;

const tasks = [
  { id: 'secret-parent', name: '준비' },
  { id: 'secret-a', parentId: 'secret-parent', name: '=조사 & <확인>', start: '2027-01-04', end: '2027-01-08', progress: 100, status: 'done', assignee: '김서윤', description: '현장' },
  { id: 'secret-b', parentId: 'secret-parent', name: '설계', start: '2027-01-08', end: '2027-01-15', progress: 40, dependencies: [{ taskId: 'secret-a', type: 'SS' }], baselineStart: '2027-01-06', baselineEnd: '2027-01-12' },
  { id: 'secret-c', name: '공개', start: '2027-02-01', milestone: true, dependsOn: ['secret-b', 'secret-parent', 'unknown'] },
  { id: 'secret-d', name: '날짜 오류', start: '2027/03/01', end: '2027-03-02' },
  { id: 'secret-e', name: '미정' },
];
const chart = props => h(GanttChart, { label: '구축 일정', tasks, today: '2027-01-06', exportable: true, ...props });

test('Excel keeps dates, progress, outline and link types of every task', async () => {
  // The parent is closed, few rows are drawn and the period leaves most tasks out.
  const f = await mount(chart({ showBaseline: true, defaultCollapsed: ['secret-parent'], virtualized: true, rangeStart: '2027-01-04', rangeEnd: '2027-01-10', exportFileName: ' 일정:1분기.pdf ' }));
  await f.save('Excel');
  assert.equal(saved[0].name, '일정_1분기.xlsx');
  const book = await sheet(saved[0].blob);
  assert.match(book.files['xl/workbook.xml'], /sheet name="구축 일정"/);
  assert.deepEqual(book.rows.slice(1).map(row => row.cells.A), ['1', '1.1', '1.2', '2', '3', '4']);
  assert.deepEqual(book.rows.slice(1).map(row => row.level), [0, 1, 1, 0, 0, 0]);
  assert.match(book.xml, /summaryBelow="0"/);
  assert.equal(book.value(2, '작업'), '=조사 & <확인>');
  assert.ok(!book.xml.includes('<f>') && !book.xml.includes('secret-'), 'no formula and no internal ID');
  // Parents take the dates of their children.
  assert.equal(book.value(1, '시작일'), serial('2027-01-04'));
  assert.equal(book.value(1, '종료일'), serial('2027-01-15'));
  assert.equal(book.value(3, '진행률'), 0.4);
  assert.equal(book.format(3, '진행률').getAttribute('numFmtId'), '9');
  assert.equal(book.format(3, '시작일').getAttribute('numFmtId'), '164');
  assert.equal(book.value(2, '영업일'), 5);
  assert.equal(book.value(2, '상태'), '완료');
  assert.equal(book.value(3, '선행 작업'), '1.1 =조사 & <확인> [시작 후 시작(SS)]');
  assert.equal(book.value(4, '선행 작업'), '1.2 설계 [종료 후 시작(FS)]\n1 준비 [종료 후 시작(FS)]');
  assert.deepEqual([book.value(1, '구분'), book.value(3, '구분'), book.value(4, '구분')], ['상위 작업', '작업', '마일스톤']);
  assert.equal(book.value(3, '기준 시작일'), serial('2027-01-06'));
  assert.equal(book.value(3, '기준 종료일'), serial('2027-01-12'));
  // A date that cannot be read stays as it was given, next to the reason.
  assert.equal(book.value(5, '시작일'), '2027/03/01');
  assert.equal(book.value(5, '종료일'), serial('2027-03-02'));
  assert.equal(book.value(5, '확인할 내용'), '날짜 형식을 확인하세요.');
  assert.equal(book.value(6, '시작일'), undefined);
  await f.dispose();
});

test('Excel has the baseline only when the chart shows it', async () => {
  const f = await mount(chart());
  await f.save('Excel');
  const book = await sheet(saved[0].blob);
  assert.ok(book.headers.includes('종료일'));
  assert.ok(!book.headers.some(header => header.startsWith('기준')));
  await f.dispose();
});

test('Excel leaves out columns without content, names of sheets that Excel refuses and too long texts', async () => {
  const f = await mount(h(LocaleProvider, { locale: 'en' }, chart({ label: "'[a]/*?:", tasks: [{ id: 'x', name: '가'.repeat(40_000), start: '1890-01-01', end: '1900-03-01' }] })));
  await f.save('Excel');
  const book = await sheet(saved[0].blob);
  assert.match(book.files['xl/workbook.xml'], /sheet name="a"/);
  assert.equal(book.value(1, 'Task').length, 32_767);
  assert.equal(book.value(1, 'Start date'), '1890-01-01');
  assert.equal(book.value(1, 'End date'), 61);
  assert.ok(!book.headers.some(header => /Baseline|Critical|check/.test(header)));
  await f.dispose();
});

test('the button is the last tool, lists the given formats and says what happened', async () => {
  const f = await mount(chart({ exportFormats: ['png', 'xlsx', 'png', 'doc'] }));
  assert.ok(f.find('.idsGanttChart-tools').lastElementChild.contains(f.button()));
  assert.equal(f.button().getAttribute('aria-label'), '구축 일정 내보내기');
  await f.press(f.button());
  assert.deepEqual(f.items().map(item => item.textContent), ['PNG', 'Excel']);
  failing = true;
  await f.press(f.items()[1]);
  await f.until(() => f.find('[role="alert"]'));
  assert.equal(f.find('[role="alert"]').textContent, 'Excel 파일을 만들지 못했습니다. 다시 시도하세요.');
  assert.equal(f.button().disabled, false);
  failing = false;
  await f.save('Excel');
  assert.equal(f.find('[role="alert"]'), null);
  assert.match(f.button().closest('.idsGanttChart-tools').querySelector('[role="status"]').textContent, /내보냈습니다/);
  for (const props of [{ exportable: false }, { exportFormats: [] }, { showToolbar: false }, { tasks: [] }]) {
    await f.render(chart(props));
    assert.equal(f.button(), null, JSON.stringify(props));
  }
  await f.dispose();
});

test('file names work on every system', () => {
  const name = (value, extension = 'pdf') => safeFileName(value, extension, ['xlsx', 'pdf', 'png'], 'gantt-chart');
  assert.equal(name('일정.XLSX'), '일정.pdf');
  assert.equal(name('v1.2 일정'), 'v1.2 일정.pdf');
  assert.equal(name('../a\\b:c*?"<>|\n'), '_a_b_c______.pdf');
  assert.equal(name('  ...  '), 'gantt-chart.pdf');
  assert.equal(name('con'), '_con.pdf');
  assert.equal(name('일정\u202Efdp.exe', 'png'), '일정fdp.exe.png');
  assert.equal(name('일정'.normalize('NFD')), '일정.pdf');
  assert.ok(Buffer.byteLength(name('가😀'.repeat(200))) <= 255);
  assert.ok(!name('가😀'.repeat(200)).includes('\uFFFD'));
});

const layoutOf = (days, rowCount, scale = 'day', height = 60, planOf = () => ({})) => [
  { tools: exportTools, range: { start: 20822, end: 20822 + days - 1 }, scale, rows: Array.from({ length: rowCount }, (_, at) => at), plans: Array.from({ length: rowCount }, (_, at) => ({ start: 20822, end: 20822 + days - 1, ...planOf(at) })) },
  { tops: Array.from({ length: rowCount + 1 }, (_, at) => at * height), nameWidth: 260, titleHeight: 56, headHeight: 76 },
];
test('pages cover every row and day once, with whole weeks and a limit', () => {
  for (const [days, rowCount, scale] of [[28, 5, 'day'], [180, 40, 'day'], [365, 700, 'day'], [1096, 3, 'day'], [1096, 200, 'fit'], [400, 30, 'week']]) {
    const [source, painter] = layoutOf(days, rowCount, scale), pages = pdfLayout(source, painter);
    const covered = pages.reduce((sum, { first, last, range }) => sum + (last - first) * (range.end - range.start + 1), 0);
    assert.equal(covered, days * rowCount, `${days} days, ${rowCount} rows, ${scale}`);
    assert.ok(pages.length <= 120);
    for (const { first, last, range, dayWidth, width, margin } of pages) {
      assert.ok((last - first) * 60 <= 595.28 / 0.6 - 72 - 132);
      assert.ok((range.end - range.start + 1) * dayWidth <= width - 2 * margin - 260 + 0.01);
      assert.equal((range.start - 20822) % 7, 0);
    }
  }
  assert.equal(pdfLayout(...layoutOf(1096, 5, 'fit')).length, 1);
  // Two weeks in the middle of a year, and a task without dates, whose note stands at the beginning.
  const middle = pdfLayout(...layoutOf(364, 2, 'day', 60, at => (at ? { start: null, end: null } : { start: 20822 + 175, end: 20822 + 188 })));
  assert.ok(middle.length <= 3 && middle[0].range.start === 20822 && middle.at(-1).range.end >= 20822 + 188, `${middle.length} pages`);
  assert.throws(() => pdfLayout(...layoutOf(28, 8000)), RangeError);
});

test('an image stays within its limits and gets narrower days before it gives up', () => {
  const small = pngLayout(...layoutOf(28, 5), true);
  assert.equal(small.density, 2);
  const wide = pngLayout(...layoutOf(1096, 20), true);
  assert.ok(wide.width <= 32_767 && wide.dayWidth < 36);
  const tall = pngLayout(...layoutOf(1096, 400), true);
  assert.ok(tall.density >= 1 && tall.width * tall.height * tall.density ** 2 <= 64_000_001);
  assert.notEqual(tall.unit, 'day');
  assert.throws(() => pngLayout(...layoutOf(28, 1000), true), RangeError);
  assert.throws(() => pngLayout(...layoutOf(28, 200), false), RangeError, 'without streams a canvas sets the limit');
});

test('a large PNG is written in pieces that fit together', async () => {
  const width = 5000, height = 2100, color = (x, y) => [x % 251, y % 241, (x + y) % 256];
  let area;
  const context = {
    getImageData: (_x, _y, columns, rows) => {
      const data = new Uint8ClampedArray(columns * rows * 4);
      for (let y = 0; y < rows; y += 1) for (let x = 0; x < columns; x += 1) data.set([...color(area.left + x, area.top + y), 255], (y * columns + x) * 4);
      return { data };
    },
  };
  const canvas = { getContext: () => context };
  const blob = await streamPng({ createElement: () => canvas }, width, height, (_, left, top) => { area = { left, top }; }, exportTools.crc32);
  const bytes = Buffer.from(await blob.arrayBuffer()), parts = [];
  assert.equal(bytes.toString('latin1', 1, 4), 'PNG');
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [width, height]);
  for (let at = 8; at < bytes.length;) {
    const size = bytes.readUInt32BE(at), type = bytes.toString('latin1', at + 4, at + 8);
    if (type === 'IDAT') parts.push(bytes.subarray(at + 8, at + 8 + size));
    at += size + 12;
  }
  const data = inflateSync(Buffer.concat(parts)), line = width * 3;
  assert.equal(data.length, (line + 1) * height);
  const above = new Uint8Array(line);
  for (let y = 0; y < height; y += 1) {
    const start = y * (line + 1);
    assert.equal(data[start], 2);
    for (let at = 0; at < line; at += 1) above[at] += data[start + 1 + at];
    if (y % 100 === 0 || y === height - 1) for (const x of [0, 4095, 4096, 4999]) assert.deepEqual([...above.subarray(x * 3, x * 3 + 3)], color(x, y), `${x}, ${y}`);
  }
});

test('a PDF has exact offsets and searchable text', async () => {
  const pdf = createPdf({ title: '구축 (일정)', lang: 'ko', width: 840, height: 594, unit: 0.6 });
  const all = Array.from({ length: 600 }, (_, at) => String.fromCharCode(0xAC00 + at)).join('');
  const image = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])]);
  pdf.addPage(image, 10, 10, [{ text: all, x: 10, y: 20, width: 300, size: 14 }]);
  pdf.addPage(image, 10, 10, [{ text: 'A😀', x: 10, y: 20, width: 30, size: 14 }, { text: '', x: 0, y: 0, width: 0, size: 14 }]);
  const text = Buffer.from(await pdf.finish(new Date('2027-01-02T03:04:05Z')).arrayBuffer()).toString('latin1');
  const start = Number(/startxref\n(\d+)/.exec(text)[1]);
  assert.equal(text.slice(start, start + 4), 'xref');
  const entries = [...text.slice(start).matchAll(/^(\d{10}) 00000 n $/gm)];
  entries.forEach(([, offset], at) => assert.ok(text.startsWith(`${at + 1} 0 obj`, Number(offset)), `object ${at + 1}`));
  assert.equal(entries.length, Number(/\/Size (\d+)/.exec(text)[1]) - 1);
  for (const [, length, content] of text.matchAll(/\/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/g)) assert.equal(content.length, Number(length));
  assert.ok(text.includes(`<${Array.from(all, character => character.charCodeAt(0).toString(16).toUpperCase()).join('')}> Tj`));
  assert.match(text, /<0041D83DDE00> Tj/);
  // 600 syllables of 14px are drawn on 300px.
  assert.match(text, /3 Tr \/Text 8\.4 Tf 3\.571 Tz 1 0 0 1 6 582 Tm/);
  assert.match(text, /\/Count 2/);
  assert.match(text, /\/Title <FEFFAD6CCD95/);
  assert.match(text, /\/Lang \(ko\)/);
});
