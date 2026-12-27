const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');
const { auditAxe } = require('./axe.cjs');

const items = [
  { value: 'no', label: '접수 번호', disabled: true },
  { value: 'client', label: '거래처명' },
  { value: 'owner', label: '담당자', description: '영업 1팀' },
  { value: 'address', label: '배송지 주소와 현장 출입 시 확인해야 하는 안내 사항을 함께 적은 긴 열 이름 ReallyLongUnbrokenColumnIdentifier_2026_12_27' },
  ...Array.from({ length: 16 }, (_, index) => ({ value: `extra-${index}`, label: `추가 정보 ${index + 1}` })),
];
const mount = (page, props = '', options) => mountPackage(page, `
  export default function () {
    const [value, setValue] = React.useState(['no', 'client']);
    return <><button>앞</button><ui.TransferList label="표시할 열" items={${JSON.stringify(items)}} value={value} onValueChange={setValue} ${props} />
      <output>{value.join(',')}</output></>;
  }
`, options);
const side = (page, name) => page.locator(`[data-side="${name}"]`);
const list = (page, name) => page.getByRole('listbox', { name });
const labels = async options => (await options.locator('.idsTransferList-label').allTextContents());

test('every state fits its width, keeps long names whole and passes axe', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  // Button colors would still be changing right after the theme switch.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [state, props] of [
    ['편집', 'required helperText="위에서 아래 순서로 표시합니다."'], ['읽기 전용', 'readOnly'], ['비활성', 'disabled'], ['오류', 'error="저장하지 못했습니다."'],
  ]) {
    const errors = await mount(page, props);
    await page.evaluate(() => { document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; });
    if (state === '편집') await side(page, 'source').getByRole('option', { name: /담당자/ }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), state).toBeLessThanOrEqual(page.viewportSize().width);
    const overflow = await page.locator('.idsTransferList-item, .idsTransferList-list').evaluateAll(nodes => nodes.filter(node => node.scrollWidth > node.clientWidth).length);
    expect(overflow, state).toBe(0);
    const { unexpected, incomplete } = await auditAxe(page, { include: '.idsTransferList-root' });
    expect({ unexpected, incomplete }, state).toEqual({ unexpected: [], incomplete: [] });
    await testInfo.attach(state, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
    expect(errors).toEqual([]);
  }
});

test('the lists stack by their own width, not by the screen', async ({ page }) => {
  const layout = () => page.evaluate(() => {
    const top = name => document.querySelector(`[data-side="${name}"] .idsTransferList-list`).getBoundingClientRect();
    return { source: top('source'), target: top('target') };
  });
  await mount(page);
  const wide = await layout();
  expect(wide.source.top).toBe(wide.target.top);
  expect(wide.source.height).toBe(wide.target.height);
  expect(Math.abs(wide.source.width - wide.target.width)).toBeLessThan(1);
  await mount(page, '', { width: '420px' });
  const narrow = await layout();
  expect(narrow.target.top).toBeGreaterThan(narrow.source.bottom);
  expect(narrow.target.width).toBe(420);
});

test('keyboard moves, orders and undoes without the mouse', async ({ page }) => {
  await mount(page);
  await page.getByRole('button', { name: '앞' }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('checkbox', { name: '선택 가능한 항목 모두 체크' })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.type('추가 정보 1');
  await page.keyboard.press('ArrowDown');
  const source = list(page, '선택 가능한 항목');
  await expect(source).toBeFocused();
  const ring = await source.locator('[data-active="true"]').evaluate(node => getComputedStyle(node).outlineStyle);
  expect(ring).toBe('solid');
  await page.keyboard.press('Space');
  await page.keyboard.press('Shift+ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('output')).toHaveText('no,client,extra-0,extra-9');
  await expect(source).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '검색 결과 6개 모두 추가' })).toBeFocused();
  const target = list(page, '선택한 항목');
  await target.focus();
  await page.keyboard.press('End');
  await page.keyboard.press('Alt+ArrowUp');
  await page.keyboard.press('Alt+ArrowUp');
  await expect(page.locator('output')).toHaveText('no,extra-9,client,extra-0');
  await expect(page.locator('.idsTransferList-status')).toHaveText('4개 중 2번째로 옮겼습니다.');
  const undo = page.getByRole('button', { name: '되돌리기' });
  await undo.focus();
  await page.keyboard.press('Enter');
  await expect(undo).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(page.locator('output')).toHaveText('no,client');
  // Nothing is left to undo, so focus does not fall to the document.
  await expect(target).toBeFocused();
});

