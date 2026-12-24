const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const menu = `
  export default function () {
    const [count, setCount] = React.useState(14);
    window.setCount = setCount;
    return <div style={{ paddingTop: 0, height: window.pageHeight }}>
      <ui.DropdownMenu label="담당자" trigger={<ui.Button>담당자 변경</ui.Button>} onSelect={value => { window.selected = value; }}>
        {Array.from({ length: count }, (_, index) => <ui.DropdownMenuItem key={index} value={String(index + 1)}>{(index === 9 ? '홍길동' : '담당자 ' + (index + 1))}</ui.DropdownMenuItem>)}
      </ui.DropdownMenu>
    </div>;
  }
`;
const popover = body => `
  const options = Array.from({ length: 12 }, (_, index) => ({ value: String(index), label: '상태 ' + index }));
  export default function () {
    return <div style={{ paddingTop: 40 }}>
      <ui.Popover label="조회 조건" trigger={<ui.Button>조회 조건</ui.Button>}>${body}</ui.Popover>
      <ui.Button>다음</ui.Button>
    </div>;
  }
`;
const box = locator => locator.evaluate(element => {
  const { top, bottom, left, right, width, height } = element.getBoundingClientRect();
  return { top, bottom, left, right, width, height };
});
/** The element is painted: it is on screen and nothing cuts it off. */
const painted = locator => locator.evaluate(element => {
  const { top, bottom, left, width } = element.getBoundingClientRect();
  return [top + 2, bottom - 2].every(y => {
    const hit = document.elementFromPoint(left + width / 2, y);
    return element.contains(hit) || hit?.contains(element) && hit !== document.body && hit !== document.documentElement && !hit.matches('[role=menu], [role=dialog]');
  });
});

test('a menu longer than the screen stays inside it and keyboard moves reveal each item', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 400 });
  const errors = await mountPackage(page, menu);
  const trigger = page.getByRole('button', { name: '담당자 변경' });
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  const list = page.getByRole('menu', { name: '담당자' });
  const bounds = await box(list);
  expect(bounds.top).toBeGreaterThan((await box(trigger)).bottom);
  expect(bounds.bottom).toBeLessThanOrEqual(400 - 12);
  await expect(page.getByRole('menuitem', { name: '담당자 1', exact: true })).toBeFocused();
  for (const [key, name] of [['End', '담당자 14'], ['Home', '담당자 1'], ['ArrowUp', '담당자 14'], ['홍', '홍길동'], ['ArrowDown', '담당자 11']]) {
    if (key === '홍') await list.dispatchEvent('keydown', { key });
    else await page.keyboard.press(key);
    const item = page.getByRole('menuitem', { name, exact: true });
    await expect(item).toBeFocused();
    await expect.poll(() => painted(item), name).toBe(true);
  }
  // Scrolling inside the menu neither moves it nor the page.
  await list.hover();
  await page.mouse.wheel(0, 2000);
  await expect.poll(() => list.evaluate(element => element.scrollTop + element.clientHeight >= element.scrollHeight - 1)).toBe(true);
  expect(await box(list)).toEqual(bounds);
  await page.getByRole('menuitem', { name: '담당자 14' }).click();
  expect(await page.evaluate(() => window.selected)).toBe('14');
  // Opening again starts from the first item.
  await trigger.click();
  expect(await list.evaluate(element => element.scrollTop)).toBe(0);
  expect(errors).toEqual([]);
});

test('the limit follows the window and the number of items, and menus that fit are left alone', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 700 });
  await mountPackage(page, menu);
  const trigger = page.getByRole('button', { name: '담당자 변경' });
  await trigger.click();
  const list = page.getByRole('menu', { name: '담당자' });
  const natural = await box(list);
  const { bottom } = await box(trigger);
  expect(natural.top).toBe(bottom + 6);
  expect(natural.height).toBeGreaterThan(14 * 32);
  expect(await list.evaluate(element => [element.style.maxHeight, getComputedStyle(element).overflowY])).toEqual(['', 'visible']);

  await page.setViewportSize({ width: 800, height: 400 });
  await expect.poll(async () => (await box(list)).bottom).toBe(388);
  await page.setViewportSize({ width: 800, height: 700 });
  await expect.poll(() => box(list)).toEqual(natural);

  await page.setViewportSize({ width: 800, height: 400 });
  await expect.poll(async () => (await box(list)).bottom).toBe(388);
  await page.evaluate(() => window.setCount(3));
  await expect.poll(async () => (await box(list)).height).toBeLessThan(130);
  expect(await list.evaluate(element => [element.style.maxHeight, getComputedStyle(element).overflowY])).toEqual(['', 'visible']);
  await page.evaluate(() => window.setCount(20));
  await expect.poll(async () => (await box(list)).bottom).toBe(388);
});

