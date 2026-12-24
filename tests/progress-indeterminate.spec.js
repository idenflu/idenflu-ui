const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #161: a Progress without a value used to paint exactly like value={0}.
const source = `
  export default function () {
    const [value, setValue] = React.useState();
    return <div style={{display: 'grid', gap: 16, width: 300}}>
      <ui.Progress aria-label="시작 전" value={0} max={100} />
      <ui.Progress aria-label="완료" value={100} max={100} />
      <ui.Progress aria-label="브랜드 완료" value={100} max={100} style={{'--_ids-progress-fill': 'rgb(200, 0, 200)'}} />
      <ui.Progress aria-label="처리 중" value={value} max={100} />
      <ui.Progress aria-label="얇은 처리 중" thickness="thin" />
      <ui.Progress aria-label="브랜드 처리 중" style={{'--_ids-progress-fill': 'rgb(200, 0, 200)'}} />
      <ui.Button onClick={() => setValue(60)}>크기 확인</ui.Button>
      <ui.Button onClick={() => setValue(undefined)}>다시 확인</ui.Button>
    </div>;
  }
`;

const shot = async (page, name) =>
  (await page.getByRole('progressbar', { name, exact: true }).screenshot({ animations: 'allow' })).toString('base64');

/** Columns of the middle row painted like the finished bar with the same fill, as shares of the width. */
async function painted(page, name, finished = '완료') {
  return page.evaluate(async images => {
    const [row, reference] = await Promise.all(images.map(async image => {
      const picture = new Image();
      picture.src = `data:image/png;base64,${image}`;
      await picture.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: picture.width, height: picture.height });
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(picture, 0, 0);
      return context.getImageData(0, Math.floor(picture.height / 2), picture.width, 1).data;
    }));
    const width = row.length / 4, middle = 4 * Math.floor(width / 2);
    const columns = Array.from({ length: width }, (_, x) => x)
      .filter(x => [0, 1, 2].every(channel => Math.abs(row[x * 4 + channel] - reference[middle + channel]) < 12));
    return { share: columns.length / width, start: columns[0] / width, end: columns.at(-1) / width };
  }, [await shot(page, name), await shot(page, finished)]);
}
/** Freezes the bar at a share of its cycle. */
const seek = (page, name, share) => page.getByRole('progressbar', { name, exact: true }).evaluate((bar, share) => {
  const [animation] = bar.getAnimations();
  animation.pause();
  animation.currentTime = animation.effect.getComputedTiming().duration * share;
}, share);
const theme = (page, testInfo) => page.evaluate(scheme => { document.documentElement.dataset.theme = scheme; }, testInfo.project.use.colorScheme);

test('Progress without a value moves its fill along the track', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  expect(await mountPackage(page, source)).toEqual([]);
  await theme(page, testInfo);
  expect((await painted(page, '시작 전')).share).toBe(0);
  const ends = [];
  for (const share of [0.1, 0.25, 0.4]) {
    await seek(page, '처리 중', share);
    const bar = await painted(page, '처리 중');
    expect(bar.share).toBeGreaterThan(0.1);
    ends.push(bar.end);
  }
  expect(ends).toEqual([...ends].sort((a, b) => a - b));
  // Some of the fill shows at every moment, so no frame looks like 0%.
  for (const share of [0, 0.5, 0.7, 0.8, 0.9, 0.99]) {
    await seek(page, '처리 중', share);
    expect((await painted(page, '처리 중')).share, `${share}`).toBeGreaterThan(0.1);
  }
  await seek(page, '브랜드 처리 중', 0.4);
  expect((await painted(page, '브랜드 처리 중', '브랜드 완료')).share).toBeGreaterThan(0.1);
  await seek(page, '얇은 처리 중', 0.4);
  expect((await painted(page, '얇은 처리 중')).share).toBeGreaterThan(0.1);
});

test('the moving fill follows the writing direction', async ({ page }) => {
  await mountPackage(page, source);
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  const starts = [];
  for (const share of [0.5, 0.65, 0.8]) {
    await seek(page, '처리 중', share);
    starts.push((await painted(page, '처리 중')).start);
  }
  expect(starts).toEqual([...starts].sort((a, b) => b - a));
  expect(starts[0]).toBeGreaterThan(starts[2]);
});

test('reduced motion replaces the movement with still stripes', { tag: ['@theme'] }, async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mountPackage(page, source);
  await theme(page, testInfo);
  const bar = page.getByRole('progressbar', { name: '처리 중', exact: true });
  expect(await bar.evaluate(element => element.getAnimations().length)).toBe(0);
  for (const [name, finished] of [['처리 중'], ['얇은 처리 중'], ['브랜드 처리 중', '브랜드 완료']]) {
    const { share, start, end } = await painted(page, name, finished);
    expect(share, name).toBeGreaterThan(0.3);
    expect(share, name).toBeLessThan(0.7);
    expect(start, name).toBeLessThan(0.1);
    expect(end, name).toBeGreaterThan(0.9);
  }
});

test('forced colors keep the unknown progress apart from 0%', async ({ page }) => {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion });
    await mountPackage(page, source);
    if (reducedMotion === 'no-preference') await seek(page, '처리 중', 0.4);
    expect((await painted(page, '시작 전')).share).toBe(0);
    expect((await painted(page, '처리 중')).share).toBeGreaterThan(0.1);
  }
});

test('the unknown state has no current value and gives way to a known ratio', async ({ page }) => {
  await mountPackage(page, source);
  const cdp = await page.context().newCDPSession(page);
  const node = async () => {
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    return nodes.find(item => item.role?.value === 'progressbar' && item.name?.value === '처리 중');
  };
  expect((await node()).value).toBeUndefined();
  const bar = page.getByRole('progressbar', { name: '처리 중', exact: true });
  await page.getByRole('button', { name: '크기 확인' }).click();
  // The fill grows from the start instead of shrinking from the width of the moving bar.
  const widths = await bar.evaluate(async element => {
    const seen = [];
    for (let frame = 0; frame < 30; frame++) {
      seen.push(parseFloat(getComputedStyle(element).backgroundSize));
      await new Promise(requestAnimationFrame);
    }
    return seen;
  });
  expect(Math.max(...widths)).toBeLessThanOrEqual(60);
  await expect(bar).toHaveCSS('background-size', '60% 100%');
  expect((await node()).value.value).toBe(60);
  expect(await bar.evaluate(element => element.getAnimations().length)).toBe(0);
  const { share, start } = await painted(page, '처리 중');
  expect(share).toBeCloseTo(0.6, 1);
  expect(start).toBeLessThan(0.02);
  await page.getByRole('button', { name: '다시 확인' }).click();
  expect((await node()).value).toBeUndefined();
  expect(await bar.evaluate(element => element.getAnimations().length)).toBe(1);
});
