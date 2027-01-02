const {test, expect} = require('@playwright/test');
const {readFile} = require('node:fs/promises');
const {auditAxe} = require('../tests/axe.cjs');

// The surface styles of the templates whose whole screen has them: in the preview, in another tab and
// in the download. The address and the files are covered by tests/template-themes.test.mjs.
const all = {tag: ['@mobile', '@theme']};
const both = {tag: ['@mobile']};
const button = (scope, name) => scope.getByRole('button', {name, exact: true});
const styles = {flat: '평면형', outline: '테두리형', shadow: '그림자형'};
const screens = {
  dashboard: {title: '관리자 대시보드', panels: ['.dash-chart', '.app-panel'], groups: '.dash-metrics', second: '승인 요청'},
  settlement: {title: '매출 정산·대사', panels: ['.idsDataGrid-root'], groups: '.stl-totals', second: '월별 마감'},
};
const look = locator => locator.first().evaluate(node => {
  const {borderTopColor, borderTopWidth, backgroundColor, boxShadow, borderTopLeftRadius} = getComputedStyle(node);
  return {
    line: parseFloat(borderTopWidth) > 0 && !/^rgba\(.*, 0\)$/.test(borderTopColor), background: backgroundColor,
    shadow: boxShadow !== 'none', radius: borderTopLeftRadius,
  };
});
const canvas = scope => scope.locator('.app-frame').evaluate(node => getComputedStyle(node).backgroundColor);
const settled = async scope => {
  await expect(scope.getByRole('heading', {level: 1})).toBeVisible();
  await expect(scope.locator('.idsSkeleton-root')).toHaveCount(0);
  // Buttons enabled by the loaded data fade to their final colors.
  await expect.poll(() => scope.locator('html').evaluate(() => document.getAnimations().filter(item => item.playState === 'running').length)).toBe(0);
};
const openPreview = async (page, id) => {
  const {title} = screens[id];
  await page.goto(`/index.html#/templates/${id}`);
  const section = page.locator(`#${id}-example`), frame = page.frameLocator(`iframe[title="${title} 미리보기"]`);
  await settled(frame);
  const surface = section.getByRole('group', {name: `${title} 표면 스타일`, exact: true});
  return {title, section, frame, surface, pick: name => button(surface, name).click()};
};

