const { test, expect } = require('@playwright/test');
const { samples, commonCases } = require('./fixtures/style-policy-cases.cjs');
const { APP, openMarkup, openLooks, show, enter, capture, changedPixels, VISIBLE_PIXELS, report } = require('./fixtures/style-policy-page.cjs');

// #239, #245: keyboard focus stays visible under an app shadow, together with the selected state.
const shadow = 'box-shadow: 0 1px 3px rgb(0 0 0 / 40%);';

test('every visible button of the common screen shows its focus under an app shadow', async ({ page }, testInfo) => {
  await openMarkup(page, { css: `.${APP} { ${shadow} }` });
  const names = await page.evaluate(([markup, app]) => {
    document.getElementById('root').innerHTML = markup;
    const buttons = [...document.querySelectorAll('#root button')].filter(node => !node.disabled && node.checkVisibility({ visibilityProperty: true }) && node.offsetWidth);
    return buttons.map((node, index) => {
      node.classList.add(app);
      node.dataset.focusSample = String(index);
      return `${node.closest('[data-case]').dataset.case}/${index}`;
    });
  }, [commonCases().markup, APP]);
  // #238 counted 32 with the hidden clear button of DataState, which has no box to draw a ring on.
  expect(names).toHaveLength(31);
  const results = {};
  for (const [index, name] of names.entries()) {
    const node = page.locator(`[data-focus-sample="${index}"]`);
    await node.evaluate(element => { document.activeElement?.blur(); element.scrollIntoView({ block: 'center' }); });
    const rest = await capture(page, node, 4);
    const entered = await enter(page, node, 'focus');
    // Tabs give only one tab a tab stop. The others take focus from the arrow keys.
    if (!entered) {
      await page.keyboard.press('Tab');
      await node.evaluate(element => element.focus({ focusVisible: true, preventScroll: true }));
    }
    expect(await node.evaluate(element => element.matches(':focus-visible')), name).toBe(true);
    await node.evaluate(element => element.scrollIntoView({ block: 'center' }));
    const changed = await changedPixels(page, rest, await capture(page, node, 4, rest.box));
    results[name] = { '': changed < VISIBLE_PIXELS ? `포커스 전과 다른 픽셀 ${changed}개` : null };
  }
  await report(testInfo, { check: 'focus', kind: 'common', samples: names, results, target: '31/31' });
});

for (const kind of ['fixed', 'added']) {
  test(`focus and selection of the ${kind} looks stay apart over app colors and a shadow`, async ({ page }, testInfo) => {
    const selectable = samples.states[kind].filter(({ state }) => state === 'selected');
    const errors = await openLooks(page, { css: `.${APP} { background: #fdf2f8; color: #3b0764; border-color: #db2777; ${shadow} }` });
    const results = {};
    for (const { look, props } of selectable) {
      await test.step(look, async () => {
        const images = {};
        let box;
        for (const [name, state, stateProps] of [['rest', 'rest', {}], ['selected', 'rest', props], ['focus', 'focus', {}], ['selected-focus', 'focus', props]]) {
          const node = await show(page, look, stateProps);
          if (!await enter(page, node, state)) throw new Error(`${look}: 포커스할 수 없습니다.`);
          images[name] = await capture(page, node, 4, box);
          box = images[name].box;
        }
        results[look] = {};
        const names = Object.keys(images);
        for (const [index, first] of names.entries()) for (const second of names.slice(index + 1)) {
          const changed = await changedPixels(page, images[first], images[second]);
          results[look][`${first}=${second}`] = changed < VISIBLE_PIXELS ? `두 화면에서 다른 픽셀 ${changed}개` : null;
        }
      });
    }
    expect(errors).toEqual([]);
    await report(testInfo, { check: 'focus', kind, samples: selectable.map(({ look }) => look), results });
  });
}
