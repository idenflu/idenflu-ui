const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #182: one component covers no data, no results and no permission in any width and theme.
const source = `
  import { FolderIcon, LockIcon, SearchIcon } from './dist/icons/index.js';
  const long = '2026년 하반기 물류 센터 자동화 설비 정기 점검과 부품 교체 일정에 맞는 프로젝트가 없습니다';
  export default function () {
    const [pressed, setPressed] = React.useState('');
    const action = name => <ui.Button key={name} variant="outline" onClick={() => setPressed(name)}>{name}</ui.Button>;
    return <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      {['sm', 'md', 'lg'].map(size => <div key={size} style={{ border: '1px solid' }}>
        <ui.EmptyState data-case={size} size={size} icon={<FolderIcon />} title="등록된 프로젝트가 없습니다"
          description="첫 프로젝트를 등록하면 이곳에 표시됩니다." actions={action('프로젝트 등록 ' + size)} />
      </div>)}
      <ui.Card><ui.EmptyState data-case="long" icon={<SearchIcon />} title={long} description={'https://example.com/' + 'inspection'.repeat(8) + ' ' + long}
        actions={[action('검색어와 필터를 모두 초기화하고 다시 찾기'), action('새 프로젝트 등록')]} /></ui.Card>
      <ui.EmptyState data-case="permission" icon={<LockIcon />} title="프로젝트를 볼 권한이 없습니다" description="관리자에게 권한을 요청하세요." style={{ minHeight: 400 }} />
      <ui.TableContainer label="점검"><ui.Table style={{ minWidth: 0 }}><ui.TableBody><ui.TableRow><ui.TableCell>
        <ui.EmptyState data-case="table" size="sm" titleAs="p" title="점검 이력이 없습니다" /></ui.TableCell></ui.TableRow></ui.TableBody></ui.Table></ui.TableContainer>
      <output>{pressed}</output>
    </div>;
  }
`;
const luminance = value => value.match(/[\d.]+/g).slice(0, 3).map(channel => channel / 255)
  .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
  .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

test('text and actions stay inside narrow panels and keep their contrast', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  expect(await mountPackage(page, source, { width: 'auto' })).toEqual([]);
  await page.evaluate(theme => {
    document.documentElement.dataset.theme = theme;
    document.body.style.cssText = 'margin: 0; background: var(--ids-canvas)';
  }, testInfo.project.use.colorScheme ?? 'light');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  for (const root of await page.locator('.idsEmptyState-root').all()) {
    const { overflow, colors, backgrounds, center } = await root.evaluate(element => {
      const probe = document.body.appendChild(document.createElement('i'));
      const token = name => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color; };
      const box = element.getBoundingClientRect();
      const result = {
        overflow: [element, ...element.children].some(node => node.scrollWidth > node.clientWidth),
        colors: [...element.querySelectorAll('.idsEmptyState-icon, .idsEmptyState-title, .idsEmptyState-description')].map(node => getComputedStyle(node).color),
        backgrounds: ['--ids-canvas', '--ids-surface', '--ids-surface-raised'].map(token),
        center: [...element.children].map(node => { const r = node.getBoundingClientRect(); return (r.left + r.right) / 2 - (box.left + box.right) / 2; }),
      };
      probe.remove();
      return result;
    });
    expect(overflow).toBe(false);
    for (const offset of center) expect(Math.abs(offset)).toBeLessThanOrEqual(0.5);
    for (const color of colors) for (const background of backgrounds) expect(contrast(color, background)).toBeGreaterThanOrEqual(4.5);
  }
  for (const name of ['프로젝트 등록 sm', '검색어와 필터를 모두 초기화하고 다시 찾기', '새 프로젝트 등록']) {
    await page.getByRole('button', { name }).click();
    await expect(page.locator('output')).toHaveText(name);
  }
});

test('size steps change the spacing, icon and title', async ({ page }) => {
  await mountPackage(page, source);
  const measure = name => page.locator(`[data-case=${name}]`).evaluate(element => {
    const title = getComputedStyle(element.querySelector('.idsEmptyState-title'));
    return [element.querySelector('svg.idsIcon-root')?.getBoundingClientRect().width, title.fontSize, title.lineHeight, title.marginTop, getComputedStyle(element).paddingTop];
  });
  expect(await measure('sm')).toEqual([24, '14px', '22px', '0px', '24px']);
  expect(await measure('md')).toEqual([32, '16px', '24px', '0px', '32px']);
  expect(await measure('lg')).toEqual([40, '18px', '28px', '0px', '64px']);
  // An app height centers the content.
  const { top, bottom } = await page.locator('[data-case=permission]').evaluate(element => {
    const box = element.getBoundingClientRect();
    return { top: element.firstElementChild.getBoundingClientRect().top - box.top, bottom: box.bottom - element.lastElementChild.getBoundingClientRect().bottom };
  });
  expect(top).toBeCloseTo(bottom, 0);
});
