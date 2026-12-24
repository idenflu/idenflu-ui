const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #168: the two dates of a range are one value, so typing the first one is not a mistake yet.
const mount = (page, props) => mountPackage(page, `
  window.changes = [];
  export default function () {
    return <form style={{width: 360}} onSubmit={event => { event.preventDefault(); window.submitted = true; }}>
      <input aria-label="앞 항목" />
      <ui.DateRangePicker label="조회 기간" onValueChange={value => window.changes.push(value)} ${props} />
      <input aria-label="다음 항목" />
      <button>조회</button>
    </form>;
  }
`);
const start = page => page.getByRole('textbox', { name: '시작일' });
const end = page => page.getByRole('textbox', { name: '종료일' });
const error = page => page.locator('.idsField-error:not([hidden])');
const changes = page => page.evaluate(() => window.changes);
/** Waits for anything a blur could still draw before checking that no error appeared. */
const expectNoError = async page => {
  await page.waitForTimeout(50);
  await expect(error(page)).toHaveCount(0);
  await expect(start(page)).not.toHaveAttribute('aria-invalid', 'true');
};

test('a required range waits until both dates were visited', { tag: '@mobile' }, async ({ page, hasTouch }) => {
  const errors = await mount(page, 'required');
  const visit = locator => hasTouch ? locator.tap() : locator.click();
  await start(page).fill('2026-01-05');
  await page.keyboard.press('Tab');
  await expect(end(page)).toBeFocused();
  await expectNoError(page);
  await visit(start(page));
  await visit(end(page));
  await expectNoError(page);
  await page.keyboard.press('Shift+Tab');
  await expect(start(page)).toBeFocused();
  await expectNoError(page);
  expect(await changes(page)).toEqual([]);

  await visit(page.getByRole('textbox', { name: '다음 항목' }));
  await expect(error(page)).toHaveText('날짜를 입력해주세요.');
  await visit(end(page));
  await end(page).fill('2026-01-09');
  await expectNoError(page);
  await page.keyboard.press('Tab');
  await expectNoError(page);
  expect(await changes(page)).toEqual([['2026-01-05', '2026-01-09']]);
  expect(errors).toEqual([]);
});

test('a range moves to later dates start first, and leaving it reports a wrong order once', async ({ page }) => {
  await mount(page, "defaultValue={['2026-01-01', '2026-01-31']}");
  await start(page).fill('2026-02-01');
  await page.keyboard.press('Tab');
  await expectNoError(page);
  await end(page).fill('2026-02-28');
  await page.keyboard.press('Tab');
  await expectNoError(page);
  expect(await changes(page)).toEqual([['2026-02-01', '2026-02-28']]);

  await start(page).fill('2026-03-01');
  await page.keyboard.press('Tab');
  await expectNoError(page);
  await page.keyboard.press('Tab');
  await expect(error(page)).toHaveText('종료일은 시작일보다 빠를 수 없습니다.');
  await start(page).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('textbox', { name: '앞 항목' })).toBeFocused();
  await expect(error(page)).toBeVisible();
  expect(await changes(page)).toHaveLength(1);
});

test('Enter, submitting and calendar choices still check the range at once', async ({ page }) => {
  await mount(page, 'required');
  await start(page).fill('2026-01-05');
  await page.keyboard.press('Enter');
  await expect(error(page)).toHaveText('날짜를 입력해주세요.');

  await start(page).fill('2026-01-06');
  await expect(error(page)).toHaveCount(0);
  await page.keyboard.press('Tab');
  await page.getByRole('button', { name: '조회' }).click();
  await expect(error(page)).toHaveText('날짜를 입력해주세요.');
  expect(await page.evaluate(() => window.submitted)).toBeUndefined();

  await page.getByRole('button', { name: '달력 열기' }).click();
  await page.getByRole('button', { name: '2026년 1월 9일' }).click();
  await expect(error(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: '달력 열기' })).toBeFocused();
  expect(await changes(page)).toEqual([['2026-01-06', '2026-01-09']]);
});

test('an optional range still reports the first date before the second', async ({ page }) => {
  await mount(page, '');
  await start(page).fill('20260105');
  await page.keyboard.press('Tab');
  await expect(start(page)).toHaveValue('2026-01-05');
  expect(await changes(page)).toEqual([['2026-01-05', null]]);
  await end(page).fill('20260109');
  await page.keyboard.press('Tab');
  expect(await changes(page)).toEqual([['2026-01-05', null], ['2026-01-05', '2026-01-09']]);
  await expectNoError(page);
});
