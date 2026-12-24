const { expect } = require('@playwright/test');
const { mountPackage } = require('./mount-package.cjs');
const { APP, counts } = require('./style-policy-cases.cjs');

// The page itself uses no package variable, so an app or a rename cannot change it.
const pageCSS = `
  body { margin: 0; padding: 24px; background: #ffffff; color: #1c1c1c; font: 14px/22px sans-serif; }
  html[data-theme="dark"] body { background: #1d1d1d; color: #e8e8e8; }
  #root { width: 320px; }
  *, *::before, *::after { transition: none !important; animation: none !important; caret-color: transparent !important; }
`;

/** Opens a page with only styles.css, then the app CSS. */
async function openMarkup(page, { css = '', theme = 'light' } = {}) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${theme}"><head><style>${pageCSS}</style></head><body><div id="root"></div></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  if (css) await page.addStyleTag({ content: css });
}

/** Like openMarkup, with the looks rendered by React, so attributes set in effects are there too. */
async function openLooks(page, { css = '', theme = 'light' } = {}) {
  const errors = await mountPackage(page, `
    import { flushSync } from 'react-dom';
    import createLooks from '../../tests/fixtures/style-policy-looks.cjs';
    const { fixed, added } = createLooks(React, ui);
    const looks = { ...fixed, ...added };
    export default function StylePolicyLooks() {
      const [view, setView] = React.useState(null);
      React.useLayoutEffect(() => {
        window.showLook = (id, className, props) => flushSync(() => setView(last => ({ id, className, props, key: (last?.key ?? 0) + 1 })));
      }, []);
      return view && <React.Fragment key={view.key}>{looks[view.id](view.className, view.props)}</React.Fragment>;
    }
  `, { css: pageCSS });
  if (css) await page.addStyleTag({ content: css });
  await page.locator('html').evaluate((html, value) => { html.dataset.theme = value; }, theme);
  await page.waitForFunction(() => typeof window.showLook === 'function');
  return errors;
}

/** Renders one look from scratch, so no state is left over from the last one. */
async function show(page, look, props = {}) {
  await page.mouse.move(0, 0);
  await page.evaluate(([look, app, props]) => window.showLook(look, app, props), [look, APP, props]);
  const target = page.locator(`.${APP}`);
  if (await target.count() !== 1) throw new Error(`${look}: 앱 클래스가 요소 하나에 붙지 않았습니다.`);
  return target;
}

/** Puts the target in a real browser state. Returns false when a look has no such state. */
async function enter(page, target, state) {
  if (state === 'hover' || state === 'pressed') {
    const box = await target.boundingBox();
    if (!box) throw new Error('화면에 보이지 않아 가리킬 수 없습니다.');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    if (state === 'pressed') await page.mouse.down();
  } else if (state === 'focus') {
    if (!await target.evaluate(node => node.tabIndex >= 0 && !node.disabled)) return false;
    // A key press first, so the browser treats the focus as keyboard focus.
    await page.keyboard.press('Tab');
    await target.evaluate(node => node.focus({ focusVisible: true, preventScroll: true }));
  }
  const pseudo = { hover: ':hover', pressed: ':active', focus: ':focus-visible' }[state];
  if (pseudo && !await target.evaluate((node, pseudo) => node.matches(pseudo), pseudo)) throw new Error(`${pseudo} 상태를 만들지 못했습니다.`);
  return true;
}
const leave = async (page, state) => { if (state === 'pressed') await page.mouse.up(); };

/** Captures the box of the target. The margin reaches a group border but not the message below. */
async function capture(page, target, margin = 2, box = undefined) {
  box ??= await target.boundingBox();
  const x = Math.max(0, Math.floor(box.x) - margin), y = Math.max(0, Math.floor(box.y) - margin);
  const clip = { x, y, width: Math.ceil(box.x + box.width) + margin - x, height: Math.ceil(box.y + box.height) + margin - y };
  return { box, image: (await page.screenshot({ clip, animations: 'disabled', caret: 'hide' })).toString('base64') };
}
/** Counts the pixels a person can tell apart. Computed styles can differ while the screen does not. */
const changedPixels = (page, first, second) => page.evaluate(async images => {
  const [a, b] = await Promise.all(images.map(async data => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
    const context = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height }).getContext('2d');
    context.drawImage(bitmap, 0, 0);
    return context.getImageData(0, 0, bitmap.width, bitmap.height).data;
  }));
  if (a.length !== b.length) throw new Error('비교할 두 캡처의 크기가 다릅니다.');
  let changed = 0;
  for (let i = 0; i < a.length; i += 4) if (Math.max(...[0, 1, 2].map(c => Math.abs(a[i + c] - b[i + c]))) >= 24) changed++;
  return changed;
}, [first.image, second.image]);
const VISIBLE_PIXELS = 12;

