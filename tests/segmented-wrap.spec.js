const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #162: options shrank below their labels in narrow areas and the text overlapped.
const source = `
  const labels = ['전체', '승인 완료', '검토 대기', '반려됨', '보류 처리', '만료됨'];
  const options = count => labels.slice(0, count).map((label, index) => ({value: 'v' + index, label}));
  const mixed = ['전체', '내가 담당하는 프로젝트', '최근', '보관', '공유'].map((label, index) => ({value: 'v' + index, label}));
  export default function () {
    return <>
      <div data-area="block"><ui.Segmented label="여섯" name="six" options={options(6)} /></div>
      <div data-area="block"><ui.Segmented label="다섯" options={options(5)} /></div>
      <div data-area="block"><ui.Segmented label="혼합" options={mixed} /></div>
      <div data-area="flex" style={{display: 'flex'}}><div><ui.Segmented label="줄 안" options={options(6)} /></div></div>
      <div data-area="grid" style={{display: 'grid', gridTemplateColumns: '1fr'}}><div><ui.Segmented label="격자 안" options={options(6)} /></div></div>
    </>;
  }
`;
const css = `
  #root { display: grid; gap: 16px; }
  [data-area] { min-width: 0; }
`;
const names = ['여섯', '다섯', '혼합', '줄 안', '격자 안'];
const group = (page, name) => page.getByRole('group', { name, exact: true });
const resize = async (page, width) => {
  await page.evaluate(width => { document.getElementById('root').style.width = width; }, width);
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
};
const layout = (page, name) => group(page, name).evaluate(root => {
  const box = root.getBoundingClientRect();
  const items = [...root.querySelectorAll('button')].map(item => {
    const range = document.createRange();
    range.selectNodeContents(item);
    const text = range.getBoundingClientRect(), rect = item.getBoundingClientRect();
    const padding = parseFloat(getComputedStyle(item).paddingLeft);
    return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width,
      textLeft: text.left - padding, textRight: text.right + padding, lines: range.getClientRects().length };
  });
  return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, height: box.height, width: box.width,
    area: root.closest('[data-area]').getBoundingClientRect().width, items, rows: new Set(items.map(item => item.top)).size };
});
function expectReadable({ items, ...box }, message) {
  for (const [index, item] of items.entries()) {
    expect(item.textLeft, `${message} ${index} 글자 시작`).toBeGreaterThanOrEqual(item.left - 0.5);
    expect(item.textRight, `${message} ${index} 글자 끝`).toBeLessThanOrEqual(item.right + 0.5);
    expect(item.lines, `${message} ${index} 줄 수`).toBe(1);
    expect(item.left, `${message} ${index} 왼쪽`).toBeGreaterThanOrEqual(box.left);
    expect(item.right, `${message} ${index} 오른쪽`).toBeLessThanOrEqual(box.right);
    expect(item.bottom, `${message} ${index} 아래`).toBeLessThanOrEqual(box.bottom);
    // Neighbours share one 1px line, so their boxes meet on that line and no further (#209).
    for (const other of items.slice(index + 1))
      expect(item.right <= other.left + 1.01 || other.right <= item.left + 1.01 || item.bottom <= other.top + 1.01 || other.bottom <= item.top + 1.01, `${message} ${index} 겹침`).toBe(true);
  }
  expect(box.width, `${message} 너비`).toBeLessThanOrEqual(box.area + 0.5);
}
const expectEqualRow = ({ items, height }, message) => {
  expect(height, `${message} 높이`).toBe(36);
  for (const item of items) expect(item.width, `${message} 동일 너비`).toBeCloseTo(items[0].width, 1);
};
// The indicator is visible only while it slides, so its target is read from the running styles.
const slide = (page, name, option) => group(page, name).evaluate(async (root, option) => {
  const bar = root.querySelector('.idsSegmented-indicator');
  const item = [...root.querySelectorAll('button')].find(button => button.textContent === option);
  item.click();
  await Promise.resolve(); // React commits the click in a microtask.
  const animated = !bar.hidden && bar.getAnimations().length > 0;
  await Promise.allSettled(bar.getAnimations().map(animation => { animation.pause(); animation.currentTime = animation.effect.getComputedTiming().endTime - 0.01; }));
  const at = bar.getBoundingClientRect(), to = item.getBoundingClientRect();
  const offset = animated ? Math.max(Math.abs(at.left - to.left), Math.abs(at.top - to.top), Math.abs(at.width - to.width), Math.abs(at.height - to.height)) : null;
  for (const animation of bar.getAnimations()) animation.finish();
  await new Promise(done => setTimeout(done, 50));
  return { animated, offset, hidden: bar.hidden, pressed: root.querySelector('[aria-pressed="true"]').textContent };
}, option);

