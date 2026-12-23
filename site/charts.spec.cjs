const { test, expect } = require('@playwright/test');
const { auditAxe } = require('../tests/axe.cjs');

// #146, #147: the charts on this page are a documentation preview, not package components.
const bars = '주별 접수와 처리 완료';
const lines = '채널별 접수 추이';
const plot = (scope, title) => scope.getByRole('slider', {name:`${title}, 확인할 주`, exact:true});
const panel = (scope, title) => scope.getByRole('region', {name:title, exact:true});

async function openCharts(page) {
  await page.goto('/index.html#/components/charts');
  const dashboard = page.locator('#charts-dashboard');
  // The plots are drawn after their width is known.
  await expect(plot(dashboard, bars).locator('.chart-column').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return dashboard;
}
async function choose(page, dashboard, name, option) {
  await dashboard.getByRole('combobox', {name}).click();
  await page.getByRole('option', {name:option, exact:true}).click();
}
async function expectNoPageOverflow(page) {
  const [scroll, width] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  expect(scroll).toBeLessThanOrEqual(width);
}
/** Chart text that leaves its SVG or covers another label. */
const labelProblems = page => page.locator('.chart-plot > svg').evaluateAll(charts => charts.flatMap(svg => {
  const frame = svg.getBoundingClientRect(), found = [];
  const labels = [...svg.querySelectorAll('text')].map(node => [node.textContent, node.getBoundingClientRect()]);
  labels.forEach(([name, a], index) => {
    if (a.left < frame.left - 1 || a.right > frame.right + 1 || a.top < frame.top - 1 || a.bottom > frame.bottom + 1) found.push(`${name} outside`);
    for (const [other, b] of labels.slice(index + 1)) {
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) found.push(`${name} / ${other}`);
    }
  });
  return found;
}));
const seriesStyle = scope => scope.locator('.chart-line').evaluateAll(paths => Object.fromEntries(paths.map(path => {
  const style = getComputedStyle(path);
  return [path.parentElement.dataset.series, {stroke:style.stroke, dash:style.strokeDasharray, width:style.strokeWidth}];
})));

