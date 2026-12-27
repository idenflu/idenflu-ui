const { test, expect } = require('@playwright/test');
const { readFile } = require('node:fs/promises');

// The files a reader saves from the Charts document. What an image contains is checked in the package tests.
async function open(page, id = 'charts-export') {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`/index.html#/components/charts?section=${id}-title`);
  const section = page.locator(`#${id}`);
  await expect(section.getByRole('slider').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return section;
}
const exporter = (scope, label) => scope.getByRole('button', { name: `${label}, 내보내기`, exact: true });
const formats = page => page.getByRole('menu').getByRole('menuitem');
async function save(page, scope, label, format) {
  await exporter(scope, label).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: format, exact: true }).click(),
  ]);
  return { name: download.suggestedFilename(), data: await readFile(await download.path()) };
}
/** Rows of a CSV file without its byte order mark. No cell of the examples has a comma. */
const rows = ({ data }) => {
  const text = data.toString('utf8');
  expect(text.charCodeAt(0)).toBe(0xfeff);
  return text.slice(1).trimEnd().split('\r\n').map(line => line.split(','));
};
const pngSize = data => {
  expect(data.subarray(1, 4).toString()).toBe('PNG');
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
};
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

const line = '최근 8주 채널별 접수', combo = '월별 접수 건수와 처리율', bar = '11월 주별 처리 완료와 미처리', pie = '11월 채널별 접수 비중';

test('the four charts save the files their code names @theme @mobile', async ({ page }) => {
  const section = await open(page);
  for (const [label, name, names] of [
    [line, '채널별 접수', ['PNG', 'SVG', 'CSV']], [combo, '월별 처리율', ['PNG', 'SVG', 'CSV']],
    [bar, '11월 처리 현황', ['PNG', 'SVG', 'CSV']], [pie, '11월 채널 비중', ['PNG', 'CSV']],
  ]) {
    await exporter(section, label).click();
    await expect(formats(page)).toHaveText(names);
    await page.keyboard.press('Escape');
    await expect(exporter(section, label)).toBeFocused();
    const plot = await section.getByRole('slider', { name: `${label}, 확인할 항목`, exact: true }).boundingBox();
    const png = await save(page, section, label, 'PNG');
    expect(png.name).toBe(`${name}.png`);
    expect(pngSize(png.data).width, 'three pixels for each one on the page').toBeGreaterThanOrEqual(Math.floor(plot.width * 3));
  }
  expect(await noOverflow(page)).toBe(true);
});

test('a hidden channel and the weeks outside the range are in no file @mobile', async ({ page }) => {
  const section = await open(page);
  expect(rows(await save(page, section, line, 'CSV'))).toHaveLength(9);
  await section.getByRole('button', { name: /^방문/ }).click();
  await section.getByRole('combobox', { name: '시작', exact: true }).selectOption({ label: '11월 1주' });
  expect(rows(await save(page, section, line, 'CSV'))).toEqual([
    ['항목', '홈페이지', '전화', '이메일'],
    ['11월 1주', '18', '12', '8'], ['11월 2주', '23', '14', '10'], ['11월 3주', '22', '12', '9'], ['11월 4주', '28', '14', '10'],
  ]);
  const svg = await save(page, section, line, 'SVG'), text = svg.data.toString('utf8');
  expect(svg.name).toBe('채널별 접수.svg');
  expect(text).toContain('이메일');
  expect(text).not.toMatch(/방문|10월|전체 보기|내보내기/);
  // Nothing is left to save, and showing the channels again brings the button back.
  for (const name of [/^홈페이지/, /^전화/, /^이메일/]) await section.getByRole('button', { name }).click();
  await expect(exporter(section, line)).toBeDisabled();
  await section.getByRole('button', { name: '모두 표시' }).click();
  await expect(exporter(section, line)).toBeEnabled();
});

test('a table has the plain values, with an empty cell for a month without a rate', async ({ page }) => {
  const section = await open(page);
  expect(rows(await save(page, section, combo, 'CSV'))).toEqual([
    ['항목', '접수', '처리율'], ['6월', '160', '78'], ['7월', '172', '82'], ['8월', '151', ''], ['9월', '168', '88'], ['10월', '169', '91'], ['11월', '198', '91'],
  ]);
  expect(rows(await save(page, section, bar, 'CSV'))).toEqual([['항목', '처리 완료', '미처리'], ['1주', '38', '4'], ['2주', '44', '7'], ['3주', '46', '1'], ['4주', '52', '6']]);
  expect(rows(await save(page, section, pie, 'CSV'))).toEqual([['항목', '값'], ['홈페이지', '91'], ['전화', '52'], ['이메일', '37'], ['방문', '18']]);
});

test('the switch of each playground adds the button and one line of code @mobile', async ({ page }) => {
  for (const [id, label] of [['bar-chart', '주별 접수와 처리 완료'], ['line-chart', '채널별 접수 추이'], ['combo-chart', '월별 처리 건수와 목표'], ['pie-chart', '11월 채널별 접수 비중']]) {
    const section = await open(page, `${id}-playground`), code = section.locator('pre');
    await expect(exporter(section, label)).toHaveCount(0);
    await expect(code).not.toContainText('exportable');
    await section.getByRole('switch', { name: 'exportable', exact: true }).check();
    await expect(code).toContainText(/\n {8}exportable\n/);
    expect((await save(page, section, label, 'CSV')).name).toBe('chart.csv');
    expect(await noOverflow(page)).toBe(true);
  }
  for (const id of ['sparkline', 'proportion-bar']) {
    await expect(page.locator(`#${id}-playground`).getByRole('switch', { name: 'exportable', exact: true })).toHaveCount(0);
  }
});
