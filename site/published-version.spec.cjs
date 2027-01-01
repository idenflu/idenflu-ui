const { test, expect } = require('@playwright/test');

const sha = '20d0feb6a6bb6fa9ad024142875d3240d022f8b3';
const routes = ['installation', 'customization', 'foundations/tokens', 'components/buttons', 'components/charts', 'components/selection', 'patterns/dashboard', 'patterns/form/basic'];
let publicationHead;

test.beforeAll(async () => {
  ({ publicationHead } = await import('../scripts/publication.mjs'));
});

const serveBuild = (page, record) => page.route('**/index.html', async route => {
  const response = await route.fetch();
  await route.fulfill({ response, body: (await response.text()).replace('</head>', `${publicationHead({ version: '1.2.3', source: sha, ...record })}</head>`) });
});
const open = async (page, route) => {
  await page.goto(`/index.html#/${route}`);
  await expect(page.locator(`[data-route="${route}"]`)).toBeVisible();
};
const section = (page, title) => page.locator('.idenflu-ui-section')
  .filter({ has: page.getByRole('heading', { level: 2, name: title, exact: true }) });
const sourceRow = (page, term) => section(page, '토큰 찾기').locator('.design-tokens-source > div')
  .filter({ has: page.getByText(term, { exact: true }) }).locator('dd');
const notice = page => page.getByText('최신 소스 기준 문서입니다.');
const expectVersion = async (page, label) => {
  await expect(page.locator('.docs-footer')).toContainText(`Idenflu UI · ${label}`);
  // Beside the wordmark the version has no visible prefix; "설치 버전" stays for screen readers.
  await expect(page.locator('.sidebar-implementation')).toHaveText(label === '개발 빌드' ? 'React 개발 빌드' : label.replace('설치 버전 ', '설치 버전 React '));
};

test('every document says once that the install may differ while the package has unpublished changes', async ({ page }) => {
  await serveBuild(page, { changed: true });
  for (const route of routes) {
    await open(page, route);
    await expect(notice(page), route).toHaveCount(1);
    await expect(notice(page)).toHaveText('최신 소스 기준 문서입니다. 설치되는 v1.2.3과 다를 수 있습니다. 변경 이력');
    await expect(notice(page).getByRole('link', { name: '변경 이력' })).toHaveAttribute('href', /\/release\/CHANGELOG\.md$/);
  }
  await expectVersion(page, '설치 버전 v1.2.3');
  await expect(page.locator('.docs-footer')).toContainText('문서 20d0feb');
  await open(page, 'installation');
  await expect(section(page, '패키지 설치')).toContainText('최신 게시 버전(v1.2.3)을 설치합니다. 예제는 소스 커밋 20d0feb 기준입니다.');
  await open(page, 'foundations/tokens');
  await expect(sourceRow(page, '게시 패키지')).toHaveText('@idenflu/idf-ui-react v1.2.3');
  await expect(sourceRow(page, '문서 기준')).toHaveText('소스 커밋 20d0feb');
});

for (const [name, record] of [['the package is the same as the release', { changed: false }], ['the build did not compare them', {}]]) {
  test(`no notice appears when ${name}`, async ({ page }) => {
    await serveBuild(page, record);
    for (const route of ['installation', 'components/buttons', 'patterns/dashboard']) {
      await open(page, route);
      await expectVersion(page, '설치 버전 v1.2.3');
      await expect(notice(page), route).toHaveCount(0);
    }
  });
}

test('a development build names no version and shows no notice', async ({ page }) => {
  for (const route of ['installation', 'components/buttons', 'patterns/dashboard']) {
    await open(page, route);
    await expectVersion(page, '개발 빌드');
    await expect(notice(page), route).toHaveCount(0);
  }
  await open(page, 'installation');
  await expect(section(page, '패키지 설치')).toContainText('게시 정보가 없는 개발 빌드입니다. 예제는 문서를 빌드한 소스 기준이므로');
  await open(page, 'foundations/tokens');
  await expect(sourceRow(page, '게시 패키지')).toHaveText('@idenflu/idf-ui-react · 게시 정보가 없는 개발 빌드');
  await expect(sourceRow(page, '문서 기준')).toHaveText('문서를 빌드한 소스');
});

test('the notice fits a 320px screen in both themes', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await serveBuild(page, { changed: true });
  await open(page, 'components/buttons');
  const box = await notice(page).boundingBox();
  const heading = await page.locator('#doc-title').boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  expect(box.height, 'at most two lines').toBeLessThanOrEqual(40);
  expect(heading.y, 'the title stays where it was').toBeLessThan(box.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
