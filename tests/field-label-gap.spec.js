const { test, expect } = require('@playwright/test');
const { React, C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');

// Issue #116: a top label sits --ids-space-01 (4px) above its control instead of --ids-space-02 (8px).
// Only the public styles.css is loaded so the contract does not depend on docs site CSS.
const options = [{value:'top', label:'위'}, {value:'end', label:'오른쪽'}];
const longLabel = '점검 결과를 전달받을 담당 부서와 협력 업체 이름';
const fields = {
  text: h(C.TextField, {label:'설비명', defaultValue:'컨베이어 3호기'}),
  select: h(C.Select, {label:'패널 위치', options, defaultValue:'end'}),
  multi: h(C.MultiSelect, {label:'참여 팀', options, defaultValue:['top']}),
  date: h(C.DatePicker, {label:'점검일', defaultValue:'2026-11-12'}),
  required: h(C.TextField, {label:'담당자', required:true}),
  long: h(C.TextField, {label:longLabel, required:true}),
  helper: h(C.TextField, {label:'점검 주기', helperText:'일 단위로 입력합니다.'}),
  error: h(C.TextField, {label:'점검 코드', error:'필수 입력입니다.'}),
  hidden: h(C.TextField, {label:'검색어', hideLabel:true}),
  horizontal: h(C.TextField, {label:'비고', labelPosition:'left'}),
};
const topLabels = ['text', 'select', 'multi', 'date', 'required', 'long', 'helper', 'error'];

function markup() {
  return renderToStaticMarkup(h(React.Fragment, null,
    ...Object.entries(fields).map(([name, field]) => h('div', {key:name, 'data-case':name}, field)),
    // The Drawer docs example: two selects and a button that share a bottom edge.
    h('div', {'data-case':'row', style:{display:'flex', alignItems:'end', gap:12}},
      h(C.Select, {label:'패널 위치', options, defaultValue:'end'}),
      h(C.Select, {label:'패널 크기', options, defaultValue:'top'}),
      h(C.Button, null, '미리보기')),
    // A FilterBar-like column: the gap between fields is the app's and stays 12px.
    h('div', {'data-case':'stack', style:{display:'grid', gap:12}},
      h(C.TextField, {label:'프로젝트명'}),
      h(C.Select, {label:'담당 팀', options}),
      h(C.DatePicker, {label:'시작일'})),
  ));
}

async function mount(page, testInfo, width = 320) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><style>
    body { margin:0; padding:16px; font:18px/1.6 Georgia,serif; background:var(--ids-canvas); }
    #cases { display:grid; gap:24px; width:${width}px; max-width:calc(100vw - 32px); }
    [data-case] { min-width:0; }
    [data-case="long"] { width:150px; }
  </style></head><body><main id="cases">${markup()}</main></body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.evaluate(() => document.fonts.ready);
}

// Geometry of each label and the control right after it, relative to the page.
function measure(page) {
  return page.locator('[data-case]').evaluateAll(cases => Object.fromEntries(cases.map(root => {
    const items = [...root.querySelectorAll('.idsField-label')].map(label => {
      // The bordered control: the Select root, an input group or a bare input. Helper text is outside it.
      const block = label.nextElementSibling;
      const control = block.matches('.idsSelect-root') ? block : block.querySelector('.idsField-group, .idsField-input');
      const box = label.getBoundingClientRect(), next = control.getBoundingClientRect();
      const style = getComputedStyle(label);
      const helper = label.parentElement.querySelector('.idsField-helper:not([hidden])');
      const mark = label.querySelector('.idsField-required');
      return {
        gap:next.top - box.bottom, labelWidth:box.width,
        columnGap:getComputedStyle(label.parentElement).columnGap,
        controlStart:next.left - label.parentElement.getBoundingClientRect().left,
        labelTop:box.top, labelHeight:box.height, labelBottom:box.bottom, controlTop:next.top, controlBottom:next.bottom,
        marginBottom:style.marginBottom, fontSize:style.fontSize, lineHeight:style.lineHeight, position:style.position,
        controlHeight:next.height,
        helperGap:helper ? helper.getBoundingClientRect().top - next.bottom : null,
        markBottom:mark ? mark.getBoundingClientRect().bottom : null,
        rootTop:label.parentElement.getBoundingClientRect().top,
      };
    });
    const button = root.querySelector(':scope > .idsButton-root');
    return [root.dataset.case, {items, button:button ? button.getBoundingClientRect().bottom : null}];
  })));
}

