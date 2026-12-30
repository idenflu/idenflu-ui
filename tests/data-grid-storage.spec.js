const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const fixture = (initial = {}) => `
  const rows = Array.from({length: 40}, (_, index) => ({
    id: 'row-' + index, team: '기획팀', vendor: '업체' + index % 3, sum: index, note: '내부 메모', code: index % 4
  }));
  const columns = Object.entries({team:'부서', vendor:'거래처', sum:'금액', note:'메모', code:'코드'})
    .map(([id, header]) => ({id, header, width:150, accessor: row => row[id]}));
  const requests = window.requests = [];
  export default function App() {
    const [props, set] = React.useState({ storageKey:'orders:one', ...${JSON.stringify(initial)} });
    const [epoch, remount] = React.useReducer(i => i + 1, 0);
    window.setGrid = patch => set(previous => ({...previous, ...patch}));
    window.restoreDefaults = () => { ui.clearDataGridStorage(props.storageKey); remount(); };
    const {remote, allowed, ...grid} = props;
    const visibleToUser = allowed ? columns.filter(column => allowed.includes(column.id)) : columns;
    const server = remote ? {
      rowCount: 40, request: {query:'', filters:{}, page:2, pageSize:10, sortModel:[{columnId:'code',direction:'desc'}]},
      onRequestChange: next => requests.push(next)
    } : undefined;
    return <ui.DataGrid key={epoch} label="발주" rows={remote ? rows.slice(10,20) : rows} columns={visibleToUser}
      getRowId={row => row.id} columnMenu selectable reorderable server={server} {...grid} />;
  }
`;

const mount = (page, initial) => mountPackage(page, fixture(initial), {strict:true, width:'1000px'});
const grid = page => page.getByRole('group', {name:'발주', exact:true});
const header = (page, id) => page.locator('thead th[data-grid-column="' + id + '"]');
const size = page => page.getByRole('combobox', {name:/^페이지당 행 수/});
const density = page => page.getByRole('button', {name:'촘촘한 행 간격', exact:true});
const read = (page, user = 'one') => page.evaluate(id => localStorage.getItem('ids:data-grid:orders:' + id), user);
const switchKey = (page, id) => page.evaluate(key => window.setGrid({storageKey:'orders:' + key}), id);
const columnAction = async (page, name, action) => {
  await page.getByRole('button', {name:name + ' 열 설정', exact:true}).click();
  await page.getByRole('menuitem', {name:action, exact:true}).click();
};
const press = (page, name) => page.getByRole('button', {name, exact:true}).press('Enter');

test('a new visit restores all eight grid settings in order, without the search, selection or collapsed rows @theme', async ({page}) => {
  const errors = await mount(page);
  await page.getByRole('button', {name:'금액 열 이동'}).press('Space');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Space');
  await page.getByRole('separator', {name:'금액 열 너비'}).press('ArrowRight');
  await columnAction(page, '코드', '앞쪽에 고정');
  await columnAction(page, '메모', '열 숨기기');
  await density(page).click();
  await size(page).click();
  await page.getByRole('option', {name:'20개', exact:true}).click();
  await press(page, '거래처');
  await page.getByRole('button', {name:'금액', exact:true}).click({modifiers:['Shift']});
  await page.evaluate(() => window.setGrid({rowGrouping:{columnIds:['team','vendor'], aggregates:{sum:'sum'}}}));
  const team = page.getByRole('button', {name:'기획팀', exact:true});
  await expect(team).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('checkbox', {name:'row-0 선택', exact:true}).check();
  await page.getByRole('searchbox', {name:'검색', exact:true}).fill('내부 메모');
  await team.click();
  await expect(team).toHaveAttribute('aria-expanded', 'false');
  await expect.poll(() => read(page)).toContain('vendor');
  const settings = await read(page);
  expect(settings).not.toMatch(/내부 메모|기획팀|row-0|collapsedGroupIds|selectedRowIds|aggregates|query|filters/);
  expect(errors).toEqual([]);

  // A fresh JS context on the same origin, without the app supplying its own grouping.
  const reloaded = await mount(page);
  await expect(grid(page)).toHaveAttribute('data-density','compact');
  await expect(size(page)).toContainText('20개');
  await expect(header(page,'code')).toHaveAttribute('data-pinned','start');
  expect(await page.locator('thead th[data-grid-column]').evaluateAll(cells => cells.map(c => c.dataset.gridColumn)))
    .toEqual(['code','team','sum','vendor']);
  await expect(page.getByRole('separator', {name:'금액 열 너비'})).toHaveAttribute('aria-valuenow','160');
  await expect(header(page,'vendor')).toHaveAttribute('aria-sort','ascending');
  await expect(header(page,'vendor')).toContainText('1');
  await expect(header(page,'sum')).toContainText('2');
  await expect(team).toHaveAttribute('aria-expanded','true');
  await expect(page.locator('[data-grid-group-toggle]').nth(1)).toContainText('업체0');
  await expect(page.getByRole('searchbox', {name:'검색', exact:true})).toHaveValue('');
  await expect(page.getByRole('checkbox', {name:'row-0 선택', exact:true})).not.toBeChecked();
  expect(reloaded).toEqual([]);
});

