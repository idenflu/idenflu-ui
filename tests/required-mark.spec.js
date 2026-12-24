const { test, expect } = require('@playwright/test');
const { C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');
const { AsteriskSquareIcon } = require('../packages/react/dist/icons/index.cjs');
const { auditAxe } = require('./axe.cjs');

// #148: requiredMark changes only what is drawn beside the label. Accessible names and
// descriptions come from the browser here, and only the public styles.css is loaded.
const icon = h(AsteriskSquareIcon, {size:12});
const markup = renderToStaticMarkup(h(C.LocaleProvider, {requiredMark:'*'},
  h('form', {id:'form'},
    h('div', {'data-case':'shared'}, h(C.TextField, {label:'이름', required:true})),
    h('div', {'data-case':'text'}, h(C.TextField, {label:'이메일', required:true, requiredMark:'(필수)'})),
    h('div', {'data-case':'icon'}, h(C.TextField, {label:'연락처', required:true, requiredMark:icon})),
    h('div', {'data-case':'hidden'}, h(C.TextField, {label:'주소', required:true, requiredMark:false})),
    h('div', {'data-case':'optional'}, h(C.TextField, {label:'회사'})),
    h(C.CheckboxGroup, {label:'알림 채널', required:true, helperText:'중복 선택할 수 있습니다.', error:'하나 이상 선택하세요.'},
      h(C.Checkbox, {label:'문자 메시지', value:'sms'})),
    h(C.CheckboxGroup, {label:'보고 채널', required:true, requiredMark:false},
      h(C.Checkbox, {label:'전화', value:'call'})))));

test('requiredMark changes the visible mark and keeps names, descriptions and validation', {tag:['@theme', '@mobile']}, async ({ page }, testInfo) => {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><title>필수 표시</title><style>
    body { margin:0; padding:16px; background:var(--ids-canvas); color:var(--ids-text); }
    form { display:grid; gap:24px; max-width:288px; }
  </style></head><body><main><h1>필수 표시</h1>${markup}</main></body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.evaluate(() => document.fonts.ready);

  const mark = name => page.locator(`[data-case="${name}"] .idsField-required`);
  await expect(mark('shared')).toHaveText('*');
  await expect(mark('text')).toHaveText('(필수)');
  await expect(mark('icon').locator('svg.idsIcon-root')).toBeVisible();
  await expect(mark('hidden')).toHaveCount(0);
  await expect(mark('optional')).toHaveCount(0);

  for (const name of ['이름', '이메일', '연락처', '주소']) {
    const input = page.getByRole('textbox', {name, exact:true});
    await expect(input).toHaveJSProperty('required', true);
    expect(await input.evaluate(element => element.validity.valueMissing)).toBe(true);
  }
  // The group's role takes no aria-required, so its description says it in words, once.
  await expect(page.getByRole('group', {name:'알림 채널', exact:true})).toHaveAccessibleDescription('필수 중복 선택할 수 있습니다. 하나 이상 선택하세요.');
  await expect(page.getByRole('group', {name:'보고 채널', exact:true})).toHaveAccessibleDescription('필수');

  // Neither an icon nor a removed mark moves the control below the label.
  const heights = await page.locator('[data-case] .idsField-label').evaluateAll(labels => labels.map(label => label.getBoundingClientRect().height));
  for (const height of heights) expect(height).toBeCloseTo(heights[0], 0);
  // Hiding the mark removes its margin too: the label ends where an optional label ends.
  expect(await page.locator('[data-case="hidden"] .idsField-label').evaluate(label => label.childElementCount)).toBe(0);

  const result = await auditAxe(page);
  expect(result.unexpected).toEqual([]);
  expect(result.incomplete).toEqual([]);
});
