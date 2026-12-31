const { test, expect } = require('@playwright/test');
const { auditAxe } = require('../tests/axe.cjs');

// #146, #147 and #189 to #196: the dashboard, the playgrounds and the cases of the charts document.
// The package charts on their own are checked in tests/chart.spec.js.
const bars = '주별 접수와 처리 완료';
const lines = '채널별 접수 추이';
const plot = (scope, title) => scope.getByRole('slider', {name:`${title}, 확인할 항목`, exact:true});
const panel = (scope, title) => scope.getByRole('region', {name:title, exact:true});

/** Motion is off unless a test is about it, so geometry is read from the final shapes. */
async function openCharts(page, {motion = false} = {}) {
  await page.emulateMedia({reducedMotion:motion ? 'no-preference' : 'reduce'});
  await page.goto('/index.html#/components/charts');
  const dashboard = page.locator('#charts-dashboard');
  // The plots are drawn after their width is known.
  await expect(plot(dashboard, bars).locator('.idsBarChart-bar').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expect(entering(page)).toHaveCount(0);
  return dashboard;
}
/** Charts that are still appearing for the first time. */
const entering = scope => scope.locator('.idsChart-shapes[data-enter="true"]');
/** The geometry of every shape, without the clip that only the first appearance uses. */
const geometry = scope => scope.locator('.idsChart-shapes').evaluateAll(groups => groups.map(group =>
  [...group.querySelectorAll('*')].filter(node => !node.closest('clipPath')).map(node =>
    ['d', 'x', 'y', 'width', 'height', 'cx', 'cy', 'opacity'].map(name => node.getAttribute(name)).join(' '))));
/** Long enough for a test to see a motion on its way, through the public motion variables. */
const slowMotion = scope => scope.evaluate(node => {
  for (const name of ['fast', 'normal', 'slow']) node.style.setProperty(`--ids-motion-${name}`, '3s');
});
async function choose(page, scope, name, option) {
  await scope.getByRole('combobox', {name}).click();
  await page.getByRole('option', {name:option, exact:true}).click();
}
async function expectNoPageOverflow(page) {
  const [scroll, width] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  expect(scroll).toBeLessThanOrEqual(width);
}
/** Chart text that leaves its SVG or covers another label, in every chart of the page or the given area. */
const labelProblems = (page, scope = '.route-view') => page.locator(`${scope} .idsChart-plot > svg`).evaluateAll(charts => charts.flatMap(svg => {
  const frame = svg.getBoundingClientRect(), found = [];
  const chart = svg.parentElement.getAttribute('aria-label');
  const labels = [...svg.querySelectorAll('text')].map(node => [node.textContent, node.getBoundingClientRect()]);
  labels.forEach(([name, a], index) => {
    if (a.left < frame.left - 1 || a.right > frame.right + 1 || a.top < frame.top - 1 || a.bottom > frame.bottom + 1) found.push(`${chart}: ${name} outside`);
    for (const [other, b] of labels.slice(index + 1)) {
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) found.push(`${chart}: ${name} / ${other}`);
    }
  });
  return found;
}));
/** Values beside the item being read. */
const tooltip = scope => scope.locator('.idsChart-tooltip');
const seriesStyle = scope => scope.locator('.idsLineChart-line').evaluateAll(paths => Object.fromEntries(paths.map(path => {
  const style = getComputedStyle(path);
  return [path.parentElement.dataset.series, {stroke:style.stroke, dash:style.strokeDasharray, width:style.strokeWidth}];
})));
// The legend shows a sample of each bar without data-series.
const drawnBars = scope => scope.locator('.idsBarChart-bar[data-series]');
/** Drawn heights. A bounding box would add the clipped part past the zero line. */
const barHeights = scope => drawnBars(scope).evaluateAll(nodes => nodes.map(node => node.height.baseVal.value));
const fills = scope => drawnBars(scope).locator('.idsBarChart-fill').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).fill));

test('channel charts, table markers and sparklines share their palette and counts', {tag:['@mobile','@theme']}, async ({page, isMobile}) => {
  const dashboard = await openCharts(page);
  const share = page.locator('#charts-share');
  const pies = share.locator('.idsPieChart-root');
  const numbers = ['91건','44%','52건','25.1%','37건','17.9%','18건','8.7%','9건','4.3%'];
  for (const chart of [pies.nth(0), pies.nth(1)]) {
    await expect(chart.locator('.idsPieChart-number')).toHaveText(numbers);
    await expect(chart.locator('.idsPieChart-label')).toHaveCount(0);
  }
  await expect(pies.nth(1).locator('.idsPieChart-center')).toContainText('207건');
  const outside = pies.nth(2);
  const labels = outside.locator('.idsPieChart-outside');
  if (isMobile) {
    await expect(labels).toHaveText(['44%', '25%', '18%', '9%', '4%']);
    await expect(outside.locator('.idsPieChart-name')).toHaveText(['홈페이지', '전화', '이메일', '방문', '기타']);
  } else {
    await expect(labels).toHaveText(['홈페이지 44%', '전화 25%', '이메일 18%', '방문 9%', '기타 4%']);
  }
  const colors = (nodes, property = 'fill') => nodes.evaluateAll((list, key) => list.map(node => getComputedStyle(node)[key]), property);
  const slices = pies.first().locator('.idsPieChart-slice');
  await expect(slices).toHaveCount(5);
  const palette = await colors(slices);
  expect(new Set(palette).size).toBe(5);
  expect(await colors(share.locator('.idsProportionBar-segment'))).toEqual(palette);
  expect(await colors(share.locator('table .idsChart-marker'))).toEqual(palette);
  expect(await colors(dashboard.locator('.chart-row-trend .idsSparkline-line'), 'stroke')).toEqual(palette.slice(0, 4));
  await expect(page.locator('#charts-series .idsBarChart-root')).toHaveCount(4);
  await expectNoPageOverflow(page);
});

