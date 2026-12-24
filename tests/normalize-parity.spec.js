const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #215: normalize.css is optional, so no component may rely on its box model or margins.
const source = `
  import { PlusIcon } from './dist/icons/index.js';
  const options = [{value: 'design', label: '디자인'}, {value: 'develop', label: '개발'}, {value: 'plan', label: '기획'}];
  const tree = [{value: 'root', label: '프로젝트', children: options}];
  const items = [{value: 'one', label: '기본', content: '기본 정보'}, {value: 'two', label: '기록', content: '변경 기록'}];
  const rows = Array.from({length: 3}, (_, index) => ({id: 'row' + index, name: '프로젝트 ' + index, team: 'design', budget: index * 1000}));
  const columns = [
    {id: 'name', header: '이름', accessor: row => row.name, filter: 'text', editable: true, sortable: true},
    {id: 'team', header: '팀', accessor: row => row.team, filter: 'select', filterOptions: options},
    {id: 'teams', header: '참여 팀', accessor: row => row.team, filter: 'multi-select', filterOptions: options},
    {id: 'budget', header: '예산', accessor: row => row.budget, filter: 'number', align: 'end'},
  ];
  const fields = {
    text: <ui.TextField label="이름" helperText="도움말" clearable defaultValue="프로젝트" />,
    affix: <ui.TextField label="주소" prefix="https://" suffix="원" error="확인해주세요." required />,
    area: <ui.TextArea label="설명" helperText="도움말" />,
    number: <ui.NumberField label="금액" defaultValue="1000" grouping />,
    select: <ui.Select label="팀" options={options} defaultValue="design" clearable />,
    search: <ui.SearchSelect label="팀 검색" options={options} />,
    multi: <ui.MultiSelect label="참여 팀" options={options} defaultValue={['design', 'plan']} />,
    inline: <ui.MultiSelect label="태그" presentation="inline" options={options} defaultValue={['design']} />,
    treeSelect: <ui.TreeSelect label="위치" items={tree} />,
    date: <ui.DatePicker label="일자" defaultValue="2026-11-12" />,
    range: <ui.DateRangePicker label="기간" defaultValue={['2026-11-12', '2026-11-14']} />,
    time: <ui.TimePicker label="시각" defaultValue="09:00" />,
    dateTime: <ui.DateTimePicker label="일시" />,
    file: <ui.FileUpload label="첨부 파일" />,
    slider: <ui.Slider label="비율" defaultValue={50} />,
  };
  const others = {
    button: <div className="row"><ui.Button>저장</ui.Button><ui.Button variant="outline" loading>저장</ui.Button><ui.IconButton label="추가"><PlusIcon /></ui.IconButton></div>,
    buttonGroup: <ui.ButtonGroup aria-label="동작"><ui.Button variant="outline">이전</ui.Button><ui.Button variant="outline">다음</ui.Button></ui.ButtonGroup>,
    selection: <><ui.Checkbox label="동의" defaultChecked description="설명" /><ui.Radio label="선택" /><ui.Switch label="알림" defaultChecked /></>,
    group: <ui.CheckboxGroup label="팀" helperText="도움말" defaultValue={['design']}><ui.Checkbox label="디자인" value="design" /><ui.Checkbox label="개발" value="develop" /></ui.CheckboxGroup>,
    radios: <ui.RadioGroup label="한 팀" defaultValue="design"><ui.Radio label="디자인" value="design" /><ui.Radio label="개발" value="develop" /></ui.RadioGroup>,
    badge: <div className="row"><ui.Badge color="success">완료</ui.Badge><ui.Chip>필터</ui.Chip><ui.Chip onClose={() => {}}>삭제</ui.Chip><ui.Avatar>김</ui.Avatar></div>,
    alert: <ui.Alert severity="warning"><ui.AlertTitle>확인</ui.AlertTitle>입력 내용을 확인해주세요.</ui.Alert>,
    progress: <><ui.Progress value={60} max={100} aria-label="진행률" /><ui.CircleProgress value={60} label="전체" /><ui.SegmentedProgress value={2} total={4} label="단계" /><ui.Spinner label="로딩" /></>,
    skeleton: <ui.Skeleton style={{width: 120, height: 16}} />,
    card: <ui.Card><ui.CardTitle>프로젝트</ui.CardTitle><ui.CardDescription>작업 설명</ui.CardDescription></ui.Card>,
    accordion: <ui.Accordion><ui.AccordionItem title="공유 범위" open>팀원에게만 공유됩니다.</ui.AccordionItem></ui.Accordion>,
    list: <ui.List><ui.ListItem>디자인 시스템</ui.ListItem></ui.List>,
    selectableList: <ui.SelectableList aria-label="프로젝트"><ui.SelectableListItem aria-current>디자인 시스템</ui.SelectableListItem></ui.SelectableList>,
    pagination: <ui.Pagination page={1} pageCount={9} onPageChange={() => {}} />,
    stepper: <ui.Stepper steps={['기본 정보', '검토']} currentStep={1} />,
    slides: <ui.Slides slides={['첫 번째 내용', '두 번째 내용']} />,
    tabs: <ui.Tabs label="상세 탭" items={items} />,
    segmented: <ui.Segmented label="보기" options={options} />,
    tree: <ui.Tree label="트리" items={tree} defaultExpanded={['root']} />,
    divider: <ui.Divider label="상세 정보" />,
    code: <ui.CodeBlock code="const total = 1;" language="ts" copy />,
    empty: <ui.EmptyState title="결과 없음" description="조건을 바꿔 보세요." />,
    toast: <ui.Toast onClose={() => {}}>저장했습니다.</ui.Toast>,
    grid: <ui.DataGrid label="프로젝트 목록" columns={columns} rows={rows} getRowId={row => row.id} selectable defaultSelectedRowIds={['row1']} showColumnVisibility showColumnFilterToggle exportable exportFormats={['csv', 'xlsx']} pagination onCellEdit={() => {}} />,
  };
  const sizes = Object.fromEntries(['sm', 'lg'].map(size => ['size-' + size, <>
    <div className="row"><ui.Button size={size}>저장</ui.Button><ui.Chip size={size} onClose={() => {}}>삭제</ui.Chip><ui.Avatar size={size}>김</ui.Avatar></div>
    <ui.TextField size={size} label="이름" /><ui.NumberField size={size} label="금액" /><ui.Select size={size} label="팀" options={options} />
    <ui.MultiSelect size={size} label="태그" presentation="inline" options={options} defaultValue={['design']} /><ui.DatePicker size={size} label="일자" />
    <ui.Checkbox size={size} label="동의" /><ui.Switch size={size} label="알림" /><ui.Segmented size={size} label="보기" options={options} /><ui.Slider size={size} label="비율" />
  </>]));
  const surfaces = {
    filterBar: <ui.FilterBar label="조건" filtersLabel="적용된 조건" filters={[{id: 'team', label: '팀', value: '디자인'}]} onFilterRemove={() => {}} onFiltersClear={() => {}} actions={<ui.Button type="submit">조회</ui.Button>}>
      <ui.Grid columns={2} gap={12}><ui.TextField label="작업명" /><ui.Select label="팀" options={options} /></ui.Grid>
    </ui.FilterBar>,
    table: <ui.TableContainer label="작업"><ui.Table><ui.TableHeader><ui.TableRow><ui.TableHeaderCell>이름</ui.TableHeaderCell></ui.TableRow></ui.TableHeader><ui.TableBody><ui.TableRow><ui.TableCell>디자인 시스템</ui.TableCell></ui.TableRow></ui.TableBody></ui.Table></ui.TableContainer>,
    emptyGrid: <ui.DataGrid label="빈 목록" columns={columns} rows={[]} getRowId={row => row.id} />,
  };
  const popups = {
    menu: <ui.DropdownMenu trigger={<ui.Button>작업</ui.Button>}><ui.DropdownMenuItem value="edit">수정</ui.DropdownMenuItem></ui.DropdownMenu>,
    popover: <ui.Popover trigger={<ui.Button>상세</ui.Button>} label="상세 정보">프로젝트 정보</ui.Popover>,
  };
  const shown = {...fields, ...others, ...sizes, ...surfaces, ...popups};
  window.cases = Object.keys(shown);
  export default function () {
    return <>{Object.entries(shown).map(([name, element]) => <section key={name} data-case={name}>{element}</section>)}</>;
  }
`;
// The app decides the line height of its own text, such as the content of a tab, and lines up
// inline controls. The browser rounds the baseline of a button differently per page.
const css = `
  body { font: 14px/22px sans-serif; }
  section { display: flow-root; margin-bottom: 24px; min-height: 20px; }
  .row { display: flex; align-items: center; gap: 8px; }
`;

