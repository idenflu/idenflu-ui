const {test, expect} = require('@playwright/test');

const url = '/index.html#/theme-editor';
const parts = page => ({
  color: mode => page.getByRole('textbox', {name: `${mode} 브랜드 색`, exact: true}),
  summary: page.getByRole('status', {name: '상태별 대비 요약', exact: true}),
  states: mode => page.getByRole('region', {name: `${mode} 상태별 대비`, exact: true}),
  view: name => page.getByRole('group', {name: '표시할 검사', exact: true}).getByRole('button', {name}),
  preview: mode => page.getByRole('region', {name: `${mode} 미리보기`, exact: true}),
  css: page.getByRole('region', {name: '테마 CSS', exact: true}),
});
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

/** The 8-bit colors an element paints: its text or another property over the backgrounds behind it. */
const painted = (locator, property = 'color') => locator.evaluate((node, name) => {
  const canvas = Object.assign(document.createElement('canvas'), {width: 1, height: 1});
  const context = canvas.getContext('2d', {willReadFrequently: true});
  const read = () => `#${[...context.getImageData(0, 0, 1, 1).data].slice(0, 3).map(value => value.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
  const paint = color => { context.fillStyle = color; context.fillRect(0, 0, 1, 1); };
  const behind = [];
  for (let element = node; element; element = element.parentElement) behind.unshift(getComputedStyle(element).backgroundColor);
  behind.forEach(paint);
  const background = read();
  paint(getComputedStyle(node)[name]);
  return {foreground: read(), background};
}, property);
const channels = color => [1, 3, 5].map(start => parseInt(color.slice(start, start + 2), 16));
/** Browsers and the page may round a mixed channel differently by one. */
const same = (a, b) => channels(a).every((value, index) => Math.abs(value - channels(b)[index]) <= 1);

test('dark weekly and monthly previews keep Info blue when the brand changes', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(url);
  const view = parts(page);
  const area = view.preview('다크');
  const progress = area.getByRole('progressbar', {name:'진행률'});
  for (const [label, value] of [['이번 주', 64], ['이번 달', 82]]) {
    if (value === 82) await view.color('다크').fill('#B79CF2');
    const choice = area.getByRole('button', {name:label, exact:true});
    await choice.click();
    await expect(progress).toHaveJSProperty('value', value);
    await expect(progress).toHaveCSS('background-image', /rgb\(118, 175, 255\)/);
    const icon = await painted(area.locator('.idsAlert-info .idsAlert-icon'));
    expect(icon.foreground).toBe('#76AFFF');
    expect(same(icon.background, '#1E2731')).toBe(true);
    expect((await painted(choice)).foreground).toBe(value === 64 ? '#76AFFF' : '#B79CF2');
  }
});

for (const [mode, brand] of [['라이트', '#ed0b1d'], ['다크', '#ffcc00']]) {
  test(`the ${mode === '라이트' ? 'light' : 'dark'} results are the colors the real components paint in each state`, async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.goto(url);
    const view = parts(page);
    await view.color(mode).fill(brand);
    await view.view(/^전체/).click();
    const area = view.preview(mode);
    const expected = async id => {
      const text = await view.states(mode).locator(`[data-state-check="${id}"]`).textContent();
      const [foreground, background] = text.match(/#[\dA-F]{6}/g);
      return {foreground, background};
    };
    const check = async (id, locator) => {
      const [actual, wanted] = [await painted(locator), await expected(id)];
      expect(same(actual.foreground, wanted.foreground) && same(actual.background, wanted.background),
        `${id}: 화면 ${JSON.stringify(actual)}, 계산 ${JSON.stringify(wanted)}`).toBe(true);
    };
    await page.addStyleTag({content: '*, *::before, *::after { transition: none !important; }'});
    const away = () => page.mouse.move(0, 0);
    const press = async (id, button) => {
      await away();
      await check(`${id}-rest`, button);
      await button.hover();
      await check(`${id}-hover`, button);
      await page.mouse.down();
      await check(`${id}-pressed`, button);
      await page.mouse.up();
      await away();
    };
    await press('button', area.getByRole('button', {name: '저장', exact: true}));
    const soft = area.getByRole('button', {name: '미리보기', exact: true});
    await press('button-soft', soft);
    // The sample has no primary outline button, so the same button takes that class.
    await soft.evaluate(node => node.classList.replace('idsButton-soft', 'idsButton-outline'));
    await press('button-outline', soft);

    const tab = area.getByRole('tab', {name: '기본 정보', exact: true});
    await check('tab-selected', tab);
    await tab.hover();
    await check('tab-selected-hover', tab);
    await away();
    await check('segmented-selected', area.getByRole('button', {name: '이번 주', exact: true}));

    const cell = area.getByRole('cell', {name: '봄 기획전', exact: true});
    await cell.scrollIntoViewIfNeeded();
    await away();
    await check('row-selected', cell);
    await cell.hover();
    await check('row-selected-hover', cell);

    await area.getByRole('combobox', {name: '진행 상태'}).click();
    const option = page.getByRole('option', {name: '진행 중', exact: true});
    await option.hover();
    await check('option-selected-hover', option);
    await page.getByRole('option', {name: '완료', exact: true}).hover();
    await check('option-selected', option);
    await page.keyboard.press('Escape');

    await area.getByRole('button', {name: '달력 열기', exact: true}).click();
    const day = page.getByRole('button', {name: '2027년 1월 15일', exact: true});
    await away();
    await check('day-selected', day);
    await day.hover();
    await check('day-selected-hover', day);
    await page.keyboard.press('Escape');

    await check('required-rest', area.locator('.idsField-required').first());
    // The form has neither a link nor a tinted badge, so the package classes are added to it.
    await area.locator('form').evaluate(form => form.insertAdjacentHTML('beforeend',
      '<p><a class="idsLink-root idsLink-accent" href="#/theme-editor">작성 기준</a> <span class="idsBadge-root idsBadge-primary idsBadge-default">신규</span></p>'));
    const link = area.locator('.idsLink-root');
    await check('link-rest', link);
    await link.hover();
    await check('link-hover', link);
    await away();
    await check('badge-rest', area.locator('.idsBadge-primary'));

    const fill = async (id, locator) => expect(same((await painted(locator)).background, (await expected(id)).foreground), id).toBe(true);
    await fill('check-fill', area.getByRole('checkbox', {name: '변경 내용을 팀에 알리기'}).locator('+ .idsSelection-indicator'));
    await fill('switch-track', area.getByRole('switch', {name: '자동 저장'}).locator('+ .idsSelection-indicator'));

    const button = area.getByRole('button', {name: '저장', exact: true});
    await button.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(button).toBeFocused();
    // The button draws its ring as an inset shadow, and the ring's color comes first.
    const ring = await button.evaluate(node => getComputedStyle(node).boxShadow.match(/^rgb\((\d+), (\d+), (\d+)\)/).slice(1));
    expect(`#${ring.map(value => Number(value).toString(16).padStart(2, '0')).join('')}`.toUpperCase()).toBe((await expected('focus-ring')).foreground);
  });
}

