const { test, expect } = require('@playwright/test');
const { samples, counts } = require('./fixtures/style-policy-cases.cjs');
const { APP, openLooks, show, report } = require('./fixtures/style-policy-page.cjs');

// #239, #245: an app class with the state attached, such as .my-field:disabled, restyles that state.
const look = {
  'background-color': 'rgb(15, 118, 110)', 'background-image': 'none', color: 'rgb(254, 243, 199)',
  'border-top-color': 'rgb(219, 39, 119)',
};

for (const [kind, target] of [['fixed', '36/36'], ['added', undefined]]) {
  test(`an app class with a state restyles the ${kind} states`, { tag: '@smoke' }, async ({ page }, testInfo) => {
    if (kind === 'fixed') expect(samples.states.fixed).toHaveLength(counts.states);
    const css = [...new Set(samples.states[kind].map(({ selector }) => selector))]
      .map(selector => `.${APP}${selector} { background: #0f766e; color: #fef3c7; border-color: #db2777; }`).join('\n');
    const errors = await openLooks(page, { css: `.${APP} { background: #fdf2f8; color: #3b0764; border-color: #8b5cf6; }\n${css}` });
    const results = {};
    for (const { id, look: name, props, selector } of samples.states[kind]) {
      await test.step(id, async () => {
        const node = await show(page, name, props);
        const { matches, actual } = await node.evaluate((element, [selector, names]) => {
          const style = getComputedStyle(element);
          return { matches: element.matches(selector), actual: names.map(property => [property, style.getPropertyValue(property)]) };
        }, [selector, Object.keys(look)]);
        // Without this a renamed state attribute would read as a specificity failure.
        if (!matches) throw new Error(`${id}: 요소가 ${selector} 상태를 드러내지 않습니다.`);
        results[id] = { '': actual.filter(([property, value]) => value !== look[property]).map(([property, value]) => `${property}: ${value}`).join(', ') || null };
      });
    }
    expect(errors).toEqual([]);
    await report(testInfo, { check: 'state-class', kind, samples: samples.states[kind].map(({ id }) => id), results, target });
  });
}
