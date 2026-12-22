const { test, expect } = require('@playwright/test');

test('Spinner and Skeleton have separate documents and keep legacy loading links', {tag:'@mobile'}, async ({page, isMobile}) => {
  const site = '/index.html#/';
  const loadingCard = page.getByRole('status', {name:'콘텐츠를 불러오는 중', exact:true});
  const basicSpinner = page.getByRole('status', {name:'기본 링 로딩 중', exact:true});
  const code = page.getByRole('region', {name:'React 사용 예시 코드'});

  await page.goto(site + 'components/loading');
  await expect(page).toHaveURL(/#\/components\/spinner$/);
  await expect(page.getByRole('heading', {level:1})).toHaveText('Spinner');
  await expect(basicSpinner).toBeVisible();
  await expect(loadingCard).toHaveCount(0);
  await expect(code).toContainText('export function SpinnerExample');

  await page.goto(site + 'components/loading?section=doc-components-loading-section-4');
  await expect(page).toHaveURL(/#\/components\/spinner\?section=spinner-variants-title$/);
  await expect(page.getByRole('heading', {level:2, name:'스피너', exact:true})).toBeFocused();

  await page.goto(site + 'components/loading?section=doc-components-loading-section-3');
  await expect(page).toHaveURL(/#\/components\/skeleton\?section=doc-components-skeleton-section-1$/);
  await expect(page.getByRole('heading', {level:1})).toHaveText('Skeleton');
  await expect(page.getByRole('heading', {level:2, name:'스켈레톤 카드', exact:true})).toBeFocused();
  await expect(loadingCard).toBeVisible();
  await expect(loadingCard.locator('.idsSkeleton-root')).toHaveCount(4);
  await expect(loadingCard.locator('.idsSkeleton-circle')).toHaveCSS('width', '44px');
  await expect(basicSpinner).toHaveCount(0);
  await expect(code).toContainText('export function SkeletonExample');
  await expect(code).toContainText('<Skeleton shape="circle" width={44} height={44} />');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => document.documentElement.clientWidth),
  );

  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  const search = page.getByRole('searchbox', {name:'문서 검색'});
  const nav = page.locator('#site-nav');
  await search.fill('스피너');
  // Spinner sections are listed after the document; Enter still opens the document.
  await expect(page.locator('#docs-search-status')).toHaveText(/^(1개 문서|문서 1개 · 섹션 \d+개)$/);
  await search.press('Enter');
  await expect(page).toHaveURL(/#\/components\/spinner$/);
  await expect(page.getByRole('heading', {level:1})).toBeFocused();
  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  await search.fill('스켈레톤');
  await expect(page.locator('#docs-search-status')).toHaveText('문서 1개 · 섹션 3개');
  await expect(nav.locator('.docs-search-section-title').first()).toHaveText('스켈레톤 카드');
  await nav.getByRole('treeitem', {name:'Skeleton', exact:true}).click();
  await expect(page).toHaveURL(/#\/components\/skeleton$/);
  await expect(page.getByRole('heading', {level:1})).toBeFocused();
});

test('Spinner links shared before NovaSpinner was removed open the matching section', async ({page}) => {
  const site = '/index.html#/components/spinner';
  for (const [section, canonical, heading] of [
    ['doc-components-spinner-section-1', 'spinner-variants-title', '스피너'],
    ['doc-components-spinner-section-3', 'spinner-variants-title', '스피너'],
    ['doc-components-spinner-section-4', 'spinner-sizes-title', '사이즈'],
    ['doc-components-spinner-section-5', 'spinner-colors-title', '색상과 사용 예시'],
    ['spinner-nova-colors-title', 'spinner-colors-title', '색상과 사용 예시'],
  ]) {
    await page.goto(`${site}?section=${section}`);
    await expect(page).toHaveURL(new RegExp(`#/components/spinner\\?section=${canonical}$`));
    await expect(page.getByRole('heading', {level:2, name:heading, exact:true})).toBeFocused();
  }
  await expect(page.locator('.idsNovaSpinner-root')).toHaveCount(0);
  await expect(page.getByRole('region', {name:'React 사용 예시 코드'})).not.toContainText('Nova');
});
