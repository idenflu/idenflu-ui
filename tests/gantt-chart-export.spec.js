const { readFile } = require('node:fs/promises');
const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');
const { auditAxe } = require('./axe.cjs');

// What the browser draws into PDF and PNG files. packages/react/tests/gantt-chart-export.test.mjs reads the Excel files.
const day = at => new Date(Date.UTC(2027, 0, 4 + at)).toISOString().slice(0, 10);
/** A parent for every ten tasks, linked in all four ways, over about 21 months. */
const many = Array.from({ length: 330 }, (_, at) => {
  const group = Math.floor(at / 11), own = at % 11;
  if (!own) return { id: `t${at}`, name: `묶음 ${group + 1}` };
  const start = group * 20 + own * 3;
  return {
    id: `t${at}`, parentId: `t${group * 11}`, name: `작업 ${group + 1}-${own} 뷁`, start: day(start), end: day(start + 5), progress: own * 10,
    dependencies: own > 1 ? [{ taskId: `t${at - 1}`, type: ['FS', 'SS', 'FF', 'SF'][at % 4] }] : [],
  };
});
const mount = (page, props = '', tasks = many, options) => mountPackage(page, `
  export default function () {
    return <main><ui.GanttChart label="구축 일정" tasks={${JSON.stringify(tasks)}} today="2027-01-13" exportable exportFileName="구축/일정" ${props} /></main>;
  }
`, options);
const button = page => page.getByRole('button', { name: '구축 일정 내보내기' });
/** WebKit on macOS gives the name back in decomposed letters, as the disk keeps it. */
async function save(page, format) {
  await button(page).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: format, exact: true }).click()]);
  await expect(page.getByRole('status').filter({ hasText: `${format} 파일을 내보냈습니다.` })).toHaveCount(1);
  await expect(button(page)).toBeFocused();
  return { name: download.suggestedFilename().normalize('NFC'), bytes: await readFile(await download.path()) };
}
/** Texts of the pages. Their codes are UTF-16. */
const readPdf = bytes => [...bytes.toString('latin1').matchAll(/\/Page Do Q\n([\s\S]*?)\nendstream/g)].map(([, content]) =>
  [...content.matchAll(/<([0-9A-F]+)> Tj/g)].map(([, codes]) => String.fromCharCode(...codes.match(/.{4}/g).map(code => parseInt(code, 16)))));
/** Size of an image and the colors at some of its points, counted from the end when negative. */
const readImage = (page, bytes, type, points) => page.evaluate(async ({ data, type, points }) => {
  const bitmap = await createImageBitmap(await (await fetch(`data:${type};base64,${data}`)).blob());
  const canvas = document.createElement('canvas'), context = canvas.getContext('2d');
  canvas.width = canvas.height = 1;
  return {
    width: bitmap.width, height: bitmap.height,
    colors: points.map(([x, y]) => {
      context.drawImage(bitmap, -(x < 0 ? bitmap.width + x : x), -(y < 0 ? bitmap.height + y : y));
      return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
    }),
  };
}, { data: bytes.toString('base64'), type, points });

test('a PDF has every task of a virtual chart as searchable Korean text on whole pages', async ({ page }, testInfo) => {
  const errors = await mount(page, 'virtualized maxHeight={300} defaultScale="week"');
  expect(await page.locator('.idsGanttChart-title').count()).toBeLessThan(40);
  const { name, bytes } = await save(page, 'PDF');
  expect(name).toBe('구축_일정.pdf');
  expect(bytes.toString('latin1', 0, 5)).toBe('%PDF-');
  const pages = readPdf(bytes), all = pages.flat();
  for (const task of many) expect(all, task.name).toContain(task.name);
  expect(all).toContain(`${pages.length} / ${pages.length}쪽`);
  expect(all.some(line => line.includes('시작 후 시작(SS)'))).toBe(true);
  expect(all.some(line => line.includes('진행률 40%'))).toBe(true);
  // A4 at 240 dots per inch.
  const start = bytes.indexOf(Buffer.from([0xff, 0xd8, 0xff]));
  const image = await readImage(page, bytes.subarray(start, bytes.indexOf('\nendstream', start)), 'image/jpeg', [[2, 2]]);
  expect([image.width, image.height]).toEqual([2806, 1984]);
  await testInfo.attach('pdf', { body: bytes, contentType: 'application/pdf' });
  expect(errors).toEqual([]);
});