/** The lines to the labels outside a pie, in the units of the chart: where each starts, bends and ends. */
const leaders = pie => pie.locator('.idsPieChart-leader').evaluateAll(lines => lines.map(line => {
  const points = [...line.getAttribute('d').matchAll(/[ML](\S+) ([^ML]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);
  return {item:line.parentElement.dataset.item, start:points[0], bend:points.at(-2), end:points.at(-1)};
}));

test('the lines to the labels outside the donut run level to the text in every window', {tag:'@theme'}, async ({page}) => {
  await openCharts(page);
  const donut = page.locator('#charts-share .idsPieChart-root').nth(2);
  await expect(donut.locator('.idsPieChart-leader')).toHaveCount(5);
  for (const width of [1920, 1440, 1280, 1024, 768, 390]) {
    await page.setViewportSize({width, height:900});
    await expect.poll(async () => (await leaders(donut)).map(({item, bend, end}) => [item, Math.abs(bend[1] - end[1]) < 0.01]), {message:String(width)})
      .toEqual(['web', 'phone', 'mail', 'visit', 'etc'].map(item => [item, true]));
  }
  // A chosen slice grows under its line, which stays where it is with its label.
  const place = async () => [await leaders(donut), await donut.locator('.idsPieChart-outside').evaluateAll(labels => labels.map(label => [label.getAttribute('x'), label.getAttribute('y')]))];
  const before = await place();
  await donut.getByRole('slider').press('End');
  await expect(donut.locator('[data-selected]')).toHaveCount(1);
  expect(await place()).toEqual(before);
});

test('charts stay marked as experimental and document code and props', {tag:['@mobile','@theme']}, async ({page, isMobile}) => {
  await openCharts(page);
  await expect(page.getByText('실험 단계의 차트', {exact:true})).toBeVisible();
  await expect(page.getByText(/실험 단계에서는 속성 이름과 기본 스타일이 바뀔 수 있으니/)).toBeVisible();
  if (!isMobile) await expect(page.locator('.docs-preview-label').filter({hasText:'Charts'})).toContainText('실험');
  await expect(page.locator('#charts-decisions tbody tr')).toHaveCount(14);
  for (const [id, chart] of [['waterfall', 'WaterfallChart'], ['gauge', 'GaugeChart']]) {
    await expect(page.locator(`#charts-${id} pre`)).toContainText(chart);
    await expect(page.locator('#charts-decisions tbody')).toContainText(chart);
  }
  for (const name of ['bar-chart', 'line-chart', 'sparkline', 'proportion-bar', 'pie-chart']) {
    await expect(page.locator(`#${name}-playground pre`)).toContainText("from '@idenflu/idf-ui-react'");
  }
  await expect(page.locator('#charts-api table')).not.toHaveCount(0);
  await expectNoPageOverflow(page);
  const {unexpected, incomplete} = await auditAxe(page, {include:'.route-view'});
  expect({unexpected, incomplete}).toEqual({unexpected:[], incomplete:[]});
});

test('the month drives the figures, charts and tables, and separates zero from no data', {tag:'@mobile'}, async ({page}) => {
  const dashboard = await openCharts(page);
  const metric = key => dashboard.locator(`[data-metric="${key}"]`);
  await expect(metric('received')).toContainText('198건');
  await expect(metric('received')).toContainText('전월 대비 29건 증가');
  await expect(metric('rate')).toContainText('90.9%');
  await expect(metric('rate')).toContainText('5.7%p 증가 · 개선');
  await expect(metric('overdue')).toContainText('8건 감소 · 개선');

  // The table view stays open while the month changes, and shows the new month.
  const weekly = panel(dashboard, bars);
  await plot(dashboard, bars).press('Home');
  await weekly.getByRole('button', {name:`${bars} 표로 보기`}).click();
  await expect(weekly.locator('tbody tr').nth(2)).toHaveText('11월 3주47건46건97.9%');
  await choose(page, dashboard, /^조회 월/, '2026년 10월');
  await expect(dashboard.getByRole('status').filter({hasText:/^2026년/})).toContainText('2026년 10월');
  await expect(weekly.locator('tbody tr').nth(0)).toHaveText('10월 1주36건30건83.3%');
  await expect(metric('received')).toContainText('169건');
  await expect(metric('rate')).toContainText('비교할 값 없음');

  // November's first week fell out of the range. Returning should start with nothing chosen.
  await choose(page, dashboard, /^조회 월/, '2026년 11월');
  await weekly.getByRole('button', {name:`${bars} 차트로 보기`}).click();
  await expect(plot(dashboard, bars)).toHaveAttribute('aria-valuetext', /^마지막 항목 11월 4주/);

  await choose(page, dashboard, /^조회 월/, '2026년 9월');
  await expect(metric('received')).toContainText('0건');
  await expect(metric('rate')).toContainText('계산 안 함');
  await expect(dashboard.getByText('합계가 0이라 비중을 표시할 수 없습니다.')).toBeVisible();
  // August is missing, so each line starts in September instead of running along zero.
  const slider = plot(dashboard, lines);
  await expect(slider.locator('.idsLineChart-line').first()).toHaveAttribute('d', /^M[^M]+$/);
  await slider.focus();
  await page.keyboard.press('Home');
  await expect(slider).toHaveAttribute('aria-valuetext', '8월 1주, 홈페이지 없음, 전화 없음, 이메일 없음, 방문 없음');
  await page.keyboard.press('End');
  await expect(slider).toHaveAttribute('aria-valuetext', /^9월 4주, 홈페이지 0건/);

  await choose(page, dashboard, /^조회 월/, '2026년 8월');
  await expect(dashboard.getByText('집계된 데이터가 없습니다', {exact:true})).toBeVisible();
  await expect(dashboard.locator('.chart-board')).toHaveCount(0);
  await expectNoPageOverflow(page);
});

test('card trends start counts at zero, draw the rate without a fill and stay in equal cards', {tag:['@mobile','@theme']}, async ({page}) => {
  const dashboard = await openCharts(page);
  const trend = key => dashboard.locator(`[data-metric="${key}"] .chart-metric-trend`);
  /** Heights of the filled points above the zero line of the area. */
  const heights = await trend('received').locator('.idsChart-area').evaluate(path => {
    const points = path.getAttribute('d').match(/[ML]([\d.]+) ([\d.]+)/g).map(part => Number(part.split(' ')[1]));
    return points.slice(1, -1).map(y => points[0] - y);
  });
  expect(heights).toHaveLength(8);
  expect(heights[0] / heights[7]).toBeCloseTo(36 / 58, 2);
  await expect(trend('completed').locator('.idsChart-area')).toHaveCount(1);
  await expect(trend('rate').locator('.idsChart-area')).toHaveCount(0);
  await expect(trend('rate').locator('.idsSparkline-dot')).toHaveCount(1);

  for (const month of ['2026년 11월', '2026년 10월', '2026년 9월']) {
    await choose(page, dashboard, /^조회 월/, month);
    const cards = await dashboard.locator('[data-metric]').evaluateAll(nodes => nodes.map(card => {
      const frame = card.getBoundingClientRect(), chart = card.querySelector('.chart-metric-trend').getBoundingClientRect();
      const label = card.querySelector('.chart-metric-history > span:first-child');
      const period = label.getBoundingClientRect();
      const marks = [...card.querySelectorAll('.idsSparkline-line, .idsSparkline-dot, .idsChart-area')].map(node => node.getBoundingClientRect());
      return {
        row:Math.round(frame.top), height:Math.round(frame.height), bottom:Math.round(frame.bottom - chart.bottom),
        labeled:label.textContent === '최근 8주' && period.width > 0 && period.right < chart.left && chart.width > 0
          && Math.abs(period.top + period.height / 2 - chart.top - chart.height / 2) <= 1,
        inside:[period, chart, ...marks].every(box => box.left >= frame.left - 0.5 && box.right <= frame.right + 0.5 && box.top >= frame.top && box.bottom <= frame.bottom),
      };
    }));
    expect(cards.every(card => card.labeled), month).toBe(true);
    expect(cards.every(card => card.inside), month).toBe(true);
    for (const row of new Set(cards.map(card => card.row))) {
      const same = cards.filter(card => card.row === row);
      expect(new Set(same.map(card => card.height)).size, month).toBe(1);
      expect(new Set(same.map(card => card.bottom)).size, month).toBe(1);
    }
  }
});

test('arrow keys read weeks, and the kept week and focus survive the table view', {tag:['@mobile','@theme']}, async ({page}) => {
  const dashboard = await openCharts(page);
  for (const [title, weeks, home, next] of [
    [bars, 4, '11월 1주, 11/1–11/7, 접수 42건, 처리 완료 38건', '11월 2주, 11/8–11/14, 접수 51건, 처리 완료 44건'],
    [lines, 8, '10월 1주, 홈페이지 15건, 전화 11건, 이메일 7건, 방문 3건', '10월 2주, 홈페이지 19건, 전화 13건, 이메일 8건, 방문 4건'],
  ]) {
    const section = panel(dashboard, title), slider = plot(dashboard, title);
    await slider.focus();
    await expect(slider).toHaveAttribute('aria-valuetext', /^마지막 항목 11월 4주/);
    const height = (await section.boundingBox()).height;
    await page.keyboard.press('Home');
    await expect(slider).toHaveAttribute('aria-valuetext', home);
    await page.keyboard.press('ArrowLeft');
    await expect(slider).toHaveAttribute('aria-valuenow', '1');
    await page.keyboard.press('ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuetext', next);
    // Reading a week never moves the plot.
    expect((await section.boundingBox()).height).toBeCloseTo(height, 0);

    // With the keyboard. A press on the button is outside the chart and releases the week.
    const toggle = section.getByRole('button');
    await toggle.press('Enter');
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveText('차트로 보기');
    await expect(section.locator('tbody tr')).toHaveCount(weeks);
    await expect(section.locator('tbody tr[aria-current]')).toHaveCount(1);
    await expect(section.locator('tbody tr[aria-current] th')).toHaveText(next.split(',')[0]);
    await toggle.press('Enter');
    await expect(toggle).toBeFocused();
    await expect(slider).toHaveAttribute('aria-valuetext', next);

    await slider.focus();
    await page.keyboard.press('Escape');
    await expect(slider).toHaveAttribute('aria-valuetext', /^마지막 항목 11월 4주/);
  }
});

test('hover shows a week beside the cursor, a click keeps it and the legend never changes', async ({page}) => {
  const dashboard = await openCharts(page);
  const section = panel(dashboard, bars), slider = plot(dashboard, bars);
  const legend = section.locator('.idsChart-legend'), values = tooltip(section);
  await slider.scrollIntoViewIfNeeded();
  await expect(legend).toHaveText('접수처리 완료');
  const still = async () => JSON.stringify([await legend.boundingBox(), await legend.textContent(), await slider.boundingBox()]);
  const before = await still();
  const third = await slider.locator('.idsChart-value').filter({hasText:/^47$/}).boundingBox();
  const week = [third.x + third.width / 2, third.y + 60];
  await page.mouse.move(...week);
  await expect(values).toHaveText('11월 3주11/15–11/21접수47건처리 완료46건');
  const box = await values.boundingBox();
  expect(Math.min(Math.abs(box.x - week[0]), Math.abs(box.x + box.width - week[0]))).toBeLessThan(120);
  await page.mouse.move(2, 2);
  await expect(values).toHaveCount(0);
  await page.mouse.click(...week);
  await page.mouse.move(2, 2);
  await expect(values).toContainText('접수47건');
  // Another week is shown while the pointer is on it, and then the kept one again.
  const first = await slider.locator('.idsChart-value').filter({hasText:/^42$/}).boundingBox();
  await page.mouse.move(first.x + first.width / 2, first.y + 60);
  await expect(values).toContainText('접수42건');
  await page.mouse.move(2, 2);
  await expect(values).toContainText('접수47건');
  expect(await still()).toBe(before);
  // Clicking the kept week again releases it.
  await page.mouse.click(...week);
  await page.mouse.move(2, 2);
  await expect(values).toHaveCount(0);
  await expect(slider).toHaveAttribute('aria-valuetext', /^마지막 항목/);
  // Escape closes values that only follow the pointer.
  await page.mouse.move(...week);
  await expect(values).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(values).toHaveCount(0);
});

test('a week chosen before the chart was drawn opens no values until the chart is used', {tag:'@mobile'}, async ({page}) => {
  const dashboard = await openCharts(page);
  const section = panel(dashboard, bars), slider = plot(dashboard, bars), toggle = section.getByRole('button');
  await slider.press('Home');
  await expect(tooltip(section)).toContainText('11월 1주');
  await toggle.press('Enter');
  await expect(tooltip(section)).toHaveCount(0);
  await toggle.press('Enter');
  await expect(slider).toHaveAttribute('aria-valuetext', /^11월 1주/);
  await expect(slider.locator('.idsChart-band')).toHaveCount(1);
  await expect(tooltip(section)).toHaveCount(0);
  await slider.press('ArrowRight');
  await expect(tooltip(section)).toContainText('11월 2주');
});

test('a press outside or in another chart releases the kept week, and new data keeps it', {tag:'@mobile'}, async ({page, isMobile}) => {
  const dashboard = await openCharts(page);
  const press = locator => isMobile ? locator.tap() : locator.click();
  const weekly = panel(dashboard, bars), channel = panel(dashboard, lines), rate = dashboard.locator('[data-metric="rate"] .chart-metric-label');
  const kept = section => section.locator('.idsChart-band, .idsLineChart-cursor');
  for (const outside of [weekly.getByRole('heading', {name:bars}), rate]) {
    await press(plot(dashboard, bars));
    await expect(tooltip(weekly)).toHaveCount(1);
    await press(outside);
    await expect(page.locator('.idsChart-tooltip')).toHaveCount(0);
    await expect(kept(weekly)).toHaveCount(0);
  }
  await press(plot(dashboard, bars));
  await press(plot(dashboard, lines));
  await expect(tooltip(channel)).toHaveCount(1);
  await expect(page.locator('.idsChart-tooltip')).toHaveCount(1);
  await expect(kept(weekly)).toHaveCount(0);
  // The view switch is outside too, so neither the table nor the chart after it has a week left.
  const toggle = channel.getByRole('button');
  await press(toggle);
  await expect(channel.locator('tbody tr')).toHaveCount(8);
  await expect(channel.locator('tbody tr[aria-current]')).toHaveCount(0);
  await press(toggle);
  await expect(plot(dashboard, lines)).toHaveAttribute('aria-valuetext', /^마지막 항목/);

  // Another month from the keyboard only changes the data. The week is still in it.
  await plot(dashboard, lines).press('Home');
  await plot(dashboard, lines).press('ArrowRight');
  await expect(plot(dashboard, lines)).toHaveAttribute('aria-valuetext', /^10월 2주/);
  await expect(plot(dashboard, lines)).toHaveAttribute('aria-valuenow', '2');
  const month = dashboard.getByRole('combobox', {name:/^조회 월/});
  await month.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(month).toContainText('2026년 10월');
  await expect(plot(dashboard, lines)).toHaveAttribute('aria-valuetext', /^10월 2주/);
  await expect(plot(dashboard, lines)).toHaveAttribute('aria-valuenow', '6');
  await expect(tooltip(channel)).toContainText('10월 2주');
});

test('a segment without a marker shows its name, value and share', {tag:'@mobile'}, async ({page, isMobile}) => {
  const dashboard = await openCharts(page);
  const share = panel(dashboard, '채널별 접수 비중'), bar = share.locator('.idsProportionBar-plot');
  await bar.scrollIntoViewIfNeeded();
  const visit = await share.locator('[data-item="visit"] rect').boundingBox();
  const at = [visit.x + visit.width / 2, visit.y + visit.height / 2];
  if (isMobile) await page.touchscreen.tap(...at);
  else await page.mouse.move(...at);
  await expect(tooltip(share)).toHaveText(/^방문18건 · 9\.1%$/);
  const box = await tooltip(share).boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(visit.y);
  await expectNoPageOverflow(page);
});

test('a tap keeps the week, a second tap releases it and a sideways drag reads weeks', {tag:['@mobile','@mobile-only']}, async ({page}) => {
  const dashboard = await openCharts(page);
  const slider = plot(dashboard, lines);
  await slider.scrollIntoViewIfNeeded();
  const box = await slider.boundingBox();
  const position = {x:box.width * 0.55, y:box.height / 2};
  await slider.tap({position});
  await expect(slider).toHaveAttribute('aria-valuetext', /^1[01]월 \d주, /);
  const kept = await slider.getAttribute('aria-valuenow');
  expect(Number(kept)).toBeGreaterThan(2);
  await slider.tap({position});
  await expect(slider).toHaveAttribute('aria-valuetext', /^마지막 항목/);
  await slider.tap({position:{x:2, y:box.height / 2}});
  await expect(slider).toHaveAttribute('aria-valuenow', '1');

  // Real touch input: the browser decides between the drag and the scroll from touch-action.
  const client = await page.context().newCDPSession(page);
  const touch = (type, x, y) => client.send('Input.dispatchTouchEvent', {type, touchPoints:type === 'touchEnd' ? [] : [{x, y}]});
  const drag = async (from, to) => {
    await touch('touchStart', ...from);
    for (let step = 1; step <= 8; step++) await touch('touchMove', from[0] + (to[0] - from[0]) * step / 8, from[1] + (to[1] - from[1]) * step / 8);
    await touch('touchEnd');
  };
  const scroll = () => page.evaluate(() => scrollY);
  const before = await scroll(), middle = box.y + box.height / 2;
  await drag([box.x + 40, middle], [box.x + box.width - 6, middle]);
  await expect(slider).toHaveAttribute('aria-valuenow', '8');
  await expect(slider).toHaveAttribute('aria-valuetext', /^11월 4주/);
  expect(await scroll()).toBe(before);
  await drag([box.x + 60, middle], [box.x + 60, middle - 120]);
  await expect.poll(scroll).toBeGreaterThan(before + 40);
});

test('labels stay inside the charts and apart from each other at every width', {tag:'@theme'}, async ({page}) => {
  const dashboard = await openCharts(page);
  const chart = panel(dashboard, lines).locator('.idsLineChart-root');
  for (const width of [1440, 1240, 1000, 768, 520, 430, 360, 320]) {
    await page.setViewportSize({width, height:900});
    // Below 300px of plot the names move from the line ends to the top.
    await expect.poll(() => chart.evaluate(node => {
      const plotWidth = node.querySelector('.idsChart-plot').clientWidth;
      const labels = node.querySelector('.idsLineChart-ends').clientWidth, em = node.querySelector('.idsChart-ruler').clientWidth;
      return node.dataset.legend === (plotWidth - labels - 2 * em >= 300 ? 'direct' : 'top');
    }), {message:String(width)}).toBe(true);
    await expect.poll(() => labelProblems(page), {message:String(width)}).toEqual([]);
    await expectNoPageOverflow(page);
    if (width === 1440) await expect(chart).toHaveAttribute('data-legend', 'direct');
    if (width <= 360) await expect(chart).toHaveAttribute('data-legend', 'top');
  }
});

test('every kind of input data is drawn, named and free of overlaps', async ({page}) => {
  await openCharts(page);
  const errors = [];
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const section = page.locator('#charts-data');
  const slider = kind => section.locator('.idsChart-plot').nth(kind === 'bar' ? 0 : 1);
  const last = /^마지막 항목/;
  const cases = [
    ['집계 중인 주', async () => {
      await expect(slider('bar')).toHaveAttribute('aria-valuetext', /집계 중, 접수 21건$/);
      await expect(section.locator('.idsBarChart-bar[data-incomplete]')).toHaveCount(1);
    }],
    ['음수', async () => {
      await slider('bar').press('End');
      await slider('bar').press('ArrowLeft');
      await expect(slider('bar')).toHaveAttribute('aria-valuetext', /접수 -1건$/);
      // The bar hangs from the zero line and its number sits below it.
      const [bar, zero, number] = await slider('bar').evaluate(node => {
        const box = selector => node.querySelector(selector).getBoundingClientRect();
        const value = [...node.querySelectorAll('.idsChart-value')].find(text => text.textContent === '-4').getBoundingClientRect();
        const {y, height} = node.querySelectorAll('.idsBarChart-bar')[4], top = box('svg').top + y.baseVal.value;
        return [{top, bottom:top + height.baseVal.value}, ...[box('.idsChart-baseline'), value].map(({top, bottom}) => ({top, bottom}))];
      });
      expect(bar.top).toBeGreaterThanOrEqual(zero.top - 1);
      expect(number.top).toBeGreaterThan(bar.bottom - 2);
    }],
    ['집계 없음', async () => {
      await expect(slider('bar').locator('text').filter({hasText:/^없음$/})).toHaveCount(2);
      await expect(slider('bar').locator('.idsChart-value').filter({hasText:/^0$/})).toHaveCount(1);
      await expect(slider('line').locator('.idsLineChart-line')).toHaveAttribute('d', /^M[^M]+M[^M]+$/);
    }],
    ['소수', async () => { await expect(slider('line')).toHaveAttribute('aria-valuetext', /접수 0.53시간$/); }],
    ['네 자리 이상', async () => { await expect(slider('bar')).toHaveAttribute('aria-valuetext', /접수 4,410건$/); }],
    ['52주', async () => {
      await expect(slider('bar').locator('.idsBarChart-bar')).toHaveCount(52);
      await expect(slider('bar').locator('.idsChart-value')).toHaveCount(0);
    }],
    ['숫자가 아닌 값', async () => {
      await slider('bar').press('Home');
      await slider('bar').press('ArrowRight');
      await slider('bar').press('ArrowRight');
      await expect(slider('bar')).toHaveAttribute('aria-valuetext', /접수 없음$/);
      expect(errors.some(text => text.includes('NaN') && text.includes('Infinity'))).toBe(true);
    }],
    ['빈 배열', async () => {
      await expect(section.locator('.idsChart-plot')).toHaveCount(0);
      await expect(section.locator('.idsChart-empty')).toHaveCount(2);
    }],
  ];
  for (const [name, check] of cases) {
    await page.setViewportSize({width:1240, height:900});
    await choose(page, section, /^입력 데이터/, name);
    await check();
    if (name !== '숫자가 아닌 값' && name !== '빈 배열') await expect(slider('line')).toHaveAttribute('aria-valuetext', last);
    for (const width of [1240, 760, 360, 320]) {
      await page.setViewportSize({width, height:900});
      await expect.poll(() => labelProblems(page, '#charts-data'), {message:`${name} ${width}`}).toEqual([]);
      await expectNoPageOverflow(page);
    }
  }
});

test('a narrow axis keeps 97.4 and 97.5 apart and names the target line', {tag:['@mobile','@theme']}, async ({page}) => {
  await openCharts(page);
  const section = page.locator('#charts-domain'), slider = section.locator('.idsChart-plot');
  await expect(slider.locator('.idsChart-axis').filter({hasText:/^80%$/})).toHaveCount(1);
  await expect(slider.locator('.idsChart-axis').filter({hasText:/^0%$/})).toHaveCount(0);
  await expect(slider.locator('.idsChart-area')).toHaveCount(0);
  await expect(section.locator('.idsChart-reference')).not.toHaveCount(0);
  await expect(section).toContainText('목표 90%');
  const described = await slider.evaluate(node => node.getAttribute('aria-describedby').split(' ').map(id => document.getElementById(id).textContent).join(' '));
  expect(described).toContain('목표 90%');
});

test('47 and 46 are both written without outlines, and 18 of 198 keeps 9.09% of the bar', {tag:'@mobile'}, async ({page}) => {
  const dashboard = await openCharts(page);
  const slider = plot(dashboard, bars);
  await expect(slider.locator('.idsChart-value')).toHaveText(['42', '38', '51', '44', '47', '46', '58', '52']);
  const heights = await barHeights(slider);
  expect(heights[4]).toBeGreaterThan(heights[5] + 1);
  await expect(slider.locator('.idsBarChart-outline:visible')).toHaveCount(0);
  for (const width of [1240, 360, 320]) {
    await page.setViewportSize({width, height:900});
    const share = panel(dashboard, '채널별 접수 비중');
    await expect.poll(() => share.locator('.idsProportionBar-root').evaluate(root => {
      const frame = root.querySelector('svg').getBoundingClientRect(), visit = root.querySelector('[data-item="visit"] rect').getBoundingClientRect();
      // The 2px divider belongs to the segment, so the share runs from the end of the one before it.
      return Math.round((visit.width + 2) / frame.width * 10000) / 100;
    }), {message:String(width)}).toBeCloseTo(9.09, 1);
    await expect(share.locator('tr[data-channel="visit"]')).toContainText('18건');
    await expect(share.locator('tr[data-channel="visit"]')).toContainText('9%');
  }
});

test('narrow tables keep every number and heading on one line without scrolling', {tag:'@theme'}, async ({page}) => {
  const dashboard = await openCharts(page);
  const share = panel(dashboard, '채널별 접수 비중');
  /** Cells whose text takes more than one line, and how far the table leaves its region. */
  const problems = scope => scope.locator('table').evaluate(table => {
    const wrapped = [...table.querySelectorAll('thead th, tbody th, tbody td')].flatMap(cell => {
      const nodes = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT), tops = [];
      for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) if (rect.width) tops.push(rect.top);
      }
      return tops.length && Math.max(...tops) - Math.min(...tops) > 4 ? [cell.textContent] : [];
    });
    const region = table.closest('[role="region"]');
    return {wrapped, overflow:Math.max(0, region.scrollWidth - region.clientWidth)};
  });
  for (const width of [320, 360]) {
    await page.setViewportSize({width, height:900});
    await expect.poll(() => problems(share), {message:String(width)}).toEqual({wrapped:[], overflow:0});
    // The trend is a hint beside the numbers, so it stays narrower than the name and values.
    const [trend, name] = await share.locator('tr[data-channel="web"]').evaluate(row =>
      [row.querySelector('.chart-row-trend'), row.querySelector('th')].map(node => node.getBoundingClientRect().width));
    expect(trend).toBeGreaterThan(40);
    expect(trend).toBeLessThan(name);
    for (const title of [bars, lines]) {
      const section = panel(dashboard, title);
      await section.getByRole('button').click();
      await expect.poll(() => problems(section), {message:`${title} ${width}`}).toEqual({wrapped:[], overflow:0});
      await section.getByRole('button').click();
    }
    await expectNoPageOverflow(page);
  }
  // "계산 안 함" is the longest share.
  await choose(page, dashboard, /^조회 월/, '2026년 9월');
  await expect.poll(async () => (await problems(share)).wrapped).toEqual([]);
});

