import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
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
    ['업무 흐름', ['approvals', 'jobs', 'excel-import', 'notifications', 'advanced-search', 'calendar']],
  ]);
  const title = route => routes.find(item => item.route === route)?.title;
  assert.equal(title('patterns/form/basic'), '기본 입력과 수정');
  assert.equal(title('patterns/form/project'), '입력 검증과 오류 처리');
});
