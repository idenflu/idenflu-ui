const { test, expect } = require('@playwright/test');

// #347: the search examples on the TreeGrid page.
const open = async (page, section) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`/index.html#/components/tree-grid?section=${section}`);
  const area = page.locator(`#${section}`);
  await expect(area.getByRole('treegrid')).toBeVisible();
  return area;
};
const names = area => area.getByRole('treegrid').locator('tbody tr').evaluateAll(rows => rows.map(item => `${item.getAttribute('aria-level')} ${(item.querySelector('.idsTreeGrid-name') ?? item.cells[0]).textContent.trim()}`));

test('teams with one name show below their own units and the open units come back @theme @mobile', async ({ page }) => {
  const area = await open(page, 'tree-grid-search');
  const field = area.getByRole('searchbox', { name: '조직 검색' });
  const before = await names(area);
  await field.fill('운영');
  await expect.poll(() => names(area)).toEqual(['1 본사', '2 제품본부', '3 운영팀', '2 경영지원본부', '3 운영팀', '1 부산지사', '2 운영팀']);
  await expect(area.getByText('펼친 행 ID: hq · 선택 1개')).toBeVisible();
  await area.getByRole('button', { name: /^인원/ }).click();
  await expect.poll(() => names(area)).toEqual(['1 부산지사', '2 운영팀', '1 본사', '2 경영지원본부', '3 운영팀', '2 제품본부', '3 운영팀']);
  await expect(area.locator('tbody tr').nth(1)).toHaveAttribute('aria-setsize', '1');
  await field.fill('없는 이름');
  await expect(area.getByRole('gridcell', { name: '검색 결과가 없습니다.' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await field.fill('');
  await area.getByRole('button', { name: /^인원/ }).click();
  await area.getByRole('button', { name: /^인원/ }).click();
  await expect.poll(() => names(area)).toEqual(before);
});

test('Hangul composed letter by letter keeps the results between syllables', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'The composition is driven over the Chromium protocol.');
  const area = await open(page, 'tree-grid-search');
  await area.getByRole('searchbox', { name: '조직 검색' }).focus();
  const client = await page.context().newCDPSession(page);
  const compose = text => client.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length });
  await compose('개');
  await expect.poll(() => names(area)).toEqual(['1 본사', '2 제품본부', '3 개발팀']);
  await client.send('Input.insertText', { text: '개' });
  await compose('ㅂ');
  await expect(area.getByRole('searchbox')).toHaveValue('개ㅂ');
  expect(await names(area)).toEqual(['1 본사', '2 제품본부', '3 개발팀']);
  await compose('발');
  await client.send('Input.insertText', { text: '발' });
  await expect(area.getByRole('searchbox')).toHaveValue('개발');
  expect(await names(area)).toEqual(['1 본사', '2 제품본부', '3 개발팀']);
});

test('the keyboard moves through the results and closes a path @mobile', async ({ page }) => {
  const area = await open(page, 'tree-grid-search');
  const field = area.getByRole('searchbox', { name: '조직 검색' });
  await field.fill('영업');
  await expect.poll(() => names(area)).toEqual(['1 부산지사', '2 영업팀']);
  await area.getByRole('rowheader').first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(area.getByRole('row', { name: /영업팀/ }).getByRole('rowheader')).toBeFocused();
  await expect(area.getByRole('row', { name: /영업팀/ })).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => names(area)).toEqual(['1 부산지사']);
});

test('a search names the units it could not look into and asks for none of them', async ({ page }) => {
  const area = await open(page, 'tree-grid-lazy');
  const field = area.getByRole('searchbox', { name: '받은 조직에서 검색' });
  await field.fill('영업');
  await expect(area.getByRole('gridcell', { name: '받은 조직에는 일치하는 항목이 없습니다.' })).toBeVisible();
  await expect(area.getByText(/검색에서 빠진 조직: 본사, 부산지사, 대전지사, 제주지사/)).toBeVisible();
  await expect(area.getByText('보낸 요청 0건')).toBeVisible();
  await field.fill('');
  await area.getByRole('row', { name: /부산지사/ }).getByRole('button').click();
  // The answer arrives while the search is on and passes through it.
  await field.fill('영업');
  await expect.poll(() => names(area)).toEqual(['1 부산지사', '2 영업팀']);
  await expect(area.getByText(/검색에서 빠진 조직: 본사, 대전지사, 제주지사/)).toBeVisible();
  await expect(area.getByText('보낸 요청 1건')).toBeVisible();
});
