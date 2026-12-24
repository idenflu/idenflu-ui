const { test, expect } = require('@playwright/test');
const { expectDefaultRootFontSize, manyGridSelector } = require('./tests/filter-bar-layout.cjs');

const gridPage = '/index.html#/components/grid?section=grid-container-columns-title';
const filterPage = '/index.html#/components/filter-bar?section=filter-bar-many-title';

const columnCount = (locator) => locator.evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length);
const contentWidth = (locator) => locator.evaluate((element) => parseFloat(getComputedStyle(element).width));

/** Sets the frame to an exact width with the keyboard alone: Home, then PageUp, Shift+Arrow and Arrow steps. */
async function setFrameWidth(page, handle, width) {
  await handle.focus();
  await handle.press('Home');
  let rest = width - Number(await handle.getAttribute('aria-valuemin'));
  for (const [key, step] of [['PageUp', 50], ['Shift+ArrowRight', 10], ['ArrowRight', 1]]) {
    for (; rest >= step; rest -= step) await page.keyboard.press(key);
  }
  await expect(handle).toHaveAttribute('aria-valuenow', String(width));
}

/** The readout names the range and width the Grid itself applies, and the matching chip is current. */
async function expectReadout(frame, grid, range) {
  await expect(grid).toHaveAttribute('data-ids-grid-breakpoint', range);
  await expect(frame).toHaveAttribute('data-preview-breakpoint', range);
  await expect(frame.locator('[aria-current="true"]')).toHaveText(`${range} · 적용 중`);
  await expect.poll(async () => Number(await frame.getAttribute('data-preview-width'))).toBeCloseTo(await contentWidth(grid), 2);
}

/** Where the width depends on the document layout, compare the readout with the range the Grid reports. */
async function expectReadoutOfGrid(frame, grid) {
  await expect(grid).toHaveAttribute('data-ids-grid-breakpoint', /^(xs|sm|md|lg|xl)$/);
  const range = await grid.getAttribute('data-ids-grid-breakpoint');
  await expectReadout(frame, grid, range);
  return range;
}

test('the readout matches the Grid range just below and at each boundary', {tag:'@theme'}, async ({page}) => {
  // Wide ranges need more room than the document column gives, so the test lifts its cap.
  await page.setViewportSize({width:2400, height:1200});
  await page.goto(gridPage);
  await page.addStyleTag({content:[
    '.route-view { max-width: none !important; }',
    '.docs-content:has(> .docs-toc) { grid-template-columns: minmax(0, 1fr) var(--toc-width) !important; }',
  ].join('\n')});
  await expectDefaultRootFontSize(page);
  const section = page.locator('#grid-container-columns');
  const frame = section.locator('.preview-width');
  const handle = section.getByRole('separator', {name:'Grid 예제 너비'});
  const own = section.locator('#grid-container-own');
  const ratio = section.locator('#grid-ratio');
  await expect.poll(async () => Number(await handle.getAttribute('aria-valuemax')), {message:'room for the xl range'}).toBeGreaterThanOrEqual(1280);
  for (const [width, range, columns] of [
    [415, 'xs', 1], [416, 'sm', 2], [639, 'sm', 2], [640, 'md', 3],
    [959, 'md', 3], [960, 'lg', 3], [1279, 'lg', 3], [1280, 'xl', 3],
  ]) {
    await setFrameWidth(page, handle, width);
    await expect.poll(() => contentWidth(own)).toBe(width);
    await expectReadout(frame, own, range);
    // md, lg and xl keep three columns; the readout still tells the ranges apart.
    expect(await columnCount(own)).toBe(columns);
    await expect(ratio).toHaveAttribute('data-ids-grid-breakpoint', range);
    await expect(frame).toContainText(`Grid 콘텐츠 ${width}px`);
    await expect(frame).toContainText(`${columns}열`);
  }
});

test('a border and padding reduce the measured content width at a fixed frame size', {tag:'@theme'}, async ({page}) => {
  await page.goto(gridPage);
  const section = page.locator('#grid-container-columns');
  const grid = section.locator('#grid-container-own');
  const frame = section.locator('.preview-width');
  await setFrameWidth(page, section.getByRole('separator', {name:'Grid 예제 너비'}), 432);
  await expectReadout(frame, grid, 'sm');
  await grid.evaluate(element => {
    element.style.boxSizing = 'border-box';
    element.style.paddingInline = '8px';
    element.style.border = '1px solid';
  });
  await expect(grid).toHaveCSS('width', '432px');
  await expect(frame).toHaveAttribute('data-preview-width','414');
  await expect(frame).toHaveAttribute('data-preview-breakpoint','xs');
  await expect(frame).toContainText('Grid 콘텐츠 414px');
  await expect.poll(() => columnCount(grid)).toBe(1);
});

