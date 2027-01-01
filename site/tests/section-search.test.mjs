import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {requirePackage} from '../scripts/runtime.mjs';
import {commonExampleTitle,generateDocumentContents,generateSearchIndex,searchExclusions} from '../scripts/search-index.mjs';
const ts=requirePackage('typescript');

// #109: the document search also finds sections by props, table items, example headings and labels.
const source = await readFile(new URL('../document-search.ts', import.meta.url), 'utf8');
const {outputText} = ts.transpileModule(source, {compilerOptions:{target:ts.ScriptTarget.ES2020, module:ts.ModuleKind.ESNext}});
const {searchSections, searchDocuments} = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);
const routes = JSON.parse(await readFile(new URL('../routes.json', import.meta.url), 'utf8'));
const menu = routes.filter(item => !/^patterns\/(layout|page)\//.test(item.route));
// Read from the page sources, the same way the site build writes dist/search-index.json.
const index = await generateSearchIndex();
// #129: the headings the contents list, with the ids the shell gives them.
const documents = await generateDocumentContents();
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
  // The bookmark copy code has its own contents heading, so its labels lead to it as well.
  assert.deepEqual(sections, [
    'foundations/icons?section=icon-fill-variants',
    'components/buttons?section=button-toggle',
    'components/icon-button?section=icon-button-states',
    'components/icon-button?section=icon-button-bookmark-example',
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

// #237: a public CSS variable opens the section that states its default.
test('CSS variables open the style section of their component', () => {
  for (const [name, section] of [
    ['--ids-button-bg', 'components/buttons?section=button-styles'],
    ['--ids-badge-bg', 'components/badge?section=badge-styles'],
    ['--ids-chip-background', 'components/chips?section=chips-styles'],
    ['--ids-dialog-size', 'components/dialog?section=dialog-styles'],
    ['--ids-spinner-color', 'components/spinner?section=spinner-styles'],
    ['--ids-chart-series-2', 'components/charts?section=charts-style'],
    ['--ids-grid-breakpoint-lg', 'components/grid?section=grid-styles'],
  ]) assert.equal(address(found(name)[0]), section, name);
  const border = found('--ids-field-border').filter(result => result.match === '--ids-field-border').map(address);
  for (const section of ['components/text-fields?section=text-fields-styles', 'components/select?section=select-styles', 'components/number-fields?section=number-styles']) {
    assert.ok(border.includes(section), section);
  }
  assert.equal(address(found('--ids-control-radius')[0]), 'customization?section=customization-variables');
});

test('short queries, unknown words and partial CSS variables list no sections', () => {
  for (const query of ['폼', '', ' ', '없는문서xyz', '--ids-primary-pressed', '--missing-token-x']) {
    assert.deepEqual(found(query), [], query);
  }
});

test('keywords are visible names: no table headers, partial labels or long prose', () => {
  assert.ok(index.length > 400, 'numbered and explicit sections are indexed');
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
      assert.ok(!['항목', '타입', '기본값'].includes(word), `${key}: table header ${word}`);
      assert.ok(!/(^[·/]|[·/]$)/.test(word.trim()), `${key}: partial label ${word}`);
    }
    // 설명 is a column header of reference tables, but also the label of real description fields.
    if (entry.names.length) assert.ok(!entry.keywords.includes('설명'), `${key}: table header 설명`);
    assert.ok(!entry.names.includes('설명'), `${key}: table header 설명`);
  }
  const select = index.find(entry => entry.section === 'select-props');
  assert.ok(select.names.includes('searchMode') && select.names.includes('onRetry'));
  // The Drawer form labels its field 설명; the usage table below it keeps its headers out.
  const drawerForm = index.find(entry => entry.route === 'components/drawer' && entry.title === '설정 편집');
  assert.ok(drawerForm.keywords.includes('설명'), 'a field label is a visible name');
  for (const entry of index.filter(item => item.route === 'components/drawer' && item !== drawerForm)) {
    assert.ok(!entry.keywords.includes('기본값') && !entry.keywords.includes('설명'), entry.section);
  }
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

test('former names and merged documents lead to current examples', () => {
  assert.equal(address(found('Grid 너비에 따른 열 수')[0]), 'components/grid?section=grid-container-columns');
  // Former names lead to the current component instead of a separate migration document.
  for (const [term, route] of [['GridItem', 'components/grid'], ['BadgeAnchor', 'components/badge'], ['마이그레이션', 'installation'], ['빈 상태', 'components/empty-state'], ['검색 결과 없음', 'components/empty-state']]) {
    assert.ok(searchDocuments(menu, term).some(item => item.route === route), `${term} finds ${route}`);
  }
  assert.ok(menu.every(item => item.route !== 'migration' && item.route !== 'patterns/empty-state'));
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
    ['grid', '필드마다 다른 너비로 배치'],
    ['action-layout', '조회 버튼 배치'],
    ['details', '상세 조건 접기'],
    ['groups', '같은 항목의 조건 묶기'],
    ['failure', '조회 실패와 다시 시도'],
    ['summary', '적용 조건 요약만 표시'],
  ]) {
    assert.equal(address(found(title)[0]), 'components/filter-bar?section=filter-bar-' + section);
  }
});

// #129: examples without an explicit id are found at the address the contents link to.
test('DataGrid examples are found by their contents title and numbered address', () => {
  const contents = documents.find(item => item.route === 'components/data-grid').contents;
  // Optional examples have their own address so existing numbered links do not move.
  assert.equal(address(found('조건부 서식')[0]), 'components/data-grid?section=data-grid-conditional-format');
  for (const [title, number] of [['셀 편집과 값 바인딩', 6], ['가상 스크롤', 7], ['반응형 열 너비', 9]]) {
    const heading = contents.find(item => item.title === title);
    assert.equal(heading.id, 'doc-components-data-grid-section-' + number, title);
    assert.equal(heading.section, heading.id, title);
    const [first] = found(title);
    assert.equal(address(first), `components/data-grid?section=${heading.id}`, title);
    assert.deepEqual([first.field, first.match], ['title', title]);
  }
  // A partial title reaches the example before the events table that mentions it in a heading.
  const edits = found('셀 편집');
  assert.equal(edits[0].item.title, '셀 편집과 값 바인딩');
  assert.ok(edits.some(result => result.item.section === 'data-grid-events'), 'the events table is still listed');
});

test('every heading in the contents is searched once, unless an exclusion names why', () => {
  const entries = new Map(index.map(entry => [`${entry.route}?${entry.section}`, entry]));
  let searched = 0;
  for (const {route, contents} of documents) {
    const ids = new Set();
    for (const item of contents) {
      if (item.id) {
        assert.ok(!ids.has(item.id), `${route}#${item.id} is a unique contents target`);
        ids.add(item.id);
      }
      const key = `${route}?${item.section}`;
      if (item.exclusion) {
        assert.ok(searchExclusions.includes(item.exclusion), `${key}: ${item.exclusion}`);
        if (item.exclusion === 'common-example') {
          assert.equal(item.title, commonExampleTitle, key);
          assert.ok(!entries.has(key), `${key} is not searched`);
        }
        continue;
      }
      searched += 1;
      assert.equal(entries.get(key)?.title, item.title, `${key} links to the heading it names`);
      // A Section keeps its shared address; the contents link to its heading.
      assert.ok(item.id === item.section || item.id === `${item.section}-title`, key);
    }
  }
  assert.equal(searched, index.length, 'no entry outside the contents');
  assert.ok(!index.some(entry => entry.title === commonExampleTitle), 'the shared code heading is not searched');
});

test('an example heading with its own title is its own result and keeps its code labels', () => {
  assert.equal(address(found('접근 가능한 북마크와 도구 버튼')[0]), 'components/icon-button?section=icon-button-bookmark-example');
  const states = index.find(entry => entry.section === 'icon-button-states');
  assert.ok(!states.keywords.includes('접근 가능한 북마크와 도구 버튼'), 'the example title belongs to its own entry');
  assert.ok(!states.keywords.includes('React 사용 예시 코드'), 'so does the label of its code');
  const example = index.find(entry => entry.section === 'icon-button-bookmark-example');
  assert.ok(example.keywords.includes('북마크 초기화'), 'labels in the copy code');
});

test('numbered addresses follow the contents when sections are added or removed', async () => {
  const root = await mkdtemp(join(tmpdir(), 'search-contents-'));
  try {
    await mkdir(join(root, 'components'), {recursive:true});
    await mkdir(join(root, 'pages/sample'), {recursive:true});
    await writeFile(join(root, 'routes.json'), JSON.stringify([{route:'overview'}, {route:'components/sample'}]));
    await writeFile(join(root, 'components/Section.tsx'), 'export const Section = (props: any) => <section {...props} />;\n');
    await writeFile(join(root, 'components/ExampleSource.tsx'), `import { ExampleFrame } from "./ExampleFrame";
export function ExampleSource({ id, code, title = "React 사용 예시", children }: { id: string; code: string; title?: string; children?: any }) {
  return <ExampleFrame code={code} heading={<h3 id={id} data-document-section>{title}</h3>}>{children}</ExampleFrame>;
}
`);
    await writeFile(join(root, 'components/ExampleFrame.tsx'), `import { CodeBlock } from "@idenflu/idf-ui-react";
export function ExampleFrame({ code, heading, children }: { code: string; heading?: any; children?: any }) {
  return <div>{children}<div>{heading}</div><CodeBlock code={code} /></div>;
}
`);
    await writeFile(join(root, 'pages/index.ts'), 'import { SamplePage } from "./sample/page";\nexport const documentPages = { "components/sample": { Page: SamplePage } };\n');
    const page = first => `import { Section } from "../../components/Section";
import { ExampleSource } from "../../components/ExampleSource";
const items = [{ key: "a", id: undefined, title: "목록 예제" }, { key: "b", id: "sample-fixed", title: "고정 예제" }];
export function SamplePage() {
  return <>
    ${first}
    <Section id="sample-guide" numbered={false} title="사용 기준"><p>번호를 세지 않습니다.</p></Section>
    {items.map(({ key, id, title }) => <Section key={key} id={id} title={title}><p>{title}</p></Section>)}
    <Section title="복사 예제">
      <ExampleSource id="doc-components-sample-section-4" code={'<button aria-label="공통 복사" />'} />
      <ExampleSource id="sample-code" title="북마크 도구" code={'<button aria-label="북마크 저장" />'}><button aria-label="북마크 미리보기" /></ExampleSource>
    </Section>
    <h2>직접 쓴 제목</h2>
    <div data-document-example=""><h2>예제 속 제목</h2></div>
    <dialog><h2>대화상자 제목</h2></dialog>
    <Section title={\`항목 \${window.length}개\`}><p>개수는 실행 중에 정합니다.</p></Section>
  </>;
}`;
    await writeFile(join(root, 'pages/sample/page.tsx'), page('<Section title="첫 예제"><button aria-label="저장" /></Section>'));
    const contents = async () => (await generateDocumentContents(root))[0].contents.map(({id, section, title, exclusion}) => [id, section, title, exclusion]);
    assert.deepEqual(await contents(), [
      ['doc-components-sample-section-1', 'doc-components-sample-section-1', '첫 예제', null],
      ['sample-guide-title', 'sample-guide', '사용 기준', null],
      ['doc-components-sample-section-2', 'doc-components-sample-section-2', '목록 예제', null],
      ['sample-fixed-title', 'sample-fixed', '고정 예제', null],
      // An example kept at the numbered address takes it; the heading gets a suffix.
      ['doc-components-sample-section-4-2', 'doc-components-sample-section-4-2', '복사 예제', null],
      ['doc-components-sample-section-4', 'doc-components-sample-section-4', commonExampleTitle, 'common-example'],
      ['sample-code', 'sample-code', '북마크 도구', null],
      ['doc-components-sample-section-5', 'doc-components-sample-section-5', '직접 쓴 제목', null],
      // The dialog heading is not counted; a runtime count ends the searched title.
      ['doc-components-sample-section-6', 'doc-components-sample-section-6', '항목', null],
    ]);
    const entries = await generateSearchIndex(root);
    assert.deepEqual(entries.find(entry => entry.section === 'sample-code').keywords, ['북마크 저장']);
    assert.deepEqual(entries.find(entry => entry.section === 'doc-components-sample-section-4-2').keywords, [commonExampleTitle, '공통 복사', '북마크 미리보기']);
    assert.ok(!entries.some(entry => entry.title === '대화상자 제목'));

    // Removing the first section renumbers the following headings the same way the shell does.
    await writeFile(join(root, 'pages/sample/page.tsx'), page(''));
    assert.deepEqual((await contents()).map(([id]) => id), [
      'sample-guide-title',
      'doc-components-sample-section-1',
      'sample-fixed-title',
      'doc-components-sample-section-3',
      'doc-components-sample-section-4',
      'sample-code',
      'doc-components-sample-section-4-2',
      'doc-components-sample-section-5',
    ]);
    assert.deepEqual((await generateSearchIndex(root)).map(entry => entry.section), [
      'sample-guide', 'doc-components-sample-section-1', 'sample-fixed', 'doc-components-sample-section-3',
      'sample-code', 'doc-components-sample-section-4-2', 'doc-components-sample-section-5',
    ]);
  } finally {
    await rm(root, {recursive:true, force:true});
  }
});

// #360: previews moved into the example frames as children and the heading became a frame attribute.
test('a framed example keeps preview labels in its section and code labels with its heading', async () => {
  const root = await mkdtemp(join(tmpdir(), 'search-frames-'));
  try {
    await mkdir(join(root, 'components'), {recursive:true});
    await mkdir(join(root, 'pages/sample'), {recursive:true});
    await writeFile(join(root, 'routes.json'), JSON.stringify([{route:'overview'}, {route:'components/sample'}]));
    await writeFile(join(root, 'components/Section.tsx'), 'export const Section = (props: any) => <section {...props} />;\n');
    // The frames the documents really use, so a change of their structure is checked here.
    for (const name of ['ExampleFrame', 'ExampleSource', 'ExampleCode']) {
      await writeFile(join(root, `components/${name}.tsx`), await readFile(new URL(`../components/${name}.tsx`, import.meta.url), 'utf8'));
    }
    await writeFile(join(root, 'pages/index.ts'), 'import { SamplePage } from "./sample/page";\nexport const documentPages = { "components/sample": { Page: SamplePage } };\n');
    await writeFile(join(root, 'pages/sample/page.tsx'), `import { Section } from "../../components/Section";
import { ExampleFrame } from "../../components/ExampleFrame";
import { ExampleSource } from "../../components/ExampleSource";
import { ExampleCode } from "../../components/ExampleCode";
function Wrapped() {
  return <ExampleSource id="sample-wrapped" title="감싼 도구" label="감싼 코드" code={'<button aria-label="감싼 복사" />'}><button aria-label="감싼 미리보기" /></ExampleSource>;
}
export function SamplePage() {
  return <>
    <Section id="sample-titled" title="제목 있는 예제">
      <ExampleSource id="sample-tools" title="저장 도구" label="도구 코드" code={'<button aria-label="도구 복사" />'}><button aria-label="도구 미리보기" /></ExampleSource>
    </Section>
    <Section id="sample-nested" title="감싼 예제"><Wrapped /></Section>
    <Section id="sample-shared" title="공통 예제">
      <ExampleSource id="sample-shared-code" code={'<button aria-label="공통 복사" />'}><button aria-label="공통 미리보기" /></ExampleSource>
    </Section>
    <Section id="sample-collapsed" title="접힌 예제">
      <ExampleCode id="sample-collapsed-code" title="접힌 전체 코드" code={'<button aria-label="접힌 복사" />'}><button aria-label="접힌 미리보기" /></ExampleCode>
    </Section>
    <Section id="sample-frame" title="직접 쓴 틀">
      <ExampleFrame label="틀 코드" language="tsx" code={'<button aria-label="틀 복사" />'}><button aria-label="틀 미리보기" /></ExampleFrame>
    </Section>
  </>;
}`);
    const entries = new Map((await generateSearchIndex(root)).map(entry => [entry.section, [...entry.keywords].sort()]));
    const expected = {
      'sample-titled': ['도구 미리보기'],
      'sample-tools': ['도구 코드', '도구 복사'],
      'sample-nested': ['감싼 미리보기'],
      'sample-wrapped': ['감싼 코드', '감싼 복사'],
      // The shared title is not searched, so its code stays with the section.
      'sample-shared': [commonExampleTitle, `${commonExampleTitle} 코드`, '공통 미리보기', '공통 복사'],
      'sample-collapsed': ['접힌 전체 코드', '접힌 복사', '접힌 미리보기'],
      'sample-frame': ['틀 코드', '틀 복사', '틀 미리보기'],
    };
    assert.deepEqual([...entries.keys()].sort(), Object.keys(expected).sort());
    for (const [section, keywords] of Object.entries(expected)) assert.deepEqual(entries.get(section), keywords.sort(), section);
  } finally {
    await rm(root, {recursive:true, force:true});
  }
});

test('usage guidance is the second section of a component document, before its editor', () => {
  const guided = [];
  const unguided = [];
  for (const {route, contents} of documents.filter(item => item.route.startsWith('components/'))) {
    // The first example's own code has a contents heading, but belongs to that example.
    const titles = contents.map(entry => entry.title).filter(title => title !== commonExampleTitle);
    const position = titles.indexOf('사용 기준');
    if (position < 0) {
      unguided.push(route);
      continue;
    }
    guided.push(route);
    assert.equal(position, 1, `${route}: 사용 기준 follows the first example`);
    assert.equal(titles.lastIndexOf('사용 기준'), 1, `${route}: only one 사용 기준`);
  }
  assert.ok(guided.length > 0);
  // Charts is still in development and documents its display rules instead.
  assert.deepEqual(unguided, ['components/charts']);
});

test('서버 takes readers to the server-side DataGrid example', () => {
  const result = found('서버').find(item => item.item.route === 'components/data-grid');
  assert.equal(result && address(result), 'components/data-grid?section=data-grid-server');
});

test('each example of the joined form documents is found by its title and first by its section', () => {
  for (const [title, target] of [
    ['기본 정보', 'patterns/form/basic?section=form-basic'],
    ['내 정보', 'patterns/form/basic?section=form-profile'],
    ['선택과 환경 설정', 'patterns/form/basic?section=form-preferences'],
    ['읽기 전용과 비활성', 'patterns/form/basic?section=form-states'],
    ['프로젝트 등록', 'patterns/form/project?section=form-project'],
    ['비밀번호 변경', 'patterns/form/project?section=form-password'],
    ['일정 예약', 'patterns/form/project?section=form-booking'],
    ['저장 중 상태와 중복 제출', 'patterns/save-form?section=form-save-pending'],
    ['상세 문의', 'patterns/files?section=form-inquiry'],
  ]) assert.equal(address(found(title)[0]), target, title);
  // routes.json names the examples that were documents; the index has the same section and title.
  for (const {route, examples = []} of menu) for (const example of examples) {
    assert.equal(index.find(item => item.route === route && item.section === example.section)?.title, example.title, `${route}?${example.section}`);
  }
  // Copy code opens inside its section, so the contents list only the examples.
  for (const route of ['patterns/form/basic', 'patterns/form/project']) {
    const {contents} = documents.find(item => item.route === route);
    assert.equal(contents[1].title, '사용 기준', route);
    assert.ok(contents.every(item => !/코드/.test(item.title)), route);
  }
});

test('every template documents its usage, recovery and testing in searchable sections', () => {
  for (const {route} of routes.filter(item => item.route.startsWith('templates/'))) {
    const id = route.slice('templates/'.length);
    for (const part of ['usage', 'recovery', 'testing']) {
      const section = `${id}-${part}`;
      assert.deepEqual(index.filter(item => item.section === section).map(item => item.route), [`templates/${id}`], section);
    }
  }
  // The overview keeps the theme and the two guides; the screens are no longer sections of it.
  const overview = index.filter(item => item.route === 'templates').map(item => item.section);
  for (const section of ['templates-theme', 'templates-run', 'templates-adapt']) assert.ok(overview.includes(section), section);
  assert.ok(overview.every(section => !section.startsWith('template-')), overview.join(', '));
});

test('two words may sit in different fields of a section or in the title of its document', () => {
  const sections = [
    { route:'components/buttons', section:'loading', title:'로딩 상태', names:['loading'], keywords:['저장 버튼'] },
    { route:'components/select', section:'api', title:'API', names:['loading'], keywords:[] },
  ];
  const titles = route => route === 'components/buttons' ? 'Button' : 'Select';
  const ids = query => searchSections(sections, query, titles).map(result => result.item.section);
  assert.deepEqual(ids('로딩 저장'), ['loading']);
  assert.deepEqual(ids('Select loading'), ['api']);
  assert.deepEqual(ids('Select 저장'), []);
});
