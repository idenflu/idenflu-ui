import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {requirePackage} from '../scripts/runtime.mjs';
import {generateSearchIndex} from '../scripts/search-index.mjs';
const ts=requirePackage('typescript');

// #109: the document search also finds sections by props, table items, example headings and labels.
const source = await readFile(new URL('../document-search.ts', import.meta.url), 'utf8');
const {outputText} = ts.transpileModule(source, {compilerOptions:{target:ts.ScriptTarget.ES2020, module:ts.ModuleKind.ESNext}});
const {searchSections, searchDocuments} = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);
const routes = JSON.parse(await readFile(new URL('../routes.json', import.meta.url), 'utf8'));
const menu = routes.filter(item => !/^patterns\/(layout|page)\//.test(item.route));
// Read from the page sources, the same way the site build writes dist/search-index.json.
const index = await generateSearchIndex();
const found = query => searchSections(index, query);
const address = result => `${result.item.route}?section=${result.item.section}`;

test('selectedOptions opens the Select props table first', () => {
  const [first] = found('selectedOptions');
  assert.equal(address(first), 'components/select?section=select-props');
  assert.deepEqual([first.field, first.match], ['name', 'selectedOptions']);
  assert.deepEqual(searchDocuments(menu, 'selectedOptions'), [], 'only the section finds it');
});

test('variant lists the API section of each component that supports it, one per document', () => {
  const results = found('variant').filter(result => result.field === 'name' && result.match === 'variant');
  const documents = results.map(result => result.item.route);
  for (const route of ['components/select', 'components/buttons', 'components/text-fields', 'components/badge']) {
    assert.ok(documents.includes(route), route);
  }
  assert.equal(new Set(documents).size, documents.length, 'each document is listed once for the prop');
  assert.ok(results.every(result => menu.some(item => item.route === result.item.route)));
});

test('Fill finds the Icons Outline and Fill comparison before props that contain the word', () => {
  const results = found('Fill');
  assert.equal(address(results[0]), 'foundations/icons?section=icon-fill-variants');
  assert.equal(results[0].field, 'title');
  assert.ok(results.some(result => result.match === 'fillHeight'), 'partial prop names are still listed');
});

test('북마크 reaches examples that label a bookmark, not icon lists that mention it in data', () => {
  const sections = found('북마크').map(address);
  assert.deepEqual(sections, [
    'foundations/icons?section=icon-fill-variants',
    'components/icon-button?section=icon-button-states',
  ]);
  for (const entry of index.filter(item => item.route === 'foundations/icons')) {
    if (entry.section !== 'icon-fill-variants') assert.ok(!entry.keywords.includes('북마크'), entry.section);
  }
});

test('an exact name or title leads, and a word only inside an example keyword comes last', () => {
  const sections = [
    {route:'a', section:'keyword', title:'목록', names:[], keywords:['정렬 기준 선택 예시']},
    {route:'b', section:'partial-name', title:'속성', names:['sortOrder'], keywords:[]},
    {route:'c', section:'title-word', title:'목록 정렬', names:[], keywords:[]},
    {route:'d', section:'name', title:'API', names:['정렬'], keywords:[]},
  ];
  assert.deepEqual(searchSections(sections, '정렬').map(result => result.item.section), ['name', 'title-word', 'keyword']);
  assert.deepEqual(searchSections(sections, 'sort').map(result => result.item.section), ['partial-name']);
  // Ties keep the navigation order of the index.
  const tied = [{...sections[3], route:'z'}, {...sections[3], route:'y'}];
  assert.deepEqual(searchSections(tied, '정렬').map(result => result.item.route), ['z', 'y']);
});

test('short queries, unknown words and partial CSS variables list no sections', () => {
  for (const query of ['폼', '', ' ', '없는문서xyz', '--primary-pressed', '--missing-token-x']) {
    assert.deepEqual(found(query), [], query);
  }
});

test('keywords are visible names: no table headers, partial labels or long prose', () => {
  assert.ok(index.length > 200, 'sections with explicit ids are indexed');
  const ids = new Set();
  for (const entry of index) {
    const key = `${entry.route}?${entry.section}`;
    assert.ok(!ids.has(key), `${key} is listed once`);
    ids.add(key);
    assert.ok(menu.some(item => item.route === entry.route), `${key} is a menu document`);
    assert.match(entry.section, /^[\w-]+$/, key);
    assert.ok(entry.title && !entry.title.includes('\u0000'), key);
    // Table item names keep their full text, such as a long CSS selector; keywords stay short.
    for (const word of entry.keywords) assert.ok(word.length <= 48, `${key}: ${word}`);
    for (const word of [...entry.names, ...entry.keywords]) {
      assert.ok(word && !word.includes('\u0000'), `${key}: ${word}`);
      assert.ok(!['항목', '타입', '기본값', '설명'].includes(word), `${key}: table header ${word}`);
      assert.ok(!/(^[·/]|[·/]$)/.test(word.trim()), `${key}: partial label ${word}`);
    }
  }
  const select = index.find(entry => entry.section === 'select-props');
  assert.ok(select.names.includes('searchMode') && select.names.includes('onRetry'));
});

test('a section removed from the source leaves no search entry', async () => {
  const root = await mkdtemp(join(tmpdir(), 'search-index-'));
  try {
    await mkdir(join(root, 'components'), {recursive:true});
    await mkdir(join(root, 'pages/sample'), {recursive:true});
    await writeFile(join(root, 'routes.json'), JSON.stringify([{route:'overview'}, {route:'components/sample'}]));
    await writeFile(join(root, 'components/Section.tsx'), 'export const Section = (props: any) => <section {...props} />;\n');
    await writeFile(join(root, 'pages/index.ts'), 'import { SamplePage } from "./sample/page";\nexport const documentPages = { "components/sample": { Page: SamplePage } };\n');
    const page = sections => `import { Section } from "../../components/Section";
import { ReferenceTable } from "./table";
function Props({ prefix }: { prefix: string }) {
  return <Section id={\`\${prefix}-props\`} title="속성"><ReferenceTable rows={[['tone / size', '-', '설명']]} /></Section>;
}
export function SamplePage() {
  return <>${sections}</>;
}`;
    await writeFile(join(root, 'pages/sample/table.tsx'), 'export const ReferenceTable = (_: any) => <table><thead><tr><th>항목</th></tr></thead></table>;\n');
    await writeFile(join(root, 'pages/sample/page.tsx'), page('<Section id="sample-demo" title="예제"><h3>북마크 토글</h3><button aria-label="북마크" /></Section><Props prefix="sample" />'));
    assert.deepEqual(await generateSearchIndex(root), [
      {route:'components/sample', section:'sample-demo', title:'예제', names:[], keywords:['북마크 토글', '북마크']},
      {route:'components/sample', section:'sample-props', title:'속성', names:['tone', 'size'], keywords:[]},
    ]);
    await writeFile(join(root, 'pages/sample/page.tsx'), page('<Props prefix="sample" />'));
    assert.deepEqual((await generateSearchIndex(root)).map(entry => entry.section), ['sample-props']);
  } finally {
    await rm(root, {recursive:true, force:true});
  }
});

test('current examples and migration instructions have separate search results', () => {
  assert.equal(address(found('Grid 너비에 따른 열 수')[0]), 'components/grid?section=grid-container-columns');
  for (const [term, section] of [['GridItem', 'grid-migration'], ['BadgeAnchor', 'badge-compat'], ['상태 문구를 Badge에서 Chip으로 옮기기', 'chip-migration']]) {
    assert.equal(address(found(term)[0]), 'migration?section=' + section);
    assert.ok(found(term).every(result => result.item.route === 'migration'));
  }
  assert.deepEqual(searchDocuments(menu, 'BadgeAnchor').map(item => item.route), ['migration']);
  for (const [title, id] of [['상태 칩', 'chip-status'], ['업무 상태 칩', 'workflow-status-chips'], ['분류와 아이콘 칩', 'chip-category']]) {
    assert.equal(address(found(title)[0]), 'components/chips?section=' + id);
  }
});

test('each FilterBar workflow can be found by its heading', () => {
  for (const [section, title] of [
    ['period', '기간 조건'],
    ['width', '필드 너비 조정'],
    ['surface', '테두리와 배경으로 외곽 지정'],
    ['many', '필드가 많은 조회'],
    ['failure', '조회 실패와 다시 시도'],
    ['summary', '적용 조건 요약만 표시'],
  ]) {
    assert.equal(address(found(title)[0]), 'components/filter-bar?section=filter-bar-' + section);
  }
});
