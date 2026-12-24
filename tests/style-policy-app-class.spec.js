const { test, expect } = require('@playwright/test');
const { samples, counts } = require('./fixtures/style-policy-cases.cjs');
const { isFocusBackground } = require('./fixtures/style-policy-known.cjs');
const { APP, openLooks, show, enter, leave, report } = require('./fixtures/style-policy-page.cjs');

// #239, #245: one app class after styles.css keeps its values at rest, hover, press and focus.
const look = {
  'background-color': 'rgb(109, 40, 217)', 'background-image': 'none', color: 'rgb(255, 247, 214)',
  'padding-top': '3px', 'padding-left': '17px', 'border-top-left-radius': '11px',
  'font-size': '17px', 'font-weight': '700', 'min-height': '52px',
};
const css = `.${APP} { background: #6d28d9; color: #fff7d6; padding: 3px 17px; border-radius: 11px; font-size: 17px; font-weight: 700; min-height: 52px; }`;

for (const [kind, target] of [['fixed', '38/39'], ['added', undefined]]) {
  test(`one app class restyles rest, hover, pressed and focus of the ${kind} looks`, { tag: '@smoke' }, async ({ page }, testInfo) => {
    if (kind === 'fixed') expect(samples.looks.fixed).toHaveLength(counts.looks);
    const errors = await openLooks(page, { css });
    const results = {}, exceptions = {};
    for (const { id, focusable } of samples.looks[kind]) {
      results[id] = {};
      for (const state of ['rest', 'hover', 'pressed', 'focus']) {
        await test.step(`${id} ${state}`, async () => {
          const node = await show(page, id);
          const entered = await enter(page, node, state);
          if (state === 'focus') expect(entered, id).toBe(focusable);
          if (!entered) return;
          const { focused, actual } = await node.evaluate((element, names) => {
            const style = getComputedStyle(element);
            return { focused: element.matches(':focus-visible'), actual: names.map(property => [property, style.getPropertyValue(property)]) };
          }, Object.keys(look));
          await leave(page, state);
          const differences = [];
          for (const [property, value] of actual) {
            if (value === look[property]) continue;
            if (isFocusBackground(id, state, property, focused)) {
              expect(value).toBe('rgb(255, 255, 255)');
              (exceptions[id] ??= []).push(state);
            } else differences.push(`${property}: ${value}`);
          }
          results[id][state] = differences.join(', ') || null;
        });
      }
    }
    expect(errors).toEqual([]);
    await report(testInfo, { check: 'app-class', kind, samples: samples.looks[kind].map(({ id }) => id), results, target, exceptions });
  });
}
