const { test, expect } = require('@playwright/test');
const { samples, counts } = require('./fixtures/style-policy-cases.cjs');
const { APP, openLooks, show, capture, changedPixels, VISIBLE_PIXELS, report } = require('./fixtures/style-policy-page.cjs');

// #239, #245: an app that sets the colors and removes the shadow still shows every state.
// The rest state and the state are drawn at the same place and compared as captures.
const css = `.${APP} { background: #fdf2f8; color: #3b0764; border-color: #db2777; box-shadow: none; }`;

for (const [kind, target] of [['fixed', '36/36'], ['added', undefined]]) {
  test(`the ${kind} states stay visible over app colors without a shadow`, async ({ page }, testInfo) => {
    if (kind === 'fixed') expect(samples.states.fixed).toHaveLength(counts.states);
    const errors = await openLooks(page, { css });
    const results = {}, rest = {};
    for (const { id, look: name, props, selector } of samples.states[kind]) {
      await test.step(id, async () => {
        rest[name] ??= await capture(page, await show(page, name));
        // Same clip as the rest state, so the message under a field with an error is left out.
        const node = await show(page, name, props);
        expect(await node.evaluate((element, selector) => element.matches(selector), selector), id).toBe(true);
        const state = await capture(page, node, 2, rest[name].box);
        const changed = await changedPixels(page, rest[name], state);
        results[id] = { '': changed < VISIBLE_PIXELS ? `기본 상태와 다른 픽셀 ${changed}개` : null };
      });
    }
    expect(errors).toEqual([]);
    await report(testInfo, { check: 'state-visible', kind, samples: samples.states[kind].map(({ id }) => id), results, target });
  });
}
