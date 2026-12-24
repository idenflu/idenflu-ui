const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const mount = (page, props, { items, ...options } = {}) => mountPackage(page, `export default function () {
  return <ui.DescriptionList aria-label="계약 정보" ${props}>${items ?? `
    <ui.DescriptionListItem label="거래처">한빛물류</ui.DescriptionListItem>
    <ui.DescriptionListItem label="담당자">이서준</ui.DescriptionListItem>
    <ui.DescriptionListItem label="전화번호" />
    <ui.DescriptionListItem label="주소" fullWidth>경기도 이천시 마장면 물류단지로 120</ui.DescriptionListItem>
    <ui.DescriptionListItem label="결제 조건">분기 말 청구</ui.DescriptionListItem>`}
  </ui.DescriptionList>;
}`, options);

/** Rounded boxes of each item, its name and its value, relative to the list. */
const layout = page => page.locator('dl').evaluate(list => {
  const base = list.getBoundingClientRect();
  const box = node => {
    const { left, right, top, bottom, width } = node.getBoundingClientRect();
    return { left: Math.round(left - base.left), right: Math.round(right - base.left), top: Math.round(top - base.top), bottom: Math.round(bottom - base.top), width: Math.round(width) };
  };
  return { width: Math.round(base.width), overflow: list.scrollWidth - list.clientWidth,
    items: [...list.children].map(item => ({ ...box(item), label: box(item.children[0]), value: box(item.children[1]) })) };
});
const setWidth = (page, width) => page.locator('#root').evaluate((node, value) => { node.style.width = `${value}px`; }, width);
/** Items on the first row. */
const firstRow = ({ items }) => items.filter(item => item.top === items[0].top).length;

test('columns follow the width of the list up to the requested number', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await mount(page, 'columns={3}', { width: '900px' });
  // Three columns of 160px and two 24px gaps take 528px, two columns 344px.
  for (const [width, count] of [[1200, 3], [900, 3], [901, 3], [853, 3], [530, 3], [520, 2], [346, 2], [340, 1], [120, 1]]) {
    await setWidth(page, width);
    const shown = await layout(page);
    expect(firstRow(shown), `${width}px`).toBe(count);
    expect(shown.overflow, `${width}px`).toBe(0);
    // The address takes the whole row at every width, and equal columns fill the list.
    expect(shown.items[3]).toMatchObject({ left: 0, right: shown.width });
    expect(Math.abs(shown.items[count - 1].right - shown.width), `${width}px`).toBeLessThanOrEqual(1);
  }
});

test('one column is the default, with each name above its value', async ({ page }) => {
  await mount(page, '', { width: '900px' });
  const { items } = await layout(page);
  expect(new Set(items.map(item => item.left))).toEqual(new Set([0]));
  for (const { label, value } of items) expect(value.top - label.bottom).toBe(4);
});

test('names on the left share one column until the value gets narrow', async ({ page }) => {
  await mount(page, 'labelPosition="left"', { width: '600px', items: `
    <ui.DescriptionListItem label="거래처">한빛물류</ui.DescriptionListItem>
    <ui.DescriptionListItem label="최근 수정한 사람과 수정한 시각">이서준</ui.DescriptionListItem>
    <ui.DescriptionListItem label="경로">{'/shared/' + 'design-system-'.repeat(12)}</ui.DescriptionListItem>` });
  // 120px for the name, 16px between and at least 160px for the value.
  for (const width of [600, 300]) {
    await setWidth(page, width);
    const { items, overflow } = await layout(page);
    expect(overflow).toBe(0);
    expect(new Set(items.map(item => item.value.left)), `${width}px`).toEqual(new Set([136]));
    for (const { label, value } of items) expect(label.right).toBeLessThanOrEqual(value.left - 16);
  }
  await setWidth(page, 290);
  const { items, overflow } = await layout(page);
  expect(overflow).toBe(0);
  for (const { label, value } of items) {
    expect(value).toMatchObject({ left: 0, width: 290 });
    expect(label.width).toBe(290);
    expect(value.top).toBeGreaterThan(label.bottom);
  }
});