const addNormalize = page => page.evaluate(() => new Promise(done => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/packages/react/dist/normalize.css', onload: () => done() });
  document.head.prepend(link);
}));
const mount = async (page, source, normalize) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await mountPackage(page, source, { css, width: '720px' })).toEqual([]);
  if (normalize) await addNormalize(page);
};

// Every visible package element: its class, then its place in the case and its size.
const measure = (page, name) => page.evaluate(async name => {
  const frame = () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  await frame();
  const scopes = [...document.querySelectorAll(name ? `[data-case="${name}"]` : '[data-case]')];
  return scopes.flatMap(scope => {
    const origin = scope.getBoundingClientRect();
    return [...scope.querySelectorAll('[class*="ids"]')].filter(element => element.offsetWidth && !element.closest('svg, .idsSpinner-root')).map(element => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { name: `${scope.dataset.case} · ${element.getAttribute('class')}`, box: [x - origin.x, y - origin.y, width, height] };
    });
  });
}, name);

const byLabel = (scope, name) => scope.getByRole('button', { name, exact: true });
// How each case shows the parts that stay hidden until someone uses it.
const opened = {
  select: scope => scope.getByRole('combobox').click(),
  search: scope => scope.getByRole('combobox').click(),
  multi: scope => scope.getByRole('combobox').click(),
  treeSelect: scope => scope.getByRole('combobox').click(),
  date: scope => scope.locator('.idsField-action').click(),
  range: scope => scope.locator('.idsField-action').click(),
  time: scope => scope.locator('.idsField-action').click(),
  dateTime: scope => scope.locator('.idsField-action').click(),
  menu: scope => byLabel(scope, '작업').click(),
  popover: scope => byLabel(scope, '상세').click(),
  grid: async scope => {
    await byLabel(scope, '컬럼 필터').click();
    await scope.locator('.idsDataGrid-editButton').first().click();
  },
};