test('switching users never writes the previous settings to a new key and reset leaves other views intact', async ({page}) => {
  const errors = await mount(page, {persist:['density']});
  await page.evaluate(() => localStorage.setItem('orders:one','named view'));
  await columnAction(page, '메모', '열 숨기기');
  await density(page).click();
  await expect.poll(() => read(page)).toContain('compact');
  expect(await read(page)).not.toContain('note');
  await switchKey(page,'two');
  await expect(grid(page)).toHaveAttribute('data-density','default');
  await expect(header(page,'note')).toBeVisible();
  expect(await read(page,'two')).toBeNull();
  await density(page).click();
  await expect.poll(() => read(page,'two')).toContain('compact');
  await switchKey(page,'three');
  await expect(grid(page)).toHaveAttribute('data-density','default');
  await switchKey(page,'one');
  await expect(grid(page)).toHaveAttribute('data-density','compact');
  await expect(header(page,'note')).toBeVisible();
  await page.evaluate(() => window.restoreDefaults());
  await expect(grid(page)).toHaveAttribute('data-density','default');
  await mount(page);
  await expect(grid(page)).toHaveAttribute('data-density','default');
  expect(await read(page)).toBeNull();
  expect(await read(page,'two')).toContain('compact');
  expect(await page.evaluate(() => localStorage.getItem('orders:one'))).toBe('named view');
  expect(errors).toEqual([]);
});

test('a saved configuration cannot bring back revoked columns or reveal new hidden columns', async ({page}) => {
  await mount(page, {allowed:['team','vendor','sum','note']});
  await columnAction(page, '메모', '열 숨기기');
  await columnAction(page, '거래처', '앞쪽에 고정');
  await press(page, '거래처');
  await page.evaluate(() => window.setGrid({rowGrouping:{columnIds:['vendor','team']}}));
  await expect.poll(() => read(page)).toContain('vendor');
  const errors = await mount(page, {allowed:['team','sum','note','code'],defaultHiddenColumnIds:['code']});
  await expect(page.locator('[data-grid-group-toggle]').first()).toHaveText('기획팀');
  await expect(header(page,'sum')).toBeVisible();
  await expect(header(page,'code')).toHaveCount(0);
  await expect(header(page,'note')).toHaveCount(0);
  await expect(header(page,'vendor')).toHaveCount(0);
  await press(page, '표시 열');
  await expect(page.getByRole('checkbox', {name:'거래처'})).toHaveCount(0);
  await expect(page.getByRole('checkbox', {name:'코드'})).not.toBeChecked();
  expect(errors).toEqual([]);
});

test('corrupt or inaccessible browser storage leaves the grid usable', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('ids:data-grid:orders:one', '{'));
  const errors = await mount(page);
  await expect(grid(page)).toHaveAttribute('data-density','default');
  await density(page).click();
  await expect(grid(page)).toHaveAttribute('data-density','compact');
  await page.evaluate(() => {
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Storage blocked', 'SecurityError'); },
    });
  });
  await switchKey(page,'two');
  await expect(grid(page)).toHaveAttribute('data-density','default');
  await press(page, '금액');
  await expect(header(page,'sum')).toHaveAttribute('aria-sort','ascending');
  await page.evaluate(() => window.restoreDefaults());
  await expect(header(page,'sum')).toHaveAttribute('aria-sort','none');
  expect(errors).toEqual([]);
});

test('stored conditions cannot replace server requests or values supplied by the app', async ({page}) => {
  await mount(page);
  await density(page).click();
  await press(page, '거래처');
  await size(page).click();
  await page.getByRole('option', {name:'20개', exact:true}).click();
  await expect.poll(() => read(page)).toContain('vendor');
  const errors = await mount(page, {remote:true, density:'default', hiddenColumnIds:['note']});
  await expect(header(page,'code')).toHaveAttribute('aria-sort','descending');
  await expect(header(page,'vendor')).toHaveAttribute('aria-sort','none');
  await expect(grid(page)).toHaveAttribute('data-density','default');
  await expect(header(page,'note')).toHaveCount(0);
  await expect(size(page)).toContainText('10개');
  expect(await page.evaluate(() => window.requests)).toEqual([]);
  await press(page, '금액');
  expect(await page.evaluate(() => window.requests)).toEqual([
    {query:'', filters:{}, sortModel:[{columnId:'sum',direction:'asc'}], page:1, pageSize:10},
  ]);
  await expect(header(page,'code')).toHaveAttribute('aria-sort','descending');
  expect(errors).toEqual([]);
});

test('controlled sorting stores only ordered column ids and directions, even when the app attaches metadata', async ({page}) => {
  const errors = await mount(page);
  await page.evaluate(() => {
    // Structural typing allows the app to keep additional information on a sort item.
    const metadata = {name:'내부 정보'};
    metadata.owner = metadata;
    window.setGrid({sortModel:[{columnId:'sum',direction:'desc',metadata}]});
  });
  await expect(header(page,'sum')).toHaveAttribute('aria-sort','descending');
  await expect.poll(() => read(page)).toContain('sortModel');
  expect(JSON.parse(await read(page)).sortModel).toEqual([{columnId:'sum',direction:'desc'}]);
  expect(errors).toEqual([]);
});
