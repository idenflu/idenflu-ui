const {test, expect} = require('@playwright/test');
const base = '/index.html#/';

test('Button API is reachable from the table of contents and shows public prop types', {tag:'@mobile'}, async ({page,isMobile}) => {
  await page.goto(base + 'components/buttons');
  if (isMobile) await page.locator('.docs-toc > summary').click();
  const contents = page.getByRole('navigation', {name:'이 페이지 목차'});
  await expect(contents.getByRole('link')).toHaveText(['기본 사용법', '사용 기준', '조합 편집기', '외형과 색상', '상태', '글자 버튼', '켜고 끄는 버튼', '크기와 너비', '아이콘 조합', '링크 버튼', 'Button API', '스타일']);
  await contents.getByRole('link', {name:'Button API',exact:true}).click();
  await expect(page).toHaveURL(/components\/buttons\?section=button-api-title$/);
  const api = page.locator('#button-api');
  await expect(api.getByRole('heading', {name:'Button API'})).toBeFocused();
  const fullWidth = api.getByRole('row').filter({has:page.getByRole('rowheader', {name:'fullWidth',exact:true})});
  await expect(fullWidth.getByRole('cell').nth(0)).toContainText('boolean');
  await expect(fullWidth.getByRole('cell').nth(1)).toHaveText('false');
  await expect(api.getByRole('region', {name:'Button 속성',exact:true}).getByRole('rowheader', {name:'ref',exact:true})).toBeVisible();
});

test('Dialog API keeps the legacy example link and has its own contents link', {tag:'@mobile'}, async ({page,isMobile}) => {
  await page.goto(base + 'components/overlays?section=doc-components-overlays-section-6');
  await expect(page.getByRole('heading', {name:'React 사용 예시',exact:true})).toBeFocused();

  if (isMobile) await page.locator('.docs-toc > summary').click();
  const contents = page.getByRole('navigation', {name:'이 페이지 목차'});
  await contents.getByRole('link', {name:'Dialog API',exact:true}).click();
  await expect(page.getByRole('heading', {name:'Dialog API',exact:true})).toBeFocused();
  const backdrop = page.locator('#dialog-api').getByRole('row').filter({
    has: page.getByRole('rowheader', {name:'closeOnBackdrop',exact:true}),
  });
  await expect(backdrop.getByRole('cell').nth(0)).toContainText('boolean');
  await expect(backdrop.getByRole('cell').nth(1)).toHaveText('false');
});

test('shared contents preserve document and section through new tabs, reload and history', async ({page, context}) => {
  await page.goto(base + 'components/data-grid');
  const contents = page.getByRole('navigation', {name:'이 페이지 목차', exact:true});
  const props = contents.locator('a[href$="section=data-grid-props-title"]');
  const events = contents.locator('a[href$="section=data-grid-events-title"]');
  const propsSection = page.locator('section#data-grid-props');
  await expect(propsSection).toHaveAttribute('aria-labelledby', 'data-grid-props-title');
  await expect(propsSection.locator(':scope > .idenflu-ui-section-content')).toHaveCSS('display', 'grid');
  await expect(page.locator('.site-grid-reference-links')).toHaveCount(0);
  await expect(page.locator('.docs-toc-group > span')).toHaveText(['사용법','React API','동작과 스타일','코드']);
  await expect(props).toHaveAttribute('href', '#/components/data-grid?section=data-grid-props-title');
  const grid = page.locator('#data-grid-toolbar-demo').getByRole('group', {name:'상단 도구 모음 데이터그리드',exact:true});
  const density = grid.getByRole('button', {name:'촘촘한 행 간격',exact:true});
  await density.click();
  await expect(density).toHaveAttribute('aria-pressed', 'false');
  await props.click();
  await expect(page).toHaveURL(/components\/data-grid\?section=data-grid-props-title$/);
  await expect(page.locator('#data-grid-props-title')).toBeFocused();
  await expect(density).toHaveAttribute('aria-pressed', 'false');
  await events.click();
  await expect(page.locator('#data-grid-events-title')).toBeFocused();
  await page.goBack();
  await expect(page.locator('#data-grid-props-title')).toBeFocused();
  await page.goForward();
  await expect(page.locator('#data-grid-events-title')).toBeFocused();
  await page.reload();
  await expect(page).toHaveURL(/components\/data-grid\?section=data-grid-events-title$/);
  await expect(page.locator('#data-grid-events-title')).toBeFocused();
  const opened = context.waitForEvent('page');
  await props.click({button:'middle'});
  const newTab = await opened;
  await expect(newTab).toHaveURL(/components\/data-grid\?section=data-grid-props-title$/);
  await expect(newTab.locator('#data-grid-props-title')).toBeFocused();
  await expect(page).toHaveURL(/components\/data-grid\?section=data-grid-events-title$/);
  await newTab.close();
});