/** Lists the elements whose place or size depends on normalize.css. */
async function differences(page, source, read) {
  const results = [];
  for (const normalize of [false, true]) {
    await mount(page, source, normalize);
    results.push(await read());
  }
  const [plain, normalized] = results;
  expect(plain.length).toBeGreaterThan(0);
  expect(plain.map(item => item.name)).toEqual(normalized.map(item => item.name));
  const text = box => box.map(value => value.toFixed(1)).join(' ');
  return plain.flatMap(({ name, box }, index) => {
    const other = normalized[index].box;
    return box.some((value, side) => Math.abs(value - other[side]) > 0.5) ? `${name} · ${text(box)} → ${text(other)}` : [];
  });
}

test('components keep their size and place without normalize.css', { tag: ['@mobile'] }, async ({ page }) => {
  expect(await differences(page, source, () => measure(page))).toEqual([]);
});

test('open popups and cell editing keep their size without normalize.css', async ({ page }) => {
  expect(await differences(page, source, async () => {
    const items = [];
    for (const [name, open] of Object.entries(opened)) {
      await open(page.locator(`[data-case="${name}"]`));
      items.push(...await measure(page, name));
      await page.keyboard.press('Escape');
    }
    return items;
  })).toEqual([]);
});

test('modal surfaces keep their size without normalize.css', { tag: ['@mobile'] }, async ({ page }) => {
  for (const modal of [
    '<ui.Dialog aria-label="확인" defaultOpen><ui.DialogTitle>제목</ui.DialogTitle><ui.DialogContent><ui.TextField label="이름" /></ui.DialogContent><ui.DialogActions><ui.Button>저장</ui.Button></ui.DialogActions></ui.Dialog>',
    '<ui.Drawer aria-label="상세" defaultOpen><ui.DialogTitle>제목</ui.DialogTitle><ui.DialogContent>내용</ui.DialogContent></ui.Drawer>',
    `<ui.Dialog aria-label="검색" defaultOpen><ui.CommandPalette label="검색" items={[{id: 'home', label: '홈', group: '화면'}, {id: 'team', label: '팀', description: '구성원'}]} onSelect={() => {}} /></ui.Dialog>`,
  ]) expect(await differences(page, `export default function () { return <section data-case="modal">${modal}</section>; }`, () => measure(page))).toEqual([]);
});
