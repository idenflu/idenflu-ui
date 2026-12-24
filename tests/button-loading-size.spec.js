const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #205: loading wraps the content in one element, which must keep the gap between icon and text.
const source = `
  import { CopyIcon, DownloadIcon, KeyboardArrowRightIcon, PlusIcon, SearchIcon, SettingsIcon, SortIcon } from './dist/icons/index.js';
  const Svg = () => <svg width="16" height="16" aria-hidden="true"><rect width="16" height="16" /></svg>;
  export default function () {
    const [loading, setLoading] = React.useState(false);
    window.setLoading = setLoading;
    const row = (name, content) => <div data-case={name} style={{ display: 'flex', gap: 8, width: 320 }}>{content}<ui.Button variant="outline">옆</ui.Button></div>;
    return <div style={{ display: 'grid', gap: 12 }}>
      {['sm', 'md', 'lg'].map(size => <React.Fragment key={size}>
        {row('검색 ' + size, <ui.Button size={size} loading={loading}><SearchIcon />검색</ui.Button>)}
      </React.Fragment>)}
      {row('새 프로젝트', <ui.Button variant="soft" loading={loading}><PlusIcon />새 프로젝트</ui.Button>)}
      {row('뒤 아이콘', <ui.Button loading={loading}><span>다음</span><KeyboardArrowRightIcon /></ui.Button>)}
      {row('일반 svg', <ui.Button loading={loading}><Svg />복사</ui.Button>)}
      {row('문구', <ui.Button loading={loading}>저장하기</ui.Button>)}
      {row('짧은 문구', <ui.Button loading={loading} style={{ padding: 0 }}>1</ui.Button>)}
      {row('아이콘 전용', <ui.Button iconOnly aria-label="추가" loading={loading}><PlusIcon /></ui.Button>)}
      {row('IconButton', <ui.IconButton label="설정" loading={loading}><SettingsIcon /></ui.IconButton>)}
      {row('묶음', <ui.ButtonGroup aria-label="파일"><ui.Button><CopyIcon />복사</ui.Button><ui.Button loading={loading}><DownloadIcon />내보내기</ui.Button><ui.Button>삭제</ui.Button></ui.ButtonGroup>)}
      <div data-case="fullWidth" style={{ width: 240 }}><ui.Button fullWidth loading={loading}><PlusIcon />새 프로젝트</ui.Button></div>
      <div data-case="긴 문구" style={{ width: 120 }}><ui.Button loading={loading}><PlusIcon />좁은 영역에서 여러 줄로 나뉘는 긴 문구</ui.Button></div>
      <div data-case="앱 배치" style={{ width: 240 }}><ui.Button fullWidth loading={loading} style={{ justifyContent: 'space-between', gap: 20 }}><span>정렬</span><SortIcon /></ui.Button></div>
    </div>;
  }
`;
const measure = page => page.locator('[data-case]').evaluateAll(cases => Object.fromEntries(cases.map(item => [item.dataset.case,
  [...item.querySelectorAll('.idsButton-root')].map(button => {
    const { x, y, width, height } = button.getBoundingClientRect();
    return [x, y, width, height].map(value => Math.round(value * 100) / 100);
  })])));

test('buttons keep their size and neighbors stay in place while loading', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  expect(await mountPackage(page, source)).toEqual([]);
  await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, testInfo.project.use.colorScheme ?? 'light');
  const before = await measure(page);
  expect(before['긴 문구'][0][3]).toBeGreaterThan(before['문구'][0][3]);
  await page.evaluate(() => window.setLoading(true));
  await expect(page.locator('.idsButton-spinner')).toHaveCount(Object.keys(before).length);
  expect(await measure(page)).toEqual(before);

  const spinners = await page.locator('.idsButton-spinner').evaluateAll(nodes => nodes.map(node => {
    const spinner = node.getBoundingClientRect(), button = node.closest('button').getBoundingClientRect();
    return {
      name: node.closest('[data-case]').dataset.case,
      x: spinner.x + spinner.width / 2 - button.x - button.width / 2,
      y: spinner.y + spinner.height / 2 - button.y - button.height / 2,
      width: spinner.width,
    };
  }));
  for (const { name, x, y, width } of spinners) {
    // A grouped button draws its divider inside its own box, which moves the center by half a line.
    const tolerance = name === '묶음' ? 0.75 : 0.51;
    expect(width, name).toBeGreaterThan(0);
    expect(Math.abs(x), `${name} x`).toBeLessThanOrEqual(tolerance);
    expect(Math.abs(y), `${name} y`).toBeLessThanOrEqual(tolerance);
  }
  const search = page.locator('[data-case="검색 md"] button').first();
  await expect(search).toHaveAccessibleName('검색');
  await expect(search).toHaveAttribute('aria-busy', 'true');
  await expect(search).toBeDisabled();

  await page.evaluate(() => window.setLoading(false));
  await expect(page.locator('.idsButton-spinner')).toHaveCount(0);
  expect(await measure(page)).toEqual(before);
});
