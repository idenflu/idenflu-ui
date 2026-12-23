const { test, expect } = require('@playwright/test');
const base = '/index.html#/';

test('former bookmarks open the corresponding migration or Chip section', {tag:['@mobile']}, async ({page}) => {
  for (const [old, destination] of [
    ['badge?section=badge-compat', 'migration?section=badge-compat-title'],
    ['feedback?section=badge-anchor-compat-title', 'migration?section=badge-compat-title'],
    ['chips?section=chip-migration-title', 'migration?section=chip-migration-title'],
    ['grid?section=grid-migration', 'migration?section=grid-migration-title'],
    ['badge?section=workflow-status-badges-title', 'components/chips?section=workflow-status-chips-title'],
    ['badge?section=badge-size-inheritance', 'components/chips?section=chip-size-inheritance-title'],
    ['badge?section=badge-sizes', 'components/chips?section=chip-sizes-title'],
    ['chips?section=doc-components-chips-section-8', 'components/chips?section=chip-sizes-title'],
    ['badge?section=doc-components-badge-section-6', 'components/chips?section=chip-status-title'],
    ['badge?section=doc-components-badge-section-7', 'components/chips?section=chip-variants-title'],
    ['badge?section=doc-components-badge-section-12', 'components/chips?section=chip-category-title'],
  ]) {
    await page.goto(base + 'components/' + old);
    await expect(page).toHaveURL(base + destination);
    await expect(page.locator('#' + destination.split('=')[1])).toBeFocused();
  }
});

test('Migration offers copy only for the current examples and links to live demos', {tag:['@theme','@mobile']}, async ({page}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {value:{writeText:async value => { window.copied = value; }}});
  });
  for (const [id, before, after, demo] of [
    ['badge-compat', '<BadgeAnchor', '<Badge count={unread} max={99}>', 'badge-anchor'],
    ['chip-migration', '<Badge color=', '<Chip color="success">', 'chip-status'],
    ['grid-migration', '<GridItem', '<Grid size="full">', 'grid-container-columns'],
    ['avatar-shape-migration', '<Avatar>', '<Avatar shape="square"', 'avatar-square'],
  ]) {
    await page.goto(base + 'migration?section=' + id + '-title');
    const section = page.locator('#' + id);
    await expect(section.locator('h2')).toBeFocused();
    await expect(section).toContainText(before);
    const copy = section.getByRole('button', {name:'코드 복사', exact:true});
    await expect(copy).toHaveCount(1);
    await copy.press('Enter');
    await expect.poll(() => page.evaluate(() => window.copied)).toContain(after);
    expect(await page.evaluate(() => window.copied)).not.toContain(before);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
    await section.getByRole('link').press('Enter');
    await expect(page.locator('#' + demo + '-title')).toBeFocused();
    const body = page.locator('main .route-view');
    await expect(body).not.toContainText(before);
    await expect(body).not.toContainText('GridItem');
    await expect(body).not.toContainText('이전 사용법');
  }
});
