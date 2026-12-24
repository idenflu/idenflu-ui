const { test, expect } = require('@playwright/test');
const base = '/index.html#/';

test('former bookmarks open the section that replaced them', {tag:['@mobile']}, async ({page}) => {
  for (const [old, destination] of [
    ['migration', 'installation?section=installation-migration-title'],
    ['migration?section=doc-migration-section-1', 'installation?section=installation-migration-title'],
    ['migration?section=badge-compat-title', 'components/badge?section=badge-anchor-title'],
    ['migration?section=chip-migration', 'components/chips?section=chip-status-title'],
    ['migration?section=grid-migration-title', 'components/grid?section=grid-container-columns-title'],
    ['migration?section=avatar-shape-migration-title', 'components/avatar?section=avatar-square-title'],
    ['components/badge?section=badge-compat', 'components/badge?section=badge-anchor-title'],
    ['components/feedback?section=badge-anchor-compat-title', 'components/badge?section=badge-anchor-title'],
    ['components/chips?section=chip-migration-title', 'components/chips?section=chip-status-title'],
    ['components/grid?section=grid-migration', 'components/grid?section=grid-container-columns-title'],
    ['components/badge?section=workflow-status-badges-title', 'components/chips?section=workflow-status-chips-title'],
    ['components/badge?section=badge-size-inheritance', 'components/chips?section=chip-size-inheritance-title'],
    ['components/badge?section=badge-sizes', 'components/chips?section=chip-sizes-title'],
    ['components/chips?section=doc-components-chips-section-8', 'components/chips?section=chip-sizes-title'],
    ['components/badge?section=doc-components-badge-section-6', 'components/chips?section=chip-status-title'],
    ['components/badge?section=doc-components-badge-section-7', 'components/chips?section=chip-variants-title'],
    ['components/badge?section=doc-components-badge-section-12', 'components/chips?section=chip-category-title'],
    ['patterns/overview?section=patterns-overview-states-title', 'patterns/overview?section=patterns-overview-list-title'],
    ['components/data-grid?section=doc-components-data-grid-section-10', 'components/data-grid?section=data-grid-usage-title'],
    ['components/drawer?section=doc-components-drawer-section-4', 'components/drawer?section=drawer-usage-title'],
  ]) {
    await page.goto(base + old);
    await expect(page).toHaveURL(base + destination);
    await expect(page.locator('#' + destination.split('=')[1])).toBeFocused();
  }
});

test('the removed Migration address survives a reload and the back button', async ({page}) => {
  await page.goto(base + 'components/badge');
  await expect(page.locator('#doc-title')).toHaveText('Badge');
  await page.evaluate(() => { location.hash = '#/migration'; });
  const installation = base + 'installation?section=installation-migration-title';
  await expect(page).toHaveURL(installation);
  await expect(page.locator('#installation-migration').getByRole('link', {name:'변경 이력', exact:true})).toHaveAttribute('href', /\/release\/CHANGELOG\.md$/);
  await page.reload();
  await expect(page).toHaveURL(installation);
  await page.goBack();
  await expect(page).toHaveURL(base + 'components/badge');
  await expect(page.locator('#doc-title')).toHaveText('Badge');
  await expect(page.getByRole('tree', {name:'문서 목록'}).getByRole('treeitem', {name:/Migration/})).toHaveCount(0);
});
