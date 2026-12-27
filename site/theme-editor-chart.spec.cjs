const {test, expect} = require('@playwright/test');

const url = '/index.html#/theme-editor';
const parts = page => {
  const mode = name => page.getByRole('region', {name: `${name} 차트 색상`, exact: true});
  return {
    mode,
    field: (name, series) => mode(name).getByRole('textbox', {name: `${name} 차트 ${series}`, exact: true}),
    item: (name, number) => mode(name).locator(`[data-chart-color="${number}"]`),
    charts: name => page.getByRole('region', {name: `${name} 차트 미리보기`, exact: true}),
    button: name => page.getByRole('button', {name, exact: true}),
    css: page.getByRole('region', {name: '테마 CSS', exact: true}),
  };
};
const web = '1 · 웹', mobile = '2 · 모바일';
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const rgb = hex => `rgb(${[1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16)).join(', ')})`;
/** Whether the bars and the lines of a preview both paint a color. */
const paints = (preview, color) => expect.poll(() => preview.evaluate((node, wanted) => ['막대', '추이'].map(name =>
  [...node.querySelectorAll(`[role="slider"][aria-label*="${name}"] svg *`)]
    .some(shape => [getComputedStyle(shape).fill, getComputedStyle(shape).stroke].includes(wanted))), rgb(color))).toEqual([true, true]);

test('each theme edits its own chart colors, which the charts and the exported CSS use at once', {tag: ['@mobile', '@theme']}, async ({page}) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url);
  const view = parts(page);
  await page.getByRole('button', {name: '차트 색상 편집', exact: true}).press('Enter');
  await expect(page.getByRole('heading', {name: '차트 색상', exact: true, level: 2})).toBeFocused();
  // The defaults pass, so the first screen has no warning, and nothing is exported for them.
  for (const name of ['라이트', '다크']) await expect(view.mode(name).getByRole('status').first()).toHaveText('네 색 모두 카드와 페이지 배경에서 3:1 이상입니다.');
  await expect(view.css).not.toContainText('--ids-chart');
  await paints(view.charts('라이트'), '#438af5');
  await paints(view.charts('다크'), '#8fbdff');

  await view.field('라이트', web).fill('#0d8a80');
  await paints(view.charts('라이트'), '#0d8a80');
  await paints(view.charts('다크'), '#8fbdff');
  // The light palette now has reset buttons. Both charts must still line up side by side.
  const [light, dark] = await Promise.all(['라이트', '다크'].map(mode => view.charts(mode).boundingBox()));
  if (light.x !== dark.x) {
    expect(light.y).toBeCloseTo(dark.y, 0);
    const [left, right] = await Promise.all(['라이트', '다크'].map(mode => view.item(mode, 3).boundingBox()));
    expect(left.y).toBeCloseTo(right.y, 0);
  }
  await view.mode('다크').getByLabel(`다크 차트 ${mobile} 고르기`, {exact: true}).fill('#ffd166');
  await paints(view.charts('다크'), '#ffd166');
  await expect(view.field('다크', mobile)).toHaveValue('#ffd166');
  for (const text of ['--ids-chart-series-1: #0d8a80', '--ids-chart-series-2: #ffd166']) await expect(view.css).toContainText(text);
  await expect(view.css).not.toContainText('--ids-chart-series-3');
  expect(await noOverflow(page)).toBe(true);

  // Unfinished text changes nothing and is explained once the field is left.
  await view.field('라이트', web).fill('#0d8');
  await view.field('라이트', web).fill('red');
  await view.field('라이트', web).press('Tab');
  await expect(view.field('라이트', web)).toHaveAccessibleDescription(/#RGB나 #RRGGBB로 입력해주세요/);
  await expect(view.css).not.toContainText('red');
  expect(errors).toEqual([]);
});