test('direct section links and missing targets keep document navigation usable', async ({page}) => {
  await page.goto(base + 'components?section=button-usage-title');
  await expect(page).toHaveURL(/components\/buttons\?section=button-usage-title$/);
  await expect(page.getByRole('heading', {level:1})).toHaveText('Button');
  await page.goto(base + 'components/data-grid?section=not-a-heading');
  await expect(page.getByRole('heading', {level:1})).toHaveText('DataGrid');
  await expect(page.getByRole('heading', {level:1})).toBeFocused();
  await page.goto(base + 'no-such-document?section=data-grid-props-title');
  await expect(page).toHaveURL(/no-such-document\?section=data-grid-props-title$/);
  await expect(page.getByRole('heading', {level:1})).toHaveText('문서를 찾을 수 없습니다');
  await page.locator('.site-not-found').getByRole('link', {name:'Overview', exact:true}).click();
  await expect(page).toHaveURL(/#\/overview$/);
});

test('Buttons links to the separate documents and old section links still reach their examples', {tag:'@mobile'}, async ({page,isMobile}) => {
  await page.goto(base + 'components/buttons');
  // Segmented and IconButton have their own documents, reached from the document navigation next to Buttons.
  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  const navigation = page.getByRole('navigation', {name:'문서 탐색', exact:true});
  await expect(navigation.getByRole('treeitem', {name:'Button',exact:true})).toHaveAttribute('aria-current', 'page');
  await expect(navigation.getByRole('treeitem', {name:'Segmented',exact:true})).toHaveAttribute('href', '#/components/segmented');
  await expect(navigation.getByRole('treeitem', {name:'IconButton',exact:true})).toHaveAttribute('href', '#/components/icon-button');
  if (isMobile) {
    await page.keyboard.press('Escape');
    await expect(navigation).toBeHidden();
  }
  await expect(page.getByRole('heading', {name:'선택형 버튼',exact:true})).toHaveCount(0);
  await expect(page.getByRole('heading', {name:'아이콘 전용 버튼',exact:true})).toHaveCount(0);
  const links = [
    ['doc-components-buttons-section-1', 'buttons', 'button-usage-title'],
    ['doc-components-buttons-section-7', 'segmented', 'segmented-options-title'],
    ['doc-components-buttons-section-8', 'segmented', 'segmented-sizes-title'],
    ['icon-button-sizes-title', 'icon-button', 'icon-button-sizes-title'],
    ['icon-button-states-title', 'icon-button', 'icon-button-states-title'],
    ['icon-button-api-title', 'icon-button', 'icon-button-api-title'],
    ['doc-components-buttons-section-12', 'buttons', 'button-usage-title'],
    // Sections that were renumbered or merged when Buttons was reordered.
    ['doc-components-buttons-section-2', 'buttons', 'button-appearance-title'],
    ['doc-components-buttons-section-4', 'buttons', 'button-icons-title'],
    ['doc-components-buttons-section-5', 'buttons', 'button-size-title'],
    ['doc-components-buttons-section-6', 'buttons', 'button-states-title'],
    ['button-disabled-states-title', 'buttons', 'button-states-title'],
    ['button-full-width-title', 'buttons', 'button-size-title'],
  ];
  for (const [previous, route, target] of links) {
    await page.goto(base + `components/buttons?section=${previous}`);
    await expect(page).toHaveURL(base + `components/${route}?section=${target}`);
    await expect(page.locator(`#${target}`)).toBeFocused();
  }
});

test('mobile contents start collapsed and support keyboard section navigation', {tag:['@mobile','@mobile-only']}, async ({page,isMobile}) => {
  test.skip(!isMobile, '모바일 목차 동작');
  await page.goto(base + 'components/data-grid');
  const details = page.locator('.docs-toc');
  const summary = details.locator(':scope > summary');
  await expect(details).not.toHaveAttribute('open');
  const firstExample = page.locator('.route-view .idenflu-ui-section').first();
  expect(await firstExample.evaluate(element => element.getBoundingClientRect().top)).toBeLessThan(500);
  await summary.focus();
  await summary.press('Enter');
  await expect(details).toHaveAttribute('open', '');
  const link = details.locator('a[href$="section=data-grid-props-title"]');
  await link.focus();
  await link.press('Enter');
  await expect(page).toHaveURL(/components\/data-grid\?section=data-grid-props-title$/);
  await expect(details).not.toHaveAttribute('open');
  await expect(page.locator('#data-grid-props-title')).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('wide contents follow reading position without changing the selected URL or focus', {tag:'@theme'}, async ({page}) => {
  await page.goto(base + 'components/buttons');
  const toc = page.locator('.docs-toc');
  const active = toc.locator('[aria-current="location"]');
  await expect(toc).toHaveCSS('position', 'sticky');
  await expect(active).toHaveText('기본 사용법');
  const body = await page.locator('.route-view').boundingBox();
  expect((await toc.boundingBox()).x).toBeGreaterThan(body.x + body.width);

  const colors = toc.getByRole('link', {name:'외형과 색상'});
  await colors.press('Enter');
  const heading = page.getByRole('heading', {name:'외형과 색상',exact:true});
  await expect(heading).toBeFocused();
  await expect(active).toHaveText('외형과 색상');
  const url = page.url();
  const top = (await toc.boundingBox()).y;
  const bar = await page.locator('.docs-topbar').boundingBox();
  expect(top).toBeGreaterThanOrEqual(bar.y + bar.height);
  await page.getByRole('heading', {name:'아이콘 조합',exact:true}).evaluate(node => node.scrollIntoView());
  await expect(active).toHaveText('아이콘 조합');
  expect((await toc.boundingBox()).y).toBe(top);
  await expect(heading).toBeFocused();
  await expect(page).toHaveURL(url);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(active).toHaveText('스타일');
  await colors.click();
  await expect(active).toHaveText('외형과 색상');
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(active).toHaveText('기본 사용법');
});

test('long contents reveal the current link and collapse below 1280px', async ({page}) => {
  await page.setViewportSize({width:1280, height:620});
  await page.goto(base + 'components/data-grid?section=data-grid-events-title');
  const toc = page.locator('.docs-toc');
  const nav = toc.getByRole('navigation', {name:'이 페이지 목차'});
  const current = nav.locator('[aria-current="location"]');
  await expect(page.locator('#data-grid-events-title')).toBeFocused();
  await expect(current).toHaveAttribute('href', /section=data-grid-events-title$/);
  await expect(current).toBeInViewport({ratio:0.95});
  expect(await nav.evaluate(node => node.scrollTop)).toBeGreaterThan(0);
  expect(await page.locator('.route-view').evaluate(node => node.clientWidth)).toBeGreaterThanOrEqual(740);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(current).toHaveAttribute('href', /section=data-grid-behavior-title$/);
  await expect(current).toBeInViewport({ratio:0.95});
  const bar = await page.locator('.docs-topbar').boundingBox();
  expect((await toc.boundingBox()).y).toBeGreaterThanOrEqual(bar.y + bar.height);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(current).toHaveText('프로젝트 데이터그리드');
  await expect(current).toBeInViewport({ratio:0.95});
  await page.setViewportSize({width:1279, height:740});
  const summary = toc.locator('summary');
  await expect(summary).toBeVisible();
  await expect(nav).toBeHidden();
  await summary.press('Space');
  await nav.locator('a[href$="section=data-grid-props-title"]').press('Enter');
  await expect(nav).toBeHidden();
  await expect(page.locator('#data-grid-props-title')).toBeFocused();
  await page.setViewportSize({width:1440, height:900});
  await expect(nav).toBeVisible();
  await expect(current).toHaveAttribute('href', /section=data-grid-props-title$/);
  const props = page.locator('#data-grid-props-title');
  const headingTop = () => props.evaluate(node => node.getBoundingClientRect().top);
  const wideBar = await page.locator('.docs-topbar').boundingBox(), barBottom = wideBar.y + wideBar.height;
  await expect.poll(headingTop).toBeGreaterThanOrEqual(barBottom - 1);
  expect(await headingTop()).toBeLessThan(barBottom + 48);
  // After the reader scrolls, a later reflow no longer pulls the section back.
  const box = await props.boundingBox();
  await page.mouse.move(box.x + 8, box.y + box.height / 2);
  await page.mouse.wheel(0, -600);
  await expect.poll(headingTop).toBeGreaterThan(barBottom + 300);
  await page.setViewportSize({width:1366, height:900});
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect(await headingTop()).toBeGreaterThan(barBottom + 100);
  await expect(props).toBeFocused();
  await page.goto(base + 'overview');
  await expect(toc).toHaveCount(0);
});

test('long references mark the transition without adding a second contents link', {tag:['@theme','@mobile']}, async ({page}) => {
  for (const [route, api, behavior] of [
    ['data-grid','data-grid-props','data-grid-styles'],
    ['charts','charts-api'],
    ['select','select-props','select-keyboard'],
    ['date-picker','date-props','date-keyboard'],
    ['gantt-chart','gantt-chart-api','gantt-chart-keyboard'],
  ]) {
    await page.goto(base+'components/'+route+'?section='+api+'-title');
    await expect(page.locator('#'+api+'-title')).toBeFocused();
    await expect(page.locator('#'+api+' [data-section-part]')).toHaveText('React API');
    await expect(page.locator('.docs-toc a[href$="section='+api+'-title"]')).toHaveCount(1);
    if (behavior) await expect(page.locator('#'+behavior+' [data-section-part]')).toHaveText('동작과 스타일');
  }
  await page.goto(base+'components/buttons?section=button-api-title');
  await expect(page.locator('#button-api-title')).toBeFocused();
  await expect(page.locator('[data-section-part]')).toHaveCount(0);
});