test('emphasis keeps the color, marker and pattern of every channel', {tag:'@theme'}, async ({page}) => {
  const dashboard = await openCharts(page);
  const chart = panel(dashboard, lines);
  const before = await seriesStyle(chart);
  expect(new Set(Object.values(before).map(style => style.stroke)).size).toBe(4);
  expect(new Set(Object.values(before).map(style => style.dash)).size).toBe(4);

  await choose(page, dashboard, /^강조할 채널/, '이메일');
  const emphasized = await seriesStyle(chart);
  for (const key of Object.keys(before)) {
    expect(emphasized[key].stroke, key).toBe(before[key].stroke);
    expect(emphasized[key].dash, key).toBe(before[key].dash);
    expect(parseFloat(emphasized[key].width), key).toBe(key === 'mail' ? 3 : 1.5);
  }
  await expect(chart.locator('[data-series="mail"] .idsChart-marker:visible')).toHaveCount(8);
  await expect(dashboard.locator('tr[data-channel="mail"]')).toHaveAttribute('aria-current', 'true');
});

test('variables of an area reach only its charts, and a series color comes first', {tag:'@theme'}, async ({page}) => {
  const dashboard = await openCharts(page);
  const card = kind => page.locator(`#charts-style [data-chart-style="${kind}"]`);
  const teal = 'rgb(13, 138, 128)';
  const initial = await fills(plot(dashboard, bars));
  expect((await fills(card('default'))).slice(0, 2)).toEqual(initial.slice(0, 2));
  const [muted, area] = await fills(card('area'));
  expect(muted).toBe(initial[0]);
  expect(area).toBe(teal);
  expect((await fills(card('series')))[1]).toBe('rgb(144, 101, 208)');
  // The radius applies to the value end only, and the grid of the area is hidden.
  const shape = kind => card(kind).evaluate(node => ({
    radius:getComputedStyle(node.querySelector('.idsBarChart-bar > [data-end]')).rx,
    grid:getComputedStyle(node.querySelector('.idsChart-guide')).stroke,
  }));
  expect((await shape('area')).radius).toBe('4px');
  expect((await shape('default')).radius).toMatch(/^0(px)?$/);
  expect((await shape('area')).grid).toBe('rgba(0, 0, 0, 0)');
  expect((await shape('default')).grid).not.toBe('rgba(0, 0, 0, 0)');
});