test('the left names use the label width of the fields around them', async ({ page }) => {
  await mountPackage(page, `export default function () {
    return <div style={{ '--field-label-width': '180px' }}>
      <ui.TextField labelPosition="left" label="이름" />
      <ui.DescriptionList labelPosition="left" columns={2}>
        <ui.DescriptionListItem label="거래처">한빛물류</ui.DescriptionListItem>
        <ui.DescriptionListItem label="담당자">이서준</ui.DescriptionListItem>
      </ui.DescriptionList>
    </div>;
  }`, { width: '700px' });
  // Two items of 180 + 16 + 160px and a gap take 736px.
  let shown = await layout(page);
  expect(firstRow(shown)).toBe(1);
  const field = await page.locator('input').evaluate(input => Math.round(input.closest('.idsField-body, .idsField-control, .idsField-group')?.getBoundingClientRect().left ?? input.getBoundingClientRect().left));
  const value = await page.locator('dd').first().evaluate(node => Math.round(node.getBoundingClientRect().left));
  expect(Math.abs(value - field)).toBeLessThanOrEqual(1);
  await setWidth(page, 740);
  shown = await layout(page);
  expect(firstRow(shown)).toBe(2);
});

test('a list without its own width keeps names and values side by side', async ({ page }) => {
  for (const text of ['한빛물류', '한빛물류 이천 물류센터 3동 2층 출고장']) {
    await mountPackage(page, `export default function () {
    return <div style={{ display: 'flex' }}>
      <ui.DescriptionList labelPosition="left"><ui.DescriptionListItem label="거래처">{window.text}</ui.DescriptionListItem></ui.DescriptionList>
    </div>;
  }`.replace('window.text', JSON.stringify(text)));
    const { items: [{ label, value }] } = await layout(page);
    expect(value.left).toBe(136);
    expect(value.top).toBeLessThan(label.bottom);
    expect(value.bottom - value.top, text).toBe(22);
  }
});

test('a narrow place that grows with its content is not kept wide', async ({ page }) => {
  // The grid column of this area takes at least the narrowest width of its content.
  await mountPackage(page, `export default function () {
    return <div id="area" style={{ display: 'grid', width: 228 }}>
      <ui.DescriptionList labelPosition="left"><ui.DescriptionListItem label="거래처">한빛물류 이천 물류센터</ui.DescriptionListItem></ui.DescriptionList>
    </div>;
  }`);
  expect((await layout(page)).width).toBe(228);
  expect(await page.locator('#area').evaluate(area => area.scrollWidth)).toBe(228);
});

test('assistive technology reads names, values and the empty value', async ({ page }) => {
  const errors = await mount(page, 'columns={2}', { width: '600px', strict: true });
  await expect(page.locator('dl')).toMatchAriaSnapshot(`
    - term: 전화번호
    - definition: 값 없음
    - term: 주소
    - definition: 경기도 이천시 마장면 물류단지로 120
  `);
  // The hidden text takes no space, so a page or panel around the list does not scroll.
  expect((await layout(page)).overflow).toBe(0);
  expect(errors).toEqual([]);
});

test('the list owns its text and spacing over element rules of the app', async ({ page }) => {
  await mount(page, '', { width: '600px', css: 'dl { margin: 40px; } dd { margin-left: 40px; } dt { font-weight: bold; }' });
  const { items } = await layout(page);
  expect(items[0].value.left).toBe(0);
  const styles = await page.locator('dl').evaluate(list => {
    const [dt, dd] = [list.querySelector('dt'), list.querySelector('dd')].map(node => getComputedStyle(node));
    return [getComputedStyle(list).margin, dt.fontSize, dd.fontSize, dt.color !== dd.color];
  });
  expect(styles).toEqual(['0px', '12px', '14px', true]);
});

test('names and values mirror in a right-to-left area', async ({ page }) => {
  await mount(page, 'labelPosition="left" dir="rtl"', { width: '600px' });
  const { items: [{ label, value }], width } = await layout(page);
  expect(label.right).toBe(width);
  expect(value.right).toBe(width - 136);
});
