const { test, expect } = require('@playwright/test');
const documentCount = require('./dist/navigation.json').filter(route => !/^patterns\/(layout|page)\//.test(route)).length;

test('document chrome includes the original home, breadcrumb and footer', { tag: '@mobile' }, async ({ page, isMobile }) => {
  await page.goto('/index.html#/overview');
  await expect(page).toHaveTitle('Overview — Idenflu UI');
  await expect(page.getByRole('heading', {level:1})).toHaveText(/Form follows\s*function\./);
  await expect(page.getByRole('navigation', {name:'현재 위치'})).toContainText('Getting started');
  await expect(page.getByRole('contentinfo')).toHaveText('Idenflu UI · 개발 빌드36px height / 0px radius / 8px spacing');
  await expect(page.locator('.sidebar-implementation')).toHaveText('React · 개발 빌드');
  await expect(page.locator('.docs-topbar')).toHaveCSS('position', 'sticky');
  await expect(page.getByRole('link', {name:'디자인 시스템 갤러리'})).toHaveCount(0);
  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  await expect(page.locator('.sidebar')).toHaveCSS('position', 'fixed');
  // The home link's accessible name starts with the visible wordmark (WCAG 2.5.3).
  await expect(page.getByRole('link', {name:'Idenflu UI 홈', exact:true})).toHaveText('Idenflu UI');
  await expect(page.locator('#docs-search-status')).toHaveText(`${documentCount}개 문서`);
  await expect(page.locator('#site-nav')).toContainText('Patterns');
  await expect(page.locator('#site-nav a[href*="patterns/layout/"]')).toHaveCount(0);
  await expect(page.locator('#site-nav a[href*="patterns/page/"]')).toHaveCount(0);
});

test('Docs site displays the registry version supplied by Pages', {tag:['@theme','@mobile']}, async ({page}) => {
  await page.route('**/index.html', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace('</head>', '<meta name="idenflu-ui-published-version" content="1.2.3"></head>');
    await route.fulfill({response, body});
  });
  await page.goto('/index.html#/overview');
  await expect(page.locator('.docs-footer')).toContainText('Idenflu UI · v1.2.3');
  await expect(page.locator('.docs-footer')).not.toContainText('개발 빌드');
  await expect(page.locator('.sidebar-implementation')).toHaveText('React · v1.2.3');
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
  const primary = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--primary').trim().toUpperCase());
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

test('document search supports Korean aliases, Enter, Escape and the slash shortcut', { tag: '@mobile' }, async ({ page, isMobile }) => {
  await page.goto('/index.html#/overview');
  await page.keyboard.press('/');
  const search = page.getByRole('searchbox', {name:'문서 검색'});
  await expect(search).toBeFocused();
  await search.fill('프리픽스');
  await expect(page.locator('#docs-search-status')).toHaveText('문서 1개 · 섹션 1개');
  await expect(page.locator('#site-nav a.docs-search-section')).toContainText('프리픽스와 서픽스');
  await expect(page.getByRole('treeitem', {name:'Text fields', exact:true})).toBeVisible();
  await search.press('Enter');
  await expect(page).toHaveURL(/#\/components\/text-fields$/);
  await expect(page.getByRole('heading', {level:1})).toBeFocused();
  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  await search.focus();
  await search.press('Escape');
  await expect(search).toHaveValue('');
  await expect(page.locator('#docs-search-status')).toHaveText(`${documentCount}개 문서`);
  await search.fill('없는문서xyz');
  await expect(page.locator('#docs-search-status')).toHaveText('검색 결과가 없습니다.');
  await search.press('Escape');
  await expect(page.getByRole('treeitem', {name:'Text fields', exact:true})).toBeVisible();
});

test('navigation remembers collapsed groups and fills the selected link', { tag: ['@theme', '@mobile'] }, async ({ page, isMobile }) => {
  await page.goto('/index.html#/components/text-fields');
  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  const foundations = page.locator('#site-nav .idsTree-summary').filter({hasText:/^Foundations$/});
  await foundations.click();
  await expect(foundations).toHaveAttribute('aria-expanded', 'true');
  const search = page.getByRole('searchbox', {name:'문서 검색'});
  await search.fill('숫자');
  await search.press('Escape');
  await expect(foundations).toHaveAttribute('aria-expanded', 'true');
  const active = page.locator('#site-nav [aria-current="page"]');
  await expect(active).toHaveText('Text fields');
  // #58: the current document uses the Tree selected fill; expanded groups stay unfilled.
  const selected = await active.evaluate(element => {
    const probe = document.createElement('span');
    probe.style.backgroundColor = 'var(--surface-selected)';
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
  const next = navigation.getByRole('treeitem', {name:'Number fields', exact:true});
  await expect(navigation.getByRole('treeitem', {name:'Text fields', exact:true})).toHaveAttribute('aria-current', 'page');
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
  await expect(page.getByRole('heading', {name:'Number fields', level:1})).toBeFocused();
  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  await expect(next).toHaveAttribute('aria-current', 'page');
});

test('TOC and document pagination move focus and use the visible menu order', { tag: '@mobile' }, async ({ page, isMobile }) => {
  await page.goto('/index.html#/components/text-fields');
  const components = page.locator('#site-nav .idsTree-summary').filter({hasText:/^Components$/}).locator('..');
  await expect(components).toHaveCount(1);
  const titles = await components.locator('a').allTextContents();
  expect(titles.length).toBeGreaterThan(0);
  expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b, 'en')));
  if (isMobile) await page.locator('.docs-toc > summary').click();
  const link = page.getByRole('navigation', {name:'이 페이지 목차'}).getByRole('link', {name:'아이콘과 입력 보조'});
  const target = await link.getAttribute('href');
  await link.click();
  await expect(page.getByRole('heading', {name:'아이콘과 입력 보조', exact:true})).toBeFocused();
  await expect(page).toHaveURL(new RegExp(target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
  await page.locator('#next-doc').click();
  await expect(page).toHaveURL(/#\/components\/time-picker$/);
  await expect(page.getByRole('heading', {level:1})).toBeFocused();
  await expect(page.getByRole('navigation', {name:'현재 위치'})).toContainText('Time picker');
  await page.goto('/index.html#/components/tree');
  await expect(page.locator('#next-doc')).toHaveAttribute('href','#/components/tree-select');
  await page.locator('#next-doc').click();
  await expect(page).toHaveURL(/#\/components\/tree-select$/);
  await expect(page.locator('#next-doc')).toHaveAttribute('href','#/components/typography');
  await page.locator('#next-doc').click();
  await expect(page).toHaveURL(/#\/components\/typography$/);
  await expect(page.locator('#previous-doc')).toHaveAttribute('href','#/components/tree-select');
  await expect(page.locator('#next-doc')).toHaveAttribute('href','#/patterns/overview');
  await page.locator('#next-doc').click();
  await expect(page.locator('#next-doc')).toHaveAttribute('href','#/patterns/project-list');
  await page.goto('/index.html#/patterns/permissions');
  await expect(page.locator('#next-doc')).toHaveAttribute('href','#/patterns/form/basic');
  await page.goto('/index.html#/patterns/layout');
  await expect(page.locator('#previous-doc')).toHaveAttribute('href','#/patterns/page-header');
  await expect(page.locator('#next-doc')).toHaveAttribute('href','#/patterns/data-states');
  await page.goto('/index.html#/patterns/empty-state');
  await expect(page.locator('#next-doc')).toHaveCount(0);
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
  await expect(page).toHaveURL(/#\/patterns\/form\/basic\?section=doc-patterns-form-basic-section-1$/);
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

  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  const search = page.getByRole('searchbox', {name:'문서 검색'});
  await search.fill('다이얼로그');
  const dialogLink = page.locator('#site-nav').getByRole('treeitem', {name:'Dialog', exact:true});
  await dialogLink.click();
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
