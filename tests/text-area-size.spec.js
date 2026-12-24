const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `export default () => <form>
  {[undefined, 'sm', 'md', 'lg'].map(size => <div key={size ?? 'default'} data-size-case={size ?? 'default'}>
    <ui.TextField label="제목" size={size} defaultValue="가" />
    <ui.TextArea label="설명" size={size} defaultValue="가" />
    <ui.TextArea label="오류" size={size} defaultValue="가" error="확인해주세요." rows={6} />
    <ui.TextArea label="비활성" size={size} defaultValue="가" disabled />
    <ui.TextArea label="읽기" size={size} defaultValue="가" readOnly />
  </div>)}
</form>;`;

// #219: a TextArea always used the 12px padding of md, 4px off its neighbours in sm and lg.
test('TextArea text starts where TextField text does in every size', async ({ page }) => {
  expect(await mountPackage(page, source, { width: '320px' })).toEqual([]);
  const result = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-size-case]')].map(group => [group.dataset.sizeCase,
    [...group.querySelectorAll('input, textarea')].map(input => {
      const style = getComputedStyle(input);
      return { start: parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth), font: `${style.fontSize}/${style.lineHeight}`, height: input.offsetHeight };
    })])));
  for (const [size, start] of [['sm', 9], ['md', 13], ['lg', 17], ['default', 13]]) {
    expect(result[size].map(input => input.start), size).toEqual([start, start, start, start, start]);
    expect(new Set(result[size].map(input => input.font)).size, size).toBe(1);
  }
  // The size keeps the minimum height, and rows still sets how many lines are visible.
  for (const size of ['sm', 'md', 'lg', 'default']) expect(result[size][1].height, size).toBe(104);
  expect(result.md[2].height).toBe(6 * 22 + 26);
  expect(result.sm[2].height).toBe(6 * 22 + 18);
  expect(result.default).toEqual(result.md);
});
