const { test, expect } = require('@playwright/test');
const { addPackageStyles } = require('./package-styles.cjs');
const { React, C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');

// A host page that styles the same elements directly.
const hostStyles = `
  body { font:18px/1.6 Georgia,serif; color:#353535; background:#fff4e5; }
  h1,h2,h3,h4,p,span,small,strong,em { font-family:Georgia,serif; margin:20px 0; color:rgb(1, 2, 3); font-size:40px; line-height:60px; }
`;
async function mount(page, testInfo, ...content) {
  const markup = renderToStaticMarkup(h(React.Fragment, null, ...content));
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${testInfo.project.use.colorScheme}"><head>
    <meta name="viewport" content="width=device-width, initial-scale=1"><style>${hostStyles}</style>
  </head><body><h2 id="host-title">기존 제목</h2><p id="host-text">기존 본문</p><main>${markup}</main></body></html>`);
  await addPackageStyles(page);
  await page.evaluate(async () => { document.body.getBoundingClientRect(); await document.fonts.ready; });
}
const type = locator => locator.evaluate(element => {
  const { fontSize, lineHeight, fontWeight } = getComputedStyle(element);
  return `${fontSize}/${lineHeight} ${fontWeight}`;
});
const resolve = (locator, property, value) => locator.evaluate((element, [property, value]) => {
  const probe = document.createElement('i');
  probe.style.setProperty(property, value);
  element.append(probe);
  const result = getComputedStyle(probe).getPropertyValue(property);
  probe.remove();
  return result;
}, [property, value]);
const box = locator => locator.evaluate(element => {
  const { top, right, bottom, left, width, height } = element.getBoundingClientRect();
  return { top, right, bottom, left, width, height, clipsWidth: element.scrollWidth > element.clientWidth };
});
const long = '분기별 프로젝트 진행 현황과 담당 부서의 검토 의견을 함께 정리한 상세 보고서 문서입니다. 전체 내용은 목록에서 확인합니다.';

test('typography roles follow the base size and ignore host element styles', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  await mount(page, testInfo,
    h(C.Heading, { id: 'sm', size: 'sm' }, '카드 제목'),
    h(C.Heading, { id: 'md' }, '영역 제목'),
    h(C.Heading, { id: 'lg', as: 'h1', size: 'lg' }, '화면 제목'),
    h(C.Text, { id: 'text' }, '본문'),
    h(C.Text, { id: 'paragraph', as: 'p', weight: 'medium' }, '문단'),
    h(C.Text, { id: 'strong', as: 'strong' }, '강조'),
    h(C.Text, { id: 'bold', as: 'strong', weight: 'bold' }, '강조'),
    h(C.Text, { id: 'em', as: 'em' }, '어구'),
    h(C.Caption, { id: 'caption' }, '설명'),
    h(C.Caption, { id: 'small', as: 'small' }, '고지'),
  );
  const expected = {
    sm: ['16px/24px 600', '18px/28px 600'], md: ['18px/28px 600', '20px/32px 600'], lg: ['24px/32px 600', '26px/36px 600'],
    text: ['14px/22px 400', '16px/26px 400'], paragraph: ['14px/22px 500', '16px/26px 500'],
    strong: ['14px/22px 600', '16px/26px 600'], bold: ['14px/22px 700', '16px/26px 700'], em: ['14px/22px 400', '16px/26px 400'],
    caption: ['12px/18px 400', '14px/22px 400'], small: ['12px/18px 400', '14px/22px 400'],
  };
  const main = page.locator('main');
  const font = await resolve(main, 'font-family', 'var(--ids-font-family-body)');
  const text = await resolve(main, 'color', 'var(--ids-text)');
  const secondary = await resolve(main, 'color', 'var(--ids-text-secondary)');
  expect(font).toMatch(/Pretendard/);
  expect(text).not.toBe(secondary);
  for (const [id, [initial]] of Object.entries(expected)) {
    const target = page.locator(`#${id}`);
    expect(await type(target), id).toBe(initial);
    await expect(target).toHaveCSS('margin', '0px');
    await expect(target).toHaveCSS('font-family', font);
    await expect(target).toHaveCSS('box-sizing', 'border-box');
    await expect(target).toHaveCSS('color', ['caption', 'small'].includes(id) ? secondary : text);
  }
  await expect(page.locator('#em')).toHaveCSS('font-style', 'italic');

  await page.locator('html').evaluate(element => {
    element.style.setProperty('--ids-font-size-base', '16px');
    element.style.setProperty('--ids-line-height-base', '26px');
  });
  for (const [id, [, adjusted]] of Object.entries(expected)) expect(await type(page.locator(`#${id}`)), id).toBe(adjusted);

  for (const id of ['host-title', 'host-text']) {
    const host = page.locator(`#${id}`);
    await expect(host).toHaveCSS('font-family', 'Georgia, serif');
    await expect(host).toHaveCSS('margin-top', '20px');
    await expect(host).toHaveCSS('font-size', '40px');
  }
});