test('the current item stays visible while keys move through a long list', async ({ page }) => {
  await mount(page);
  const source = list(page, '선택 가능한 항목');
  await source.focus();
  for (const key of ['End', 'ArrowUp', 'Home']) {
    await page.keyboard.press(key);
    const inside = await source.evaluate(node => {
      const area = node.getBoundingClientRect(), item = node.querySelector('[data-active="true"]').getBoundingClientRect();
      return item.top >= area.top - 0.5 && item.bottom <= area.bottom + 0.5;
    });
    expect(inside, key).toBe(true);
  }
});

test('a long disabled list scrolls from the keyboard but does not change', async ({ page }) => {
  await mount(page, 'disabled');
  const source = list(page, '선택 가능한 항목');
  await page.getByRole('button', { name: '앞' }).focus();
  await page.keyboard.press('Tab');
  await expect(source).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  await page.keyboard.press('End');
  await expect.poll(() => source.evaluate(node => node.scrollTop)).toBeGreaterThan(0);
  await expect(page.locator('output')).toHaveText('no,client');
  await expect(page.locator('[aria-selected="true"]')).toHaveCount(0);
});

test('Shift+click checks a range and the pressed button hands focus back', async ({ page }) => {
  await mount(page);
  const source = list(page, '선택 가능한 항목');
  await source.getByRole('option', { name: '추가 정보 1', exact: true }).click();
  await source.getByRole('option', { name: '추가 정보 3', exact: true }).click({ modifiers: ['Shift'] });
  await page.getByRole('button', { name: '체크한 항목 3개 추가' }).click();
  await expect(page.locator('output')).toHaveText('no,client,extra-0,extra-1,extra-2');
  await expect(source).toBeFocused();
  // The pointer was used last, so no keyboard ring appears.
  expect(await source.evaluate(node => node.matches(':focus-visible'))).toBe(false);
});

test('touch picks, moves and orders items at 320px', { tag: ['@mobile-only', '@mobile'] }, async ({ page }) => {
  await mount(page);
  await side(page, 'source').getByRole('option', { name: /담당자/ }).tap();
  await page.getByRole('button', { name: '체크한 항목 1개 추가' }).tap();
  await side(page, 'target').getByRole('option', { name: /담당자/ }).tap();
  await page.getByRole('button', { name: '체크한 항목 위로' }).tap();
  await expect(page.locator('output')).toHaveText('no,owner,client');
  const sizes = await page.locator('.idsTransferList-actions button, .idsTransferList-item').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height));
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(36);
});

test('Enter in a search neither submits the form nor adds data to it', async ({ page }) => {
  await mountPackage(page, `
    export default function () {
      const [log, setLog] = React.useState('');
      return <form onSubmit={event => { event.preventDefault(); setLog(JSON.stringify([...new FormData(event.currentTarget)])); }}>
        <ui.TransferList label="열" name="column" required items={${JSON.stringify(items)}} />
        <button>저장</button><button type="reset">초기화</button><output>{log}</output>
      </form>;
    }`);
  const search = page.getByRole('searchbox', { name: '선택 가능한 항목 검색' });
  await search.fill('담당');
  await search.press('Enter');
  await expect(page.locator('output')).toBeEmpty();
  await page.getByRole('button', { name: '저장' }).click();
  await expect(page.getByText('항목을 하나 이상 추가하세요.')).toBeVisible();
  await expect(list(page, '선택 가능한 항목')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: '저장' }).click();
  await expect(page.locator('output')).toHaveText('[["column","owner"]]');
  await page.getByRole('button', { name: '초기화' }).click();
  await expect(search).toHaveValue('');
  expect(await labels(side(page, 'target').getByRole('option'))).toEqual([]);
});

test('app classes and forced colors keep checks, disabled items and focus apart', async ({ page }) => {
  await mount(page, 'classNames={{ item: "app-item" }}', { css: '.app-item { background: #fff; color: #111; box-shadow: none; }' });
  const options = side(page, 'source').getByRole('option');
  await options.nth(0).click();
  await page.mouse.move(0, 0);
  const shot = index => options.nth(index).locator('.idsTransferList-check').screenshot();
  expect((await shot(0)).equals(await shot(2))).toBe(false);
  await page.emulateMedia({ forcedColors: 'active' });
  expect((await shot(0)).equals(await shot(2))).toBe(false);
  await list(page, '선택 가능한 항목').focus();
  await page.keyboard.press('ArrowDown');
  expect(await options.nth(1).evaluate(node => getComputedStyle(node).outlineStyle)).toBe('solid');
});