test('colors of a chart follow the theme and match the markers beside it', {tag:'@theme'}, async ({page}) => {
  await openCharts(page);
  const card = kind => page.locator(`#charts-colors [data-chart-colors="${kind}"]`);
  const strokes = async () => Object.values(await seriesStyle(card('theme'))).map(style => style.stroke);
  const theme = value => page.locator('html').evaluate((node, name) => { node.dataset.theme = name; }, value);
  await theme('light');
  expect(await strokes()).toEqual(['rgb(3, 153, 140)', 'rgb(134, 45, 88)', 'rgb(207, 116, 30)', 'rgb(157, 117, 237)']);
  await theme('dark');
  expect(await strokes()).toEqual(['rgb(60, 196, 201)', 'rgb(215, 63, 107)', 'rgb(231, 171, 72)', 'rgb(125, 139, 240)']);
  const paint = selector => card('list').locator(selector).evaluateAll(nodes => nodes.map(node => getComputedStyle(node).fill));
  const segments = await paint('.idsProportionBar-segment');
  expect(segments.slice(0, 2)).toEqual(['rgb(30, 148, 121)', 'rgb(242, 87, 156)']);
  expect(await paint('li .idsChart-marker')).toEqual(segments);
});

test('playground options change the chart and the copied code together', async ({page}) => {
  await openCharts(page);
  const section = page.locator('#bar-chart-playground');
  await section.getByRole('checkbox', {name:'bordered', exact:true}).or(section.getByRole('switch', {name:'bordered', exact:true})).check();
  await expect(drawnBars(section).locator('.idsBarChart-outline:visible')).toHaveCount(8);
  await expect(section.locator('pre')).toContainText('bordered');
  await section.getByRole('checkbox', {name:'stacked', exact:true}).or(section.getByRole('switch', {name:'stacked', exact:true})).check();
  await expect(section.locator('pre')).toContainText('key: "open"');
  await expect(section.getByRole('slider', {name:/확인할 항목/})).toHaveAttribute('aria-valuetext', /처리 완료 52건, 미처리 6건, 합계 58건$/);
  const slider = section.getByRole('slider', {name:/확인할 항목/});
  await slider.press('Home');
  await expect(tooltip(section)).toHaveText(/11월 1주처리 완료38건미처리4건합계42건$/);
  await section.getByRole('group', {name:'tooltip', exact:true}).getByText('none', {exact:true}).click();
  await expect(section.locator('pre')).toContainText('tooltip="none"');
  await slider.press('ArrowRight');
  await expect(slider.locator('.idsChart-band')).toHaveCount(1);
  await expect(tooltip(section)).toHaveCount(0);
});