test('low contrast and equal colors are explained, and only a pressed button changes them', {tag: ['@mobile', '@theme']}, async ({page}) => {
  await page.goto(url);
  const view = parts(page);
  await view.field('라이트', web).fill('#ffd166');
  await expect(view.item('라이트', 1)).toContainText('대비 미달 카드 1.44:1 · 배경 1.44:1');
  await expect(view.mode('라이트').getByRole('status').first()).toHaveText('1번 색의 대비가 3:1보다 낮습니다.');
  await expect(view.field('라이트', web)).toHaveValue('#ffd166');
  await expect(page.getByText('라이트: 1개 변경 · 확인할 색 1개', {exact: true})).toBeVisible();
  // The brand checks stay as they were.
  await expect(page.getByRole('status', {name: '대비 확인', exact: true})).toHaveText('두 테마에서 검사한 색 조합은 권장 대비를 충족합니다.');
  await expect(page.getByRole('status', {name: '상태별 대비 요약', exact: true})).toContainText('라이트: 29개 중 1개 미달 · Select 옵션 선택 호버');
  await view.item('라이트', 1).getByRole('button', {name: /적용$/}).press('Enter');
  await expect(view.item('라이트', 1)).toHaveAttribute('data-passed', 'true');
  await expect(view.field('라이트', web)).toBeFocused();
  await expect(view.field('라이트', web)).not.toHaveValue('#ffd166');

  await view.field('라이트', mobile).fill(await view.field('라이트', web).inputValue());
  await expect(view.mode('라이트').getByRole('status').first()).toContainText('1번, 2번 색이 같아 색으로 구분할 수 없습니다.');
  await expect(view.item('라이트', 2)).toContainText('1번 색과 같음');
  await view.item('라이트', 2).getByRole('button', {name: /기본색으로$/}).press('Enter');
  await expect(view.field('라이트', mobile)).toHaveValue('#008466');
  await expect(view.field('라이트', mobile)).toBeFocused();

  // One press resets a theme, and the same button brings the colors back until the next edit.
  await view.field('다크', web).fill('#ffffff');
  const kept = await view.field('라이트', web).inputValue();
  await view.button('라이트 모두 기본색으로').press('Enter');
  await expect(view.field('라이트', web)).toHaveValue('#438af5');
  await expect(view.field('다크', web)).toHaveValue('#ffffff');
  await expect(view.button('라이트 차트 색 되살리기')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(view.field('라이트', web)).toHaveValue(kept);
  await view.button('라이트 모두 기본색으로').press('Enter');
  await view.field('라이트', mobile).fill('#0d8a80');
  await expect(view.button('라이트 차트 색 되살리기')).toHaveCount(0);
  expect(await noOverflow(page)).toBe(true);
});

test('chart colors follow a reload, a saved theme, a preset, a comparison and JSON', {tag: ['@mobile']}, async ({page}) => {
  await page.goto(url);
  const view = parts(page);
  await view.field('라이트', web).fill('#0d8a80');
  await page.reload();
  await expect(view.field('라이트', web)).toHaveValue('#0d8a80');
  await view.button('테마 저장').press('Enter');
  const save = page.getByRole('dialog', {name: '테마 저장', exact: true});
  await expect(save).toContainText('라이트 차트 1 #0d8a80');
  await save.getByRole('textbox', {name: '저장할 이름', exact: true}).fill('차트 테마');
  await page.keyboard.press('Enter');
  await expect(save).toBeHidden();

  await view.button('테마 열기').press('Enter');
  const open = page.getByRole('dialog', {name: '테마 열기', exact: true});
  await open.getByRole('tab', {name: '프리셋'}).press('Enter');
  await open.getByRole('button', {name: '조밀한 운영 화면 열기', exact: true}).press('Enter');
  await expect(view.field('라이트', web)).toHaveValue('#438af5');
  await page.getByRole('combobox', {name: '비교할 테마'}).press('Enter');
  await page.getByRole('option', {name: /^차트 테마/}).click();
  await paints(view.charts('라이트'), '#438af5');
  await paints(view.charts('비교 라이트'), '#0d8a80');
  const row = page.getByRole('row').filter({has: page.getByRole('rowheader', {name: '라이트 차트 색상', exact: true})});
  for (const text of ['#438af5', '#0d8a80', '다름']) await expect(row).toContainText(text);
  expect(await noOverflow(page)).toBe(true);
  await view.button('이전 편집으로 되돌리기').press('Enter');
  await expect(view.field('라이트', web)).toHaveValue('#0d8a80');

  await page.getByRole('tab', {name: '설정 JSON', exact: true}).click();
  await expect(page.getByRole('region', {name: '테마 JSON', exact: true})).toContainText('"--ids-chart-series-1": "#0d8a80"');
  await page.getByRole('tab', {name: '적용 방법', exact: true}).click();
  await expect(page.getByText(/차트 색상 변수를 지원하는 @idenflu\/idf-ui-react 버전이 필요합니다/)).toBeVisible();
  await view.button('설정 불러오기').press('Enter');
  const load = page.getByRole('dialog', {name: '테마 설정 불러오기', exact: true});
  const text = load.getByRole('textbox', {name: '테마 설정 JSON', exact: true});
  await text.fill('{"brand":{"name":"app","dark":{"--ids-chart-series-2":"green"}}}');
  await load.getByRole('button', {name: '적용', exact: true}).press('Enter');
  await expect(text).toHaveAccessibleDescription(/brand\.dark\.--ids-chart-series-2/);
  await text.fill('{"brand":{"name":"app","dark":{"--ids-chart-series-2":"#ffd166"}}}');
  await load.getByRole('button', {name: '적용', exact: true}).press('Enter');
  await expect(view.field('다크', mobile)).toHaveValue('#ffd166');
  await expect(view.field('라이트', web)).toHaveValue('#438af5');
});

test('the playground draws its charts with the edited colors', async ({page}) => {
  await page.goto(url);
  const view = parts(page);
  await view.field('라이트', web).fill('#0d8a80');
  await page.getByRole('group', {name: '미리보기 보기 방식', exact: true}).getByRole('button', {name: '라이트', exact: true}).click();
  await page.getByRole('link', {name: '플레이그라운드에서 보기', exact: true}).click();
  const stage = page.locator('.playground-editor .site-theme-scope');
  await expect(stage).toBeVisible();
  const picker = page.getByRole('navigation', {name: '컴포넌트 선택', exact: true});
  await picker.getByRole('link', {name: 'LineChart', exact: true}).click();
  const line = key => stage.locator(`[data-series="${key}"] .idsLineChart-line`);
  await expect(line('web')).toHaveCSS('stroke', rgb('#0d8a80'));
  await page.getByRole('switch', {name: 'legendToggle', exact: true}).click();
  const other = await line('phone').evaluate(node => getComputedStyle(node).stroke);
  await stage.getByRole('button', {name: /^홈페이지/}).hover();
  await expect(line('web')).toHaveCSS('stroke', rgb('#0d8a80'));
  await expect(line('phone')).not.toHaveCSS('stroke', other);
  await page.mouse.move(0, 0);
  await expect(line('phone')).toHaveCSS('stroke', other);
});

test('a legend name hides its series in its own chart only', {tag: ['@mobile']}, async ({page}) => {
  await page.goto(url);
  const charts = parts(page).charts('라이트');
  const names = charts.getByRole('button', {name: /웹/});
  await expect(names).toHaveCount(2);
  await expect(names.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await names.nth(0).press('Enter');
  await expect(names.nth(0)).toHaveAttribute('aria-pressed', 'false');
  await expect(names.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(parts(page).charts('다크').getByRole('button', {name: /웹/}).nth(0)).toHaveAttribute('aria-pressed', 'true');
});

test('a reset, a preset and JSON without chart colors all drop the edited ones', {tag: ['@mobile']}, async ({page}) => {
  await page.goto(url);
  const view = parts(page);
  const stored = () => page.evaluate(() => sessionStorage.getItem('idenflu-ui-theme-editor'));
  const replacements = {
    reset: () => view.button('초기화').press('Enter'),
    preset: async () => {
      await view.button('테마 열기').press('Enter');
      const dialog = page.getByRole('dialog', {name: '테마 열기', exact: true});
      await dialog.getByRole('tab', {name: '프리셋'}).press('Enter');
      await dialog.getByRole('button', {name: '패키지 기본 열기', exact: true}).press('Enter');
    },
    json: async () => {
      await view.button('설정 불러오기').press('Enter');
      const dialog = page.getByRole('dialog', {name: '테마 설정 불러오기', exact: true});
      await dialog.getByRole('textbox', {name: '테마 설정 JSON', exact: true}).fill('{"brand":{"name":"app"},"density":"default"}');
      await dialog.getByRole('button', {name: '적용', exact: true}).press('Enter');
    },
  };
  for (const [name, replace] of Object.entries(replacements)) {
    await view.field('라이트', web).fill('#205ba8');
    await view.field('다크', mobile).fill('#ffd166');
    expect(await stored(), name).toContain('#205ba8');
    await replace();
    await expect(view.field('라이트', web), name).toHaveValue('#438af5');
    await expect(view.field('다크', mobile), name).toHaveValue('#10c37b');
    await expect(view.css, name).not.toContainText('--ids-chart');
    expect(await stored(), name).not.toContain('--ids-chart');
    // The edit before the replacement still comes back with its chart colors.
    await view.button('이전 편집으로 되돌리기').press('Enter');
    await expect(view.field('라이트', web), name).toHaveValue('#205ba8');
    await expect(view.field('다크', mobile), name).toHaveValue('#ffd166');
  }
  await view.button('초기화').press('Enter');
  await page.reload();
  await expect(view.field('라이트', web)).toHaveValue('#438af5');
});