test('typography colors follow the nearest theme and app classes still win', { tag: '@theme' }, async ({ page }, testInfo) => {
  const colors = { default: '--ids-text', secondary: '--ids-text-secondary', accent: '--ids-text-accent', danger: '--ids-text-danger' };
  const samples = () => Object.keys(colors).flatMap(color => [C.Heading, C.Text, C.Caption].map((Component, index) =>
    h(Component, { key: `${color}-${index}`, color, 'data-color': color }, color)));
  await mount(page, testInfo,
    h('section', { id: 'page', key: 'page' }, samples()),
    h('section', { id: 'dark', key: 'dark', 'data-theme': 'dark' }, samples()),
    h('section', { key: 'app', style: { textAlign: 'center' } },
      h(C.Text, { id: 'inherits', as: 'p' }, '상속'),
      h(C.Text, { id: 'end', as: 'p', align: 'end', tabularNums: true }, '1,000'),
      h(C.Heading, { id: 'custom', className: 'app-title' }, '앱 제목'),
      h(C.Text, { id: 'styled', style: { color: 'rgb(9, 8, 7)' } }, '앱 본문')),
  );
  for (const area of ['page', 'dark']) {
    for (const [color, token] of Object.entries(colors)) {
      const value = await resolve(page.locator(`#${area}`), 'color', `var(${token})`);
      const actual = await page.locator(`#${area} [data-color="${color}"]`).evaluateAll(items => items.map(item => getComputedStyle(item).color));
      expect(actual, `${area} ${color}`).toEqual([value, value, value]);
    }
  }
  await expect(page.locator('#inherits')).toHaveCSS('text-align', 'center');
  await expect(page.locator('#end')).toHaveCSS('text-align', 'end');
  await expect(page.locator('#end')).toHaveCSS('font-variant-numeric', 'tabular-nums');
  await page.addStyleTag({ content: '.app-title { margin-bottom:12px; color:rgb(4, 5, 6); font-size:30px; }' });
  await expect(page.locator('#custom')).toHaveCSS('margin-bottom', '12px');
  await expect(page.locator('#custom')).toHaveCSS('color', 'rgb(4, 5, 6)');
  await expect(page.locator('#custom')).toHaveCSS('font-size', '30px');
  await expect(page.locator('#styled')).toHaveCSS('color', 'rgb(9, 8, 7)');
});

test('tabularNums keeps the same width for all ten digits in each text role', async ({ page }, testInfo) => {
  const samples = ['Caption', 'Text', 'Heading'].map(role =>
    h('div', { id: role }, ...Array.from({ length: 10 }, (_, digit) =>
      h(C[role], { tabularNums: true, style: { display: 'block' } }, String(digit).repeat(8)))));
  await mount(page, testInfo, ...samples);
  for (const role of ['Caption', 'Text', 'Heading']) {
    const widths = await page.locator(`#${role} > *`).evaluateAll(elements => elements.map(element => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getBoundingClientRect().width;
    }));
    expect(widths, role).toHaveLength(10);
    expect(Math.max(...widths), role).toBeCloseTo(Math.min(...widths), 1);
  }
});

