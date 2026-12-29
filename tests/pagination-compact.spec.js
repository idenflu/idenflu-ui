const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `
  function Pages() {
    const [page, setPage] = React.useState(50);
    const [width, setWidth] = React.useState(640);
    window.setPanelWidth = setWidth;
    return <div style={{ width }}>
      <ui.Pagination aria-label="목록" page={page} pageCount={100} onPageChange={setPage} />
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span style={{ whiteSpace: 'nowrap' }}>합계</span>
        <ui.Pagination aria-label="내용 폭" page={page} pageCount={100} onPageChange={setPage} />
      </div>
      <ui.Pagination aria-label="두 페이지" page={1} pageCount={2} onPageChange={() => {}} />
    </div>;
  }
  export default () => <Pages />;
`;
const resize = (page, width) => page.evaluate(value => window.setPanelWidth(value), width);

test.beforeEach(async ({ page }) => page.setViewportSize({ width: 800, height: 700 }));

test('Pagination shortens a row that would wrap and returns to the numbers when it fits', async ({ page }) => {
  const errors = await mountPackage(page, source, { strict: true });
  for (const name of ['목록', '내용 폭']) {
    const nav = page.getByRole('navigation', { name, exact: true });
    const status = nav.getByRole('button', { name: '50 / 100, 페이지 바로 이동' });
    await resize(page, 640);
    await expect(nav.getByRole('button')).toHaveCount(9);
    await resize(page, 280);
    await expect(nav.getByRole('button')).toHaveCount(3);
    await expect(status).toHaveAttribute('aria-current', 'page');
    // One row, inside the panel.
    const tops = await nav.getByRole('button').evaluateAll(nodes => nodes.map(node => Math.round(node.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);
    expect(await nav.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
    expect((await nav.boundingBox()).height).toBe(36);
    await resize(page, 640);
    await expect(nav.getByRole('button')).toHaveCount(9);
  }
  // Room that only the compact row has, as beside a scrollbar that the taller row needs,
  // must not switch the rows forever.
  await page.evaluate(() => {
    window.rowChanges = 0;
    new MutationObserver(records => { window.rowChanges += records.length; })
      .observe(document.getElementById('root'), { subtree: true, attributes: true, attributeFilter: ['class'] });
  });
  await page.addStyleTag({ content: 'nav:not(.idsPagination-compact) { max-width: 300px; }' });
  await expect(page.locator('.idsPagination-compact')).toHaveCount(2);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.rowChanges)).toBeLessThan(10);
  await resize(page, 100);
  await expect(page.getByRole('navigation', { name: '두 페이지' }).getByRole('button')).toHaveCount(4);
  expect(errors).toEqual([]);
});

test('Pagination keeps focus and an open page field while its row changes', async ({ page }) => {
  const errors = await mountPackage(page, source);
  const nav = page.getByRole('navigation', { name: '목록', exact: true });
  const status = nav.getByRole('button', { name: /^\d+ \/ 100, 페이지 바로 이동$/ });
  const field = nav.getByRole('textbox', { name: '페이지 번호' });

  // A focused number is replaced by the control for the current page, and back.
  await nav.getByRole('button', { name: '51페이지' }).focus();
  await resize(page, 280);
  await expect(status).toBeFocused();
  await resize(page, 640);
  await expect(nav.getByRole('button', { name: '50페이지' })).toBeFocused();

  // Previous and next stay in place.
  const next = nav.getByRole('button', { name: '다음' });
  await next.focus();
  await resize(page, 280);
  await expect(status).toBeVisible();
  await expect(next).toBeFocused();
  await next.press('Enter');
  await expect(status).toHaveAccessibleName('51 / 100, 페이지 바로 이동');
  await expect(next).toBeFocused();

  // The compact control opens the same field.
  await status.press('Enter');
  await expect(field).toBeFocused();
  await field.fill('101');
  await field.press('Enter');
  await expect(nav.getByRole('alert')).toHaveText('1부터 100까지의 정수를 입력하세요.');
  await field.press('Escape');
  await expect(field).toHaveCount(0);
  await expect(status).toBeFocused();
  await status.press('Enter');
  await field.fill('100');
  await resize(page, 640);
  await expect(nav.getByRole('button', { name: '51페이지' })).toBeVisible();
  await expect(field).toHaveValue('100');
  await expect(field).toBeFocused();
  await resize(page, 280);
  await expect(field).toHaveValue('100');
  await expect(field).toBeFocused();
  await field.press('Enter');
  await expect(field).toHaveCount(0);
  await expect(status).toHaveAccessibleName('100 / 100, 페이지 바로 이동');
  await expect(status).toBeFocused();
  await expect(next).toBeDisabled();
  expect(errors).toEqual([]);
});