const colorProperties = ['color', 'background-color', 'background-image', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'outline-color', 'text-decoration-color', 'box-shadow', 'fill', 'stroke'];
const radiusProperties = ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius'];
const spaceProperties = ['padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'row-gap', 'column-gap', 'font-size', 'line-height'];

/** Renders the markup inside nested theme areas and reads every element of its cases. */
const readCases = (page, markup, properties, themes = []) => page.evaluate(async ([markup, properties, themes]) => {
  document.getElementById('root').innerHTML = themes.reduceRight((inner, theme) => `<div data-theme="${theme}">${inner}</div>`, markup);
  // Firefox computes the search input's minimum line-height from the loaded font.
  void document.body.offsetWidth;
  await document.fonts.ready;
  // #243 replaced mask elements with SVGs. Count the SVG itself in the original
  // 356, and check the new drawing nodes separately. Existing SVGs stay intact.
  const newIcons = {
    'icon-button': [0], checkbox: [0, 1], alert: [0], toast: [0], 'date-picker': [0],
    'date-range-picker': [0], 'datetime-picker': [0], 'datetime-range-picker': [0],
    'time-picker': [0], 'data-state': [0], 'data-grid': [0, 1],
  };
  return [...document.querySelectorAll('[data-case]')].flatMap(scope => {
    const icons = [...scope.querySelectorAll('svg')];
    return [...scope.querySelectorAll('*')].map(node => {
      const read = pseudo => {
        const style = getComputedStyle(node, pseudo);
        if (pseudo && ['none', 'normal'].includes(style.content)) return [];
        return properties.map(name => style.getPropertyValue(name));
      };
      const name = scope.dataset.case;
      const added = node.ownerSVGElement && newIcons[name]?.includes(icons.indexOf(node.ownerSVGElement));
      return { name, added: Boolean(added), values: [...read(null), ...read('::before'), ...read('::after')].join(' | ') };
    });
  });
}, [markup, properties, themes]);

// Separate additions from the fixed sample, even when both share one screen.
function caseReader(page, kind, { markup, cases }, properties) {
  if (kind !== 'added') expect(cases).toHaveLength(counts.cases);
  return async themes => {
    const all = await readCases(page, markup, properties, themes);
    const rows = all.filter(item => kind === 'added' || item.added === (kind === 'svg'));
    if (kind === 'fixed') expect(rows).toHaveLength(counts.elements);
    return rows;
  };
}

/** Elements whose values differ, with a count per case. */
function compareCases(actual, expected) {
  if (!expected.length || actual.length !== expected.length) throw new Error(`비교할 요소 수가 다릅니다: ${actual.length}, ${expected.length}`);
  const cases = {};
  actual.forEach((item, index) => { if (item.name !== expected[index].name || item.values !== expected[index].values) cases[item.name] = (cases[item.name] ?? 0) + 1; });
  return { changed: Object.values(cases).reduce((sum, count) => sum + count, 0), total: expected.length, cases };
}

// Missing or duplicate samples must fail before generating totals.
async function report(testInfo, { check, kind, samples, results, target, exceptions = {} }) {
  expect(samples.length).toBeGreaterThan(0);
  expect(Object.keys(results).sort()).toEqual([...samples].sort());
  const failures = {};
  for (const [sample, states] of Object.entries(results)) {
    expect(Object.keys(states).length, sample).toBeGreaterThan(0);
    for (const [state, detail] of Object.entries(states)) {
      if (detail !== null) failures[state ? `${sample}:${state}` : sample] = detail;
    }
  }
  const passed = samples.filter(sample => !exceptions[sample] && Object.values(results[sample]).every(value => value === null)).length;
  const summary = { check, kind, passed, total: samples.length, target, exceptions, failures };
  testInfo.annotations.push({ type: 'style-policy', description: `${check} ${kind} ${passed}/${samples.length}` });
  await testInfo.attach(`style-policy-${check}-${kind}.json`, { body: JSON.stringify(summary, null, 2), contentType: 'application/json' });
  expect(failures, `${check} · ${kind} 표본 ${passed}/${samples.length}`).toEqual({});
  if (target) expect(`${passed}/${samples.length}`).toBe(target);
}

module.exports = {
  APP, caseReader, openMarkup, openLooks, show, enter, leave, capture, changedPixels, VISIBLE_PIXELS,
  colorProperties, radiusProperties, spaceProperties, readCases, compareCases, report,
};