test('truncate and lineClamp shorten inline, block and flex text', { tag: '@mobile' }, async ({ page }, testInfo) => {
  const area = (id, style, ...children) => h('div', { id, key: id, style: { width: 200, ...style } }, ...children);
  await mount(page, testInfo,
    area('inline', {}, h(C.Text, { truncate: true }, long)),
    area('caption', {}, h(C.Caption, { truncate: true }, long)),
    area('block', {}, h(C.Heading, { truncate: true }, long)),
    area('sentence', {}, h(C.Text, { as: 'p' }, '담당 ', h(C.Text, { as: 'strong', truncate: true }, '김민수'), ' 확인')),
    area('flex', { display: 'flex' }, h(C.Text, { truncate: true }, long), h('button', { type: 'button', style: { flex: 'none', width: 60 } }, '열기')),
    area('clamp-inline', {}, h(C.Text, { lineClamp: 2, truncate: true }, long)),
    area('clamp-block', {}, h(C.Heading, { lineClamp: 2 }, long)),
    area('clamp-nowrap', { whiteSpace: 'nowrap' }, h(C.Text, { as: 'p', lineClamp: 2 }, long)),
    area('clamp-word', {}, h(C.Text, { as: 'p', lineClamp: 2 }, 'x'.repeat(200))),
    area('clamp-sentence', {}, h(C.Text, { as: 'p' }, '담당 ', h(C.Text, { lineClamp: 2 }, '김민수'), ' 확인')),
  );
  const target = id => page.locator(`#${id} [class*="idsTypography-truncate"], #${id} [class*="idsTypography-lineClamp"]`);

  for (const [id, height] of [['inline', 22], ['caption', 18], ['block', 28]]) {
    const bounds = await box(target(id));
    expect(bounds.height, id).toBeCloseTo(height, 0);
    expect(bounds.width, id).toBeLessThanOrEqual(200.5);
    expect(bounds.clipsWidth, id).toBe(true);
    await expect(target(id)).toHaveCSS('text-overflow', 'ellipsis');
  }
  // A short inline name takes only its own width and leaves the line height unchanged.
  for (const id of ['sentence', 'clamp-sentence']) {
    const [name, paragraph] = [await box(target(id)), await box(page.locator(`#${id} > p`))];
    expect(name.clipsWidth, id).toBe(false);
    expect(name.left, id).toBeGreaterThan(paragraph.left);
    expect(name.right, id).toBeLessThan(paragraph.right);
    expect(paragraph.height, id).toBeCloseTo(22, 0);
  }
  const flexText = await box(target('flex'));
  expect(flexText.width).toBeCloseTo(140, 0);
  expect(flexText.clipsWidth).toBe(true);

  for (const [id, height] of [['clamp-inline', 44], ['clamp-block', 56], ['clamp-nowrap', 44], ['clamp-word', 44]]) {
    const bounds = await box(target(id));
    expect(bounds.height, id).toBeCloseTo(height, 0);
    expect(bounds.width, id).toBeLessThanOrEqual(200.5);
    expect(bounds.clipsWidth, id).toBe(false);
    expect(await target(id).evaluate(element => element.scrollHeight > element.clientHeight), id).toBe(true);
  }
});

