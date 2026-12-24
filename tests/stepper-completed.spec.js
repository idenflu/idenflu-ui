const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #177: the completed text reaches the accessibility tree without changing the layout.
test('completed steps are named in the accessibility tree and keep their size', { tag: ['@mobile'] }, async ({ page }) => {
  expect(await mountPackage(page, `export default function () {
    return <ui.Stepper aria-label="등록 단계" steps={['기본 정보', '하위 유닛', '검토']} currentStep={1} />;
  }`, { width: '100%' })).toEqual([]);
  const list = page.getByRole('list', { name: '등록 단계' });
  await expect(list).toMatchAriaSnapshot(`
    - list "등록 단계":
      - listitem: 기본 정보 완료
      - listitem: 하위 유닛
      - listitem: 검토
  `);
  await expect(list.getByRole('listitem').nth(1)).toHaveAttribute('aria-current', 'step');
  // Font files for the label characters load on first use, so wait for them before measuring.
  await list.locator('.idsStepper-label').evaluateAll(labels => Promise.all(labels.map(label => {
    const { fontFamily, fontSize, fontWeight } = getComputedStyle(label);
    return document.fonts.load(`${fontWeight} ${fontSize} ${fontFamily}`, label.textContent);
  })));
  const measure = () => list.evaluate(element => [element, ...element.querySelectorAll('li, .idsStepper-counter, .idsStepper-label')]
    .map(node => { const { x, y, width, height } = node.getBoundingClientRect(); return [x, y, width, height, node.scrollWidth, node.scrollHeight]; }));
  const withText = await measure();
  await list.evaluate(element => element.querySelectorAll('.idsStepper-status').forEach(node => node.remove()));
  expect(await measure()).toEqual(withText);
});
