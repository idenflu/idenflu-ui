const { test, expect } = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');
const {openDocumentSearch} = require('./document-search.helper.cjs');
const routes = require('./routes.json');
const componentRoutes = routes.map(item => item.route).filter(route => route.startsWith('components/'));
const patternRoutes = routes.map(item => item.route).filter(route => route.startsWith('patterns/') && !/^patterns\/(layout|page)\//.test(route));
const flowRoutes = routes.filter(item => item.group === 'Patterns / 업무 흐름').map(item => item.route);
const templateRoutes = routes.filter(item => item.group === 'Templates').map(item => item.route);

test('document chrome includes the original home, breadcrumb and footer', { tag: '@mobile' }, async ({ page, isMobile }) => {
  await page.goto('/index.html#/overview');
  await expect(page).toHaveTitle('Overview — Idenflu UI');
  await expect(page.getByRole('heading', {level:1})).toHaveText(/Form follows\s*function\./);
  await expect(page.getByRole('navigation', {name:'현재 위치'})).toContainText('Getting started');
  await expect(page.getByRole('contentinfo')).toHaveText('Idenflu UI · 개발 빌드36px height / 0px radius / 8px spacing');
  await expect(page.locator('.sidebar-implementation')).toHaveText(isMobile ? 'React · 개발 빌드' : 'React 개발 빌드');
  await expect(page.locator('.docs-topbar')).toHaveCSS('position', 'sticky');
  await expect(page.getByRole('link', {name:'디자인 시스템 갤러리'})).toHaveCount(0);
  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  await expect(page.locator('.sidebar')).toHaveCSS('position', 'fixed');
  // The home link's accessible name starts with the visible wordmark (WCAG 2.5.3).
  await expect(page.getByRole('link', {name:'Idenflu UI 홈', exact:true})).toHaveText('Idenflu UI');
  await expect(page.locator('#site-nav')).toContainText('Patterns');
  await expect(page.locator('#site-nav a[href*="patterns/layout/"]')).toHaveCount(0);
  await expect(page.locator('#site-nav a[href*="patterns/page/"]')).toHaveCount(0);
});

test('Docs site displays the registry version supplied by Pages', {tag:['@theme','@mobile']}, async ({page, isMobile}) => {
  await page.route('**/index.html', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace('</head>', '<meta name="idenflu-ui-published-version" content="1.2.3"></head>');
    await route.fulfill({response, body});
  });
  await page.goto('/index.html#/overview');
  await expect(page.locator('.docs-footer')).toContainText('Idenflu UI · 설치 버전 v1.2.3');
  await expect(page.locator('.docs-footer')).not.toContainText('개발 빌드');
  await expect(page.locator('.sidebar-implementation')).toHaveText(isMobile ? 'React · 설치 버전 v1.2.3' : '설치 버전 React v1.2.3');
  await expect(page.locator('.overview-framework-list > li').first()).toContainText('v1.2.3');
});

