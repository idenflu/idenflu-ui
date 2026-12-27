const { test, expect } = require('@playwright/test');

test('a selected change record compares past values and returns focus when closed', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto('/index.html#/components/timeline');
  const section = page.locator('.idenflu-ui-section').filter({has:page.getByRole('heading', {name:'변경 전후 비교'})});
  const open = time => section.getByRole('button', {name:`${time} 변경 내용 비교`, exact:true});

  await open('11월 12일 14:30').focus();
  await page.keyboard.press('Enter');
  const panel = section.getByRole('region', {name:'11월 12일 14:30 이도윤 변경 비교', exact:true}).first();
  await expect(panel.getByRole('heading')).toBeFocused();
  await expect(panel).toContainText('12,000,000원');
  await expect(panel).toContainText('15,000,000원');
  await expect(panel).toContainText('마감일 · 추가');
  await expect(panel).toContainText('값 없음');
  await expect(panel).not.toContainText('프로젝트명');
  // A later change of the status does not rewrite this record.
  await expect(panel).not.toContainText('진행');
  await panel.getByRole('button', {name:'비교 닫기', exact:true}).press('Enter');
  await expect(panel).toHaveCount(0);
  await expect(open('11월 12일 14:30')).toBeFocused();

  await open('11월 20일 17:05').press('Enter');
  const latest = section.getByRole('region', {name:'11월 20일 17:05 박지우 변경 비교', exact:true}).first();
  await expect(latest).toContainText('담당자 · 삭제');
  await expect(latest).toContainText('남은 작업 · 변경');
  await expect(latest.getByRole('cell', {name:'0', exact:true})).toBeVisible();
  await expect(latest).toContainText('빈 값');
  // The comparison fits the section, so no value hides behind a horizontal scroll.
  const [panelBox, tableBox] = await Promise.all([latest.boundingBox(), latest.getByRole('table').boundingBox()]);
  expect(tableBox.width).toBeLessThanOrEqual(panelBox.width + 1);
  for (const cell of await latest.getByRole('cell').all()) {
    expect(await cell.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.keyboard.press('Escape');
  await expect(open('11월 20일 17:05')).toBeFocused();
});