// #353: hover draws attention to the unchanged slice. Only a press changes the shape.
test('hover dims the other pie slices and only a chosen one grows', async ({page}) => {
  await openCharts(page, {motion:true});
  const section = page.locator('#pie-chart-playground'), slider = section.getByRole('slider', {name:/확인할 항목/});
  const web = section.locator('.idsPieChart-slice').first();
  await slider.scrollIntoViewIfNeeded();
  // The circle leaves 4px and an outline around it inside the square plot.
  const frame = await slider.locator('svg').first().boundingBox();
  const radius = frame.width / 2 - 5, x = frame.x + frame.width / 2, y = frame.y + frame.height / 2;
  // The first slice covers three o'clock and the second one six o'clock.
  const grown = () => page.evaluate(([x, y]) => document.elementsFromPoint(x, y)
    .find(node => node.matches('.idsPieChart-slice'))?.parentElement.dataset.item ?? null, [x + radius + 2, y]);
  const colors = () => slider.locator('.idsPieChart-slice').evaluateAll(slices => slices.map(slice => getComputedStyle(slice).fill));
  for (const theme of ['light', 'dark']) {
    await page.mouse.move(0, 0);
    await page.locator('html').evaluate((node, name) => { node.dataset.theme = name; }, theme);
    // Wait for the previous hover to clear and the theme's slice gap to settle.
    await slider.evaluate(async node => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await Promise.allSettled(node.getAnimations({subtree:true}).map(animation => animation.finished));
    });
    const rest = await colors(), shape = await web.getAttribute('d');
    await page.mouse.move(x + radius / 2, y);
    await expect.poll(async () => (await colors()).map((color, i) => color !== rest[i])).toEqual(rest.map((_, i) => i !== 0));
    await expect(web).toHaveAttribute('d', shape);
    expect(await grown()).toBeNull();

    await page.mouse.click(x + radius / 2, y);
    await expect.poll(grown).toBe('web');
    await page.mouse.move(x, y + radius / 2);
    await expect(tooltip(section)).toContainText('전화');
    expect(await grown()).toBe('web');
    await expect.poll(async () => (await colors())[1]).toBe(rest[1]);
    await page.mouse.move(0, 0);
    await expect.poll(colors).toEqual(rest);
    expect(await grown()).toBe('web');
    await page.mouse.click(x + radius / 2, y);
    await expect.poll(grown).toBeNull();

    await page.mouse.click(x + radius / 2, y);
    await expect.poll(grown).toBe('web');
    await slider.press('Escape');
    await expect.poll(grown).toBeNull();
    await slider.press('Home');
    await expect.poll(grown).toBe('web');
    await slider.press('Escape');
    await expect.poll(grown).toBeNull();
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  const durations = await slider.locator('svg *').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).transitionDuration));
  expect(durations.flatMap(value => value.split(', ')).filter(value => parseFloat(value) > 0.001)).toEqual([]);
});

