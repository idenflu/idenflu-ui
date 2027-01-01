const {test, expect} = require('@playwright/test');

// The first screen of a phone: the Playground preview and the template list come before long
// descriptions and theme settings, which open on request.
const phones = [{width: 390, height: 844}, {width: 320, height: 740}];
const storageKey = 'idenflu-ui-preferences-v1';
const comfortable = page => page.addInitScript(key => localStorage.setItem(key, JSON.stringify({controlHeight: 40, spacing: 125, defaultsVersion: 3})), storageKey);
const box = locator => locator.boundingBox();
const noOverflow = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

for (const viewport of phones) for (const density of ['default', 'comfortable']) {
  test(`${viewport.width}px ${density}: the playground preview comes first and the description opens by keyboard`, async ({page}) => {
    await page.setViewportSize(viewport);
    if (density === 'comfortable') await comfortable(page);
    await page.goto('/index.html#/playground');
    const preview = page.getByRole('region', {name: 'Button 미리보기', exact: true});
    await expect(preview).toBeVisible();
    const editor = page.locator('.playground-editor');
    const description = editor.locator('.idenflu-ui-section-description');
    await expect(description).toBeHidden();
    const shown = await box(preview);
    expect(shown.y).toBeLessThan(viewport.height);
    if (viewport.width === 390) {
      expect(shown.y + shown.height).toBeLessThanOrEqual(viewport.height);
      expect((await box(page.getByRole('group', {name: 'Button 속성', exact: true}))).y).toBeLessThan(viewport.height);
    }
    const toggle = editor.getByRole('button', {name: '설명 보기', exact: true});
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(description).toBeVisible();
    await expect(editor.getByRole('button', {name: '설명 접기', exact: true})).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Space');
    await expect(description).toBeHidden();
    await expect(page.getByRole('group', {name: '미리보기 테마', exact: true})).toBeVisible();
    await noOverflow(page);
  });

  test(`${viewport.width}px ${density}: the template theme is one line and the settings open by keyboard`, async ({page}) => {
    await page.setViewportSize(viewport);
    if (density === 'comfortable') await comfortable(page);
    await page.goto('/index.html#/templates');
    const choice = page.locator('#templates-theme');
    const toggle = choice.getByRole('button', {name: '테마 설정', exact: true});
    const settings = choice.getByRole('group', {name: '적용할 테마', exact: true});
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(settings).toBeHidden();
    const summary = choice.locator('.template-theme-summary');
    await expect(summary).toContainText('기본 테마');
    expect((await box(summary)).height).toBeLessThanOrEqual((await box(toggle)).height + 1);
    const card = page.locator('#templates-list .pattern-card a').first();
    expect((await box(card)).y).toBeLessThan(viewport.height);
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await settings.getByRole('button', {name: '편집한 테마', exact: true}).focus();
    await page.keyboard.press('Enter');
    await expect(summary).toContainText('편집한 테마');
    await expect(choice.getByRole('link', {name: 'Theme editor에서 편집', exact: true})).toBeVisible();
    await noOverflow(page);
    await toggle.click();
    await expect(settings).toBeHidden();
  });
}

for (const section of ['templates-theme', 'templates-theme-title']) {
  test(`a phone opens the theme settings for ?section=${section}`, async ({page}) => {
    await page.setViewportSize(phones[0]);
    await page.goto(`/index.html#/templates?section=${section}`);
    await expect(page.locator('#templates-theme').getByRole('group', {name: '적용할 테마', exact: true})).toBeVisible();
    await expect(page.locator('#templates-theme').getByRole('button', {name: '테마 설정', exact: true})).toHaveAttribute('aria-expanded', 'true');
  });
}

test('a phone shows two project rows and the first template title and screenshot', async ({page}) => {
  await page.setViewportSize({width: 375, height: 812});
  await page.goto('/index.html#/components/data-grid');
  const grid = page.getByRole('group', {name: '프로젝트 데이터그리드', exact: true});
  await expect(grid.getByText('120개 항목', {exact: true})).toBeVisible();
  await expect(grid.locator('tbody tr').nth(1).locator('td').first()).toBeInViewport({ratio: 1});
  await page.goto('/index.html#/templates');
  await expect(page.locator('#templates-list .template-card h3').first()).toBeInViewport({ratio: 1});
  await expect(page.locator('#templates-list .template-card img').first()).toBeInViewport();
  await noOverflow(page);
});

test('a wide screen shows the current theme and keeps open settings focused across resize', async ({page}) => {
  await page.setViewportSize({width: 1440, height: 1000});
  await page.goto('/index.html#/templates');
  const theme = page.locator('#templates-theme');
  await expect(theme.getByRole('group', {name: '적용할 테마', exact: true})).toBeHidden();
  await expect(theme.locator('.template-theme-summary')).toContainText('기본 테마');
  await theme.getByRole('button', {name: '테마 설정', exact: true}).click();
  const active = page.locator('#templates-theme').getByRole('button', {name: '기본 테마', exact: true});
  await active.focus();
  await page.setViewportSize(phones[0]);
  await expect(active).toBeFocused();
  await expect(page.getByRole('button', {name: '테마 설정', exact: true})).toHaveAttribute('aria-expanded', 'true');
  await page.setViewportSize({width: 1440, height: 1000});
  await page.goto('/index.html#/playground');
  await expect(page.locator('.playground-editor .idenflu-ui-section-description')).toBeVisible();
  await expect(page.locator('.section-description-toggle')).toBeHidden();
});
