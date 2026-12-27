const {test, expect} = require('@playwright/test');
const {openDocumentSearch} = require('./document-search.helper.cjs');

const page$ = '/index.html#/foundations/tokens';
const list = `${page$}?section=tokens-by-component`;
const title = (page, id) => page.locator(`#${id}-title`);
const row = (page, name) => page.locator(`.component-tokens-rows [data-token="${name}"]`);
const search = page => page.getByRole('searchbox', {name: '컴포넌트 검색', exact: true});
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test('a component leads to its tokens, to another component and back with every state restored', {tag: ['@mobile', '@theme']}, async ({page}) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(page$);
  await page.getByRole('link', {name: '컴포넌트로 찾기', exact: true}).press('Enter');
  await expect(page).toHaveURL(/section=tokens-by-component$/);
  await expect(title(page, 'tokens-by-component')).toBeFocused();
  await search(page).fill('버튼');
  const link = page.locator('#component-tokens-button-link');
  await expect(link).toHaveText('Button');
  await expect(page.locator('[data-component="DataGrid"]')).toHaveCount(0);
  await link.press('Enter');
  await expect(page).toHaveURL(/section=component-tokens-button$/);
  await expect(title(page, 'component-tokens-button')).toBeFocused();

  // Reads, and the tokens behind them, are told apart.
  const relation = page.getByRole('group', {name: '참조 방식', exact: true});
  await expect(row(page, '--ids-text-on-color')).toBeVisible();
  await relation.getByRole('button', {name: /^상위/}).press('Enter');
  await expect(page.locator('.component-tokens-rows [data-relation]:not([data-relation="source"])')).toHaveCount(0);
  await expect(row(page, '--ids-color-blue-500')).toContainText('--ids-color-brand-500');
  await relation.getByRole('button', {name: /^전체/}).press('Enter');
  await page.getByRole('searchbox', {name: '토큰이나 CSS 속성 검색', exact: true}).fill('--ids-primary');
  const primary = row(page, '--ids-primary');
  await primary.locator('summary').press('Enter');
  await expect(primary.locator('a[href*="/button.css"]').first()).toBeVisible();
  await expect(primary).toContainText(/이 토큰을 바꾸면 함께 바뀌는 컴포넌트 \d+곳/);
  // Internal names stay out of the page.
  await expect(page.locator('main')).not.toContainText(/--_|\.ids[A-Z]/);
  expect(await noOverflow(page)).toBe(true);

  await primary.getByRole('link', {name: '--ids-primary', exact: true}).first().press('Enter');
  await expect(title(page, 'token-web-react-primary')).toBeFocused();
  const impact = page.getByRole('list', {name: '영향받는 컴포넌트', exact: true});
  await page.getByRole('button', {name: /^영향받는 컴포넌트 \d+개 더 보기$/}).press('Enter');
  await impact.getByRole('link', {name: 'Tabs의 토큰', exact: true}).press('Enter');
  await expect(title(page, 'component-tokens-tabs')).toBeFocused();
  await expect(page.getByRole('searchbox', {name: '토큰이나 CSS 속성 검색', exact: true})).toHaveValue('');

  await page.goBack();
  await expect(title(page, 'token-web-react-primary')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('searchbox', {name: '토큰이나 CSS 속성 검색', exact: true})).toHaveValue('--ids-primary');
  await expect(page.locator('#component-token-web-react-primary-link')).toBeFocused();
  await page.goBack();
  await expect(search(page)).toHaveValue('버튼');
  await expect(link).toBeFocused();
  await page.goForward();
  await expect(title(page, 'component-tokens-button')).toBeVisible();
  // The list link goes back to the same entry instead of adding one.
  await page.getByRole('link', {name: '컴포넌트 목록으로', exact: true}).press('Enter');
  await expect(search(page)).toHaveValue('버튼');
  expect(errors).toEqual([]);
});

