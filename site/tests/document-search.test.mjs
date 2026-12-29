import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {requirePackage} from '../scripts/runtime.mjs';
const ts=requirePackage('typescript');

const source = await readFile(new URL('../document-search.ts', import.meta.url), 'utf8');
const {outputText} = ts.transpileModule(source, {compilerOptions:{target:ts.ScriptTarget.ES2020, module:ts.ModuleKind.ESNext}});
const {searchDocuments, documentExampleTarget, documentSearchTarget, documentGroupSearchTerms} = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);
// The same documents the shell lists: navigation follows routes.json without layout sample pages.
const routes = JSON.parse(await readFile(new URL('../routes.json', import.meta.url), 'utf8'));
const menu = routes.filter(item => !/^patterns\/(layout|page)\//.test(item.route));
const found = query => searchDocuments(menu, query).map(item => item.route);

test('a namespaced token also finds documents about that role', () => {
  assert.ok(found('--ids-border').includes('foundations/border-radius'));
  assert.deepEqual(found('--ids-border'), found('border'));
});
const formPatterns = ['patterns/form/basic', 'patterns/form/project', 'patterns/save-form', 'patterns/files'];

test('design principles and philosophy searches lead to Overview', () => {
  for (const query of ['디자인 철학', '디자인 원칙', '명료함', 'design principles']) {
    assert.equal(found(query)[0], 'overview', query);
  }
});

test('the Charts preview takes precedence over passing mentions of charts', () => {
  for (const word of ['차트', 'chart', 'Charts', '실험', '개발 중', 'ProportionBar', 'PieChart', '도넛']) {
    const results = searchDocuments(menu, word);
    assert.equal(documentSearchTarget(results, word)?.route, 'components/charts', word);
  }
  assert.ok(found('차트').includes('installation'));
});

test('project planning, the calendar and each editor keep distinct search targets', () => {
  for (const [query, route] of [
    ['일정 관리', 'templates/calendar'], ['프로젝트 일정 관리', 'patterns/project-planning'],
    ['프로젝트 보드', 'patterns/project-planning'], ['마일스톤', 'components/gantt-chart'],
    ['스윔레인', 'components/kanban-board'],
  ]) assert.equal(documentSearchTarget(searchDocuments(menu, query), query)?.route, route, query);
});

test('experimental components are found by their Korean and English names and listed under 실험', () => {
  for (const [route, queries] of Object.entries({
    'kanban-board': ['칸반', '칸반 보드', '칸반보드', 'KanbanBoard', 'kanban board', '카드 이동', 'moveKanbanBoardCard'],
    'gantt-chart': ['간트', '간트 차트', '간트차트', 'GanttChart', 'gantt chart', '선후 관계', 'GanttChartTask'],
    'transfer-list': ['트랜스퍼리스트', '트랜스퍼 리스트', '트랜스퍼', '이동 목록', '항목 옮기기', 'TransferList', 'transfer list', '듀얼 리스트', 'TransferListItem'],
    'rich-text-editor': ['리치텍스트 에디터', '리치 텍스트 에디터', '리치텍스트에디터', '리치텍스트', '리치 텍스트 편집기', '서식 편집기', 'RichTextEditor', 'rich text editor', '위지윅',
      'richTextFromHtml', 'richTextToHtml', 'richTextToText', 'isRichTextEmpty'],
  })) for (const query of queries) {
    assert.equal(documentSearchTarget(searchDocuments(menu, query), query)?.route, `components/${route}`, query);
  }
  const marked = menu.filter(item => item.previewLabel === '실험').map(item => item.route);
  assert.ok(marked.length > 1 && marked.includes('components/charts'));
  assert.deepEqual(found('실험'), marked);
});

test('the playground and the theme editor are found by the names readers use', () => {
  for (const [route, queries] of Object.entries({
    playground: ['플레이그라운드', '컴포넌트 플레이그라운드', 'Playground', '조합 편집기'],
    'theme-editor': ['테마 편집기', '테마 에디터', 'Theme editor', 'createDensityCss'],
  })) for (const query of queries) assert.equal(documentSearchTarget(searchDocuments(menu, query), query)?.route, route, query);
});

test('Korean font words and their English name find Typography first', () => {
  for (const query of ['폰트', '글꼴']) {
    assert.deepEqual(found(query), ['foundations/typography'], query);
  }
  for (const query of ['타이포그래피', 'typography', 'Typography']) {
    assert.deepEqual(found(query), ['foundations/typography', 'components/typography'], query);
    assert.equal(documentSearchTarget(searchDocuments(menu, query), query).route, 'foundations/typography');
  }
  for (const query of ['Heading', 'Caption', 'lineClamp', 'tabularNums']) {
    assert.ok(found(query).includes('components/typography'), query);
  }
});

test('dark mode and token words find the related foundation documents', () => {
  assert.deepEqual(found('다크'), ['foundations/colors']);
  assert.deepEqual(found('색상 토큰'), ['foundations/colors']);
  assert.deepEqual(found('토큰'), ['foundations/colors', 'foundations/typography', 'foundations/spacing', 'foundations/sizes', 'foundations/tokens']);
  assert.deepEqual(found('기초 스타일'), menu.filter(item => item.group === 'Foundations').map(item => item.route));
});

test('search terms find the new controls and input options', () => {
  for (const [query, component] of [
    ['빠른 검색', 'command-palette'], ['이미지 미리보기', 'image-viewer'], ['패널 너비', 'splitter'],
    ['필터바', 'filter-bar'], ['조직도', 'tree-select'], ['서버 검색', 'select'],
    ['isDateDisabled', 'date-picker'], ['maxTotalSizeBytes', 'file-upload'],
  ]) assert.ok(found(query).includes('components/' + component), query);
});

test('Korean group names find whole groups, including every form pattern', () => {
  assert.deepEqual(found('폼'), formPatterns);
  assert.deepEqual(found('패턴'), menu.filter(item => item.group.startsWith('Patterns')).map(item => item.route));
  // The playground is also found by its full name, 컴포넌트 플레이그라운드.
  assert.deepEqual(found('컴포넌트'), ['playground', ...menu.filter(item => item.group.startsWith('Components / ')).map(item => item.route)]);
  for (const group of Object.keys(documentGroupSearchTerms)) {
    assert.ok(menu.some(item => item.group.split(' / ')[0] === group), `${group} is a navigation group`);
  }
});

test('existing English, alias and exact-title searches keep their results and Enter targets', () => {
  assert.deepEqual(found('프리픽스'), ['components/text-fields']);
  assert.deepEqual(found('천 단위'), ['components/number-fields', 'components/data-grid']);
  assert.equal(documentSearchTarget(searchDocuments(menu, '천 단위'), '천 단위').route, 'components/number-fields');
  for (const query of ['numberOptions', 'valueFormatter', 'valueParser', 'valueSetter']) {
    assert.deepEqual(found(query), ['components/data-grid'], query);
  }
  for (const [query, route] of [['구분선', 'components/divider'], ['스피너', 'components/spinner'], ['스켈레톤', 'components/skeleton'], ['다이얼로그', 'components/dialog']]) {
    assert.deepEqual(found(query), [route], query);
  }
  const times = searchDocuments(menu, 'Time picker');
  assert.deepEqual(times.map(item => item.route), ['components/datetime-picker', 'components/time-picker']);
  assert.equal(documentSearchTarget(times, ' time picker ').route, 'components/time-picker');
  assert.equal(documentSearchTarget(searchDocuments(menu, '폰트'), '폰트').route, 'foundations/typography');
  assert.equal(documentSearchTarget([], '없는문서'), undefined);
  assert.deepEqual(found('없는문서xyz'), []);
});

test('previous titles and each name of a joined title open the document with Enter', () => {
  const target = query => documentSearchTarget(searchDocuments(menu, query), query)?.route;
  for (const [query, route] of [
    ['Data grid', 'components/data-grid'], ['DataGrid', 'components/data-grid'],
    ['Buttons', 'components/buttons'], ['Button Group', 'components/button-group'], ['Chips', 'components/chips'],
    ['Text fields', 'components/text-fields'], ['TextArea', 'components/text-fields'],
    ['Number fields', 'components/number-fields'], ['Datetime picker', 'components/datetime-picker'],
    ['Selection controls', 'components/selection'], ['Switch', 'components/selection'],
    ['Slider & slide', 'components/slider'], ['Table & pagination', 'components/table'], ['Pagination', 'components/table'],
    ['Typography components', 'components/typography'], ['Heading', 'components/typography'],
    ['Patterns Overview', 'patterns/overview'], ['Layout', 'patterns/layout'],
    ['Page header', 'patterns/page-header'], ['Profile', 'patterns/form/basic'],
    // Titles of the form documents joined into four.
    ['기본 정보', 'patterns/form/basic'], ['내 정보', 'patterns/form/basic'], ['선택과 환경 설정', 'patterns/form/basic'], ['읽기 전용과 비활성', 'patterns/form/basic'],
    ['프로젝트 등록', 'patterns/form/project'], ['비밀번호 변경', 'patterns/form/project'], ['일정 예약', 'patterns/form/project'],
    ['상세 문의', 'patterns/files'],
  ]) assert.equal(target(query), route, query);
  assert.ok(found('서버 페이지').includes('components/data-grid'));
});

test('the former title of a joined document opens its example without the section index', () => {
  const target = query => {
    const found = documentExampleTarget(menu, query);
    return found && `${found.document.route}?section=${found.example.section}`;
  };
  for (const [query, address] of [
    ['내 정보', 'patterns/form/basic?section=form-profile'], ['Profile', 'patterns/form/basic?section=form-profile'], [' profile ', 'patterns/form/basic?section=form-profile'],
    ['선택과 환경 설정', 'patterns/form/basic?section=form-preferences'], ['읽기 전용과 비활성', 'patterns/form/basic?section=form-states'],
    ['비밀번호 변경', 'patterns/form/project?section=form-password'], ['일정 예약', 'patterns/form/project?section=form-booking'],
    ['상세 문의', 'patterns/files?section=form-inquiry'],
  ]) assert.equal(target(query), address, query);
  // Only a whole name counts; other queries keep the document and section results alone.
  for (const query of ['', ' ', '비밀번호', '예약', '폼', 'Select', 'Time picker', '기본 정보', '프로젝트 등록']) assert.equal(target(query), undefined, query);
  // An example name never takes the exact title of a document.
  for (const {title} of menu) assert.equal(target(title), undefined, title);
});

test('a business flow is listed once, as its template document', () => {
  for (const [id, queries] of Object.entries({
    approvals: ['전자결재', '재상신', '반려 사유'], jobs: ['대량 작업 관리', '백그라운드 작업'],
    'excel-import': ['엑셀 일괄 등록', '엑셀 업로드', '열 매핑'], notifications: ['알림 센터', '알림함', '읽지 않음'],
    'advanced-search': ['고급 검색', '조건 저장'], calendar: ['일정 관리', '업무 캘린더'],
    support: ['고객 상담 관리', '상담 이력', '이관'], reservations: ['시설 예약 관리', '회의실 예약', '중복 방지'],
    surveys: ['설문 제작 및 결과 분석', '설문조사', '조건부 질문'], quotes: ['견적서 작성', '부가세', '인쇄'],
    inspections: ['품질 검사 관리', '체크리스트', '시정 조치'], attendance: ['근태 관리', '출퇴근', '교대근무', '휴가'],
    settlement: ['매출 정산·대사', '매출 정산', '차액 조정'],
    budget: ['예산 편성·집행', '예산 관리', '집행액'],
    cms: ['콘텐츠 관리', 'CMS', '예약 게시'],
    sales: ['영업 파이프라인', 'CRM', '예상 매출'],
    audit: ['감사 로그', '감사 기록', '변경 내역'],
    projects: ['프로젝트 관리', '프로젝트 템플릿', '작업 보드'],
    assets: ['자산 관리', '자산 대여', '자산 번호'],
    settings: ['시스템 환경설정', '시스템 설정', '기본값 복원'],
  })) {
    for (const query of queries) {
      assert.ok(found(query).includes(`templates/${id}`), query);
      assert.ok(!found(query).includes(`patterns/${id}`), query);
    }
    const [title] = queries;
    assert.equal(documentSearchTarget(searchDocuments(menu, title), title).route, `templates/${id}`, title);
    assert.deepEqual(menu.filter(item => item.title === title).map(item => item.route), [`templates/${id}`], title);
    // The overview lists the screens but is not another result for each of their names.
    assert.ok(!found(title).includes('templates'), title);
  }
});

test('every name of a template opens its document with Enter', () => {
  for (const [id, names] of Object.entries({
    dashboard: ['관리자 대시보드', '대시보드 템플릿'],
    members: ['회원·조직 관리', '회원 관리', '조직 관리', '구성원 관리'],
    orders: ['주문·재고 관리', '주문 관리', '재고 관리'],
    permissions: ['역할과 권한 설정', '역할 관리', '권한 템플릿'],
    contracts: ['복합 등록과 수정', '계약 등록', '단계별 등록'],
    approvals: ['전자결재', '결재 템플릿', '기안서'],
    jobs: ['대량 작업 관리', '작업 관리 템플릿', '백그라운드 작업'],
    'excel-import': ['엑셀 일괄 등록', '엑셀 등록', '엑셀 업로드'],
    notifications: ['알림 센터', '알림 관리', '알림함'],
    'advanced-search': ['고급 검색', '조건 검색', '검색 조건 저장'],
    calendar: ['일정 관리', '일정 템플릿', '업무 캘린더'],
    support: ['고객 상담 관리', '상담 관리', '고객 상담'],
    reservations: ['시설 예약 관리', '시설 예약', '회의실 예약'],
    surveys: ['설문 제작 및 결과 분석', '설문조사', '설문 관리'],
    quotes: ['견적서 작성', '견적서', '견적 관리'],
    inspections: ['품질 검사 관리', '품질 검사', '검사 관리'],
    attendance: ['근태 관리', '출퇴근 관리', '교대근무표'],
    settlement: ['매출 정산·대사', '매출 정산', '입금 대사'],
    budget: ['예산 편성·집행', '예산 관리', '부서 예산'],
    cms: ['콘텐츠 관리', 'CMS', '공지 관리'],
    sales: ['영업 파이프라인', 'CRM', '영업 관리'],
    audit: ['감사 로그', '감사 기록', '활동 로그'],
    projects: ['프로젝트 관리', '프로젝트 템플릿', '작업 보드'],
    assets: ['자산 관리', '자산 대여', '자산 실사'],
    settings: ['시스템 환경설정', '시스템 설정', '운영 설정'],
  })) for (const name of names) {
    assert.equal(documentSearchTarget(searchDocuments(menu, name), name)?.route, `templates/${id}`, name);
    // A template is a document now, so no section of the overview takes its name.
    assert.equal(documentExampleTarget(menu, name), undefined, name);
  }
  // The patterns that stayed keep their own titles.
  for (const [title, route] of [['대시보드', 'patterns/dashboard'], ['권한 관리', 'patterns/permissions']]) {
    assert.equal(documentSearchTarget(searchDocuments(menu, title), title)?.route, route, title);
  }
});

test('the words for templates open their overview and find every template document', () => {
  for (const query of ['템플릿', 'Templates', '화면 템플릿', '업무 화면 템플릿']) {
    assert.equal(documentSearchTarget(searchDocuments(menu, query), query)?.route, 'templates', query);
  }
  for (const query of ['템플릿', 'Templates']) {
    for (const {route} of menu.filter(item => item.group === 'Templates')) assert.ok(found(query).includes(route), `${query}: ${route}`);
  }
});

test('results are unique menu documents, so the count equals the listed links', () => {
  assert.deepEqual(found(''), menu.map(item => item.route));
  for (const query of ['패턴', '템플릿', '일정 관리', '폼', '토큰', 'form', '로딩']) {
    const results = found(query);
    assert.equal(new Set(results).size, results.length, query);
    assert.ok(results.every(route => menu.some(item => item.route === route)), query);
  }
});

test('every exported component and hook name finds a document', async () => {
  const {packageRoot} = await import('../scripts/runtime.mjs');
  const declarations = await readFile(new URL(`file://${packageRoot}/dist/index.d.ts`), 'utf8');
  const names = new Set([...declarations.matchAll(/^export (?:declare )?(?:const|function) ((?:[A-Z]|use[A-Z])\w*)/gm)].map(match => match[1]));
  for (const block of declarations.matchAll(/^export \{([^}]+)\}/gm)) {
    for (const item of block[1].split(',')) {
      const name = item.trim().split(/\s+as\s+/).pop();
      if (name && !name.startsWith('type ') && /^(?:[A-Z]|use[A-Z])/.test(name)) names.add(name);
    }
  }
  assert.ok(names.has('MultiSelect') && names.has('useDataState'), 'expected component and hook exports');
  const missing = [...names].filter(name => !/^(?:[A-Z_]+|.*(?:Context|Props))$/.test(name) && !found(name).length);
  assert.deepEqual(missing, []);
});

test('two words find a document that holds them in different places when no text holds both together', () => {
  const list = [
    { route:'components/buttons', title:'Button', group:'Components / 동작', description:'명령을 실행합니다.', searchTerms:'로딩 버튼' },
    { route:'components/spinner', title:'Spinner', group:'Components / 피드백', description:'버튼 안에서 로딩을 표시합니다.', searchTerms:'' },
  ];
  assert.deepEqual(searchDocuments(list, 'Button 로딩').map(item => item.route), ['components/buttons']);
  assert.deepEqual(searchDocuments(list, '로딩 버튼').map(item => item.route), ['components/buttons']);
  assert.deepEqual(searchDocuments(list, '표시 버튼').map(item => item.route), ['components/spinner']);
  assert.deepEqual(searchDocuments(list, 'Button 달력'), []);
});
