const { test, expect } = require('@playwright/test');
const { React, C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');

// Issue #114: rangeLayout="auto" | "inline" | "stacked" on DateRangePicker and DateTimeRangePicker.
// Only the public styles.css is loaded so the contract does not depend on docs site CSS.
// The date and time inputs show a space where the value has T.
const kinds = [
  {kind:'date', component:'DateRangePicker', value:['2026-11-02', '2026-11-06'], shown:['2026-11-02', '2026-11-06']},
  {kind:'datetime', component:'DateTimeRangePicker', value:['2026-11-02T09:30', '2026-11-06T18:30'], shown:['2026-11-02 09:30', '2026-11-06 18:30']},
];
const variants = ['default', 'fill'];
const states = {edit:{}, readOnly:{readOnly:true}, disabled:{disabled:true}};
// "none" omits the prop and must match "auto".
const layouts = ['none', 'auto', 'inline', 'stacked'];
const widths = [272, 640];
const enlargedTokens = {'--ids-font-size-body':'18px', '--ids-space-unit':'6px', '--ids-control-base-height':'48px', '--ids-line-height-body':'32px'};

const caseKey = (kind, variant, state, layout) => [kind, variant, state, layout].join('/');
function markup() {
  return renderToStaticMarkup(h(React.Fragment, null, ...kinds.flatMap(({kind, component, value}) =>
    variants.flatMap(variant => Object.entries(states).flatMap(([state, props]) => layouts.map(layout => {
      const key = caseKey(kind, variant, state, layout);
      return h('div', {key, 'data-case':key}, h(C[component], {
        ...props, variant, label:key, startLabel:`${key} 시작`, endLabel:`${key} 종료`, defaultValue:value,
        ...(layout === 'none' ? {} : {rangeLayout:layout}),
      }));
    }))))));
}

async function mount(page, testInfo) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><style>
    body { margin:0; padding:16px; font:18px/1.6 Georgia,serif; background:var(--ids-canvas); }
    #cases { display:grid; gap:16px; width:640px; }
    [data-case] { min-width:0; }
  </style></head><body><main id="cases">${markup()}</main></body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  // Resizing restyles the divider and button edge; measure the settled layout, not a transition frame.
  await page.addStyleTag({content:'*, *::before, *::after { transition: none !important; }'});
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.evaluate(() => document.fonts.ready);
}

async function resize(page, width, enlarged) {
  await page.locator('#cases').evaluate((root, {width, enlarged, tokens}) => {
    root.style.width = `${width}px`;
    for (const [name, value] of Object.entries(tokens)) root.style.setProperty(name, enlarged ? value : '');
  }, {width, enlarged, tokens:enlargedTokens});
  await page.evaluate(() => document.fonts.ready);
}

// Boxes are relative to the field group so equal layouts compare equal anywhere on the page.
function measure(page) {
  return page.locator('[data-case]').evaluateAll(cases => Object.fromEntries(cases.map(root => {
    const group = root.querySelector('.idsField-pickerRangeGroup');
    const origin = group.getBoundingClientRect();
    const round = value => Math.round(value * 100) / 100;
    const box = node => {
      const rect = node.getBoundingClientRect();
      return {x:round(rect.left - origin.left), y:round(rect.top - origin.top), width:round(rect.width), height:round(rect.height)};
    };
    const [start, end] = group.querySelectorAll('input:not([type=hidden])');
    const button = group.querySelector('button');
    const edge = getComputedStyle(button);
    return [root.dataset.case, {
      field:round(root.getBoundingClientRect().width),
      group:{width:round(origin.width), height:round(origin.height), overflow:group.scrollWidth > group.clientWidth},
      start:box(start), end:box(end), button:box(button),
      separator:getComputedStyle(group.querySelector('.idsField-pickerRangeSeparator')).display,
      divider:getComputedStyle(end).boxShadow,
      edge:[edge.borderInlineStartWidth, edge.borderInlineStartStyle, edge.borderInlineStartColor],
      buttonVisibility:edge.visibility,
      clipped:[start, end].map(input => input.scrollWidth > input.clientWidth),
      values:[start.value, end.value],
      background:getComputedStyle(group).backgroundColor,
    }];
  })));
}

function subtleBorder(page) {
  return page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--ids-border-subtle)';
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
}