test('a palette token shows its path to every component it changes', {tag: ['@mobile', '@theme']}, async ({page}) => {
  await page.goto(`${page$}?section=token-web-react-color-blue-500`);
  await expect(page.getByRole('heading', {name: '연결 관계와 영향 범위', exact: true})).toBeVisible();
  const dependents = page.getByRole('list', {name: '이 값을 쓰는 토큰', exact: true});
  await expect(dependents.getByRole('listitem').filter({hasText: '--ids-color-brand-500'}).first()).toContainText('직접');
  const primary = dependents.getByRole('listitem').filter({has: page.getByRole('link', {name: '--ids-primary', exact: true})});
  await expect(primary).toContainText('간접 · --ids-color-brand-500 경유');
  const impact = page.getByRole('list', {name: '영향받는 컴포넌트', exact: true});
  const more = page.getByRole('button', {name: /^영향받는 컴포넌트/});
  await expect(more).toHaveAttribute('aria-expanded', 'false');
  await more.press('Enter');
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  const tabs = impact.getByRole('listitem').filter({has: page.getByRole('link', {name: 'Tabs의 토큰', exact: true})});
  await expect(tabs).toContainText('--ids-color-brand-500');
  await expect(tabs).toContainText('경유');
  // Styles several components share are not offered as one, and come last.
  await expect(impact.getByRole('listitem').last()).toContainText('공통');
  expect(await noOverflow(page)).toBe(true);
  await tabs.getByRole('link', {name: 'Tabs 문서', exact: true}).press('Enter');
  await expect(page).toHaveURL(/#\/components\/tabs$/);
  await page.goBack();
  await expect(title(page, 'token-web-react-color-blue-500')).toBeVisible();
});

test('addresses reload, and an unknown component or an empty search offers a way out', {tag: ['@mobile']}, async ({page}) => {
  await page.goto(`${page$}?section=component-tokens-tree-grid`);
  await page.reload();
  await expect(page.getByRole('heading', {name: 'TreeGrid의 토큰', exact: true})).toBeVisible();
  await expect(page.getByRole('link', {name: /TreeGrid 문서$/})).toHaveAttribute('href', '#/components/tree-grid');
  await page.goto(`${page$}?section=component-tokens-nothing`);
  await expect(page.getByRole('heading', {name: '컴포넌트를 찾을 수 없습니다', exact: true})).toBeVisible();
  // Without a list behind it, the link opens one.
  await page.getByRole('link', {name: '컴포넌트 목록으로', exact: true}).press('Enter');
  await expect(page).toHaveURL(/section=tokens-by-component$/);
  await search(page).fill('없는컴포넌트');
  await expect(page.getByText('조건에 맞는 컴포넌트가 없습니다', {exact: true})).toBeVisible();
  await page.getByRole('button', {name: '검색어 지우기', exact: true}).press('Enter');
  await expect(search(page)).toHaveValue('');
  await expect(search(page)).toBeFocused();
  await expect(page.locator('[data-component="Button"]')).toBeVisible();
  await page.locator('#component-tokens-tabs-link').press('Enter');
  const tokens = page.getByRole('searchbox', {name: '토큰이나 CSS 속성 검색', exact: true});
  await tokens.fill('없는토큰');
  await page.getByRole('button', {name: '검색 조건 초기화', exact: true}).press('Enter');
  await expect(tokens).toBeFocused();
  await expect(row(page, '--ids-primary')).toBeVisible();
  await page.getByRole('link', {name: '컴포넌트 목록으로', exact: true}).press('Enter');
  await page.getByRole('link', {name: '토큰으로 찾기', exact: true}).press('Enter');
  await expect(page.locator('#design-tokens-query')).toBeVisible();
});

test('the document search finds the component view, the impact and the theme editor by their tasks', {tag: ['@mobile']}, async ({page}) => {
  await page.goto('/index.html#/overview');
  const {input, documents, sections} = await openDocumentSearch(page);
  await input.fill('영향 범위');
  await expect(documents).toHaveText([/^Design Tokens/]);
  for (const query of ['테마 저장', '프리셋', '테마 비교', '상태별 대비']) {
    await input.fill(query);
    await expect(documents).toHaveText([/^Theme editor/]);
  }
  await input.fill('컴포넌트별 토큰');
  await expect(documents).toHaveCount(0);
  await expect(sections).toHaveText([/토큰 찾기/]);
  await input.press('Enter');
  await expect(page).toHaveURL(/#\/foundations\/tokens\?section=design-tokens-search/);
  await expect(page.getByRole('link', {name: '컴포넌트로 찾기', exact: true})).toBeVisible();
});