test('charts are marked as an unreleased preview without package code to copy', {tag:['@mobile','@theme']}, async ({page}) => {
  await openCharts(page);
  await expect(page.getByText('개발 중인 차트 미리보기', {exact:true})).toBeVisible();
  await expect(page.getByText(/아직 React 패키지에 포함되지 않습니다/)).toBeVisible();
  await expect(page.locator('.route-view pre')).toHaveCount(0);
  await expect(page.locator('.route-view').getByRole('button', {name:/복사/})).toHaveCount(0);
  await expect(page.locator('#charts-decisions tbody tr')).toHaveCount(12);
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

  // November's first week fell out of the range. Returning should show the latest week.
  await choose(page, dashboard, /^조회 월/, '2026년 11월');
  await weekly.getByRole('button', {name:`${bars} 차트로 보기`}).click();
  await expect(plot(dashboard, bars)).toHaveAttribute('aria-valuetext', /^최신 11월 4주/);

  await choose(page, dashboard, /^조회 월/, '2026년 9월');
  await expect(metric('received')).toContainText('0건');
  await expect(metric('rate')).toContainText('계산 안 함');
  await expect(dashboard.getByText('접수가 0건이라 비중을 계산하지 않습니다.')).toBeVisible();
  // August is missing, so each line starts in September instead of running along zero.
  const slider = plot(dashboard, lines);
  await expect(slider.locator('.chart-line').first()).toHaveAttribute('d', /^M[^M]+$/);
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

test('arrow keys read weeks, and the kept week and focus survive the table view', {tag:['@mobile','@theme']}, async ({page}) => {
  const dashboard = await openCharts(page);
  for (const [title, weeks, home, next] of [
    [bars, 4, '11월 1주, 접수 42건, 처리 완료 38건', '11월 2주, 접수 51건, 처리 완료 44건'],
    [lines, 8, '10월 1주, 홈페이지 15건, 전화 11건, 이메일 7건, 방문 3건', '10월 2주, 홈페이지 19건, 전화 13건, 이메일 8건, 방문 4건'],
  ]) {
    const section = panel(dashboard, title), slider = plot(dashboard, title);
    await slider.focus();
    await expect(slider).toHaveAttribute('aria-valuetext', /^최신 11월 4주/);
    const height = (await section.boundingBox()).height;
    await page.keyboard.press('Home');
    await expect(slider).toHaveAttribute('aria-valuetext', home);
    await page.keyboard.press('ArrowLeft');
    await expect(slider).toHaveAttribute('aria-valuenow', '1');
    await page.keyboard.press('ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuetext', next);
    // Reading a week never moves the plot.
    expect((await section.boundingBox()).height).toBeCloseTo(height, 0);

    const toggle = section.getByRole('button');
    await toggle.click();
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveText('차트로 보기');
    await expect(section.locator('tbody tr')).toHaveCount(weeks);
    await expect(section.locator('tbody tr[aria-current]')).toHaveCount(1);
    await expect(section.locator('tbody tr[aria-current] th')).toHaveText(next.split(',')[0]);
    await toggle.click();
    await expect(toggle).toBeFocused();
    await expect(slider).toHaveAttribute('aria-valuetext', next);

    await slider.focus();
    await page.keyboard.press('Escape');
    await expect(slider).toHaveAttribute('aria-valuetext', /^최신 11월 4주/);
  }
});

test('hover shows a week for a moment and a click keeps it', async ({page}) => {
  const dashboard = await openCharts(page);
  const slider = plot(dashboard, bars), reading = panel(dashboard, bars).locator('.chart-reading');
  await slider.scrollIntoViewIfNeeded();
  const third = slider.locator('.chart-value').filter({hasText:/^47$/});
  const box = await third.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 60);
  await expect(reading).toContainText('접수47건');
  await expect(reading).toContainText('처리 완료46건');
  await page.mouse.move(2, 2);
  await expect(reading).not.toContainText('47건');
  await page.mouse.click(box.x + box.width / 2, box.y + 60);
  await page.mouse.move(2, 2);
  await expect(reading).toContainText('47건');
  // Clicking the kept week again releases it.
  await page.mouse.click(box.x + box.width / 2, box.y + 60);
  await page.mouse.move(2, 2);
  await expect(reading).not.toContainText('47건');
});

test('a tap keeps the week and a second tap releases it', {tag:['@mobile','@mobile-only']}, async ({page}) => {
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
  await expect(slider).toHaveAttribute('aria-valuetext', /^최신/);
  await slider.tap({position:{x:2, y:box.height / 2}});
  await expect(slider).toHaveAttribute('aria-valuenow', '1');
});

test('labels stay inside the charts and apart from each other at every width', {tag:'@theme'}, async ({page}) => {
  const dashboard = await openCharts(page);
  const figure = panel(dashboard, lines).locator('.chart-figure');
  for (const width of [1440, 1240, 1000, 768, 520, 430, 360, 320]) {
    await page.setViewportSize({width, height:900});
    // Below 300px of plot the names move from the line ends to the top.
    await expect.poll(() => figure.evaluate(node => {
      const plotWidth = node.querySelector('.chart-plot').clientWidth;
      const labels = node.querySelector('.chart-label-size').clientWidth, em = node.querySelector('.chart-ruler').clientWidth;
      return node.dataset.labels === (plotWidth - labels - 2 * em >= 300 ? 'direct' : 'legend');
    }), {message:String(width)}).toBe(true);
    await expect.poll(() => labelProblems(page), {message:String(width)}).toEqual([]);
    await expectNoPageOverflow(page);
    if (width === 1440) await expect(figure).toHaveAttribute('data-labels', 'direct');
    if (width <= 360) await expect(figure).toHaveAttribute('data-labels', 'legend');
  }
});

test('47 and 46 are both written, and 18 of 198 keeps 9.09% of the bar', {tag:'@mobile'}, async ({page}) => {
  const dashboard = await openCharts(page);
  await expect(plot(dashboard, bars).locator('.chart-value')).toHaveText(['42', '38', '51', '44', '47', '46', '58', '52']);
  const heights = await plot(dashboard, bars).locator('.chart-column').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height));
  expect(heights[4]).toBeGreaterThan(heights[5] + 1);
  const share = panel(dashboard, '채널별 접수 비중');
  const widths = await share.locator('.chart-share').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().width));
  const total = widths.reduce((sum, width) => sum + width, 0);
  expect(widths[3] / total * 100).toBeCloseTo(9.09, 1);
  await expect(share.locator('tr[data-channel="visit"]')).toContainText('18건');
  await expect(share.locator('tr[data-channel="visit"]')).toContainText('9%');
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
      [row.querySelector('.chart-sparkline'), row.querySelector('th')].map(node => node.getBoundingClientRect().width));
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

