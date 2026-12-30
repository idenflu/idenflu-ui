const { test, expect } = require('@playwright/test');
const { addPackageStyles } = require('./package-styles.cjs');
const { React, C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');

// #5: dark roles apply to any area marked data-theme="dark", not only to the document root.
// The same markup is rendered in a dark area and in an unmarked area of a light page.
// Transitions are off so colors read right after a theme change are final.
const head = '<style>*, *::before, *::after { transition: none !important; }</style>';
const sample = renderToStaticMarkup(h(React.Fragment, null,
  h(C.Button, null, '저장'),
  h(C.Button, {variant:'outline'}, '취소'),
  h(C.Button, {color:'danger'}, '삭제'),
  h(C.TextField, {label:'이름'}),
  h(C.Checkbox, {label:'동의'}),
  h(C.CodeBlock, {code:'const total = 1;', language:'ts', highlight:'default'}),
));

/** Theme roles, derived roles and component dark rules as one area resolves them. */
function probe(page, scope) {
  return page.evaluate(scope => {
    const area = document.querySelector(scope);
    const read = (selector, property) => {
      const style = getComputedStyle(selector ? area.querySelector(selector) : area);
      return property.startsWith('--') ? style.getPropertyValue(property).trim() : style[property];
    };
    return {
      canvas: read('', '--ids-canvas'),
      text: read('', 'color'),
      secondary: read('', '--ids-text-secondary'),
      muted: read('', '--ids-text-muted'),
      textAccent: read('', '--ids-text-accent'),
      borderAccent: read('', '--ids-border-accent'),
      borderDanger: read('', '--ids-border-danger'),
      primaryHover: read('', '--ids-primary-hover'),
      controlBorder: read('.idsField-input', '--ids-control-border'),
      controlHover: read('.idsField-input', '--ids-control-bg-hover'),
      buttonFill: read('.idsButton-default.idsButton-primary', 'backgroundColor'),
      outlineTint: read('.idsButton-outline', '--_ids-button-tint-hover'),
      dangerTint: read('.idsButton-danger', '--_ids-button-tint-hover'),
      selectionBorder: read('.idsSelection-root', '--_ids-selection-border'),
      codeKeyword: read('.idsCodeBlock-default', '--_ids-code-keyword'),
    };
  }, scope);
}

test('a dark area inside a light page resolves the same roles and component rules as a dark root', async ({page}) => {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head>${head}</head><body>
    <section id="dark-area" data-theme="dark" style="color:var(--ids-text)">${sample}</section>
    <section id="light-area" style="color:var(--ids-text)">${sample}</section>
  </body></html>`);
  await addPackageStyles(page);

  const area = await probe(page, '#dark-area');
  const light = await probe(page, '#light-area');
  expect(area.canvas).toBe('#141414');
  expect(area).toMatchObject({text:'rgb(232, 232, 232)', secondary:'#ababab', muted:'#9f9f9f'});
  expect(light).toMatchObject({secondary:'#5d5d5d', muted:'#6b6b6b'});
  expect(light.canvas).toBe('#ffffff');
  for (const [name, value] of Object.entries(area)) {
    expect(value, `${name} differs from the light page`).not.toBe(light[name]);
  }
  // The package leaves color-scheme to the app in every scope.
  expect(await page.locator('#dark-area').evaluate(element => getComputedStyle(element).colorScheme)).toBe('normal');

  await page.locator('html').evaluate(root => { root.dataset.theme = 'dark'; });
  expect(await probe(page, '#light-area')).toEqual(area);
  expect(await probe(page, '#dark-area')).toEqual(area);
});

test('app overrides on data-theme="dark" reach dark areas and re-derive their roles', async ({page}) => {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head>${head}</head><body>
    <section id="dark-area" data-theme="dark">${sample}</section>
  </body></html>`);
  await addPackageStyles(page);
  await page.addStyleTag({content:'[data-theme="dark"] { --ids-primary: #c4b5fd; --ids-border-strong: #8a8a8a; }'});

  const area = await probe(page, '#dark-area');
  expect(area.buttonFill).toBe('rgb(31, 111, 235)');
  const fill = await page.addStyleTag({content:'[data-theme="dark"] { --ids-primary-control: var(--ids-primary); --ids-text-on-primary: #141414; }'});
  expect((await probe(page, '#dark-area')).buttonFill).toBe('rgb(196, 181, 253)');
  await fill.evaluate(node => node.remove());
  expect((await probe(page, '#dark-area')).buttonFill).toBe(area.buttonFill);
  expect(area.textAccent).toBe('#c4b5fd');
  expect(area.borderAccent).toBe('#c4b5fd');
  expect(area.primaryHover).toContain('#c4b5fd');
  expect(area.controlBorder).toBe('#8a8a8a');
});

