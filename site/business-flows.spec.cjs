const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');
const routes = require('./routes.json');

// The template documents of the business flows (#/templates/<id>): how to use each flow, how it
// recovers and how to test it, next to the screen itself. The flows are covered by <id>-template.spec.cjs.
const flows = {
  approvals: '전자결재',
  jobs: '대량 작업 관리',
  'excel-import': '엑셀 일괄 등록',
  notifications: '알림 센터',
  'advanced-search': '고급 검색',
  calendar: '일정 관리',
  support: '고객 상담 관리',
  reservations: '시설 예약 관리',
  surveys: '설문 제작 및 결과 분석',
  quotes: '견적서 작성',
  inspections: '품질 검사 관리',
  attendance: '근태 관리',
};
const published = new Set(routes.map(item => item.route));
const both = {tag: ['@mobile']};
const all = {tag: ['@mobile', '@theme']};
const button = (scope, name) => scope.getByRole('button', {name, exact: true});
const noOverflow = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
const template = url => new URL(url).searchParams.get('template');

for (const [id, title] of Object.entries(flows)) {
  test(`${id}: the document explains the flow and runs its template`, all, async ({page}) => {
    await page.goto(`/index.html#/templates/${id}`);
    await expect(page.getByRole('heading', {level: 1, name: title, exact: true})).toBeVisible();
    for (const [section, name] of [['usage', '사용 기준'], ['recovery', '오류와 복구'], ['testing', '테스트 절차']]) {
      await expect(page.locator(`#${id}-${section}-title`)).toHaveText(name);
    }
    await expect(page.locator(`#${id}-recovery`).getByRole('row').nth(3)).toBeVisible();
    expect(await page.locator(`#${id}-testing ol > li`).count()).toBeGreaterThanOrEqual(4);
    // The preview of this flow is open without a press, and it is the only screen.
    await expect(page.locator('main iframe')).toHaveCount(1);
    // Related patterns and components point at documents that exist, not at the replaced addresses.
    const linked = await page.locator('.route-view a[href^="#/"]').evaluateAll(links => links.map(link => link.getAttribute('href').slice(2).split('?')[0]));
    expect(linked.filter(route => !published.has(route))).toEqual([]);

    const example = page.locator(`#${id}-example`);
    await expect(example.getByRole('link', {name: `${title} 새 탭에서 열기`})).toHaveAttribute('href', `?template=${id}`);
    await expect(button(example, `${title} 미리보기 닫기`)).toHaveAttribute('aria-expanded', 'true');
    const frame = page.frameLocator(`iframe[title="${title} 미리보기"]`);
    await expect(frame.getByRole('heading', {level: 1})).toBeVisible();
    const widths = example.getByRole('group', {name: `${title} 미리보기 너비`, exact: true});
    await button(widths, '320px').click();
    await expect(button(widths, '320px')).toHaveAttribute('aria-pressed', 'true');
    // On a phone the place for the preview is narrower than 320px.
    const expected = Math.min(320, await example.locator('.template-frame-view').evaluate(place => place.clientWidth));
    await expect.poll(() => frame.locator('html').evaluate(root => root.ownerDocument.defaultView.innerWidth)).toBe(expected);
    // The selection slides under the labels in between, so their contrast is audited once it has arrived.
    await expect.poll(() => widths.evaluate(group => group.getAnimations({subtree: true}).filter(animation => animation instanceof CSSTransition).length)).toBe(0);
    await expect.poll(() => frame.locator('html').evaluate(root => root.scrollWidth - root.ownerDocument.defaultView.innerWidth)).toBeLessThanOrEqual(0);
    await noOverflow(page);
    const {unexpected, incomplete} = await auditAxe(page, {exclude: ['iframe']});
    expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});

    const [download] = await Promise.all([page.waitForEvent('download'), button(example, `${title} 소스 내려받기`).click()]);
    expect(download.suggestedFilename()).toBe(`idenflu-template-${id}.zip`);
  });
}

test('opening one template loads that screen alone', async ({page}) => {
  const opened = [];
  page.on('request', request => { if (template(request.url())) opened.push(template(request.url())); });
  await page.goto('/index.html#/templates');
  await expect(page.getByRole('heading', {level: 1, name: '템플릿 개요'})).toBeVisible();
  await expect(page.locator('main iframe')).toHaveCount(0);
  expect(opened).toEqual([]);
  await page.locator('.route-view a[href="#/templates/jobs"]').click();
  await expect(page.frameLocator('iframe[title="대량 작업 관리 미리보기"]').getByRole('heading', {level: 1})).toBeVisible();
  expect(new Set(opened)).toEqual(new Set(['jobs']));
  await expect(page.locator('main iframe')).toHaveCount(1);
});

test('the overview and each template document lead to each other', both, async ({page}) => {
  await page.goto('/index.html#/templates');
  for (const [id, title] of Object.entries(flows)) {
    await page.locator(`.route-view a[href="#/templates/${id}"]`).click();
    await expect(page).toHaveURL(new RegExp(`#/templates/${id}$`));
    await expect(page.getByRole('heading', {level: 1, name: title, exact: true})).toBeFocused();
    await page.locator('.route-view').getByRole('link', {name: '적용할 테마', exact: true}).click();
    await expect(page).toHaveURL(/#\/templates\?section=templates-theme$/);
    await expect(page.locator('#templates-theme-title')).toBeFocused();
  }
});
