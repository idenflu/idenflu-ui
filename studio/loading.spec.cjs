const { test, expect } = require('@playwright/test');

test('Spinner and Skeleton have separate documents and keep legacy loading links', {tag:'@mobile'}, async ({page, isMobile}) => {
  const studio = '/index.html#/';
  const loadingCard = page.getByRole('status', {name:'콘텐츠를 불러오는 중', exact:true});
  const basicSpinner = page.getByRole('status', {name:'기본 링 로딩 중', exact:true});
  const code = page.getByRole('region', {name:'React 사용 예시 코드'});

  await page.goto(studio + 'components/loading');
  await expect(page).toHaveURL(/#\/components\/spinner$/);
  await expect(page.getByRole('heading', {level:1})).toHaveText('Spinner');
  await expect(basicSpinner).toBeVisible();
  await expect(loadingCard).toHaveCount(0);
  await expect(code).toContainText('export function SpinnerExample');

  await page.goto(studio + 'components/loading?section=doc-components-loading-section-4');
  await expect(page).toHaveURL(/#\/components\/spinner\?section=doc-components-spinner-section-3$/);
  await expect(page.getByRole('heading', {level:2, name:'스피너', exact:true})).toBeFocused();

  await page.goto(studio + 'components/loading?section=doc-components-loading-section-3');
  await expect(page).toHaveURL(/#\/components\/skeleton\?section=doc-components-skeleton-section-1$/);
  await expect(page.getByRole('heading', {level:1})).toHaveText('Skeleton');
  await expect(page.getByRole('heading', {level:2, name:'스켈레톤 카드', exact:true})).toBeFocused();
  await expect(loadingCard).toBeVisible();
  await expect(loadingCard.locator('.idsSkeleton-root')).toHaveCount(4);
  await expect(loadingCard.locator('.idsSkeleton-circular')).toHaveCSS('width', '44px');
  await expect(basicSpinner).toHaveCount(0);
  await expect(code).toContainText('export function SkeletonExample');
  await expect(code).toContainText('<Skeleton variant="circular" width={44} height={44} />');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => document.documentElement.clientWidth),
  );

  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  const search = page.getByRole('searchbox', {name:'문서 검색'});
  const nav = page.locator('#react-studio-nav');
  await search.fill('스피너');
  await expect(page.locator('#docs-search-status')).toHaveText('1개 문서');
  await search.press('Enter');
  await expect(page).toHaveURL(/#\/components\/spinner$/);
  await expect(page.getByRole('heading', {level:1})).toBeFocused();
  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  await search.fill('스켈레톤');
  await expect(page.locator('#docs-search-status')).toHaveText('1개 문서');
  await nav.getByRole('link', {name:'Skeleton', exact:true}).click();
  await expect(page).toHaveURL(/#\/components\/skeleton$/);
  await expect(page.getByRole('heading', {level:1})).toBeFocused();
});

test('NOVA spinners animate at the requested sizes and remain within the viewport', {tag:'@mobile'}, async ({page}) => {
  await page.goto('/index.html#/components/spinner');
  const orbit = page.getByRole('status',{name:'NOVA 궤도 로딩 중',exact:true});
  const mark = page.getByRole('status',{name:'NOVA 로고 로딩 중',exact:true});
  await expect(orbit).toBeVisible(); await expect(mark).toBeVisible();
  expect((await orbit.boundingBox()).width).toBe(96);
  await expect(orbit.locator('.idsNovaSpinner-arc')).not.toHaveCSS('animation-name','none');
  await expect(mark.locator('svg')).toHaveAttribute('aria-hidden','true');
  for (const size of [24,48,72]) {
    const loader = page.getByRole('status',{name:`NOVA ${size}px 로딩 중`,exact:true});
    const bounds = await loader.boundingBox();
    expect(bounds.width).toBe(size); expect(bounds.height).toBe(size);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
});

test('NOVA spinners honor reduced motion while keeping their loading description', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/index.html#/components/spinner');
  const orbit = page.getByRole('status',{name:'NOVA 궤도 로딩 중',exact:true});
  await expect(orbit).toBeVisible();
  await expect(orbit.locator('.idsNovaSpinner-arc')).toHaveCSS('animation-name','none');
  for (const facet of await orbit.locator('.idsNovaSpinner-facet').all()) {
    await expect(facet).toHaveCSS('animation-name','none');
    await expect(facet).toHaveCSS('opacity','1');
  }
  await page.emulateMedia({reducedMotion:'no-preference'});
  await expect(orbit.locator('.idsNovaSpinner-arc')).not.toHaveCSS('animation-name','none');
});

test('Spinner nova colors follow the matching NovaSpinner variants on each background', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto('/index.html#/components/spinner');
  const section = page.locator('#spinner-nova-colors');
  const paint = locator => locator.evaluate(root => ({
    color:getComputedStyle(root).color,
    facets:[...root.querySelectorAll('.idsNovaSpinner-facet')].map(facet => getComputedStyle(facet).fill),
  }));
  const brand = await paint(section.getByRole('status',{name:'NovaSpinner brand 로딩 중',exact:true}));
  expect(brand.color).toBe('rgb(38, 110, 225)');
  for (const [color, variant] of [['primary','brand'],['neutral','neutral'],['inverse','inverse']]) {
    const spinner = section.getByRole('status',{name:`Spinner ${color} 색 NOVA 로딩 중`,exact:true});
    const nova = section.getByRole('status',{name:`NovaSpinner ${variant} 로딩 중`,exact:true});
    await expect(spinner).toHaveClass(new RegExp(`(^|\\s)idsNovaSpinner-${variant}(\\s|$)`));
    expect(await spinner.getAttribute('class')).toBe(await nova.getAttribute('class'));
    const bounds = await spinner.boundingBox();
    expect(bounds.width).toBe(32); expect(bounds.height).toBe(32);
    const actual = await paint(spinner);
    expect(actual).toEqual(await paint(nova));
    if (color !== 'primary') expect(actual.color, color).not.toBe(brand.color);
  }
  // Inverse marks use the readable text color of the inverse surface, not the brand blue.
  const inverse = section.locator('[data-nova-color="inverse"] .react-studio-inverse');
  const inverseColors = await inverse.evaluate(stage => ({
    spinner:getComputedStyle(stage.querySelector('.idsNovaSpinner-root')).color,
    expected:(() => { const probe = document.createElement('span'); probe.style.color = 'var(--text-on-color)'; stage.append(probe); const value = getComputedStyle(probe).color; probe.remove(); return value; })(),
    background:getComputedStyle(stage).backgroundColor,
  }));
  expect(inverseColors.spinner).toBe(inverseColors.expected);
  expect(inverseColors.spinner).not.toBe(inverseColors.background);
  await expect(section.getByRole('region',{name:'NOVA 변형 색상 예시 코드'})).toContainText('color="inverse"');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => document.documentElement.clientWidth),
  );
});

test('NOVA button loading prevents duplicate activation and reports completion', async ({page}) => {
  await page.goto('/index.html#/components/spinner');
  await page.getByRole('button',{name:'예제 작업 시작',exact:true}).click();
  const pending = page.getByRole('button',{name:'처리 중',exact:true});
  await expect(pending).toBeDisabled(); await expect(pending).toHaveAttribute('aria-busy','true');
  await expect(pending.locator('.idsNovaSpinner-root')).toHaveAttribute('aria-hidden','true');
  await expect(page.getByText('예제 작업을 완료했습니다.',{exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'예제 작업 시작',exact:true})).toBeEnabled();
});
