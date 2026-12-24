const { test, expect } = require('@playwright/test');

// #58: the Tree document, the document menu and the workspace sidebar share the
// package's selected fill without page-specific overrides.
const transparent = 'rgba(0, 0, 0, 0)';
const tokens = page => page.evaluate(names => Object.fromEntries(names.map(name => {
  const probe = document.createElement('span');
  probe.style.backgroundColor = `var(--ids-${name})`;
  document.body.append(probe);
  const value = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return [name, value];
})), ['surface-selected', 'surface-selected-hover', 'surface', 'primary']);

test('Tree document compares the default fill with showSelectedBackground={false}', {tag:'@theme'}, async ({page}) => {
  await page.goto('/index.html#/components/tree');
  const section = page.locator('#tree-selected-background');
  await expect(section.getByRole('heading', {name:'선택 배경', exact:true})).toBeVisible();
  const t = await tokens(page);
  const filled = section.getByRole('tree', {name:'선택 배경 표시'}).getByRole('treeitem', {name:'디자인 시스템'});
  const plain = section.getByRole('tree', {name:'선택 배경 숨김'}).getByRole('treeitem', {name:'디자인 시스템'});
  for (const current of [filled, plain]) {
    await expect(current).toHaveAttribute('aria-current', 'true');
    await expect(current).toHaveCSS('border-inline-start-color', t.primary);
    await expect(current).toHaveCSS('color', t.primary);
  }
  await expect(filled).toHaveCSS('background-color', t['surface-selected']);
  await expect(plain).toHaveCSS('background-color', transparent);
  await expect(section.locator('code')).toContainText('showSelectedBackground={false}');
  const row = page.getByRole('table', {name:'Tree 속성'}).getByRole('row').filter({hasText:'showSelectedBackground'});
  await expect(row).toContainText('true');
});

test('document menu fills the current page link and moves it on navigation', {tag:'@theme'}, async ({page}) => {
  await page.goto('/index.html#/components/tree');
  const menu = page.getByRole('tree', {name:'문서 목록', exact:true});
  const tree = menu.getByRole('treeitem', {name:'Tree', exact:true});
  const tooltip = menu.getByRole('treeitem', {name:'Tooltip', exact:true});
  const t = await tokens(page);
  await expect(tree).toHaveAttribute('aria-current', 'page');
  await expect(tree).toHaveCSS('background-color', t['surface-selected']);
  await tooltip.click();
  await expect(page).toHaveURL(/#\/components\/tooltip$/);
  await expect(tooltip).toHaveAttribute('aria-current', 'page');
  await expect(tree).not.toHaveAttribute('aria-current', /.*/);
  await page.mouse.move(0, 0);
  await expect(tooltip).toHaveCSS('background-color', t['surface-selected']);
  await expect(tree).toHaveCSS('background-color', transparent);
});

test('workspace sidebar uses the package fill and selected hover', {tag:'@theme'}, async ({page}) => {
  await page.goto('/index.html?layout=sidebar#/projects');
  const navigation = page.locator('.layout-tree-navigation:visible');
  const current = navigation.locator('.layout-tree-item[aria-current="true"]');
  await expect(current).toHaveCount(1);
  const neighbor = navigation.locator('.layout-tree-item:not([aria-current]):not([aria-disabled="true"]):visible').first();
  const t = await tokens(page);
  await expect(current).toHaveCSS('background-color', t['surface-selected']);
  await neighbor.hover();
  await expect(neighbor).toHaveCSS('background-color', t.surface);
  await expect(current).toHaveCSS('background-color', t['surface-selected']);
  await current.hover();
  await expect(current).toHaveCSS('background-color', t['surface-selected-hover']);
});
