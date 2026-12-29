import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { packageRequire, siteRoot } from '../scripts/runtime.mjs';

const { build } = packageRequire('esbuild');
// 화면과 업무 규칙은 템플릿에 있고, 패턴 폴더에는 문서용 서버만 있습니다.
const files = [...['data', 'rules', 'api', 'view-settings', 'use-plan', 'ConflictDialog', 'output-file', 'output-drawing'].map(name => `templates/projects/${name}`), 'pages/patterns/project-planning/plan-server'];
const bundle = await build({
  stdin: { contents: files.map(name => `export * from './${name}';`).join('\n'), resolveDir: siteRoot, loader: 'ts' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', external: ['react', 'react/jsx-runtime', '@idenflu/idf-ui-react'],
});
// 순수 함수만 부르므로 화면 컴포넌트는 불러오지 않습니다.
const module = { exports: {} };
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(name => (name.startsWith('@idenflu') ? {} : packageRequire(name)), module, module.exports);
const plan = module.exports;

const [manager, member, viewer] = plan.planUsers;
const tasks = plan.samplePlan, task = id => tasks.find(item => item.id === id);
const values = (id, change = {}) => ({ ...plan.planValues(task(id)), ...change });

test('status and progress always agree, whichever view changes one of them', () => {
  assert.deepEqual(plan.settlePatch(task('PLN-04'), { status: 'done' }), { status: 'done', progress: 100 });
  assert.deepEqual(plan.settlePatch(task('PLN-04'), { status: 'todo' }), { status: 'todo', progress: 0 });
  assert.deepEqual(plan.settlePatch(task('PLN-04'), { progress: 100 }), { progress: 100, status: 'done' });
  assert.deepEqual(plan.settlePatch(task('PLN-05'), { progress: 10 }), { progress: 10, status: 'doing' });
  assert.deepEqual(plan.settlePatch(task('PLN-01'), { status: 'review' }), { status: 'review', progress: 90 });
  assert.deepEqual(plan.settlePatch(task('PLN-04'), { start: '2026-12-22' }), { start: '2026-12-22' });
});

test('permissions, predecessors and dates refuse a change with a reason', () => {
  const problem = (id, patch, user) => plan.patchProblem(task(id), patch, tasks, user);
  assert.equal(problem('PLN-03', { status: 'done', progress: 100 }, member), '');
  assert.match(problem('PLN-03', { start: '2026-12-18' }, member), /권한/);
  assert.match(problem('PLN-06', { progress: 40 }, member), /권한/);
  assert.match(problem('PLN-03', { note: '확인' }, viewer), /권한/);
  assert.match(problem('PLN-09', { status: 'done', progress: 100 }, manager), /주문 화면 개발, 알림 발송 연동/);
  assert.match(problem('PLN-04', { end: '2026-12-01' }, manager), /종료일/);
  assert.match(problem('PLN-04', { title: '  ' }, manager), /이름/);
});

test('a chart change sends only the fields of the moved task', () => {
  const before = { id: 'PLN-04', start: '2026-12-21', end: '2026-12-30', progress: 40 };
  assert.deepEqual(plan.schedulePatch(before, { ...before, start: '2026-12-22', end: '2026-12-31' }), { start: '2026-12-22', end: '2026-12-31' });
  assert.deepEqual(plan.schedulePatch(before, { ...before, progress: 60 }), { progress: 60 });
  assert.deepEqual(plan.schedulePatch(before, before), {});
});

test('the board order is kept by neighbours, also for cards a filter hides', () => {
  const ids = list => list.map(({ id }) => id).join();
  const list = ['a', 'b', 'c', 'd'].map(id => ({ id, columnId: 'todo' }));
  assert.deepEqual(plan.placeInColumn(list, 'c'), { before: 'd', after: 'b' });
  assert.equal(ids(plan.placeTask(list, 'd', { before: 'b', after: null })), 'a,d,b,c');
  assert.equal(ids(plan.placeTask(list, 'a', { before: null, after: 'c' })), 'b,c,a,d');
  assert.equal(ids(plan.placeTask(list, 'a', { before: null, after: null })), 'b,c,d,a');
  assert.equal(ids(plan.placeTask(list, 'none', { before: 'a', after: null })), 'a,b,c,d');
});

test('an unsaved change covers its own task and leaves the changes of others', () => {
  const newest = tasks.map(item => (item.id === 'PLN-06' ? { ...item, progress: 50, version: 2 } : item));
  const shown = plan.withPending(newest, [{ base: task('PLN-04'), patch: { end: '2027-01-02' }, via: '간트 차트' }]);
  assert.equal(shown.find(({ id }) => id === 'PLN-04').end, '2027-01-02');
  assert.equal(shown.find(({ id }) => id === 'PLN-06').progress, 50);
  assert.equal(newest.find(({ id }) => id === 'PLN-04').end, '2026-12-30');
});

test('a conflict keeps the side that changed and asks only where both differ', () => {
  const base = task('PLN-04');
  const conflict = { base, mine: values('PLN-04', { title: '알림 문구 확정', note: '내 메모' }), latest: { ...base, owner: 'park', note: '다른 메모', version: 2 }, via: '상세', again: false };
  assert.deepEqual(plan.comparePlan(base, conflict.mine, conflict.latest).map(({ key, changedBy }) => [key, changedBy]), [['title', 'mine'], ['owner', 'latest'], ['note', 'both']]);
  assert.deepEqual(plan.resolveConflict(conflict, {}).missing, ['note']);
  assert.deepEqual(plan.resolveConflict(conflict, { note: 'mine' }), { patch: { title: '알림 문구 확정', note: '내 메모' }, missing: [] });
  assert.deepEqual(plan.resolveConflict(conflict, { note: 'latest' }), { patch: { title: '알림 문구 확정' }, missing: [] });
});

const change = { id: 'PLN-04:2', taskId: 'PLN-04', title: '알림 문구 정리', at: '2026-12-28T01:00:00.000Z', by: '김민수', via: '상세', items: ['note'], from: values('PLN-04'), to: values('PLN-04', { note: '새 메모' }) };

test('stored work is read item by item and what cannot be trusted is counted', () => {
  const read = (list, history = []) => plan.parsePlanStore(JSON.stringify({ tasks: list, history }));
  assert.deepEqual(read(tasks, [change]), { tasks, history: [change], dropped: 0 });
  const [first, second] = tasks;
  for (const [name, broken] of [
    ['duplicate id', { ...second, id: first.id }], ['negative version', { ...second, version: -1 }], ['impossible date', { ...second, start: '2026-02-31' }],
    ['negative progress', { ...second, progress: -1 }], ['inherited status', { ...second, status: 'constructor' }], ['inherited owner', { ...second, owner: 'toString' }],
    ['reversed period', { ...second, start: '2026-12-20', end: '2026-12-10' }], ['done below 100%', { ...second, progress: 40 }], ['not an object', null],
  ]) {
    const result = read([first, broken]);
    assert.deepEqual(result.tasks, [first], name);
    assert.equal(result.dropped, 1, name);
  }
  assert.equal(read([first], [change, { ...change, id: 'x', items: ['constructor'] }]).dropped, 1);
  for (const text of ['', '{', 'null', '[]', '{"tasks":{}}']) assert.equal(plan.parsePlanStore(text), null, text);
});

test('view settings keep every readable part and never carry the work', () => {
  const read = value => plan.parseViewSettings(typeof value === 'string' ? value : JSON.stringify(value));
  assert.deepEqual(plan.parseViewSettings(null), { settings: plan.defaultViewSettings, broken: false });
  for (const text of ['{', 'null', '[]', '"text"']) assert.deepEqual(read(text), { settings: plan.defaultViewSettings, broken: true }, text);
  const { settings, broken } = read({
    view: 'board', scale: 'constructor', nameWidth: 4, collapsed: ['done', 'gone'], hidden: ['title', 'owner'], widths: { title: 240, start: '9', gone: 90 },
    sort: [{ columnId: 'end', direction: 'desc' }, { columnId: 'end', direction: 'up' }, null], filters: { keyword: 3, owner: 'lee', phase: 'toString' },
  });
  assert.equal(broken, false);
  assert.deepEqual(settings, {
    view: 'board', scale: 'fit', nameWidth: null, collapsed: ['done'], hidden: ['owner'], widths: { title: 240 },
    sort: [{ columnId: 'end', direction: 'desc' }], filters: { keyword: '', owner: 'lee', phase: 'all' },
  });
  assert.deepEqual(read({ ...plan.defaultViewSettings, collapsed: 'done', filters: null }).settings, plan.defaultViewSettings);
});

/** 두 서버가 저장소 하나를 함께 쓰면 두 탭과 같습니다. */
async function withStorage(work) {
  const store = new Map(), before = globalThis.window;
  globalThis.window = { localStorage: { getItem: key => store.get(key) ?? null, setItem: (key, value) => { store.set(key, String(value)); }, removeItem: key => { store.delete(key); } } };
  try { await work(store); } finally { globalThis.window = before; }
}

test('two tabs: the later save conflicts and succeeds with the version it compared', () => withStorage(async () => {
  const [one, two] = [plan.createPlanServer().as(manager), plan.createPlanServer().as(manager)];
  const base = (await two.load()).tasks.find(({ id }) => id === 'PLN-04');
  assert.equal((await one.save({ id: 'PLN-04', patch: { note: '먼저' }, version: base.version, via: '상세' })).type, 'saved');
  const late = await two.save({ id: 'PLN-04', patch: { note: '나중' }, version: base.version, via: '상세' });
  assert.equal(late.type, 'conflict');
  assert.equal(late.latest.note, '먼저');
  assert.equal((await two.save({ id: 'PLN-04', patch: { note: '나중' }, version: late.latest.version, via: '상세' })).type, 'saved');
  assert.deepEqual((await one.history()).map(({ from, to }) => [from.note, to.note]), [['먼저', '나중'], ['', '먼저']]);
}));

test('the server repeats the rules, and a failed request changes nothing', () => withStorage(async store => {
  const server = plan.createPlanServer(), save = (user, id, patch) => server.as(user).save({ id, patch, version: 1, via: '보드' });
  assert.equal((await save(member, 'PLN-06', { progress: 90 })).type, 'rejected');
  assert.equal((await save(viewer, 'PLN-03', { note: '확인' })).type, 'rejected');
  assert.equal((await save(manager, 'PLN-09', { status: 'done' })).type, 'rejected');
  assert.equal((await server.as(member).create(values('PLN-05'))).type, 'rejected');
  server.next = 'saveError';
  await assert.rejects(save(manager, 'PLN-04', { note: '실패' }));
  assert.equal(store.has(plan.planDataKey), false);
  assert.equal((await save(manager, 'PLN-04', { note: '성공' })).type, 'saved');
}));

test('a reset continues the versions, so a tab left open still conflicts', () => withStorage(async () => {
  const server = plan.createPlanServer(), api = server.as(manager);
  await api.save({ id: 'PLN-04', patch: { note: '수정' }, version: 1, via: '상세' });
  server.reset();
  assert.equal((await api.save({ id: 'PLN-04', patch: { note: '늦은 저장' }, version: 1, via: '상세' })).type, 'conflict');
}));

test('damaged work stays as it is until the user chooses how to go on', () => withStorage(async store => {
  const raw = JSON.stringify({ tasks: [tasks[0], { ...tasks[1], progress: -1 }], history: [] });
  store.set(plan.planDataKey, raw);
  const api = plan.createPlanServer().as(manager), loaded = await api.load();
  assert.deepEqual(loaded.damaged, { dropped: 1 });
  assert.equal((await api.save({ id: 'PLN-01', patch: { note: '저장' }, version: 1, via: '상세' })).type, 'rejected');
  assert.equal((await api.create(values('PLN-05'))).type, 'rejected');
  assert.equal(store.get(plan.planDataKey), raw);
  await api.repair('keep');
  assert.deepEqual((await api.load()).damaged, null);
  assert.deepEqual(JSON.parse(store.get(plan.planDataKey)).tasks, [tasks[0]]);
  store.set(plan.planDataKey, '{');
  assert.deepEqual((await api.load()).damaged, { dropped: null });
  await api.repair('reset');
  assert.equal((await api.load()).tasks.length, tasks.length);
}));

test('the downloadable project keeps the same rules in memory and adds a rival only once', async () => {
  const project = plan.createProjectsApi(false), api = project.as(manager);
  project.contestNext();
  const first = await api.save({ id: 'PLN-04', patch: { note: '내 메모' }, version: 1, via: '상세' });
  assert.equal(first.type, 'conflict');
  assert.equal(first.latest.version, 2);
  assert.equal((await api.save({ id: 'PLN-04', patch: { note: '내 메모' }, version: 2, via: '상세' })).type, 'saved');
  assert.equal((await project.as(viewer).save({ id: 'PLN-04', patch: { note: '열람자' }, version: 3, via: '상세' })).type, 'rejected');
  const refused = await api.save({ id: 'PLN-09', patch: { status: 'done' }, version: 1, via: '보드' });
  assert.match(refused.reason, /주문 화면 개발, 알림 발송 연동/);
  assert.equal((await api.load()).tasks.find(({ id }) => id === 'PLN-09').status, 'todo');
  assert.deepEqual((await api.history()).map(({ by }) => by), ['김민수', '박지훈']);
  // Each start is a new project. Nothing of the last one is left, and the shared samples stay as they were.
  assert.deepEqual((await plan.createProjectsApi(false).as(manager).load()).tasks, tasks);
  assert.deepEqual((await plan.createProjectsApi(true).as(manager).load()).tasks, []);
});

const theme = {
  family: 'Pretendard, sans-serif', measure: plan.estimateText, heading: { title: '일정 <1차> & "확정"', notes: ['작업 2건'] },
  colors: { canvas: '#fff', surface: '#eee', text: '#111', secondary: '#555', border: '#ddd', strong: '#888', primary: '#06c', selected: '#def', success: '#080', successSoft: '#dfd', danger: '#c00', dangerSoft: '#fdd' },
};
const texts = pages => pages.flatMap(({ marks }) => marks.filter(({ type }) => type === 'text').map(({ text }) => text));

test('an image holds every task and the paper repeats the head without losing one', () => {
  const many = Array.from({ length: 40 }, (_, index) => ({ id: `t${index}`, name: `${index + 1}번 작업`, start: '2026-12-07', end: '2027-01-15', progress: 30, dependsOn: index ? [`t${index - 1}`] : [] }));
  const image = plan.ganttPages({ tasks: many, scale: 'week', today: '2026-12-28' }, theme);
  const print = plan.ganttPages({ tasks: many, scale: 'week', today: '2026-12-28' }, { ...theme, paper: plan.outputPrintSize });
  assert.equal(image.length, 1);
  assert.ok(print.length > 1);
  for (const pages of [image, print]) for (const { name } of many) assert.equal(texts(pages).filter(text => text === name).length, 1, name);
  for (const page of print) {
    assert.ok(Math.abs(page.width - plan.outputPrintSize.width) < 1 && page.height <= plan.outputPrintSize.height);
    assert.ok(texts([page]).includes('작업'));
  }
  for (const page of [...image, ...print]) for (const mark of page.marks) if (mark.type === 'rect') assert.ok(mark.x >= 0 && mark.x + mark.width <= page.width + 0.01);
});

test('a chart image names the status, the milestone and a missing schedule', () => {
  const [page] = plan.ganttPages({ scale: 'fit', tasks: [
    { id: 'a', name: '설계', start: '2026-12-07', end: '2026-12-11', status: 'delayed', assignee: '이서연', description: '검토 중' },
    { id: 'b', name: '출시', end: '2026-12-20', milestone: true }, { id: 'c', name: '안내' },
  ] }, theme);
  const shown = texts([page]);
  for (const text of ['이서연 · 검토 중 · 지연', '2026-12-20 마일스톤', '일정 미정']) assert.ok(shown.includes(text), text);
  assert.equal(plan.ganttPages({ scale: 'day', tasks: [] }, theme).length, 1);
});

test('a board image holds every card with its assignee and the text of renderCard', () => {
  const pages = plan.boardPages({
    columns: [{ id: 'a', title: '대기' }, { id: 'b', title: '진행', limit: 2 }], assignees: [{ id: 'kim', name: '김민수' }],
    cards: [{ id: '1', columnId: 'a', title: '윤활 상태', assigneeId: 'kim' }, { id: '2', columnId: 'b', title: '벨트 장력' }], describe: ({ id }) => [`점검 ${id}`],
  }, theme);
  for (const text of ['대기', '진행', '윤활 상태', '벨트 장력', '김민수', '점검 1', '점검 2']) assert.ok(texts(pages).includes(text), text);
});

test('SVG text cannot become markup and refers to nothing outside the file', () => {
  const svg = plan.svgText(plan.ganttPages({ scale: 'day', tasks: [{ id: 'a', name: '<script>alert(1)</script>\u0000&"', start: '2026-12-07', end: '2026-12-08' }] }, theme)[0], theme.heading.title);
  assert.doesNotMatch(svg, /<script|<style|<image|href=|url\(|\u0000/);
  assert.match(svg, /&lt;script&gt;alert\(1\)&lt;\/script&gt;&amp;&quot;/);
  assert.match(svg, /<title>일정 &lt;1차&gt; &amp; &quot;확정&quot;<\/title>/);
});

test('CSV quotes separators and stops formulas without touching numbers', () => {
  const text = plan.csvText([['작업', '값'], ['=1+1', -5], [' @SUM(A1)', null], ['＝HYPERLINK("a")', 0], ['a,"b"\n줄', '정상']]);
  assert.equal(text, '\ufeff작업,값\r\n\'=1+1,-5\r\n\' @SUM(A1),\r\n"\'＝HYPERLINK(""a"")",0\r\n"a,""b""\n줄",정상\r\n');
});

test('long names wrap whole, file names stay usable and an unreadable PNG is refused', () => {
  const font = { size: 10, weight: 400, family: 'x' }, name = '아주긴이름'.repeat(20);
  const lines = plan.wrapText(name, 95, font, plan.estimateText);
  assert.equal(lines.join(''), name);
  assert.ok(lines.every(line => plan.estimateText(line, font) <= 95));
  assert.equal(plan.fileName('../주문: 일정?/12월', 'png'), '주문-일정-12월.png');
  assert.equal(plan.fileName('  ', 'csv'), 'export.csv');
  assert.equal(plan.pngDensity({ width: 1000, height: 1000 }), 2);
  assert.throws(() => plan.pngDensity({ width: 9000, height: 400 }), /너무 큽니다/);
});
