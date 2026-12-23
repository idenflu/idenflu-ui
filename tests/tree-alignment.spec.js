const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #173: items of one level start their text at the same position with or without children.
const source = `
  const items = [
    { value: 'support', label: '경영 지원', children: [
      { value: 'people', label: '인사팀', children: [{ value: 'pay', label: '급여 파트' }, { value: 'hire', label: '채용 파트', children: [{ value: 'campus', label: '신입 채용' }, { value: 'career', label: '경력 채용', children: [{ value: 'referral', label: '사내 추천' }] }] }] },
      { value: 'finance', label: '재무팀' },
    ] },
    { value: 'logistics', label: '물류 운영' },
    { value: 'facility', label: '설비 관리', children: [{ value: 'line', label: '생산 라인' }] },
    { value: 'link', label: '바로 가기', href: '#link' },
  ];
  const expanded = ['support', 'people', 'hire', 'career'];
  export default function () {
    return <div style={{ display: 'grid', gap: 24 }}>
      <ui.Tree label="트리" items={items} defaultExpanded={expanded} defaultValue="logistics" />
      <ui.Tree label="카테고리" variant="category" items={[{ value: 'company', label: '회사', children: items }]} defaultExpanded={expanded} defaultValue="campus" />
      <ui.TreeSelect label="부서" items={items} defaultExpanded={expanded} defaultValue="logistics" />
    </div>;
  }
`;

/** Distance from the start edge of the tree to the text of every item, by level. */
const starts = tree => tree.evaluate(element => {
  const rtl = getComputedStyle(element).direction === 'rtl';
  const root = element.getBoundingClientRect();
  const levels = {};
  for (const item of element.querySelectorAll('[role=treeitem]')) {
    const range = document.createRange();
    range.selectNodeContents(item.querySelector('.idsTree-label') ?? item);
    const text = range.getBoundingClientRect();
    if (!text.width) continue;
    const start = rtl ? root.right - text.right : text.left - root.left;
    (levels[item.ariaLevel] ??= new Set()).add(Math.round(start * 10) / 10);
  }
  return Object.values(levels).map(positions => [...positions]);
});

test('Tree items of one level start at the same position with or without children', { tag: ['@mobile'] }, async ({ page }) => {
  expect(await mountPackage(page, source, { width: '280px' })).toEqual([]);
  for (const dir of ['ltr', 'rtl']) {
    await page.evaluate(dir => { document.documentElement.dir = dir; }, dir);
    for (const name of ['트리', '카테고리']) {
      const levels = await starts(page.getByRole('tree', { name }));
      expect(levels, `${name} ${dir}`).toHaveLength(5);
      for (const positions of levels) expect(positions, `${name} ${dir}`).toHaveLength(1);
      expect(levels[0], `${name} ${dir}`).toEqual([12]);
    }
    await page.getByRole('combobox', { name: '부서' }).click();
    const levels = await starts(page.locator('.idsTreeSelect-tree'));
    expect(levels.length).toBeGreaterThan(1);
    for (const positions of levels) expect(positions, `TreeSelect ${dir}`).toHaveLength(1);
    await page.keyboard.press('Escape');
  }
});

test('Tree keeps the selection line and the indicator in place', async ({ page }) => {
  await mountPackage(page, source, { width: '280px' });
  const tree = page.getByRole('tree', { name: '트리' });
  const box = await tree.boundingBox();
  const selected = tree.getByRole('treeitem', { name: '물류 운영' });
  await expect(selected).toHaveCSS('border-left-width', '2px');
  await expect(selected).not.toHaveCSS('border-left-color', 'rgba(0, 0, 0, 0)');
  expect((await selected.boundingBox()).x).toBe(box.x);
  const indicator = await tree.locator('.idsTree-indicator').first().boundingBox();
  expect(box.x + box.width - indicator.x - indicator.width).toBe(12);
  for (const item of await tree.getByRole('treeitem').all()) {
    if (await item.isVisible()) expect((await item.boundingBox()).height).toBe(36);
  }
});