test('emphasis and palette keep the marker and pattern of every channel', {tag:'@theme'}, async ({page}) => {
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
  await expect(chart.locator('[data-series="mail"] .chart-marker:visible')).toHaveCount(8);
  await expect(dashboard.locator('tr[data-channel="mail"]')).toHaveAttribute('aria-current', 'true');

  await dashboard.getByRole('button', {name:'4색 후보', exact:true}).click();
  const candidate = await seriesStyle(chart);
  expect(candidate.web.stroke).toBe(before.web.stroke);
  expect(candidate.phone.stroke).not.toBe(before.phone.stroke);
  const reversed = await seriesStyle(panel(page.locator('#charts-limits'), '선 끝 라벨 배치'));
  for (const key of Object.keys(before)) {
    expect(candidate[key].dash, key).toBe(before[key].dash);
    expect(reversed[key].stroke, key).toBe(candidate[key].stroke);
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
  const ends = labels.locator('.chart-end-value');
  if (await ends.count()) {
    await expect(ends).toHaveText(['14건', '14건', '14건', '14건']);
    const tops = (await ends.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top))).sort((a, b) => a - b);
    for (let i = 1; i < tops.length; i++) expect(tops[i] - tops[i - 1]).toBeGreaterThan(19);
  } else {
    await expect(labels.locator('.chart-keys b')).toHaveText(['14건', '14건', '14건', '14건']);
  }
  await limits.getByRole('button', {name:'긴 채널명', exact:true}).click();
  await expect(labels.locator('.chart-key').filter({hasText:'공식 홈페이지 문의 양식'})).toHaveCount(1);
  await expect.poll(() => labelProblems(page)).toEqual([]);

  const stacked = plot(limits, '처리 완료와 미처리');
  await stacked.focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(stacked).toHaveAttribute('aria-valuetext', '11월 3주, 처리 완료 46건, 미처리 1건');
  // One open request keeps its real height beside 46 completed ones.
  const [done, open] = await stacked.locator('.chart-column').evaluateAll(nodes => nodes.slice(4, 6).map(node => node.getBBox().height));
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
  await expect(chart.locator('.chart-plot .chart-marker:visible')).toHaveCount(32);
  const columns = await plot(dashboard, bars).locator('.chart-column').evaluateAll(nodes => nodes.slice(0, 2).map(node => getComputedStyle(node).fill));
  expect(columns[0]).not.toBe(columns[1]);
  const share = dashboard.locator('.chart-share > i').first();
  const [fill, canvas] = await share.evaluate(node => [getComputedStyle(node).backgroundColor, getComputedStyle(document.body).backgroundColor]);
  expect(fill).not.toBe(canvas);
  await expect(dashboard.locator('.chart-share .chart-mark')).toHaveCount(4);
  if (isMobile) await page.setViewportSize({width:360, height:740});
  const limits = page.locator('#charts-limits');
  await limits.getByRole('button', {name:'긴 채널명', exact:true}).click();
  await expect.poll(() => labelProblems(page)).toEqual([]);
  await expectNoPageOverflow(page);
});