test('overview explains principles and separates design defaults from live settings', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto('/index.html#/overview');
  await expect(page.getByText('형태는 기능을 따릅니다.', {exact:true})).toBeVisible();
  const principles = page.getByRole('region', {name:'디자인 원칙', exact:true});
  await expect(principles.getByRole('heading', {level:3})).toHaveText([
    '명료함 Clarity', '절제 Restraint', '정밀함 Precision',
    '일관성 Consistency', '효율성 Efficiency', '접근성 Accessibility',
  ]);
  await expect(principles.getByRole('listitem').first()).toContainText('필터 초기화');
  const basics = page.getByRole('region', {name:'기본값을 정한 이유', exact:true});
  const primary = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ids-primary').trim().toUpperCase());
  const values = basics.locator('.overview-value strong');
  await expect(values).toHaveText([primary, '14px / 22px', '36px', '0px']);
  await page.evaluate(() => window.IdenfluPreferences.set({fontSize:18, lineHeight:28, controlHeight:44, radius:8}));
  await expect(values).toHaveText([primary, '18px / 28px', '44px', '8px']);
  await expect(basics.getByText(/기본 반경은 0px/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('overview lists the framework packages and links React to the installation steps', {tag:'@mobile'}, async ({page}) => {
  await page.goto('/index.html#/overview');
  const frameworks = page.getByRole('region', {name:'프레임워크별 구현', exact:true});
  const rows = frameworks.getByRole('listitem');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('@idenflu/idf-ui-react');
  await expect(rows.nth(0)).toContainText('사용 가능');
  await expect(rows.nth(1)).toContainText('Vue');
  await expect(rows.nth(1)).toContainText('준비 중');
  await frameworks.getByRole('link', {name:'설치 안내', exact:true}).click();
  await expect(page).toHaveURL(/#\/installation$/);
  await expect(page.getByRole('heading', {level:1})).toHaveText('Installation');
  await expect(page.getByRole('region', {name:'.npmrc 설정 코드', exact:true})).toContainText('@idenflu:registry=https://npm.pkg.github.com');
  await expect(page.getByRole('region', {name:'패키지 설치 명령', exact:true})).toContainText('npm install @idenflu/idf-ui-react');
  await expect(page.getByRole('region', {name:'앱 진입점 코드', exact:true})).toContainText("import '@idenflu/idf-ui-react/styles.css';");
  await expect(page.locator('#previous-doc')).toHaveAttribute('href', '#/overview');
  await expect(page.locator('#next-doc')).toHaveAttribute('href', '#/customization');
});

test('navigation remembers collapsed groups and fills the selected link', { tag: ['@theme', '@mobile'] }, async ({ page, isMobile }) => {
  await page.goto('/index.html#/components/text-fields');
  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  const foundations = page.locator('#site-nav .docs-tree-summary').filter({hasText:/^Foundations$/});
  await foundations.click();
  await expect(foundations).toHaveAttribute('aria-expanded', 'true');
  const active = page.locator('#site-nav [aria-current="page"]');
  await expect(active).toHaveText('TextField · TextArea');
  // #58: the current document uses the Tree selected fill; expanded groups stay unfilled.
  const selected = await active.evaluate(element => {
    const probe = document.createElement('span');
    probe.style.backgroundColor = 'var(--ids-surface-selected)';
    element.append(probe);
    const value = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return value;
  });
  expect(selected).not.toBe('rgba(0, 0, 0, 0)');
  await page.mouse.move(0, 0);
  await expect(active).toHaveCSS('background-color', selected);
  await expect(foundations).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await foundations.click();
  await expect(foundations).toHaveAttribute('aria-expanded', 'false');
  await expect(active).toHaveCSS('background-color', selected);
});

async function openMenuFilter(page, mobile) {
  await page.goto('/index.html#/components/data-grid');
  if (mobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  const sidebar = page.locator('#sidebar');
  const input = sidebar.getByRole('searchbox', {name:'메뉴 필터'});
  await expect(input).toBeVisible();
  return {sidebar, input, nav: sidebar.locator('#site-nav')};
}

test('menu filter keeps document order and restores the tree and scroll position', {tag:['@theme','@mobile']}, async ({page, isMobile}) => {
  const {sidebar, input, nav} = await openMenuFilter(page, isMobile);
  await page.evaluate(() => document.fonts.ready);
  await nav.getByRole('treeitem', {name:'Foundations', exact:true}).click();
  const expanded = nav.locator('[role=treeitem][aria-expanded=true]');
  await expect(expanded).toHaveText(['Foundations', 'Components']);
  await nav.evaluate(el => { el.scrollTop = 640; });
  await input.fill('일정');
  await expect(nav).toHaveJSProperty('scrollTop', 0);
  await expect(expanded).toHaveText([/^Components.*2/, /^Patterns.*2/, /^Templates.*2/]);
  const links = nav.locator('a[role=treeitem]');
  expect(await links.evaluateAll(rows => rows.map(row => row.hash))).toEqual([
    '#/components/datetime-picker', '#/components/gantt-chart', '#/patterns/layout',
    '#/patterns/project-planning', '#/templates/calendar', '#/templates/projects',
  ]);
  await expect(links.first()).toContainText('일정');
  await expect(nav.locator('a[href="#/templates/calendar"] mark')).toHaveText('일정');
  await expect(nav.locator('[aria-current]')).toHaveCount(0);
  expect((await auditAxe(page, {include:'#sidebar'})).unexpected).toEqual([]);
  await expanded.first().click();
  await sidebar.getByRole('button', {name:'메뉴 필터 지우기'}).click();
  await expect(expanded).toHaveText(['Foundations', 'Components']);
  await expect(nav).toHaveJSProperty('scrollTop', 640);

  await input.fill('달력');
  await sidebar.getByRole('button', {name:/현재 문서 위치/}).click();
  await expect(input).toHaveValue('');
  await expect(nav.locator('[aria-current=page]')).toBeFocused();
  await expect(nav.locator('[aria-current=page]')).toBeInViewport();
});

test('menu filter lets Korean composition finish before moving focus and opening a result', {tag:'@mobile'}, async ({page, isMobile}) => {
  const {input, nav} = await openMenuFilter(page, isMobile);
  await input.fill('달력');
  await input.dispatchEvent('keydown', {key:'Enter', isComposing:true, bubbles:true});
  await expect(input).toBeFocused();
  await input.press('ArrowDown');
  await expect(nav.locator('[href="#/components/date-picker"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('');
  await input.fill('date_PICKER');
  await input.press('Enter');
  await expect(nav.locator('[href="#/components/date-picker"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', {name:'DatePicker', level:1})).toBeFocused();
  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  await expect(input).toHaveValue('date_PICKER');
  await input.press('Escape');
  const current = nav.locator('[aria-current=page]');
  await expect(current).toHaveText('DatePicker');
  await expect(current).toBeInViewport();
});

test('menu filter offers a one-time handoff to document search for an empty result', {tag:['@mobile','@theme']}, async ({page, isMobile}) => {
  const {input, nav} = await openMenuFilter(page, isMobile);
  await input.fill('--ids-primary');
  await expect(nav.getByRole('tree')).toHaveCount(0);
  await nav.getByRole('button', {name:'문서 검색에서 찾기'}).click();
  const search = page.getByRole('dialog', {name:'문서 검색'}).getByRole('combobox');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('--ids-primary');
  await search.press('Escape');
  await expect(search).toBeHidden();
  await expect((await openDocumentSearch(page)).input).toHaveValue('');
});

test('menu filter avoids focus zoom on narrow screens and respects larger text', {tag:'@mobile'}, async ({page, isMobile}) => {
  // Exercise narrow layouts with both coarse and fine primary pointers.
  if (!isMobile) await page.setViewportSize({width:375, height:740});
  const {input, sidebar} = await openMenuFilter(page, true);
  await expect(sidebar.getByRole('button', {name:'메뉴 닫기'})).toBeFocused();
  const fontSize = () => input.evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  const size = await fontSize();
  expect(size).toBeGreaterThanOrEqual(16);
  const scale = await page.evaluate(() => visualViewport.scale);
  if (isMobile) await input.tap();
  else await input.click();
  await expect(input).toBeFocused();
  expect(await fontSize()).toBe(size);
  expect(await page.evaluate(() => visualViewport.scale)).toBe(scale);
  await page.evaluate(() => window.IdenfluPreferences.set({fontSize:18, lineHeight:28}));
  await expect.poll(fontSize).toBeGreaterThanOrEqual(18);
  await input.fill('그리드');
  await expect(sidebar.locator('[aria-current=page]')).toContainText('DataGrid');
  expect(await sidebar.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await input.press('Escape');
  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
  await input.press('Escape');
  await expect(page.getByRole('button', {name:'메뉴', exact:true})).toBeFocused();
});

test('mobile menu traps focus, dismisses on Escape and restores focus', { tag: ['@mobile', '@mobile-only'] }, async ({ page, isMobile }) => {
  test.skip(!isMobile, '모바일 메뉴 동작');
  await page.goto('/index.html#/overview');
  const trigger = page.getByRole('button', {name:'메뉴', exact:true});
  await trigger.click();
  const sidebar = page.getByRole('dialog', {name:'문서 메뉴'});
  await expect(sidebar).toHaveAttribute('aria-modal', 'true');
  await expect(page.locator('#docs-main')).toHaveJSProperty('inert', true);
  await sidebar.getByRole('link', {name:'Idenflu UI 홈', exact:true}).focus();
  await page.keyboard.press('Shift+Tab');
  // The tree is one tab stop: Shift+Tab from the first control lands on its current item.
  const tree = sidebar.getByRole('tree', {name:'문서 목록'});
  await expect(tree.getByRole('treeitem', {name:'Overview', exact:true})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(sidebar.getByRole('link', {name:'Idenflu UI 홈', exact:true})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(sidebar).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await expect(page.locator('#docs-main')).toHaveJSProperty('inert', false);
  await trigger.click();
  await page.locator('.sidebar-backdrop').click({position:{x:310,y:400}});
  await expect(trigger).toBeFocused();
  await expect(page.locator('.sidebar')).toHaveJSProperty('inert', true);
});

test('sidebar tree links open in a new tab or navigate with the keyboard', { tag: '@mobile' }, async ({ page, context, isMobile }) => {
  await page.goto('/index.html#/components/text-fields');
  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  const navigation = page.getByRole('navigation', {name:'문서 탐색'});
  const next = navigation.getByRole('treeitem', {name:'NumberField', exact:true});
  await expect(navigation.getByRole('treeitem', {name:'TextField · TextArea', exact:true})).toHaveAttribute('aria-current', 'page');
  if (!isMobile) {
    const opened = context.waitForEvent('page');
    await next.click({button:'middle'});
    const newTab = await opened;
    await expect(newTab).toHaveURL(/#\/components\/number-fields$/);
    await expect(page).toHaveURL(/#\/components\/text-fields$/);
    await newTab.close();
  }
  await next.press('Enter');
  await expect(page).toHaveURL(/#\/components\/number-fields$/);
  await expect(page.getByRole('heading', {name:'NumberField', level:1})).toBeFocused();
  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  await expect(next).toHaveAttribute('aria-current', 'page');
});

test('the keyboard moves directly between Components and its documents', { tag: ['@mobile', '@theme'] }, async ({ page, isMobile }) => {
  await page.goto('/index.html#/components/selection');
  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  const tree = page.getByRole('tree', {name:'문서 목록'});
  const heading = tree.getByRole('treeitem', {name:'Components', exact:true});
  const current = tree.getByRole('treeitem', {name:'Checkbox · Radio · Switch', exact:true});
  await expect(current).toHaveAttribute('aria-current', 'page');
  await expect(current).toHaveAttribute('aria-level', '2');
  await current.press('ArrowLeft');
  await expect(heading).toBeFocused();
  await heading.press('ArrowLeft');
  await expect(heading).toHaveAttribute('aria-expanded', 'false');
  await expect(current).toBeHidden();
  await heading.press('ArrowDown');
  await expect(tree.getByRole('treeitem', {name:'Patterns', exact:true})).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await heading.press('ArrowRight');
  await heading.press('ArrowRight');
  await expect(current).toBeFocused();
  // The longest title keeps to the menu width.
  const [scroll, client] = await page.locator('#site-nav').evaluate(element => [element.scrollWidth, element.clientWidth]);
  expect(scroll).toBeLessThanOrEqual(client);
});

test('desktop sidebar indents each document one level under its menu', {tag:'@theme'}, async ({page}) => {
  await page.setViewportSize({width:1024, height:900});
  const menu = page.getByRole('tree', {name:'문서 목록'});
  for (const [route, ...labels] of [
    ['components/avatar', 'Components', 'Avatar'],
    ['patterns/form/project', 'Patterns', '입력 검증과 오류 처리'],
    ['templates/orders', 'Templates', '주문·재고 관리'],
  ]) {
    await page.goto('/index.html#/' + route);
    await expect(menu.getByRole('treeitem', {name:labels.at(-1), exact:true})).toHaveAttribute('aria-current', 'page');
    await page.evaluate(() => document.fonts.ready);
    let previous = 0;
    for (const [index, name] of labels.entries()) {
      const item = menu.getByRole('treeitem', {name, exact:true});
      await expect(item).toHaveAttribute('aria-level', String(index + 1));
      // The row can span the menu. Measure where its text actually starts.
      const start = await item.evaluate(row => {
        const range = document.createRange();
        range.selectNodeContents(row.firstChild);
        return range.getBoundingClientRect().left;
      });
      expect(start, name).toBeGreaterThan(previous);
      previous = start;
    }
    expect(await menu.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
  }
});

test('TOC and document pagination move focus and use the visible menu order', { tag: '@mobile' }, async ({ page, isMobile }) => {
  await page.goto('/index.html#/components/text-fields');
  const components = page.locator('#site-nav .docs-tree-summary').filter({hasText:/^Components$/}).locator('..');
  await expect(components).toHaveCount(1);
  await expect(components.locator('.docs-tree-summary')).toHaveCount(1);
  const links = await components.locator('a[aria-level="2"]').evaluateAll(items => items.map(item => item.getAttribute('href').slice(2)));
  expect(links).toEqual(componentRoutes);
  if (isMobile) await page.locator('.docs-toc > summary').click();
  const link = page.getByRole('navigation', {name:'이 페이지 목차'}).getByRole('link', {name:'아이콘과 입력 보조'});
  const target = await link.getAttribute('href');
  await link.click();
  await expect(page.getByRole('heading', {name:'아이콘과 입력 보조', exact:true})).toBeFocused();
  await expect(page).toHaveURL(new RegExp(target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
  await page.locator('#next-doc').click();
  await expect(page).toHaveURL(/#\/components\/time-picker$/);
  await expect(page.getByRole('heading', {level:1})).toBeFocused();
  await expect(page.getByRole('navigation', {name:'현재 위치'})).toContainText('TimePicker');
  // The document order is unchanged across categories and menus.
  await page.locator('#next-doc').click();
  await expect(page).toHaveURL(/#\/components\/transfer-list$/);
  await expect(page.locator('#previous-doc')).toHaveAttribute('href','#/components/time-picker');
  await page.locator('#next-doc').click();
  await expect(page).toHaveURL(/#\/components\/tree-select$/);
  await expect(page.locator('#previous-doc')).toHaveAttribute('href','#/components/transfer-list');
  await expect(page.locator('#next-doc')).toHaveAttribute('href','#/components/buttons');
  await page.goto('/index.html#/components/tabs');
  await expect(page.locator('#next-doc')).toHaveAttribute('href','#/patterns/overview');
  await page.locator('#next-doc').click();
  await expect(page.locator('#next-doc')).toHaveAttribute('href','#/patterns/layout');
  for (const [route, following] of [['dashboard','project-list'], ['master-detail','form/basic'], ['form/basic','form/project'], ['form/project','save-form'], ['save-form','files'], ['files','permissions']]) {
    await page.goto('/index.html#/patterns/' + route);
    await expect(page.locator('#next-doc')).toHaveAttribute('href','#/patterns/' + following);
  }
});

test('the templates follow the patterns in menu order and end the documents', { tag: '@mobile' }, async ({ page }) => {
  expect(flowRoutes).toEqual(['patterns/project-planning']);
  expect(templateRoutes[0]).toBe('templates');
  expect(templateRoutes).toHaveLength(26);
  const hrefs = links => links.evaluateAll(items => items.map(item => item.getAttribute('href').slice(2)));
  const group = label => page.locator('#site-nav .docs-tree-summary').filter({hasText:label}).locator('..');
  const next = page.locator('#next-doc');
  await page.goto('/index.html#/patterns/permissions');
  const patterns = group(/^Patterns$/);
  await expect(patterns.locator('.docs-tree-summary')).toHaveCount(1);
  await expect.poll(() => hrefs(patterns.locator('a[aria-level="2"]'))).toEqual(patternRoutes);
  let previous = 'patterns/permissions';
  for (const route of [...flowRoutes, ...templateRoutes]) {
    await expect(next).toHaveAttribute('href', `#/${route}`);
    await next.click();
    await expect(page).toHaveURL(new RegExp(`#/${route}$`));
    await expect(page.getByRole('heading', {level:1})).toBeFocused();
    await expect(page.locator('#previous-doc')).toHaveAttribute('href', `#/${previous}`);
    previous = route;
  }
  await expect(next).toHaveCount(0);
  await expect.poll(() => hrefs(group(/^Templates$/).locator('a'))).toEqual(templateRoutes);
  await expect(group(/^Templates$/).locator('.docs-tree-summary')).toHaveCount(1);
  // Templates is the last menu, and Getting started no longer lists it.
  await expect(page.locator('#site-nav [role="treeitem"][aria-level="1"]')).toHaveText(
    ['Overview', 'Installation', 'Customization', 'Playground', 'Theme editor', 'Foundations', 'Components', 'Patterns', 'Templates']);
});

test('preferences update sidebar, overview and footer summaries together', async ({ page }) => {
  await page.goto('/index.html#/overview');
  await page.getByRole('button', {name:'화면 조정', exact:true}).click();
  const dialog = page.getByRole('dialog', {name:'화면 조정'});
  await dialog.getByRole('slider', {name:/글자 크기/}).fill('18');
  await dialog.getByRole('slider', {name:/여백/}).fill('150');
  await expect(page.locator('.sidebar-footer')).toContainText('18px type');
  await expect(page.locator('.overview-facts')).toContainText('18px /');
  await expect(page.locator('.docs-footer')).toContainText('12px spacing');
  await dialog.getByRole('button', {name:'화면 조정 닫기', exact:true}).click();
  await expect(page.getByRole('button', {name:'화면 조정', exact:true})).toBeFocused();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});

test('legacy route aliases resolve to a canonical document and history remains usable', async ({ page }) => {
  await page.goto('/index.html#/foundations');
  await expect(page).toHaveURL(/#\/foundations\/colors$/);
  await page.evaluate(() => { location.hash = '#/components'; });
  await expect(page).toHaveURL(/#\/components\/buttons$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/foundations\/colors$/);
  await expect(page.getByRole('heading', {level:1})).toHaveText('Colors');
  await page.evaluate(() => { location.hash = '#/no-such-document'; });
  await expect(page).toHaveURL(/#\/no-such-document$/);
  await expect(page.getByRole('heading', {level:1})).toHaveText('문서를 찾을 수 없습니다');
  await expect(page.locator('.site-not-found code')).toHaveText('#/no-such-document');
  await page.locator('.site-not-found').getByRole('link', {name:'Overview', exact:true}).click();
  await expect(page).toHaveURL(/#\/overview$/);
  await expect(page.getByRole('heading', {level:1})).toContainText('Form follows');
  await page.evaluate(() => { location.hash = '#/patterns'; });
  await expect(page).toHaveURL(/#\/patterns\/overview$/);
  await page.evaluate(() => { location.hash = '#/patterns?section=doc-patterns-form-basic-section-1'; });
  await expect(page).toHaveURL(/#\/patterns\/form\/basic\?section=form-basic-title$/);
  await page.goto('/index.html#/patterns/form/basic');
  await expect(page).toHaveURL(/#\/patterns\/form\/basic$/);
});

test('Dialog and Toast have separate pages and keep legacy overlay links', {tag:'@mobile'}, async ({page, isMobile}) => {
  const site = '/index.html#/';
  await page.goto(site + 'components/overlays');
  await expect(page).toHaveURL(/#\/components\/dialog$/);
  await expect(page.getByRole('heading', {level:1})).toHaveText('Dialog');
  await expect(page.getByRole('button', {name:'알림 표시', exact:true})).toHaveCount(0);
  const code = page.getByRole('region', {name:'React 사용 예시 코드'});
  await expect(code).toContainText('export function DialogExample');
  // Each demo section carries its own copy code below the demo.
  await expect(page.getByRole('region', {name:'처리 중 인디케이터 예제 코드', exact:true})).toContainText('export function ProcessingDialogExample');

  await page.goto(site + 'components/overlays?section=doc-components-overlays-section-3');
  await expect(page).toHaveURL(/#\/components\/dialog\?section=doc-components-dialog-section-3$/);
  await expect(page.getByRole('heading', {name:'처리 중 인디케이터', exact:true})).toBeFocused();

  await page.goto(site + 'components/overlays?section=doc-components-overlays-section-5');
  await expect(page).toHaveURL(/#\/components\/toast\?section=doc-components-toast-section-1$/);
  await expect(page.getByRole('heading', {level:1})).toHaveText('Toast');
  await expect(page.getByRole('heading', {level:2, name:'토스트', exact:true})).toBeFocused();
  await expect(page.getByRole('button', {name:'다이얼로그 열기', exact:true})).toHaveCount(0);
  await expect(code).toContainText('export function ToastExample');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => document.documentElement.clientWidth),
  );

  const {input, documents} = await openDocumentSearch(page);
  await input.fill('다이얼로그');
  await documents.filter({hasText:/^Dialog/}).click();
  await expect(page).toHaveURL(/#\/components\/dialog$/);
  await expect(page.getByRole('heading', {level:1})).toBeFocused();
});

test('an unknown layout query shows the available samples instead of the documentation', async ({ page }) => {
  await page.goto('/index.html?layout=sidebarddd#/patterns');
  await expect(page.getByRole('heading', {level:1, name:'레이아웃을 찾을 수 없습니다', exact:true})).toBeVisible();
  await expect(page.locator('.site-not-found > code')).toHaveText('?layout=sidebarddd');
  await expect(page.locator('.docs-layout')).toHaveCount(0);
  await expect(page.locator('.layout-sample-app')).toHaveCount(0);
  await page.getByRole('link', {name:/^sidebar/}).click();
  await expect(page).toHaveURL(/\?layout=sidebar$/);
  await expect(page.locator('.layout-sample-app')).toBeVisible();
});