test('bordered outlines the pie slices in the muted text color, also in print and forced colors', {tag:'@theme'}, async ({page}) => {
  await openCharts(page);
  const section = page.locator('#pie-chart-playground'), slider = section.getByRole('slider', {name:/확인할 항목/});
  const toggle = section.getByRole('checkbox', {name:'bordered', exact:true}).or(section.getByRole('switch', {name:'bordered', exact:true}));
  const fills = () => section.locator('.idsPieChart-slice').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).fill));
  /** 1px lines of the chart in the color of the muted text. */
  const outlines = () => slider.locator('svg *').evaluateAll(nodes => {
    const probe = document.body.appendChild(document.createElement('span'));
    probe.style.color = 'var(--ids-text-muted)';
    const muted = getComputedStyle(probe).color;
    probe.remove();
    return nodes.filter(node => {
      const style = getComputedStyle(node);
      return style.stroke === muted && style.strokeWidth === '1px';
    }).length;
  });
  await expect(toggle).not.toBeChecked();
  await expect(section.locator('pre')).not.toContainText('bordered');
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((node, name) => { node.dataset.theme = name; }, theme);
    if (await toggle.isChecked()) await toggle.uncheck();
    await expect.poll(outlines).toBe(0);
    const before = await fills();
    await toggle.check();
    await expect.poll(outlines).toBeGreaterThan(0);
    expect(await fills()).toEqual(before);
    await expect(section.locator('pre')).toContainText(/^\s*bordered$/m);
  }
  await page.emulateMedia({media:'print'});
  await expect.poll(outlines).toBeGreaterThan(0);
  await page.emulateMedia({media:'screen', forcedColors:'active'});
  // Forced colors replace the token with a system color, so any visible line counts.
  await expect.poll(() => slider.locator('svg *').evaluateAll(nodes => nodes.filter(node => {
    const style = getComputedStyle(node);
    return style.stroke !== 'none' && parseFloat(style.strokeWidth) > 0;
  }).length)).toBeGreaterThan(0);
});