test('a PNG larger than a canvas shows the last task', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const errors = await mount(page, 'virtualized density="compact"');
  const { name, bytes } = await save(page, 'PNG');
  expect(name).toBe('구축_일정.png');
  const { width, height } = await readImage(page, bytes, 'image/png', []);
  expect(height).toBeGreaterThan(8192);
  expect(width * height).toBeLessThanOrEqual(64_000_000);
  // The last bar is near the lower right corner. Its row has a color that is neither the page nor a line.
  const points = Array.from({ length: 400 }, (_, at) => [-40 - at * 4, -16 * (height / (330 * 45)) - 30]);
  const { colors } = await readImage(page, bytes, 'image/png', points);
  expect(new Set(colors.map(String)).size).toBeGreaterThan(1);
  await testInfo.attach('png', { body: bytes, contentType: 'image/png' });
  expect(errors).toEqual([]);
});

test('files follow the theme and the scale, and closed parents stay closed', { tag: '@theme' }, async ({ page }, testInfo) => {
  const tasks = [
    { id: 'p', name: '준비' },
    { id: 'a', parentId: 'p', name: '현장 조사', start: '2027-01-04', end: '2027-01-08', progress: 100, status: 'done' },
    { id: 'b', parentId: 'p', name: '설계', start: '2027-01-11', end: '2027-01-15', progress: 40, status: 'delayed', dependsOn: ['a'], baselineStart: '2027-01-08', baselineEnd: '2027-01-13' },
    { id: 'c', name: '보류한 검토', start: '2027-01-13', end: '2027-01-21', status: 'onHold', dependencies: [{ taskId: 'b', type: 'SS' }] },
    { id: 'd', name: '종료일 미정', start: '2027-01-20', dependencies: [{ taskId: 'c', type: 'FF' }] },
    { id: 'e', name: '공개', start: '2027-01-27', milestone: true, dependsOn: ['c'] },
    { id: 'f', name: '날짜 오류', start: '2027-01-20', end: '2027-01-12' },
  ];
  await mount(page, 'showIssues showCriticalPath showBaseline showWeekdays', tasks);
  const dark = await page.evaluate(() => {
    document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    return document.documentElement.dataset.theme === 'dark';
  });
  const open = await save(page, 'PNG');
  await testInfo.attach('open', { body: open.bytes, contentType: 'image/png' });
  const { colors: [corner], height } = await readImage(page, open.bytes, 'image/png', [[2, 2]]);
  expect(corner[0] < 100).toBe(dark);
  await page.getByRole('button', { name: '모두 접기' }).click();
  const closed = await readImage(page, (await save(page, 'PNG')).bytes, 'image/png', []);
  expect(closed.height).toBeLessThan(height);
  const pages = readPdf((await save(page, 'PDF')).bytes);
  expect(pages).toHaveLength(1);
  expect(pages[0]).toContain('준비');
  expect(pages[0]).not.toContain('현장 조사');
  expect(pages[0]).toContain('종료일이 시작일보다 빠릅니다.');
});

test('the menu works with keys and touch, and a chart that is too large says so', { tag: '@mobile' }, async ({ page }) => {
  await mount(page);
  await button(page).focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Excel' })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  const { unexpected, incomplete } = await auditAxe(page, { include: '.idsGanttChart-tools' });
  expect({ unexpected, incomplete }).toEqual({ unexpected: [], incomplete: [] });
  await page.keyboard.press('Escape');
  await expect(button(page)).toBeFocused();
  await mount(page, 'virtualized', Array.from({ length: 1200 }, (_, at) => ({ id: `${at}`, name: `작업 ${at}`, start: day(at % 20) })));
  await button(page).click();
  await page.getByRole('menuitem', { name: 'PNG' }).click();
  await expect(page.getByRole('alert')).toHaveText('작업이 너무 많아 PNG 파일에 담을 수 없습니다. 상위 작업을 접거나 다른 형식으로 내보내세요.');
  await expect(button(page)).toBeFocused();
});
