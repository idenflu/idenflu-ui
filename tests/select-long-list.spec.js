const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// Heights differ on purpose: descriptions, an icon and names that wrap.
const source = `
  const options = Array.from({length: 3000}, (_, index) => ({
    value: 'v' + index,
    label: '항목 ' + index + (index % 7 === 3 ? ' 줄바꿈이 필요할 만큼 이름이 길어서 두 줄 이상으로 표시하는 항목입니다' : ''),
    description: index % 5 === 0 ? '설명 ' + index : undefined,
    icon: index % 4 === 0 ? <svg width="16" height="16" /> : undefined,
    disabled: index % 11 === 8,
  }));
  window.requests = [];
  function Paged(props) {
    const [state, setState] = React.useState({ count: 20, status: 'idle' });
    window.answer = (ok = true) => setState(({ count }) => ok ? { count: count + 20, status: 'idle' } : { count, status: 'error' });
    return <ui.SearchSelect searchMode="server" options={React.useMemo(() => options.slice(0, state.count), [state.count])}
      hasMore={state.count < 60} loadMoreStatus={state.status} onLoadMore={query => { window.requests.push(query); setState(({ count }) => ({ count, status: 'loading' })); }} {...props} />;
  }
  export default () => <main>
    <ui.MultiSelect label="긴 목록" options={options} defaultValue={['v1500']} searchable virtualized />
    <ui.Select label="비교" options={options.slice(0, 40)} />
    <Paged label={'이어 받는 목록'} virtualized={window.virtualPages !== false} />
  </main>;
`;
const field = (page, name) => page.getByRole('combobox', { name: new RegExp(`^${name}`) });
const list = (page, name) => page.getByRole('listbox', { name });
/** Where the active option is relative to the visible part of its list. */
const activeGap = (page, name) => list(page, name).evaluate(node => {
  const option = node.querySelector('[data-active]');
  if (!option) return 'no active option';
  const outer = node.getBoundingClientRect(), inner = option.getBoundingClientRect();
  return Math.max(0, outer.top - inner.top, inner.bottom - outer.bottom) < 1.5 ? 'visible' : `${inner.top - outer.top} of ${outer.height}`;
});
const frame = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));

test('a virtualized list keeps the active option in view and in the document @theme @mobile', async ({ page }) => {
  const errors = await mountPackage(page, source, { width: '300px' });
  const control = field(page, '긴 목록');
  await control.click();
  const options = list(page, '긴 목록');
  const search = page.locator('.idsSelect-popupInput').first();
  const check = async name => {
    await expect(options.locator('[data-active]')).toHaveText(name);
    const id = await search.getAttribute('aria-activedescendant');
    await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    expect(await activeGap(page, '긴 목록')).toBe('visible');
    expect(await options.getByRole('option').count()).toBeLessThan(60);
  };
  await check(/^항목 1500/);
  for (let step = 0; step < 25; step++) await page.keyboard.press('ArrowDown');
  await check(/^항목 1528/);
  for (let step = 0; step < 60; step++) await page.keyboard.press('ArrowUp');
  await check(/^항목 1462/);
  await expect(options.locator('[data-active]')).toHaveAttribute('aria-posinset', '1463');
  await search.fill('항목 29');
  await check(/^항목 29/);
  await search.fill('');
  await check(/^항목 0/);
  expect(await options.evaluate(node => node.scrollWidth - node.clientWidth)).toBe(0);
  expect(errors).toEqual([]);
});

test('scrolling a virtualized list leaves no gaps and does not jump back', async ({ page }) => {
  await mountPackage(page, source, { width: '300px' });
  await field(page, '긴 목록').click();
  const options = list(page, '긴 목록');
  const covered = () => options.evaluate(node => {
    const box = node.getBoundingClientRect();
    return [4, box.height / 2, box.height - 4].every(offset => document.elementFromPoint(box.left + 20, box.top + offset)?.closest('[role=option]'));
  });
  const width = await options.evaluate(node => node.offsetWidth);
  expect(width).toBeLessThanOrEqual(320);
  for (const position of [0, 0.25, 0.8, 1, 0.5]) {
    await options.evaluate((node, part) => { node.scrollTop = part * node.scrollHeight; }, position);
    await frame(page);
    await frame(page);
    expect(await covered(), `position ${position}`).toBe(true);
    const top = await options.evaluate(node => node.scrollTop / node.scrollHeight);
    expect(Math.abs(top - position)).toBeLessThan(0.02);
    expect(await options.evaluate(node => node.offsetWidth)).toBe(width);
  }
  // Rows measured above the view must not move those being read.
  await options.hover();
  const shift = await options.evaluate(async node => {
    const box = node.getBoundingClientRect();
    let worst = 0;
    for (let step = 0; step < 30; step++) {
      const hit = document.elementFromPoint(box.left + 20, box.top + box.height / 2);
      const row = hit?.closest('[role=option]');
      if (!row) throw new Error(`no option in the middle at step ${step}: ${hit?.outerHTML.slice(0, 200)} ${JSON.stringify(box)} ${innerHeight}`);
      const id = row.id, before = row.getBoundingClientRect().top;
      node.scrollTop -= 40;
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      worst = Math.max(worst, Math.abs(document.getElementById(id).getBoundingClientRect().top - before - 40));
    }
    return worst;
  });
  expect(shift).toBeLessThan(1.5);
});

