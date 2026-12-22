const { test, expect } = require('@playwright/test');

const sha = '20d0feb6a6bb6fa9ad024142875d3240d022f8b3';
const tokensJson = '@idenflu/idf-ui-react/tokens.json';
const routes = ['installation', 'foundations/tokens', 'components/selection'];
let heads;

// The head markup scripts/build.mjs writes for the 0.17.1 tag and for a release that has every documented import.
test.beforeAll(async () => {
  const { publicationHead, sourceSurface, unpublishedSurface } = await import('../scripts/publication.mjs');
  const { surfaceAtVersion0171 } = await import('../tests/fixtures/published-release.mjs');
  const source = await sourceSurface();
  heads = {
    tag: publicationHead({ version: '0.17.1', source: sha, unpublished: unpublishedSurface(source, await surfaceAtVersion0171()) }),
    complete: publicationHead({ version: '0.18.0', source: sha, unpublished: unpublishedSurface(source, structuredClone(source)) }),
  };
});

const serveBuild = (page, head) => page.route('**/index.html', async route => {
  const response = await route.fetch();
  await route.fulfill({ response, body: (await response.text()).replace('</head>', `${head}</head>`) });
});
const open = async (page, route) => {
  await page.goto(`/index.html#/${route}`);
  await expect(page.locator(`[data-route="${route}"]`)).toBeVisible();
};
const section = (page, title) => page.locator('.idenflu-ui-section')
  .filter({ has: page.getByRole('heading', { level: 2, name: title, exact: true }) });
const notice = (page, title) => section(page, title).locator('.idsAlert-root');
const sourceRow = (page, term) => section(page, '토큰 찾기').locator('.design-tokens-source > div')
  .filter({ has: page.getByText(term, { exact: true }) }).locator('dd');
const expectVersion = async (page, label) => {
  await expect(page.locator('.docs-footer')).toContainText(`Idenflu UI · ${label}`);
  await expect(page.locator('.sidebar-implementation')).toHaveText(`React · ${label}`);
};

test('0.17.1 marks tokens.json and the selection groups unpublished and keeps published imports plain', async ({ page }) => {
  await serveBuild(page, heads.tag);
  await open(page, 'installation');
  await expectVersion(page, 'v0.17.1');
  await expect(page.locator('.docs-footer')).toContainText('문서 20d0feb');
  await expect(section(page, '패키지 설치')).toContainText('최신 게시 버전(v0.17.1)을 설치합니다');
  await expect(section(page, '패키지 설치')).toContainText('소스 커밋 20d0feb 기준');
  const tokens = notice(page, '캔버스와 차트의 토큰');
  await expect(tokens).toHaveCount(1);
  await expect(tokens).toContainText('v0.17.1에서 아직 사용할 수 없습니다');
  await expect(tokens.locator('.idsAlert-description').first()).toHaveText(tokensJson);
  for (const title of ['패키지 설치', '스타일 불러오기', 'Next.js와 서버 렌더링', 'Provider 설정', '첫 화면 만들기']) {
    await expect(notice(page, title), title).toHaveCount(0);
  }

  await open(page, 'foundations/tokens');
  const search = section(page, '토큰 찾기');
  await expect(sourceRow(page, '게시 패키지')).toHaveText('@idenflu/idf-ui-react v0.17.1');
  await expect(sourceRow(page, '문서 기준')).toHaveText('소스 커밋 20d0feb');
  await expect(search.locator('.idsAlert-root')).toHaveCount(1);
  await expect(search.locator('.idsAlert-description').first()).toHaveText(tokensJson);

  await open(page, 'components/selection');
  for (const [title, missing] of [
    ['선택 컨트롤', 'CheckboxGroup, RadioGroup'],
    ['Radio 조합 편집기', 'RadioGroup'],
    ['스위치 사이즈', 'CheckboxGroup'],
    ['description 예시', 'CheckboxGroup, RadioGroup'],
    ['묶음 제목과 오류', 'CheckboxGroup, RadioGroup'],
    ['가로 배치', 'CheckboxGroup'],
    ['CheckboxGroup / RadioGroup API', 'CheckboxGroup, RadioGroup'],
  ]) {
    await expect(notice(page, title), title).toHaveCount(1);
    await expect(notice(page, title).locator('.idsAlert-description').first(), title).toHaveText(missing);
  }
  // Checkbox and Switch were published before 0.17.1, so their example stays plain.
  await expect(notice(page, '선택 예시')).toHaveCount(0);
  await expect(notice(page, 'Checkbox 조합 편집기')).toHaveCount(0);
  await expect(notice(page, 'Switch 조합 편집기')).toHaveCount(0);
  await expectVersion(page, 'v0.17.1');
});

test('a release that has the documented imports shows its version without unpublished notices', async ({ page }) => {
  await serveBuild(page, heads.complete);
  for (const route of routes) {
    await open(page, route);
    await expectVersion(page, 'v0.18.0');
    await expect(page.locator('main .idsAlert-root'), route).toHaveCount(0);
  }
  await open(page, 'installation');
  await expect(section(page, '패키지 설치')).toContainText('최신 게시 버전(v0.18.0)을 설치합니다');
  await expect(section(page, '패키지 설치')).toContainText('경고를 표시합니다');
  await open(page, 'foundations/tokens');
  await expect(sourceRow(page, '게시 패키지')).toHaveText('@idenflu/idf-ui-react v0.18.0');
  await expect(sourceRow(page, '문서 기준')).toHaveText('소스 커밋 20d0feb');
});

test('a development build without release information follows the source and marks nothing', async ({ page }) => {
  for (const route of routes) {
    await open(page, route);
    await expectVersion(page, '개발 빌드');
    await expect(page.locator('main .idsAlert-root'), route).toHaveCount(0);
  }
  await open(page, 'installation');
  await expect(section(page, '패키지 설치')).toContainText('게시 정보가 없는 개발 빌드입니다. 예제는 문서를 빌드한 소스 기준이므로');
  await open(page, 'foundations/tokens');
  await expect(sourceRow(page, '게시 패키지')).toHaveText('@idenflu/idf-ui-react · 게시 정보가 없는 개발 빌드');
  await expect(sourceRow(page, '문서 기준')).toHaveText('문서를 빌드한 소스');
});