test('the legend options of a playground move the names and change the code', async ({page}) => {
  await openCharts(page);
  const section = page.locator('#line-chart-playground'), root = section.locator('.idsLineChart-root');
  const align = section.getByRole('group', {name:'legendAlign', exact:true});
  await choose(page, section, /^legend/, 'bottom');
  await expect(root).toHaveAttribute('data-legend', 'bottom');
  await align.getByText('center', {exact:true}).click();
  await expect(section.locator('pre')).toContainText('legend="bottom"');
  await expect(section.locator('pre')).toContainText('legendAlign="center"');
  await expect(root.locator('.idsLineChart-end')).toHaveCount(0);
  await expect(root.locator('.idsChart-key')).toHaveCount(4);
  const toggle = section.getByRole('switch', {name:'legendToggle'});
  await toggle.click();
  await expect(section.locator('pre')).toContainText('legendToggle');
  const phone = root.getByRole('button', {name:/^전화/});
  await phone.hover();
  await expect(root.locator('[data-series="phone"]')).toHaveAttribute('data-highlighted', 'true');
  await phone.click();
  await expect(root.locator('.idsLineChart-line')).toHaveCount(3);
  await choose(page, section, /^legend/, 'none');
  await expect(root.locator('.idsChart-legend')).toHaveCount(0);
  await expect(root.locator('.idsLineChart-line')).toHaveCount(4);
  await expect(toggle).toHaveCount(0);
  await expect(section.locator('pre')).not.toContainText('legendToggle');
  await expect(align).toHaveCount(0);
  await expect(section.locator('pre')).not.toContainText('legendAlign');
});

// #203: the shapes themselves are checked in packages/react/tests/chart.test.mjs.
test('curve changes the line, its fill and the copied code but no value or marker', {tag:'@mobile'}, async ({page}) => {
  await openCharts(page);
  for (const [id, path] of [['line-chart', '.idsLineChart-line'], ['sparkline', '.idsSparkline-line']]) {
    const section = page.locator(`#${id}-playground`), choice = section.getByRole('group', {name:'curve', exact:true});
    const line = section.locator(path).first(), marks = section.locator('.idsLineChart-root g[data-series] .idsChart-marker, .idsSparkline-dot');
    const places = () => marks.evaluateAll(nodes => nodes.map(node => node.getAttribute('d') ?? [node.getAttribute('cx'), node.getAttribute('cy')].join(' ')));
    await expect(line).toBeVisible();
    const straight = await line.getAttribute('d'), before = await places();
    await expect(section.locator('pre')).not.toContainText('curve=');
    for (const curve of ['smooth', 'step']) {
      await choice.getByText(curve, {exact:true}).click();
      await expect(section.locator('pre')).toContainText(`curve="${curve}"`);
      await expect(line).not.toHaveAttribute('d', straight);
      expect(await places()).toEqual(before);
    }
    await choice.getByText('linear', {exact:true}).click();
    await expect(line).toHaveAttribute('d', straight);
    await expect(section.locator('pre')).not.toContainText('curve=');
  }
  const examples = page.locator('#charts-curve [data-chart-curve]');
  await expect(examples).toHaveCount(3);
  const source = page.locator('#charts-curve pre');
  await expect(source).toContainText('curve={curve}');
  await expect(source).toContainText('다음 기록까지 값이 유지될 때');
  for (const example of await examples.all()) {
    await expect(example.locator('.idsChart-area')).toHaveCount(2);
    await expect(example.locator('g[data-series] .idsChart-marker')).toHaveCount(7);
    const slider = example.getByRole('slider');
    await slider.press('Home');
    await expect(slider).toHaveAttribute('aria-valuetext', '11월 1일, 재고 24개');
    await slider.press('Escape');
  }
});

test('equal latest values, long names and an open count of one stay readable', {tag:['@mobile','@theme']}, async ({page}) => {
  const dashboard = await openCharts(page);
  const channelStyles = await seriesStyle(panel(dashboard, lines));
  const limits = page.locator('#charts-limits');
  const labels = panel(limits, '선 끝 라벨 배치');
  await labels.scrollIntoViewIfNeeded();
  // The tied series are listed in reverse, and still look like the same channels.
  const reversed = await seriesStyle(labels);
  for (const key of Object.keys(channelStyles)) expect(reversed[key], key).toEqual(channelStyles[key]);
  const ends = labels.locator('.idsLineChart-endValue');
  if (await ends.count()) {
    await expect(ends).toHaveText(['14건', '14건', '14건', '14건']);
    const tops = (await ends.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top))).sort((a, b) => a - b);
    for (let i = 1; i < tops.length; i++) expect(tops[i] - tops[i - 1]).toBeGreaterThan(19);
  } else {
    await expect(labels.locator('.idsChart-key .idsLineChart-latest')).toHaveText(['14건', '14건', '14건', '14건']);
  }
  await limits.getByText('긴 채널명', {exact:true}).click();
  // A name is written once, at its line end or above the chart.
  await expect(labels.locator('.idsChart-key, .idsLineChart-end').filter({hasText:'공식 홈페이지 문의 양식'})).toHaveCount(1);
  await expect.poll(() => labelProblems(page)).toEqual([]);

  const stacked = plot(limits, '처리 완료와 미처리');
  await stacked.focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(stacked).toHaveAttribute('aria-valuetext', '11월 3주, 처리 완료 46건, 미처리 1건, 합계 47건');
  // One open request keeps its real height beside 46 completed ones.
  const [done, open] = (await barHeights(stacked)).slice(4, 6);
  expect(open).toBeLessThan(done / 20);
  expect(open).toBeGreaterThan(0);
  await expectNoPageOverflow(page);
});

test('forced colors tell the series apart by marker, pattern and outline', {tag:['@theme','@mobile']}, async ({page, isMobile}) => {
  await page.emulateMedia({forcedColors:'active'});
  const dashboard = await openCharts(page);
  const chart = panel(dashboard, lines);
  const styles = Object.values(await seriesStyle(chart));
  expect(new Set(styles.map(style => style.stroke)).size).toBe(1);
  expect(new Set(styles.map(style => style.dash)).size).toBe(4);
  // Every observed week has a marker once color is gone.
  await expect(chart.locator('.idsChart-plot .idsChart-marker:visible')).toHaveCount(32);
  const columns = await fills(plot(dashboard, bars));
  expect(columns[0]).not.toBe(columns[1]);
  await expect(plot(dashboard, bars).locator('.idsBarChart-outline:visible')).toHaveCount(8);
  const segment = dashboard.locator('.idsProportionBar-segment').first();
  const [fill, canvas] = await segment.evaluate(node => [getComputedStyle(node).fill, getComputedStyle(document.body).backgroundColor]);
  expect(fill).not.toBe(canvas);
  await expect(dashboard.locator('.idsProportionBar-root .idsChart-marker')).toHaveCount(4);
  if (isMobile) await page.setViewportSize({width:360, height:740});
  const limits = page.locator('#charts-limits');
  await limits.getByText('긴 채널명', {exact:true}).click();
  await expect.poll(() => labelProblems(page)).toEqual([]);
  await expectNoPageOverflow(page);
});

