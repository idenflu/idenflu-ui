const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `
  export default function () {
    const [memo, setMemo] = React.useState('');
    window.setMemo = setMemo;
    return <form style={{ width: 320 }}>
      <ui.TextArea label="고정" />
      <ui.TextArea label="기본" autoHeight />
      <ui.TextArea label="한 줄" autoHeight rows={1} maxRows={4} defaultValue="" />
      <ui.TextArea label="큰 크기" autoHeight rows={2} size="lg" />
      <ui.TextArea label="앱 상태" autoHeight rows={1} value={memo} onChange={event => setMemo(event.target.value)} />
      <ui.TextArea label="앱 스타일" autoHeight rows={1} style={{ minHeight: 200 }} />
      <button type="reset">초기화</button>
    </form>;
  }
`;
const lines = count => Array.from({ length: count }, (_, index) => `${index + 1}번째 줄`).join('\n');

test('autoHeight follows the text between rows and maxRows', async ({ page }) => {
  const errors = await mountPackage(page, source);
  const field = label => page.getByLabel(label, { exact: true });
  const height = label => field(label).evaluate(node => node.offsetHeight);
  // One line is 22px. The padding follows the size: 12px in md and 16px in lg, with 1px borders.
  expect(await Promise.all(['고정', '기본', '한 줄', '큰 크기'].map(height))).toEqual([104, 104, 48, 78]);
  await expect(field('고정')).toHaveCSS('resize', 'vertical');
  await expect(field('기본')).toHaveCSS('resize', 'none');

  await field('고정').fill(lines(8));
  await field('기본').fill(lines(8));
  expect(await height('고정')).toBe(104);
  expect(await height('기본')).toBe(8 * 22 + 26);
  // It shrinks with the text, but never below its first height.
  await field('기본').fill(lines(1));
  expect(await height('기본')).toBe(104);

  // Past maxRows the text scrolls inside.
  await field('한 줄').fill(lines(3));
  expect(await height('한 줄')).toBe(3 * 22 + 26);
  expect(await field('한 줄').evaluate(node => node.scrollHeight <= node.clientHeight)).toBe(true);
  await field('한 줄').fill(lines(9));
  expect(await height('한 줄')).toBe(4 * 22 + 26);
  expect(await field('한 줄').evaluate(node => node.scrollHeight > node.clientHeight)).toBe(true);

  // Values from the app, a narrower field and a form reset change the text without typing.
  await page.evaluate(value => window.setMemo(value), lines(5));
  await expect.poll(() => height('앱 상태')).toBe(5 * 22 + 26);
  await field('기본').fill('설비 점검 결과를 담당자에게 전달하고 다음 점검 일정을 함께 정리해 주세요. '.repeat(4).trim());
  const wide = await height('기본');
  await page.evaluate(() => { document.querySelector('form').style.width = '200px'; });
  expect(await height('기본')).toBeGreaterThan(wide);
  await page.getByRole('button', { name: '초기화' }).click();
  expect(await height('기본')).toBe(104);
  // App styles still win.
  expect(await height('앱 스타일')).toBe(200);
  expect(errors).toEqual([]);
});
