const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `
  const people = Array.from({length: 60}, (_, index) => ({id: 'p' + index, name: '프로젝트 ' + index, team: '디자인', budget: index}));
  export default function () {
    const [props, setProps] = React.useState({});
    window.setProps = next => setProps(next);
    const { count = 4, pinned, wide, ...rest } = props;
    const columns = [
      {id: 'name', header: '프로젝트', accessor: row => row.name, filter: 'text', pinned: pinned ? 'start' : undefined, width: wide ? 500 : undefined},
      {id: 'team', header: '담당 팀', accessor: row => row.team, width: wide ? 500 : undefined},
      {id: 'budget', header: '예산', accessor: row => row.budget, align: 'end', width: wide ? 500 : undefined},
    ];
    return <ui.DataGrid label="프로젝트" columns={columns} rows={people.slice(0, count)} getRowId={row => row.id} selectable defaultSelectedRowIds={['p1']} showColumnFilterToggle defaultPageSize={5} {...rest} />;
  }
`;
const mount = async (page, props = {}) => {
  expect(await mountPackage(page, source, { width: '1000px' })).toEqual([]);
  await setProps(page, props);
};
const setProps = async (page, props) => {
  await page.evaluate(props => window.setProps(props), props);
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
};
/** Every row next to its scroll area, with the cell drawn after the last column. */
const rows = page => page.locator('.idsDataGrid-table').evaluate(table => {
  const area = table.closest('.idsTable-scroll'), box = area.getBoundingClientRect();
  return {
    scrolls: area.scrollWidth > area.clientWidth, columns: [...table.tHead.rows[0].cells].map(cell => cell.offsetWidth),
    rows: [...table.rows].filter(row => !row.matches('.idsDataGrid-virtualSpacer')).map(row => {
      const last = row.cells[row.cells.length - 1], filler = getComputedStyle(row, '::after');
      return { gap: Math.round(box.left + area.clientWidth - row.getBoundingClientRect().right), width: Math.round(parseFloat(filler.width)), rest: Math.round(row.getBoundingClientRect().right - last.getBoundingClientRect().right),
        cells: row.cells.length, line: filler.borderBottomColor, lastLine: getComputedStyle(last).borderBottomColor };
    }),
  };
});

// #216: the header, lines and row states stopped after the last column.
test('a DataGrid with few columns draws its rows to the end edge', { tag: ['@theme'] }, async ({ page }) => {
  await mount(page);
  await page.getByRole('button', { name: '컬럼 필터' }).click();
  for (const props of [{}, { pinned: true }, { showColumnDividers: true, showSideBorders: true }, { count: 60, virtualized: true, maxHeight: 240 }, { hiddenColumnIds: ['team'] }, { columnWidths: { name: 120 } }]) {
    await setProps(page, props);
    const { columns, rows: measured, scrolls } = await rows(page);
    const name = JSON.stringify(props);
    expect(scrolls, name).toBe(false);
    expect(columns, name).toEqual([52, props.columnWidths ? 120 : 160, ...(props.hiddenColumnIds ? [160] : [160, 160])]);
    for (const row of measured) {
      expect(row.gap, name).toBe(0);
      expect(row.width, name).toBe(row.rest);
      expect(row.rest, name).toBeGreaterThan(400);
      expect(row.line, name).toBe(row.lastLine);
      // Only the real columns are cells.
      expect(row.cells, name).toBe(columns.length);
    }
  }
});

test('selection and hover cover the space after the last column', async ({ page }) => {
  await mount(page);
  const colors = () => page.locator('.idsDataGrid-table tbody tr').evaluateAll(all => all.map(row => [getComputedStyle(row).backgroundColor, getComputedStyle(row.cells[1]).backgroundColor, getComputedStyle(row, '::after').backgroundColor]));
  const row = page.locator('.idsDataGrid-table tbody tr').nth(2), box = await row.boundingBox();
  await page.mouse.move(box.x + box.width - 20, box.y + box.height / 2);
  const [, selected, hovered] = await colors();
  for (const [area, cell, filler] of [selected, hovered]) {
    expect(area).toBe(cell);
    expect(filler).toBe('rgba(0, 0, 0, 0)');
  }
  // The space belongs to the row, so pressing it does what pressing a cell does.
  await page.mouse.click(box.x + box.width - 20, box.y + box.height / 2);
  await expect(row).toHaveAttribute('data-selected', 'true');
});

test('columns wider than the DataGrid leave no extra space to scroll to', async ({ page }) => {
  await mount(page, { wide: true });
  const { columns, rows: measured, scrolls } = await rows(page);
  expect(scrolls).toBe(true);
  expect(columns).toEqual([52, 500, 500, 500]);
  for (const row of measured) expect(row).toMatchObject({ width: 0, rest: 0 });
});

// #217: the notice was centered on the columns and repeated in the footer.
test('the empty notice shows once, in the middle of the visible area', async ({ page }) => {
  await mount(page);
  const center = () => page.locator('.idsDataGrid-state').evaluate(state => {
    const box = state.getBoundingClientRect(), area = state.closest('.idsTable-scroll').getBoundingClientRect();
    return Math.round(box.x + box.width / 2 - area.x - area.width / 2);
  });
  const height = () => page.locator('.idsDataGrid-footer').evaluate(footer => footer.offsetHeight);
  const footer = await height();
  const status = page.getByRole('status');
  for (const [props, text] of [[{ count: 0 }, '등록된 데이터가 없습니다.'], [{ count: 0, emptyMessage: '새 프로젝트를 등록하세요.' }, '새 프로젝트를 등록하세요.'], [{ loading: true }, null], [{ query: '없는 값' }, '검색 결과가 없습니다.'], [{ error: '연결을 확인하세요.' }, null]]) {
    for (const wide of [false, true]) {
      await setProps(page, { ...props, wide });
      const name = JSON.stringify({ ...props, wide });
      if (wide) await page.locator('.idsDataGrid-scroll').evaluate(area => { area.scrollLeft = 300; });
      expect(Math.abs(await center()), name).toBeLessThanOrEqual(1);
      expect(await height(), name).toBe(footer);
      if (text) {
        await expect(status, name).toContainText(text);
        await expect(status, name).toHaveCSS('clip-path', 'inset(50%)');
        await expect(page.locator('.idsDataGrid-state').getByText(text), name).toBeVisible();
      }
    }
  }
  await setProps(page, {});
  await expect(status).toHaveCSS('clip-path', 'none');
});