test('nothing in a chart depends on a background, which paper leaves out', async ({page}) => {
  await openCharts(page);
  await page.emulateMedia({media:'print'});
  // The fixed skip link must not print over the preceding page's charts.
  await expect(page.locator('.skip-link')).toBeHidden();
  const painted = await page.locator('.route-view :is(.idsChart-root, .idsSparkline-root, .idsProportionBar-root)').evaluateAll(charts => charts.flatMap(chart =>
    // The export menu is not printed.
    [chart, ...chart.querySelectorAll('*')].filter(node => node.checkVisibility()).filter(node => {
      const style = getComputedStyle(node);
      return style.backgroundColor !== 'rgba(0, 0, 0, 0)' || style.backgroundImage !== 'none';
    }).map(node => node.className.baseVal ?? node.className)));
  expect(painted).toEqual([]);
  // The view box scales a chart that was drawn for a wide screen into the page instead of cutting it.
  const missing = await page.locator('.route-view .idsChart-svg:not(.idsChart-mark)').evaluateAll(nodes => nodes.filter(node => !node.hasAttribute('viewBox')).length);
  expect(missing).toBe(0);
});

test('the motion example replays first appearances and value changes, and ends like the still charts', async ({page}) => {
  await openCharts(page, {motion:true});
  const section = page.locator('#charts-motion');
  const change = section.getByRole('button', {name:'수치 바꾸기'}), replay = section.getByRole('button', {name:'처음부터 다시 보기'});
  const motion = section.getByRole('switch', {name:'모션'}).or(section.getByRole('checkbox', {name:'모션'}));
  await expect(section.locator('.idsChart-shapes')).toHaveCount(6);
  await section.scrollIntoViewIfNeeded();

  // Without motion, both results are drawn at once.
  await motion.uncheck();
  const first = await geometry(section);
  await change.click();
  const second = await geometry(section);
  second.forEach((shapes, index) => expect(shapes, `chart ${index}`).not.toEqual(first[index]));
  await change.click();
  expect(await geometry(section)).toEqual(first);

  // Turning motion on does not replay what is already shown.
  await slowMotion(section);
  await motion.check();
  await expect(entering(section)).toHaveCount(0);
  expect(await geometry(section)).toEqual(first);

  await change.click();
  const between = await geometry(section);
  between.forEach((shapes, index) => expect(shapes, `chart ${index} is on its way`).not.toEqual(second[index]));
  await expect.poll(() => geometry(section), {timeout:15000}).toEqual(second);

  await replay.click();
  await expect(entering(section)).toHaveCount(6);
  await expect(entering(section)).toHaveCount(0, {timeout:15000});
  expect(await geometry(section)).toEqual(second);

  // A chosen slice stays chosen through a change of values.
  const donut = section.locator('[data-chart-motion="pie"]').getByRole('slider');
  await donut.press('Home');
  // The keyboard only changes the values here. A press on the button is outside the chart, as at the end.
  await change.press('Enter');
  await expect(donut).toHaveAttribute('aria-valuetext', /^홈페이지/);
  await expect(section.locator('[data-chart-motion="pie"] [data-item="web"]')).toHaveAttribute('data-selected', 'true');
  await expect.poll(() => geometry(section.locator('[data-chart-motion="bar"]')), {timeout:15000}).toEqual([first[0]]);

  // A new size or theme is not a new value.
  await page.setViewportSize({width:760, height:900});
  await page.locator('html').evaluate(node => { node.dataset.theme = 'dark'; });
  await page.waitForTimeout(500);
  const resized = await geometry(section);
  await page.waitForTimeout(300);
  await expect(entering(section)).toHaveCount(0);
  expect(await geometry(section)).toEqual(resized);
  await expectNoPageOverflow(page);
  await change.click();
  await expect(donut).toHaveAttribute('aria-valuetext', /^첫 항목/);
});

test('turning motion off finishes a change at once, and reduced motion wins', async ({page}) => {
  await openCharts(page, {motion:true});
  const section = page.locator('#charts-motion');
  const change = section.getByRole('button', {name:'수치 바꾸기'});
  const motion = section.getByRole('switch', {name:'모션'}).or(section.getByRole('checkbox', {name:'모션'}));
  await section.scrollIntoViewIfNeeded();
  await motion.uncheck();
  const first = await geometry(section);
  await change.click();
  const second = await geometry(section);
  await change.click();

  await slowMotion(section);
  await motion.check();
  await change.click();
  expect(await geometry(section)).not.toEqual(second);
  await motion.uncheck();
  expect(await geometry(section)).toEqual(second);

  await motion.check();
  await page.emulateMedia({reducedMotion:'reduce'});
  await change.click();
  expect(await geometry(section)).toEqual(first);
  await page.getByRole('button', {name:'처음부터 다시 보기'}).click();
  await expect(entering(section)).toHaveCount(0);
  expect(await geometry(section)).toEqual(first);
});

test('quick month changes leave no old shapes and keep the latest values readable', async ({page}) => {
  const dashboard = await openCharts(page, {motion:true});
  const heights = await barHeights(plot(dashboard, bars));
  await slowMotion(dashboard);

  await choose(page, dashboard, /^조회 월/, '2026년 10월');
  // The values are read while the bars are still moving.
  const shapes = plot(dashboard, bars).locator('.idsChart-shapes');
  await expect.poll(() => shapes.evaluate(group => group.getAnimations().length)).toBe(1);
  await expect(entering(plot(dashboard, bars))).toHaveCount(0);
  await plot(dashboard, bars).press('Home');
  await expect(plot(dashboard, bars)).toHaveAttribute('aria-valuetext', /^10월 1주.*접수 36건/);
  await choose(page, dashboard, /^조회 월/, '2026년 9월');
  await choose(page, dashboard, /^조회 월/, '2026년 8월');
  await expect(dashboard.locator('.chart-board')).toHaveCount(0);
  await choose(page, dashboard, /^조회 월/, '2026년 9월');
  await expect(dashboard.getByText('합계가 0이라 비중을 표시할 수 없습니다.')).toBeVisible();
  await expect(dashboard.locator('.idsProportionBar-segment')).toHaveCount(0);
  await choose(page, dashboard, /^조회 월/, '2026년 11월');

  await expect(drawnBars(plot(dashboard, bars))).toHaveCount(8);
  await expect.poll(() => barHeights(plot(dashboard, bars)), {timeout:15000}).toEqual(heights);
  await expect(dashboard.locator('.idsProportionBar-segment')).toHaveCount(4);
});