test('a virtualized list keeps its width while scrolling, resizing and opening again', async ({ page }) => {
  await mountPackage(page, source, { width: '260px' });
  const options = list(page, '긴 목록');
  const boxes = () => options.evaluate(node => {
    const popup = node.closest('.idsSelect-popup').getBoundingClientRect(), box = node.getBoundingClientRect();
    return { width: Math.round(popup.width), inside: box.left >= popup.left && box.right <= popup.right, onScreen: popup.left >= 0 && popup.right <= innerWidth };
  });
  const full = { width: 320, inside: true, onScreen: true };
  await field(page, '긴 목록').click();
  for (let step = 0; step < 6; step++) {
    await options.evaluate((node, part) => { node.scrollTop = part * node.scrollHeight; }, step / 6);
    await frame(page);
    expect(await boxes()).toEqual(full);
  }
  await page.setViewportSize({ width: 300, height: 700 });
  await expect.poll(async () => (await boxes()).width).toBeLessThan(300);
  expect(await boxes()).toMatchObject({ inside: true, onScreen: true });
  await page.setViewportSize({ width: 900, height: 700 });
  await expect.poll(boxes).toEqual(full);
  // The browser remembers where a hidden list was scrolled to. It opens on its selection again.
  for (const position of [0, 0.9, 0.3]) {
    await options.evaluate((node, part) => { node.scrollTop = part * node.scrollHeight; }, position);
    await frame(page);
    await page.keyboard.press('Escape');
    await expect(options).toBeHidden();
    await field(page, '긴 목록').click();
    await expect.poll(boxes).toEqual(full);
    await expect(options.locator('[data-active]')).toHaveText(/^항목 1500/);
    await frame(page);
    expect(await activeGap(page, '긴 목록')).toBe('visible');
  }
});

test('scrolling renders the options in view and not the field', async ({ page }) => {
  await mountPackage(page, `
    window.rendered = [];
    const options = Array.from({length: 3000}, (_, index) => ({ value: 'v' + index, label: '항목 ' + index }));
    const renderOption = option => { window.rendered.push(option.value); return option.label; };
    export default () => <ui.SearchSelect label="긴 목록" options={options} renderOption={renderOption} virtualized />;
  `, { width: '300px' });
  await field(page, '긴 목록').click();
  await expect(list(page, '긴 목록').getByRole('option').first()).toBeVisible();
  expect((await page.evaluate(() => new Set(window.rendered).size))).toBeLessThan(40);
  await page.evaluate(() => { window.rendered = []; });
  await page.keyboard.press('ArrowDown');
  expect((await page.evaluate(() => [...new Set(window.rendered)].sort()))).toEqual(['v0', 'v1']);
});

for (const virtual of [true, false]) {
  test(`scrolling and the keyboard reach the next results${virtual ? ' of a virtualized list' : ''} @theme @mobile`, async ({ page }) => {
    await page.addInitScript(value => { window.virtualPages = value; }, virtual);
    const errors = await mountPackage(page, source, { width: '300px' });
    const control = field(page, '이어 받는 목록');
    await control.click();
    const options = list(page, '이어 받는 목록');
    const requests = () => page.evaluate(() => window.requests.length);
    expect(await requests()).toBe(0);
    await options.evaluate(node => { node.scrollTop = node.scrollHeight; });
    await expect.poll(requests).toBe(1);
    await expect(options.locator('.idsSelect-more')).toBeVisible();
    await options.evaluate(node => { node.scrollTop = 0; node.scrollTop = node.scrollHeight; });
    await frame(page);
    expect(await requests()).toBe(1);

    // The failure leaves the results, their position and the search focus.
    const top = await options.evaluate(node => node.scrollTop);
    await page.evaluate(() => window.answer(false));
    const retry = page.getByRole('button', { name: '다시 시도' });
    await expect(retry).toBeVisible();
    expect(Math.abs(await options.evaluate(node => node.scrollTop) - top)).toBeLessThan(120);
    await expect(control).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(retry).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(control).toBeFocused();
    expect(await requests()).toBe(2);
    await page.evaluate(() => window.answer());
    await expect(options.locator('[aria-posinset="40"], [role=option]:nth-child(40)')).toHaveCount(virtual ? 0 : 1);

    // From here the keyboard goes on to the last option of the last page.
    let answered = 0;
    for (let step = 0; step < 60; step++) {
      await page.keyboard.press('ArrowDown');
      if ((await requests()) > 2 + answered) { answered++; await page.evaluate(() => window.answer()); }
      if ((await options.locator('[data-active]').textContent()).startsWith('항목 59')) break;
    }
    await expect(options.locator('[data-active]')).toContainText('항목 59');
    expect(await activeGap(page, '이어 받는 목록')).toBe('visible');
    expect(await requests()).toBe(3);
    await expect(options.locator('.idsSelect-more')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