test('a long menu near the bottom opens on the larger side above the trigger, in both directions', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 400 });
  await mountPackage(page, menu.replace('paddingTop: 0', 'paddingTop: 260'));
  for (const dir of ['ltr', 'rtl']) {
    await page.evaluate(value => { document.documentElement.dir = value; }, dir);
    const trigger = page.getByRole('button', { name: '담당자 변경' });
    await trigger.click();
    const list = page.getByRole('menu', { name: '담당자' });
    const bounds = await box(list), anchor = await box(trigger);
    expect(bounds.top).toBe(12);
    expect(bounds.bottom).toBeCloseTo(anchor.top - 6, 1);
    if (dir === 'ltr') expect(bounds.left).toBe(anchor.left);
    else expect(bounds.right).toBeCloseTo(anchor.right, 1);
    await page.keyboard.press('Escape');
    await expect(list).toBeHidden();
  }
});

test('page scrolling keeps a limited menu attached to its trigger', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 400 });
  await page.addInitScript(() => { window.pageHeight = 1600; });
  await mountPackage(page, menu.replace('paddingTop: 0', 'paddingTop: 200'));
  const trigger = page.getByRole('button', { name: '담당자 변경' });
  await trigger.click();
  const list = page.getByRole('menu', { name: '담당자' });
  await expect(list).toHaveAttribute('data-scrollable', 'true');
  await page.evaluate(() => window.scrollTo(0, 150));
  await expect.poll(async () => (await box(list)).top).toBeCloseTo((await box(trigger)).bottom + 6, 1);
  expect((await box(list)).bottom).toBeLessThanOrEqual(388);
});

test('Tab reveals every control of a long popover, and nested popups are not cut off', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 420 });
  const errors = await mountPackage(page, popover(`<div style={{ display: 'grid', gap: 12 }}>
    {Array.from({ length: 6 }, (_, index) => <ui.TextField key={index} label={'조건 ' + (index + 1)} />)}
    <ui.Select label="상태" options={options} /><ui.DatePicker label="기준일" /><ui.Button>적용</ui.Button></div>`));
  const trigger = page.getByRole('button', { name: '조회 조건' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const panel = page.getByRole('dialog', { name: '조회 조건' });
  expect((await box(panel)).bottom).toBeLessThanOrEqual(408);
  await expect(panel).toHaveAttribute('tabindex', '-1');
  for (let index = 1; index <= 6; index++) {
    await page.keyboard.press('Tab');
    const field = page.getByRole('textbox', { name: `조건 ${index}` });
    await expect(field).toBeFocused();
    await expect.poll(() => painted(field), `조건 ${index}`).toBe(true);
  }
  await page.keyboard.press('Tab');
  const select = panel.getByRole('combobox', { name: /^상태/ });
  await expect(select).toBeFocused();
  await page.keyboard.press('ArrowDown');
  const option = page.getByRole('option', { name: '상태 0', exact: true });
  await expect(option).toBeVisible();
  // The list opens past the edge of the scrolling panel without being clipped.
  const listbox = page.getByRole('listbox', { name: '상태' });
  expect(await listbox.evaluate(element => {
    const popup = element.closest('[popover]'), { top, bottom, left, width } = popup.getBoundingClientRect();
    return top >= 0 && bottom <= innerHeight && [top + 4, bottom - 4].every(y => popup.contains(document.elementFromPoint(left + width / 2, y)));
  })).toBe(true);
  await page.keyboard.press('Escape');
  await panel.getByRole('button', { name: '달력 열기' }).click();
  const calendar = page.getByRole('dialog', { name: '날짜 선택 달력' });
  expect(await calendar.evaluate(element => {
    const { top, bottom, left, width } = element.getBoundingClientRect();
    return top >= 0 && bottom <= innerHeight && [top + 4, bottom - 4].every(y => element.contains(document.elementFromPoint(left + width / 2, y)));
  })).toBe(true);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Tab');
  await expect(panel.getByRole('button', { name: '적용' })).toBeFocused();
  await expect.poll(() => painted(panel.getByRole('button', { name: '적용' }))).toBe(true);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '다음' })).toBeFocused();
  await expect(panel).toBeHidden();
  expect(errors).toEqual([]);
});

test('a long popover without controls scrolls from the keyboard', async ({ page }) => {
  // 640x360 is a 1280x720 window at 200% zoom.
  await page.setViewportSize({ width: 640, height: 360 });
  await mountPackage(page, popover(`{Array.from({ length: 30 }, (_, index) => <p key={index}>설명 {index + 1}</p>)}`));
  await page.getByRole('button', { name: '조회 조건' }).press('Enter');
  const panel = page.getByRole('dialog', { name: '조회 조건' });
  await page.keyboard.press('Tab');
  await expect(panel).toBeFocused();
  await page.keyboard.press('End');
  await expect.poll(() => panel.evaluate(element => element.scrollTop + element.clientHeight >= element.scrollHeight - 1)).toBe(true);
  await expect.poll(() => painted(page.getByText('설명 30'))).toBe(true);
  await page.setViewportSize({ width: 640, height: 2400 });
  await expect(panel).toHaveAttribute('tabindex', '-1');
});