test('range layouts keep their row count at 272px and 640px in every variant, state and scale', {tag:['@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const subtle = await subtleBorder(page);

  for (const enlarged of [false, true]) for (const width of widths) {
    await resize(page, width, enlarged);
    const cases = await measure(page);
    expect(Object.keys(cases)).toHaveLength(kinds.length * variants.length * Object.keys(states).length * layouts.length);

    for (const {kind, shown} of kinds) for (const variant of variants) for (const state of Object.keys(states)) {
      const at = layout => cases[caseKey(kind, variant, state, layout)];
      const where = JSON.stringify({kind, variant, state, width, enlarged});
      const auto = at('auto'), inline = at('inline'), stacked = at('stacked');
      const twoRows = item => item.end.y > item.start.y;

      for (const item of [auto, inline, stacked]) {
        expect(item.field, `${where} field width`).toBe(width);
        expect(item.values, `${where} values`).toEqual(shown);
        expect(item.group.overflow, `${where} group overflow`).toBe(false);
        // Read-only keeps the button column and hides the button; other states show it.
        expect(item.buttonVisibility, `${where} button`).toBe(state === 'readOnly' ? 'hidden' : 'visible');
        expect(item.button.width, `${where} button width`).toBeGreaterThan(0);
        expect(item.button.x + item.button.width, `${where} button inside the group`).toBeLessThanOrEqual(item.group.width);
      }

      // Without the prop the field is exactly the automatic layout: 18em for dates, 27em for date and time.
      expect(at('none'), `${where} default`).toEqual(auto);
      expect(twoRows(auto), `${where} auto`).toBe(width === 272 && (enlarged || kind === 'datetime'));
      expect(auto.clipped, `${where} auto shows whole values`).toEqual([false, false]);

      // inline: always one row. Where auto would stack, the inputs clip and keep the whole value to scroll.
      expect(twoRows(inline), `${where} inline`).toBe(false);
      expect(inline.start.y, `${where} inline row`).toBe(inline.end.y);
      expect([inline.separator, inline.divider, inline.edge[0]], `${where} inline separator`).toEqual(['block', 'none', '0px']);
      expect(inline.start.width, `${where} inline start width`).toBeGreaterThan(0);
      expect(inline.end.width, `${where} inline end width`).toBeGreaterThan(0);
      if (twoRows(auto)) {
        expect(inline.group.height, `${where} inline height`).toBeLessThan(auto.group.height);
        if (kind === 'datetime') expect(inline.clipped, `${where} inline clips`).toEqual([true, true]);
      } else {
        expect(inline, `${where} inline equals auto`).toEqual(auto);
      }

      // stacked: always two rows with the automatic two-row geometry, divider and button column.
      expect(twoRows(stacked), `${where} stacked`).toBe(true);
      if (twoRows(auto)) expect(stacked, `${where} stacked equals auto`).toEqual(auto);
      expect(stacked.clipped, `${where} stacked shows whole values`).toEqual([false, false]);
      expect([stacked.start.x, stacked.start.width], `${where} stacked column`).toEqual([stacked.end.x, stacked.end.width]);
      expect(stacked.separator, `${where} stacked separator`).toBe('none');
      expect(stacked.divider, `${where} stacked divider`).toContain(subtle);
      expect(stacked.divider, `${where} stacked divider`).toContain('inset');
      expect(stacked.edge, `${where} stacked button edge`).toEqual(['1px', 'solid', subtle]);
      // The button column spans both rows, to the end of the group.
      expect(stacked.button.y, `${where} stacked button top`).toBeCloseTo(stacked.start.y, 0);
      expect(stacked.button.height, `${where} stacked button height`).toBeCloseTo(stacked.start.height + stacked.end.height, 0);
      expect(stacked.button.x, `${where} stacked button column`).toBeGreaterThanOrEqual(stacked.start.x + stacked.start.width - 0.5);
      expect(stacked.group.height, `${where} stacked height`).toBeGreaterThan(inline.group.height);
      // The same surface in each layout: only the arrangement differs.
      expect([inline.background, stacked.background], `${where} background`).toEqual([auto.background, auto.background]);
    }
  }
});

test('an inline range scrolls a clipped value inside its input and keeps names, order and the button', async ({page}, testInfo) => {
  await mount(page, testInfo);
  await resize(page, 272, false);
  const name = caseKey('datetime', 'default', 'edit', 'inline');
  const field = page.locator(`[data-case="${name}"]`);
  const start = page.getByRole('textbox', {name:`${name} 시작`, exact:true});
  const end = page.getByRole('textbox', {name:`${name} 종료`, exact:true});
  await expect(field.getByRole('group', {name, exact:true})).toBeVisible();
  await expect(start).toHaveValue('2026-11-02 09:30');

  // The clipped value is still complete; the caret reaches its end by scrolling the input.
  await start.focus();
  // macOS moves the caret to the end of a line with Command+Right rather than End.
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+ArrowRight' : 'End');
  await expect.poll(() => start.evaluate(input => input.scrollLeft)).toBeGreaterThan(0);
  expect(await start.evaluate(input => [input.selectionStart, input.value.length])).toEqual([16, 16]);

  // Start input, end input, then the popup button, as in the other layouts.
  await page.keyboard.press('Tab');
  await expect(end).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(field.getByRole('button')).toBeFocused();

  for (const layout of ['auto', 'stacked']) {
    const other = caseKey('datetime', 'default', 'edit', layout);
    await page.getByRole('textbox', {name:`${other} 시작`, exact:true}).focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('textbox', {name:`${other} 종료`, exact:true})).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator(`[data-case="${other}"]`).getByRole('button')).toBeFocused();
  }
});