test('dark selection colors follow the nearest theme and only brighten secondary text on selected rows', async ({page}) => {
  const table = renderToStaticMarkup(h(C.Table, {interactive:true},
    h(C.TableBody, null, ...[true, false].map(selected =>
      h(C.TableRow, {key:String(selected), 'data-selected': selected},
        h(C.TableCell, null, h('span', {style:{color:'var(--ids-text-secondary)'}}, '집계 완료')))))));
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" data-theme="dark"><head>${head}</head><body>
    <section id="outer">${table}</section>
    <section data-theme="light"><div id="light">${table}</div>
      <div data-theme="dark" id="inner">${table}</div>
    </section></body></html>`);
  await addPackageStyles(page);
  const row = id => page.locator(`#${id} tr[data-selected="true"]`);
  await expect(row('light')).toHaveCSS('background-color', 'rgb(229, 239, 255)');
  await expect(row('light').locator('span')).toHaveCSS('color', 'rgb(93, 93, 93)');
  for (const id of ['outer', 'inner']) {
    await expect(row(id)).toHaveCSS('background-color', 'rgb(32, 56, 87)');
    await expect(row(id).locator('span')).toHaveCSS('color', 'rgb(183, 183, 183)');
    await expect(page.locator(`#${id} tr[data-selected="false"] span`)).toHaveCSS('color', 'rgb(171, 171, 171)');
    await row(id).hover();
    await expect(row(id)).toHaveCSS('background-color', 'rgb(38, 66, 104)');
  }
});

test('brand steps on the root recolor primary, focus and selection in every theme scope without changing Info', async ({page}) => {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head>${head}</head><body>
    <section id="light-area">${sample}</section>
    <section id="dark-area" data-theme="dark">${sample}</section>
  </body></html>`);
  await addPackageStyles(page);
  const roles = scope => page.locator(scope).evaluate(area => Object.fromEntries(
    ['--ids-primary', '--ids-focus', '--ids-surface-selected', '--ids-info'].map(name => [name, getComputedStyle(area).getPropertyValue(name).trim()])));
  const before = {light: await roles('#light-area'), dark: await roles('#dark-area')};
  await page.addStyleTag({content:':root { --ids-color-brand-300: #b79cf2; --ids-color-brand-500: #6d28d9; --ids-color-brand-100: #f3edff; --ids-color-brand-900: #261050; }'});
  expect(await roles('#light-area')).toEqual({'--ids-primary':'#6d28d9', '--ids-focus':'#6d28d9', '--ids-surface-selected':'#f3edff', '--ids-info':before.light['--ids-info']});
  expect(await roles('#dark-area')).toEqual({'--ids-primary':'#b79cf2', '--ids-focus':'#b79cf2', '--ids-surface-selected':'#261050', '--ids-info':before.dark['--ids-info']});
  expect(await page.locator('#light-area .idsButton-default.idsButton-primary').evaluate(button => getComputedStyle(button).backgroundColor)).toBe('rgb(109, 40, 217)');
});