test('title, label and slide slots keep their defaults after sharing the size roles', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  await mount(page, testInfo,
    h(C.Card, { key: 'card', style: { color: 'rgb(7, 8, 9)' } }, h(C.CardLabel, null, '라벨'), h(C.CardTitle, { style: { color: 'inherit' } }, '카드')),
    h(C.Dialog, { key: 'dialog', id: 'dialog' }, h('header', null, h(C.DialogTitle, null, '대화상자'))),
    h(C.Drawer, { key: 'drawer', id: 'drawer' }, h(C.DrawerTitle, null, '서랍')),
    h(C.SlideTitle, { key: 'slide', id: 'slide' }, '슬라이드'),
    h(C.SlideDescription, { key: 'description', id: 'description' }, '설명'),
    ...[['caption', 'medium', 'start'], ['body', 'regular', 'center'], ['title', 'bold', 'end'], ['heading', 'semibold', 'center']]
      .map(([size, weight, align]) => h(C.SlideTitle, { key: size, id: `slide-${size}`, size, weight, align }, size)),
  );
  for (const [selector, expected] of [
    ['.idsCard-title', '16px/24px 600'], ['.idsCard-label', '12px/18px 400'],
    ['#dialog .idsDialog-title', '18px/28px 500'], ['#drawer .idsDrawer-title', '18px/28px 500'],
    ['#slide', '18px/28px 600'], ['#description', '14px/22px 400'],
    ['#slide-caption', '12px/18px 500'], ['#slide-body', '14px/22px 400'], ['#slide-title', '16px/24px 700'], ['#slide-heading', '18px/28px 600'],
  ]) expect(await type(page.locator(selector)), selector).toBe(expected);
  for (const [size, align] of [['caption', 'start'], ['body', 'center'], ['title', 'end']]) {
    await expect(page.locator(`#slide-${size}`)).toHaveCSS('text-align', align);
  }
  await expect(page.locator('.idsCard-title')).toHaveClass('idsCard-title');
  await expect(page.locator('.idsCard-title')).toHaveCSS('margin', '0px');
  await expect(page.locator('.idsCard-title')).toHaveCSS('color', 'rgb(7, 8, 9)');
  await expect(page.locator('.idsCard-label')).toHaveCSS('letter-spacing', '0.6px');
});

test('Dialog, Tabs and DataGrid leave the options of typography components in charge', { tag: '@theme' }, async ({ page }, testInfo) => {
  const dialog = (id, description) => h(C.Dialog, { key: id, id }, h('header', null, h('div', null, h(C.DialogTitle, null, '제목'), description)));
  await mount(page, testInfo,
    dialog('native', h('p', null, '설명')),
    dialog('text', h(C.Text, { as: 'p', color: 'danger' }, '설명')),
    h(C.Tabs, { key: 'tabs', label: '상세', items: [{ value: 'one', label: '기본', content: h(React.Fragment, null,
      h('h4', { id: 'tab-native' }, '제목'), h('p', { id: 'tab-native-text' }, '본문'),
      h(C.Heading, { id: 'tab-heading', as: 'h4' }, '제목'), h(C.Text, { id: 'tab-text', as: 'p' }, '본문')) }] }),
    h(C.DataGrid, { key: 'grid', label: '프로젝트', rows: [], getRowId: row => row.id,
      columns: [{ id: 'name', header: '이름', accessor: row => row.name }],
      emptyMessage: h(C.Text, { id: 'grid-text', as: 'strong', color: 'danger' }, '권한이 없습니다.') }),
  );
  const color = token => resolve(page.locator('main'), 'color', `var(${token})`);
  const [text, secondary, danger] = [await color('--ids-text'), await color('--ids-text-secondary'), await color('--ids-text-danger')];
  // The header still places its description; Text only keeps its own color.
  for (const [id, expected] of [['native', secondary], ['text', danger]]) {
    const description = page.locator(`#${id} .idsDialog-title + p`);
    await expect(description).toHaveCSS('color', expected);
    await expect(description).toHaveCSS('margin', '4px 0px 0px');
  }
  expect(await type(page.locator('#tab-native'))).toBe('14px/22px 600');
  await expect(page.locator('#tab-native')).toHaveCSS('margin-bottom', '6px');
  await expect(page.locator('#tab-native-text')).toHaveCSS('color', secondary);
  expect(await type(page.locator('#tab-heading'))).toBe('18px/28px 600');
  await expect(page.locator('#tab-heading')).toHaveCSS('margin', '0px');
  await expect(page.locator('#tab-text')).toHaveCSS('color', text);
  await expect(page.locator('.idsDataGrid-state #grid-text')).toHaveCSS('color', danger);
  expect(await type(page.locator('.idsDataGrid-state #grid-text'))).toBe('14px/22px 600');
});