test('five and six options stay readable at 240px and 288px and return to one equal row @theme', async ({ page }) => {
  const errors = await mountPackage(page, source, { css, width: '288px', strict: true });
  for (const name of names) expectReadable(await layout(page, name), `288 ${name}`);
  expect((await layout(page, '여섯')).rows).toBe(2);
  expect((await layout(page, '여섯')).height).toBe(71);
  for (const width of ['240px', '120px', '288px']) {
    await resize(page, width);
    for (const name of names) {
      // The longest label alone is wider than 120px and wraps inside its option.
      if (width === '120px' && name === '혼합') continue;
      expectReadable(await layout(page, name), `${width} ${name}`);
    }
  }
  await resize(page, '1000px');
  for (const name of names) expectEqualRow(await layout(page, name), `1000 ${name}`);
  expect(await page.evaluate(() => document.querySelectorAll('[data-wrap], [data-measure]').length)).toBe(0);
  // Between the equal row and the wrapped rows, options share one row by their own width.
  const needed = (await layout(page, '다섯')).width;
  await resize(page, `${Math.floor(needed) - 10}px`);
  const tight = await layout(page, '다섯');
  expectReadable(tight, '한 줄');
  expect(tight.rows).toBe(1);
  expect(tight.height).toBe(36);
  expect(errors).toEqual([]);
});

test('a label wider than the whole area wraps inside its option', async ({ page }) => {
  await mountPackage(page, source, { css, width: '110px' });
  const { items, ...box } = await layout(page, '혼합');
  expect(items[1].lines).toBeGreaterThan(1);
  for (const item of items) {
    expect(item.right).toBeLessThanOrEqual(box.right);
    expect(item.bottom).toBeLessThanOrEqual(box.bottom);
  }
  expect(items[1].bottom).toBeLessThanOrEqual(items[2].top + 1.01);
});

for (const dir of ['ltr', 'rtl']) {
  test(`the selection slides to an option on another row in ${dir}`, async ({ page }) => {
    await mountPackage(page, source, { css, width: '288px' });
    await page.evaluate(dir => { document.documentElement.dir = dir; }, dir);
    await resize(page, '288px');
    expectReadable(await layout(page, '여섯'), dir);
    for (const option of ['승인 완료', '만료됨', '보류 처리', '전체']) {
      const result = await slide(page, '여섯', option);
      expect(result.animated, option).toBe(true);
      expect(result.offset, option).toBeLessThan(0.1);
      expect(result.hidden, option).toBe(true);
      expect(result.pressed).toBe(option);
    }
    // Keyboard focus follows the document order across rows and draws on the option itself.
    const target = group(page, '여섯').getByRole('button', { name: '보류 처리' });
    await group(page, '여섯').getByRole('button', { name: '반려됨' }).focus();
    await page.keyboard.press('Tab');
    await expect(target).toBeFocused();
    expect(await target.evaluate(node => getComputedStyle(node).boxShadow)).toContain('inset');
    await page.keyboard.press('Enter');
    await expect(target).toHaveAttribute('aria-pressed', 'true');
    await expect(group(page, '여섯').locator('input[name="six"]')).toHaveValue('v4');
  });
}

test('reduced motion switches rows without sliding, and a resize during a slide leaves no stale mark', async ({ page }) => {
  await mountPackage(page, source, { css, width: '288px' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await slide(page, '여섯', '만료됨')).toMatchObject({ animated: false, hidden: true, pressed: '만료됨' });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await group(page, '여섯').getByRole('button', { name: '전체' }).click();
  await resize(page, '1000px');
  await expect(group(page, '여섯').locator('.idsSegmented-indicator')).toBeHidden();
  expect(await slide(page, '여섯', '만료됨')).toMatchObject({ animated: true, hidden: true });
  expectEqualRow(await layout(page, '여섯'), '이동 뒤');
});

test('larger text and a late font wrap the options again', async ({ page }) => {
  await mountPackage(page, source, { css: `${css} #root { --ids-font-size-body: 14px; }`, width: '520px' });
  expectEqualRow(await layout(page, '여섯'), '14px');
  await page.addStyleTag({ content: '#root { --ids-font-size-body: 28px !important; }' });
  await resize(page, '520px');
  expectReadable(await layout(page, '여섯'), '28px');
  expect((await layout(page, '여섯')).rows).toBeGreaterThan(1);
  await page.addStyleTag({ content: '#root { --ids-font-size-body: 14px !important; }' });
  await resize(page, '521px');
  expectEqualRow(await layout(page, '여섯'), '되돌림');

  // A fixed width does not change when the font arrives, so only the labels report it.
  await page.addStyleTag({ content: '.idsSegmented-root { width: 420px; }' });
  await resize(page, '521px');
  const before = await layout(page, '여섯');
  await page.evaluate(async () => {
    const face = new FontFace('Late', 'url(/packages/react/dist/assets/fonts/PretendardVariable.woff2)', { sizeAdjust: '180%', weight: '45 930' });
    document.getElementById('root').style.setProperty('--ids-font-family-body', 'Late, "Pretendard Variable"');
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    document.fonts.add(face);
    await face.load();
  });
  await resize(page, '521px');
  expectReadable(await layout(page, '여섯'), '늦은 글꼴');
  expect(before.rows).toBe(1);
});
