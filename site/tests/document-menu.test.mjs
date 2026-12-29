import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const routes = JSON.parse(await read('../routes.json'));
const parent = group => group.split(' / ')[0];
const groups = [...new Set(routes.map(item => item.group))];
const documents = group => routes.filter(item => item.group === group);

// The menu, previous/next links and search results all follow routes.json as it is written.
test('documents of one menu group are listed together', () => {
  const runs = values => values.filter((value, index) => value !== values[index - 1]);
  for (const names of [routes.map(item => item.group), routes.map(item => parent(item.group))]) {
    assert.deepEqual(runs(names), [...new Set(names)]);
  }
});

test('the menu runs from Getting started to Templates, which lists its overview and documents without subgroups', () => {
  assert.deepEqual([...new Set(routes.map(item => parent(item.group)))], ['Getting started', 'Foundations', 'Components', 'Patterns', 'Templates']);
  assert.deepEqual(documents('Getting started').map(item => item.route), ['overview', 'installation', 'customization', 'playground', 'theme-editor']);
  assert.deepEqual(groups.filter(group => parent(group) === 'Templates'), ['Templates']);
  const [overview, ...templates] = documents('Templates').map(item => item.route);
  assert.equal(overview, 'templates');
  assert.equal(templates.length, 25);
  assert.ok(templates.every(route => /^templates\/[a-z-]+$/.test(route)), templates.join(', '));
});

test('every component belongs to one of the six purposes, in alphabetical order', () => {
  const components = groups.filter(group => parent(group) === 'Components');
  assert.deepEqual(components, ['입력', '동작', '데이터 표시', '피드백', '팝업', '이동과 배치'].map(name => `Components / ${name}`));
  assert.deepEqual(
    routes.filter(item => item.route.startsWith('components/')).map(item => item.route),
    components.flatMap(group => documents(group).map(item => item.route)),
  );
  for (const group of components) {
    const titles = documents(group).map(item => item.title);
    assert.deepEqual(titles, [...titles].sort((a, b) => a.localeCompare(b, 'en')), group);
  }
});

test('experimental components carry their label in the group readers look for them', async () => {
  assert.deepEqual(routes.filter(item => item.previewLabel).map(item => [item.title, item.group, item.previewLabel]), [
    ['RichTextEditor', 'Components / 입력', '실험'],
    ['TransferList', 'Components / 입력', '실험'],
    ['Charts', 'Components / 데이터 표시', '실험'],
    ['GanttChart', 'Components / 데이터 표시', '실험'],
    ['KanbanBoard', 'Components / 데이터 표시', '실험'],
  ]);
  // The reference tells apps that these may still change.
  const reference = await read('../../docs/reference/react-components.md');
  const developing = reference.split('### 개발 중인 컴포넌트')[1].split('\n## ')[0];
  for (const {route} of routes.filter(item => item.previewLabel)) assert.ok(developing.includes(`#/${route})`), route);
});

test('experimental documents say so under the title and in a notice before the first example', async () => {
  for (const {route, description, previewLabel} of routes.filter(item => item.previewLabel)) {
    // The shell shows the description under the title of the document.
    assert.ok(description.startsWith(`${previewLabel} 단계의 `), route);
    const page = await read(`../pages/${route}/page.tsx`);
    const notice = page.search(new RegExp(`<AlertTitle>\\s*${previewLabel} 단계의 `));
    assert.ok(notice !== -1 && notice < page.indexOf('<Section'), `${route}: 첫 예제 앞에 실험 안내 Alert가 없습니다`);
    assert.match(page, /속성 이름과 기본 스타일이 바뀔 수 있/, route);
  }
});

test('component titles are public names and pattern titles are Korean', async () => {
  const names = new Set([...(await read('../../docs/reference/react-components.md')).matchAll(/`([A-Z]\w+)`/g)].map(match => match[1]));
  // A family of more than three components has one collective name.
  const collective = new Set(['Charts']);
  for (const {route, title} of routes) {
    if (route.startsWith('components/') && !collective.has(title)) {
      for (const name of title.split(' · ')) assert.ok(names.has(name), `${route}: ${name} is not a public component`);
    }
    if (route.startsWith('patterns/')) assert.match(title, /^[가-힣 ]+$/, route);
  }
});

test('the patterns overview has a section for each menu group and says when to open each pattern', async () => {
  const source = await read('../pages/patterns/overview/page.tsx');
  const patterns = groups.filter(group => group.startsWith('Patterns / '));
  assert.deepEqual([...source.matchAll(/<PatternGroup group="([^"]+)"/g)].map(match => match[1]), patterns);
  const titles = [...source.matchAll(/<Section id="patterns-overview-\w+" title="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(titles, patterns.map(group => group.split(' / ')[1]));
  assert.deepEqual([...source.matchAll(/^ {2}"(patterns\/[\w/-]+)": "/gm)].map(match => match[1]), patterns.flatMap(group => documents(group).map(item => item.route)));
  assert.deepEqual(documents('Patterns').map(item => item.route), ['patterns/overview']);
});

test('the pattern menu keeps the list and its end-to-end example together', () => {
  const menu = groups.filter(group => group.startsWith('Patterns / ')).map(group => [
    group.split(' / ')[1],
    documents(group).map(item => item.route.replace('patterns/', '')).filter(route => !/^(layout|page)\//.test(route)),
  ]);
  assert.deepEqual(menu, [
    ['화면 구성', ['layout', 'page-header', 'dashboard']],
    ['조회·목록', ['project-list', 'project-workflow', 'bulk-actions', 'data-states']],
    ['상세·편집', ['project-detail', 'master-detail']],
    ['입력·저장', ['form/basic', 'form/project', 'save-form', 'files']],
    ['접근 제어', ['permissions']],
    // The other business flows are documents of their templates.
    ['업무 흐름', ['project-planning']],
  ]);
  const title = route => routes.find(item => item.route === route)?.title;
  assert.equal(title('patterns/form/basic'), '기본 입력과 수정');
  assert.equal(title('patterns/form/project'), '입력 검증과 오류 처리');
});

// The old addresses still open, but a page that links to one sends the reader through a redirect.
test('pages link to template documents rather than the addresses they replaced', async () => {
  const former = /(?:#\/|documentHref\(\s*["'`])(?:patterns\/(?:approvals|jobs|excel-import|notifications|advanced-search|calendar|support|reservations|surveys|quotes|inspections|attendance)(?![\w-])|templates(?:\?section=|["'`]\s*,\s*["'`])template-)/;
  const found = [];
  for (const folder of ['pages', 'components', 'templates']) {
    const directory = new URL(`../${folder}/`, import.meta.url);
    for (const file of await readdir(directory, {recursive: true})) {
      if (!/\.tsx?$/.test(file)) continue;
      const match = (await readFile(new URL(file, directory), 'utf8')).match(former);
      if (match) found.push(`${folder}/${file}: ${match[0]}`);
    }
  }
  assert.deepEqual(found, []);
});