test('a weak color names each failing state with its reason, and the adjusted color clears them all', {tag: ['@mobile', '@theme']}, async ({page}) => {
  await page.goto(url);
  const view = parts(page);
  await view.color('라이트').fill('#ed0b1d');
  await expect(view.summary).toContainText(/라이트: 29개 중 \d+개 미달 · .+/);
  await page.getByRole('button', {name: '상태별 결과 보기', exact: true}).press('Enter');
  await expect(page.getByRole('heading', {name: '상태별 대비', exact: true})).toBeFocused();
  const light = view.states('라이트');
  // Only failures are listed at first, with both colors and the variables behind them.
  await expect(light.locator('[data-passed="true"]')).toHaveCount(0);
  const hover = light.locator('[data-state-check="button-outline-hover"]');
  for (const text of ['Button outline 호버', '미달 3.88:1', '4.5:1 이상', '#ED0B1D', '--ids-primary-lightest']) await expect(hover).toContainText(text);
  await expect(light).not.toContainText('Button soft');
  await expect(view.states('다크')).toContainText('29개 상태가 모두 권장 대비를 충족합니다.');
  await view.view(/^전체/).press('Enter');
  await expect(light.getByRole('listitem')).toHaveCount(29);
  expect(await noOverflow(page)).toBe(true);
  // A warning never changes the color by itself.
  await expect(view.color('라이트')).toHaveValue('#ed0b1d');
  await expect(view.css).toContainText('--ids-primary: #ed0b1d');
  await light.getByRole('button', {name: /^라이트 #[\da-f]{6} 적용$/}).press('Enter');
  await expect(light).toContainText('29개 상태가 모두 권장 대비를 충족합니다.');
  await expect(view.summary).toContainText('라이트: 29개 모두 충족');
  await expect(view.color('라이트')).toHaveValue('#b60816');
  await expect(view.css).toContainText('--ids-primary: #b60816');
  await expect(page.getByRole('heading', {name: '상태별 대비', exact: true})).toBeVisible();
  // The button is gone with its warning, so the result takes the focus.
  await expect(light.getByRole('heading', {name: '라이트', exact: true})).toBeFocused();
  await view.color('라이트').fill('#ed0b1d');
  await page.getByRole('button', {name: '권장 대비로 조정', exact: true}).press('Enter');
  await expect(view.color('라이트')).toHaveValue('#b60816');
  await expect(view.color('라이트')).toBeFocused();
});

test('the package default shows the one state it leaves low without changing the exported values', async ({page}) => {
  await page.goto(url);
  const view = parts(page);
  await expect(view.summary).toContainText('라이트: 29개 중 1개 미달 · Select 옵션 선택 호버');
  await expect(view.summary).toContainText('다크: 29개 모두 충족');
  await expect(view.states('라이트')).toContainText('패키지 기본 브랜드 색에도 미달하는 상태가 있습니다.');
  await expect(view.states('라이트').locator('[data-state-check="option-selected-hover"]')).toContainText('미달 4.06:1');
  await expect(view.color('라이트')).toHaveValue('#1062d3');
  await expect(view.css).toContainText('--ids-primary: #1062d3');
});