for (const [id, {panels, groups, second}] of Object.entries(screens)) {
  test(`${id}: each surface style separates the areas in its own way`, all, async ({page}) => {
    for (const style of Object.keys(styles)) {
      await page.goto(`/index.html?template=${id}&surface=${style}`);
      await settled(page);
      await expect(page.locator('html')).toHaveAttribute('data-surface-style', style);
      const base = await canvas(page);
      for (const panel of panels) {
        const shown = await look(page.locator(panel));
        expect(shown, `${style} ${panel}`).toMatchObject({line: style === 'outline', shadow: style === 'shadow', radius: style === 'shadow' ? '8px' : '0px'});
        // Without a line the panel has to stand out by its color.
        if (style !== 'outline') expect(shown.background, `${style} ${panel}`).not.toBe(base);
      }
      expect((await look(page.locator(groups))).line, `${style} ${groups}`).toBe(style === 'outline');
      for (const step of ['first', 'second']) {
        if (step === 'second') {
          await button(page.getByRole('navigation', {name: '주요 메뉴'}), second).click();
          await settled(page);
        }
        const {unexpected, incomplete} = await auditAxe(page);
        expect({unexpected, incomplete}, `${style} ${step}`).toEqual({unexpected: [], incomplete: []});
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${style} ${step}`).toBeLessThanOrEqual(0);
      }
    }
  });

  test(`${id}: without a style the screen is the outlined one, and print and forced colors keep the lines`, async ({page}) => {
    await page.goto(`/index.html?template=${id}`);
    await settled(page);
    await expect(page.locator('html')).not.toHaveAttribute('data-surface-style');
    const plain = await Promise.all([canvas(page), ...panels.map(panel => look(page.locator(panel)))]);
    await page.goto(`/index.html?template=${id}&surface=outline`);
    await settled(page);
    expect(await Promise.all([canvas(page), ...panels.map(panel => look(page.locator(panel)))])).toEqual(plain);
    for (const media of [{media: 'print'}, {media: 'screen', forcedColors: 'active'}]) {
      for (const style of ['flat', 'shadow']) {
        await page.emulateMedia(media);
        await page.goto(`/index.html?template=${id}&surface=${style}`);
        await settled(page);
        for (const locator of [...panels, groups]) expect((await look(page.locator(locator))).line, `${style} ${JSON.stringify(media)} ${locator}`).toBe(true);
      }
    }
  });
}

test('changing the style keeps the screen and reaches the source, the download and a new tab', both, async ({page, context}) => {
  const {title, section, frame, surface, pick} = await openPreview(page, 'settlement');
  await expect(button(surface, '테두리형')).toHaveAttribute('aria-pressed', 'true');
  const link = section.getByRole('link', {name: `${title} 새 탭에서 열기`});
  await expect(link).toHaveAttribute('href', '?template=settlement');
  const search = frame.getByRole('searchbox', {name: '거래번호나 거래처 검색'});
  await search.fill('온담');
  await pick('평면형');
  await expect(frame.locator('html')).toHaveAttribute('data-surface-style', 'flat');
  await pick('그림자형');
  await expect(frame.locator('html')).toHaveAttribute('data-surface-style', 'shadow');
  await expect(search).toHaveValue('온담');

  await button(section, `${title} 소스 보기`).click();
  await section.getByRole('combobox', {name: `${title} 파일`}).click();
  await page.getByRole('option', {name: 'index.html'}).click();
  await expect(section.getByRole('region', {name: `${title} index.html`})).toContainText('<html lang="ko" data-surface-style="shadow">');
  await button(section, `${title} 미리보기로 돌아가기`).click();
  await expect(search).toHaveValue('온담');

  const [download] = await Promise.all([page.waitForEvent('download'), button(section, `${title} 소스 내려받기`).click()]);
  expect(download.suggestedFilename()).toBe('idenflu-template-settlement-shadow.zip');
  // The ZIP stores its files as they are.
  expect(await readFile(await download.path(), 'utf8')).toContain('<html lang="ko" data-surface-style="shadow">');
  await expect(section.getByRole('status').filter({hasText: 'idenflu-template-settlement-shadow.zip'})).toBeVisible();

  await expect(link).toHaveAttribute('href', '?template=settlement&surface=shadow');
  const [tab] = await Promise.all([context.waitForEvent('page'), link.click()]);
  await settled(tab);
  await expect(tab.locator('html')).toHaveAttribute('data-surface-style', 'shadow');

  // Back to the default: the address, the file name and the screen are the ones they were.
  await pick('테두리형');
  await expect(link).toHaveAttribute('href', '?template=settlement');
  await expect(button(section, `${title} 소스 내려받기`)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('a picked style replaces the one of the edited theme in both compared screens', async ({page}) => {
  await page.addInitScript(value => {
    if (sessionStorage.getItem('idenflu-ui-theme-editor')) return;
    sessionStorage.setItem('idenflu-ui-theme-editor', value);
    sessionStorage.setItem('idenflu-ui-template-theme', 'edited');
  }, JSON.stringify({brand: {name: 'spring-app', common: {'--ids-control-radius': '6px'}, light: {'--ids-primary': '#176545'}, dark: {'--ids-primary': '#88e6bd'}}, density: 'comfortable', surfaceStyle: 'shadow', shadowStrength: 'strong'}));
  const {title, section, frame, surface, pick} = await openPreview(page, 'dashboard');
  const pressed = () => surface.getByRole('button', {pressed: true}).allInnerTexts();
  expect(await pressed()).toEqual(['그림자형']);
  await expect(frame.locator('html')).toHaveAttribute('data-shadow-strength', 'strong');
  // A theme brings its own corners; the panels follow them.
  expect((await look(frame.locator('.dash-chart'))).radius).toBe('6px');
  await section.getByRole('switch', {name: '두 테마 나란히 비교'}).check();
  const base = page.frameLocator(`iframe[title="${title} 기본 테마 미리보기"]`), edited = page.frameLocator(`iframe[title="${title} 편집한 테마 미리보기"]`);
  for (const screen of [base, edited]) await settled(screen);
  // Each theme shows its own style until the reader picks one.
  await expect(base.locator('html')).not.toHaveAttribute('data-surface-style');
  await expect(edited.locator('html')).toHaveAttribute('data-surface-style', 'shadow');
  expect(await pressed()).toEqual([]);
  await pick('평면형');
  for (const screen of [base, edited]) await expect(screen.locator('html')).toHaveAttribute('data-surface-style', 'flat');
  await expect(edited.locator('html')).toHaveAttribute('data-brand', 'spring-app');
  await section.getByRole('switch', {name: '두 테마 나란히 비교'}).uncheck();
  const [download] = await Promise.all([page.waitForEvent('download'), button(section, `${title} 테마 넣어 내려받기`).click()]);
  expect(download.suggestedFilename()).toBe('idenflu-template-dashboard-spring-app-flat.zip');
  const files = await readFile(await download.path(), 'utf8');
  expect(files).toContain('data-surface-style="flat" data-shadow-strength="strong"');
  expect(files).toContain('| 표면 스타일 | 평면형 |');
});

test('other templates have no surface choice and ignore one in their address', async ({page}) => {
  await page.goto('/index.html#/templates/orders');
  await settled(page.frameLocator('iframe[title="주문·재고 관리 미리보기"]'));
  await expect(page.getByRole('group', {name: /표면 스타일/})).toHaveCount(0);
  await page.goto('/index.html?template=orders&surface=shadow');
  await settled(page);
  await expect(page.locator('html')).not.toHaveAttribute('data-surface-style');
});

test('the surface of the document settings stays out of a template, also when it changes', async ({page, context}) => {
  await page.addInitScript(() => { if (!localStorage.getItem('idenflu-ui-preferences-v1')) localStorage.setItem('idenflu-ui-preferences-v1', JSON.stringify({surfaceStyle: 'shadow', shadowStrength: 'strong', defaultsVersion: 3})); });
  await page.goto('/index.html?template=dashboard');
  await settled(page);
  await expect(page.locator('html')).not.toHaveAttribute('data-surface-style');
  await expect(page.locator('html')).not.toHaveAttribute('data-shadow-strength');
  await page.goto('/index.html?template=dashboard&surface=flat');
  await settled(page);
  const other = await context.newPage();
  await other.goto('/index.html#/components/card');
  await other.evaluate(() => window.IdenfluPreferences.set({surfaceStyle: 'outline', fontSize: 16}));
  await expect(other.locator('html')).toHaveAttribute('data-surface-style', 'outline');
  await page.bringToFront();
  await expect(page.locator('html')).toHaveAttribute('data-surface-style', 'flat');
  await expect(page.locator('html')).not.toHaveAttribute('data-shadow-strength');
});

test('the enhanced layout keeps filters, follows the radius and exports both choices', both, async ({page, context}) => {
  const {title, section, frame, pick} = await openPreview(page, 'settlement');
  const search = frame.getByRole('searchbox', {name: '거래번호나 거래처 검색'});
  await search.fill('온담');
  await button(section, '응용형').click();
  await expect(frame.locator('.ledger')).toBeVisible();
  await expect(search).toHaveValue('온담');
  await pick('그림자형');
  const radius = scope => scope.locator('.ledger').evaluate(node => getComputedStyle(node).borderTopLeftRadius);
  for (const value of [0, 12, 5]) {
    await page.evaluate(radius => window.IdenfluPreferences.set({radius}), value);
    await expect.poll(() => radius(frame)).toBe(`${value}px`);
    await expect(button(frame, '미해결 7건 확인')).toHaveCSS('border-top-left-radius', `${value}px`);
  }
  const link = section.getByRole('link', {name: `${title} 새 탭에서 열기`});
  await expect(link).toHaveAttribute('href', '?template=settlement&surface=shadow&layout=enhanced');
  const [tab] = await Promise.all([context.waitForEvent('page'), link.click()]);
  await expect(tab.locator('.ledger')).toBeVisible();
  expect(await radius(tab)).toBe('5px');
  await tab.close();
  const [download] = await Promise.all([page.waitForEvent('download'), button(section, `${title} 소스 내려받기`).click()]);
  expect(download.suggestedFilename()).toBe('idenflu-template-settlement-shadow-enhanced.zip');
  expect(await readFile(await download.path(), 'utf8')).toContain('data-layout="enhanced" style="--ids-control-radius: 5px" data-surface-style="shadow"');
  await button(section, '기본형').click();
  await expect(frame.locator('.stl-totals')).toBeVisible();
  await expect(search).toHaveValue('온담');
  await expect(link).toHaveAttribute('href', '?template=settlement&surface=shadow');
});
