const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `export default function () {
  return <ui.Accordion>
    <ui.AccordionItem title="공유 범위"><p>팀원에게만 <a href="#guide">공유</a>됩니다.</p><ui.Button>변경</ui.Button></ui.AccordionItem>
    <ui.AccordionItem title="여러 팀이 함께 쓰는 프로젝트의 공개 범위와 담당자를 바꾸면 알림을 받는 사람도 함께 바뀝니다">알림 안내</ui.AccordionItem>
  </ui.Accordion>;
}`;
const box = locator => locator.evaluate(element => { const { x, y, width, height, right, bottom } = element.getBoundingClientRect(); return { x, y, width, height, right, bottom }; });

// #213: only the 22px line of text answered, although the row is 55px tall.
test('the whole row between the lines opens and closes an item', { tag: ['@mobile'] }, async ({ page }) => {
  expect(await mountPackage(page, source, { width: '280px' })).toEqual([]);
  for (const item of await page.locator('.idsAccordion-item').all()) {
    const row = await box(item);
    // The last pixel of the row is its line.
    for (const [x, y] of [[row.x + 1, row.y + 1], [row.right - 1, row.y + 1], [row.x + 1, row.bottom - 2], [row.right - 1, row.bottom - 2]]) {
      await page.mouse.click(x, y);
      await expect(item).toHaveAttribute('open', '');
      await page.mouse.click(x, row.y + 1);
      await expect(item).not.toHaveAttribute('open', '');
    }
    expect(await box(item.locator('summary'))).toMatchObject({ x: row.x, y: row.y, width: row.width, height: row.height - 1 });
  }
});

test('the larger header keeps the spacing of closed and open items', async ({ page }) => {
  expect(await mountPackage(page, source, { width: '400px', css: 'p { margin: 14px 0; }' })).toEqual([]);
  const item = page.locator('.idsAccordion-item').first(), row = await box(item);
  expect(row.height).toBe(55);
  const title = await box(item.locator('.idsAccordion-title'));
  expect([title.x - row.x, title.y - row.y, title.height]).toEqual([12, 16, 22]);
  await item.locator('summary').click();
  const [text, button, open] = [await box(item.locator('p')), await box(item.getByRole('button')), await box(item)];
  // Margins of the content still collapse with the 16px below the title.
  expect(text.y - title.bottom).toBe(16);
  expect(text.x - row.x).toBe(12);
  expect(row.right - text.right).toBe(44);
  expect(open.bottom - button.bottom).toBeGreaterThanOrEqual(17);
  expect((await box(page.locator('.idsAccordion-item').nth(1))).y).toBe(open.bottom);

  await item.locator('p').click({ position: { x: 5, y: 5 } });
  await item.getByRole('button').click();
  await expect(item).toHaveAttribute('open', '');
});