test('the readout follows area and root font overrides at a fixed 360px width', {tag:'@theme'}, async ({page}) => {
  await page.goto(gridPage);
  await expectDefaultRootFontSize(page);
  const section = page.locator('#grid-container-columns');
  const frame = section.locator('.preview-width');
  const own = section.locator('#grid-container-own');
  await setFrameWidth(page, section.getByRole('separator', {name:'Grid 예제 너비'}), 360);
  await expectReadout(frame, own, 'xs');
  // An area override lowers sm to 20rem, which 360px reaches.
  await section.evaluate((element) => element.style.setProperty('--ids-grid-breakpoint-sm', '20rem'));
  await expectReadout(frame, own, 'sm');
  await expect(frame).toContainText('루트 글꼴 16px');
  // Only the root font changes: 20rem becomes 400px and the same width falls back to xs.
  await page.evaluate(() => { document.documentElement.style.fontSize = '20px'; });
  await expect(frame).toContainText('루트 글꼴 20px');
  await expectReadout(frame, own, 'xs');
  await expect.poll(() => contentWidth(own)).toBe(360);
  await page.evaluate(() => { document.documentElement.style.removeProperty('font-size'); });
  await expectReadout(frame, own, 'sm');
  // An app-wide override on the root applies the same way once the area override is gone.
  await section.evaluate((element) => element.style.removeProperty('--ids-grid-breakpoint-sm'));
  await expectReadout(frame, own, 'xs');
  await page.evaluate(() => document.documentElement.style.setProperty('--ids-grid-breakpoint-sm', '20rem'));
  await expectReadout(frame, own, 'sm');
  await page.evaluate(() => document.documentElement.style.removeProperty('--ids-grid-breakpoint-sm'));
  await expectReadout(frame, own, 'xs');
});

test('a max width wider than the space shows the actual width and range', {tag:['@mobile','@theme']}, async ({page, isMobile}) => {
  await page.goto(gridPage);
  const section = page.locator('#grid-container-columns');
  const frame = section.locator('.preview-width');
  const own = section.locator('#grid-container-own');
  if (!isMobile) await setFrameWidth(page, section.getByRole('separator', {name:'Grid 예제 너비'}), 500);
  await section.getByRole('combobox', {name:/^Grid 최대 너비:/}).click();
  await page.getByRole('option', {name:'최대 640px', exact:true}).click();
  await expect(own).toHaveCSS('max-width', '640px');
  await expect(frame).toContainText('최대 너비 640px · 가용 공간이 더 좁아 실제 너비로 배치');
  const actual = await contentWidth(own);
  expect(actual).toBeLessThan(640);
  if (!isMobile) expect(actual).toBe(500);
  await expectReadout(frame, own, isMobile ? 'xs' : 'sm');
  expect(await columnCount(own)).toBe(isMobile ? 1 : 2);
  // The readout and the layout agree in both themes; the page never scrolls sideways.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto(filterPage);
  const many = page.locator('#filter-bar-many');
  const range = await expectReadoutOfGrid(many.locator('.preview-width'), many.locator(manyGridSelector));
  if (isMobile) expect(range).toBe('xs');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('pointer and keyboard resizing keep the field value and focus, and restoring returns the width', {tag:'@theme'}, async ({page}) => {
  await page.goto(filterPage);
  await expectDefaultRootFontSize(page);
  const section = page.locator('#filter-bar-many');
  const frame = section.locator('.preview-width');
  const handle = section.getByRole('separator', {name:'필드가 많은 조회 예제 너비'});
  const grid = section.locator(manyGridSelector);
  const owner = section.getByRole('textbox', {name:'담당자', exact:true});
  await page.evaluate(() => document.fonts.ready);
  const range = await expectReadoutOfGrid(frame, grid);
  await expect.poll(async () => Number(await handle.getAttribute('aria-valuenow'))).toBeGreaterThan(500);
  const natural = Number(await handle.getAttribute('aria-valuenow'));
  // The readout is the Grid's own content width, inside the FilterBar.
  expect(Number(await frame.getAttribute('data-preview-width'))).toBeLessThanOrEqual(natural);

  await owner.fill('김민수');
  const input = await owner.elementHandle();
  await handle.scrollIntoViewIfNeeded();
  const box = await handle.boundingBox();
  const y = box.y + Math.min(box.height / 2, 40);
  await page.mouse.move(box.x + box.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 200, y, {steps:8});
  await page.mouse.up();
  await expect.poll(async () => Number(await handle.getAttribute('aria-valuenow'))).toBeLessThan(natural - 150);
  // Dragging does not take focus from the field being edited.
  await expect(owner).toBeFocused();
  await expect(owner).toHaveValue('김민수');

  // Keyboard steps of 1px and 10px, then the range the Grid applies at the result.
  await handle.focus();
  const dragged = Number(await handle.getAttribute('aria-valuenow'));
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Shift+ArrowLeft');
  await expect(handle).toHaveAttribute('aria-valuenow', String(dragged - 11));
  await expect(handle).toBeFocused();
  await setFrameWidth(page, handle, 500);
  await expectReadout(frame, grid, (await contentWidth(grid)) < 416 ? 'xs' : 'sm');
  expect(await columnCount(grid)).toBe((await contentWidth(grid)) < 416 ? 1 : 2);
  await expect(handle).toHaveAttribute('aria-valuetext', /^영역 500px · Grid 콘텐츠 [\d.]+px · (xs|sm) 구간 · [12]열$/);

  const restore = section.getByRole('button', {name:'원래 너비로', exact:true});
  await restore.click();
  await expect(restore).toBeFocused();
  await expect(handle).toHaveAttribute('aria-valuenow', String(natural));
  await expectReadout(frame, grid, range);
  // The same input survived every change of width and columns.
  await expect(owner).toHaveValue('김민수');
  expect(await owner.evaluate((element, before) => element === before, input)).toBe(true);
});