test('a top label sits one spacing step above its control in every field', {tag:['@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const cases = await measure(page);

  for (const name of topLabels) {
    const [field] = cases[name].items;
    expect(field.marginBottom, `${name} label margin`).toBe('4px');
    expect(field.gap, `${name} label to control`).toBeCloseTo(4, 1);
    // The type scale of the label and the control height are not part of this change.
    expect([field.fontSize, field.lineHeight], `${name} label type`).toEqual(['12px', '20px']);
    expect(field.controlHeight, `${name} control height`).toBeCloseTo(36, 1);
  }

  // A wrapped label and its required mark stay above the control.
  const long = cases.long.items[0];
  expect(long.labelHeight).toBeGreaterThan(20);
  expect(long.labelBottom).toBeLessThanOrEqual(long.controlTop);
  expect(long.markBottom).toBeLessThanOrEqual(long.controlTop);
  expect(cases.required.items[0].markBottom).toBeLessThanOrEqual(cases.required.items[0].controlTop);

  // Helper and error text keep their own 4px below the control.
  expect(cases.helper.items[0].helperGap).toBeCloseTo(4, 1);
  expect(cases.error.items[0].helperGap).toBeCloseTo(4, 1);

  // A hidden label takes no room, so the control starts at the top of the field.
  const hidden = cases.hidden.items[0];
  expect(hidden.position).toBe('absolute');
  expect(hidden.labelWidth).toBe(1);
  expect(hidden.controlTop).toBeCloseTo(hidden.rootTop, 1);
});

test('only the label text and required mark activate a field', {tag:['@mobile']}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  for (const name of ['text', 'required', 'select', 'multi', 'date', 'horizontal']) {
    const field = page.locator(`[data-case="${name}"]`);
    const label = field.locator('label.idsField-label');
    const bounds = await label.evaluate(node => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const box = node.getBoundingClientRect();
      return {width:box.width, text:range.getBoundingClientRect().width, height:box.height};
    });
    expect(Math.abs(bounds.width - bounds.text), name).toBeLessThan(1);
    await field.click({position:{x:bounds.width + 8, y:bounds.height / 2}});
    expect(await label.evaluate(node => document.activeElement === node.control), name).toBe(false);
    await (name === 'required' ? label.locator('.idsField-required') : label).click();
    expect(await label.evaluate(node => document.activeElement === node.control), name).toBe(true);
  }
});

test('fields in a row or a column keep their alignment and the gap between fields', {tag:['@theme', '@mobile']}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const {row, stack} = await measure(page);

  // Both selects and the button end on one line, 4px below their labels.
  const bottoms = [...row.items.map(item => item.controlBottom), row.button];
  for (const bottom of bottoms) expect(bottom).toBeCloseTo(bottoms[0], 1);
  expect(row.items.map(item => Math.round(item.gap * 10) / 10)).toEqual([4, 4]);

  // Each label is closer to its own control (4px) than to the field above it (12px).
  expect(stack.items.map(item => Math.round(item.gap * 10) / 10)).toEqual([4, 4, 4]);
  for (let index = 1; index < stack.items.length; index++) {
    expect(stack.items[index].labelTop - stack.items[index - 1].controlBottom).toBeCloseTo(12, 1);
  }
  // Three fields: label 20 + gap 4 + control 36 each, with two 12px gaps.
  expect(stack.items.at(-1).controlBottom - stack.items[0].labelTop).toBeCloseTo(3 * 60 + 2 * 12, 1);
});

test('the gap follows the spacing unit and a side label keeps its own layout', async ({page}, testInfo) => {
  await mount(page, testInfo, 640);
  const horizontal = (await measure(page)).horizontal.items[0];
  // Side label above 600px: no bottom margin, the 16px column gap and a label centered on the control row.
  expect(horizontal.marginBottom).toBe('0px');
  expect(horizontal.columnGap).toBe('16px');
  expect(horizontal.controlStart).toBeCloseTo(136, 1);
  expect(horizontal.labelWidth).toBeLessThan(120);
  expect(horizontal.controlTop).toBeCloseTo(horizontal.rootTop, 1);
  expect(horizontal.labelBottom).toBeLessThanOrEqual(horizontal.controlBottom);

  // --ids-space-01 is one spacing unit; the helper gap uses the same token and moves with it.
  await page.locator('html').evaluate(root => root.style.setProperty('--ids-space-unit', '6px'));
  const scaled = await measure(page);
  for (const name of topLabels) expect(scaled[name].items[0].gap, `${name} scaled gap`).toBeCloseTo(6, 1);
  expect(scaled.helper.items[0].helperGap).toBeCloseTo(6, 1);
  expect(scaled.horizontal.items[0].marginBottom).toBe('0px');
});
