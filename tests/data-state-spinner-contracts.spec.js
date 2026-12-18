const { test, expect } = require('@playwright/test');
const { React, C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

// Mounts on a host page whose serif body text would leak into components that rely on legacy classes.
async function mount(page, testInfo, content) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><style>
    body { font:18px/1.6 Georgia,serif; background:#fff4e5; color:#353535; }
    #cases { display:grid; gap:24px; width:min(760px, calc(100vw - 32px)); }
  </style></head><body><main id="cases">${content}</main></body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.evaluate(async () => { document.body.getBoundingClientRect(); await document.fonts.ready; });
}

const computed = (locator, names) => locator.evaluate((element, properties) => {
  const style = getComputedStyle(element);
  return Object.fromEntries(properties.map(name => [name, style.getPropertyValue(name)]));
}, names);

test('DataState search and action match standalone TextField and Button in every state with only the public stylesheet', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  await mount(page, testInfo, '<div id="data-state-fixture"></div>');
  const bundle = buildSync({
    stdin: {
      contents: `
        import {createElement as h, Fragment} from 'react';
        import {createRoot} from 'react-dom/client';
        import {Button, DataState, TextField} from './dist/index.js';
        const projects = ['디자인 시스템', '브랜드 가이드'];
        let outcome = 'success';
        window.setOutcome = value => { outcome = value; };
        const load = signal => new Promise((resolve, reject) => {
          const timer = setTimeout(() => outcome === 'error' ? reject(new Error('조회 실패')) : resolve(outcome === 'empty' ? [] : projects), 300);
          signal.addEventListener('abort', () => { clearTimeout(timer); reject(new Error('취소')); }, {once:true});
        });
        createRoot(document.getElementById('data-state-fixture')).render(h(Fragment, null,
          h(DataState, {load, matches:(item, query) => item.includes(query), initialItems:projects, getKey:item => item, renderItem:item => item, searchLabel:'프로젝트 검색'}),
          h('div', {id:'standalone'},
            h(TextField, {label:'기준 검색', type:'search', value:'', onChange() {}}),
            h(Button, {variant:'outline'}, '기준 외곽선'),
            h(Button, {variant:'ghost'}, '기준 고스트'),
          ),
        ));
      `,
      resolveDir: resolve(__dirname, '../packages/react'),
    },
    bundle: true,
    write: false,
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});

  const root = page.locator('.idsDataState-root');
  const search = page.getByRole('searchbox', {name:'프로젝트 검색', exact:true});
  const action = root.locator('.idsDataState-action');
  const status = root.locator('.idsDataState-status');
  const referenceSearch = page.getByRole('searchbox', {name:'기준 검색', exact:true});
  const reference = {
    outline: page.getByRole('button', {name:'기준 외곽선', exact:true}),
    ghost: page.getByRole('button', {name:'기준 고스트', exact:true}),
  };
  const text = ['font-family', 'font-size', 'font-weight', 'line-height', 'color'];
  const box = ['height', 'border-top-width', 'border-top-color', 'border-top-left-radius', 'background-color'];
  const button = [...text, 'height', 'padding-left', 'padding-right', 'border-top-width', 'border-top-color', 'background-color'];
  const expectPublicStyles = async (variant, label) => {
    // Compare resting styles. The previous step can leave the pointer over the action and focus in the
    // search field, whose border fades out while focused, so clear both and wait for the transitions to end.
    await page.mouse.move(0, 0);
    await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
    await expect(page.locator(':focus')).toHaveCount(0);
    for (const [part, actual, expected, names] of [
      ['search text', search, referenceSearch, text],
      ['search control', search.locator('..'), referenceSearch.locator('..'), box],
      ['action button', action, reference[variant], button],
    ]) {
      // Both sides are read on every attempt; the result lists only the properties that still differ.
      await expect.poll(async () => {
        const [left, right] = [await computed(actual, names), await computed(expected, names)];
        return Object.fromEntries(names.filter(name => left[name] !== right[name]).map(name => [name, `${left[name]} ≠ ${right[name]}`]));
      }, {message:`${label} ${part}`}).toEqual({});
    }
  };

  await expect(root).toHaveAttribute('data-state', 'success');
  await expect(root.locator('.idsTextField-input, .button, [class*="button--"], .button-inline')).toHaveCount(0);
  await expect(page.locator(`label[for="${await search.getAttribute('id')}"]`)).toHaveText('프로젝트 검색');
  expect((await computed(search, ['font-family']))['font-family']).not.toMatch(/Georgia/);
  await expect(status).toHaveCSS('margin-top', '0px');
  await expectPublicStyles('outline', 'success');

  const restingHeight = (await action.boundingBox()).height;
  await page.evaluate(() => window.setOutcome('error'));
  await action.click();
  await expect(action).toHaveAttribute('aria-busy', 'true');
  expect((await action.boundingBox()).height).toBe(restingHeight);
  await expect(root).toHaveAttribute('data-state', 'error');
  await expect(action).toHaveText('다시 시도');
  await expect(action).toBeFocused();
  await expectPublicStyles('outline', 'error');

  await page.evaluate(() => window.setOutcome('success'));
  await action.click();
  await expect(root).toHaveAttribute('data-state', 'success');
  await search.fill('없는 프로젝트');
  await expect(root).toHaveAttribute('data-state', 'no-results');
  await expect(action).toHaveText('검색 초기화');
  await expectPublicStyles('ghost', 'no-results');
  await action.click();
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();

  await page.evaluate(() => window.setOutcome('empty'));
  await action.click();
  await expect(root).toHaveAttribute('data-state', 'empty');
  await expect(action).toHaveText('목록 불러오기');
  await expectPublicStyles('outline', 'empty');
});

test('Spinner nova colors use the matching NovaSpinner variant with only the public stylesheet', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const pairs = [['primary', 'brand'], ['neutral', 'neutral'], ['inverse', 'inverse']];
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    ...pairs.map(([color, variant]) => h('div', {
      key:color,
      'data-pair':color,
      style:{display:'flex', gap:8, padding:12, background:color === 'inverse' ? 'var(--surface-inverse)' : undefined},
    },
      h(C.Spinner, {variant:'nova', color, size:'lg', label:`Spinner ${color}`}),
      h(C.NovaSpinner, {variant, size:32, label:`NovaSpinner ${variant}`}),
    )),
    h(C.Spinner, {variant:'nova', label:'기본 색'}),
    h('span', {id:'neutral-color', style:{color:'var(--text-secondary)'}}),
    h('span', {id:'inverse-color', style:{color:'var(--text-on-color)'}}),
  ));
  await mount(page, testInfo, markup);
  const paint = locator => locator.evaluate(root => ({
    className: root.className,
    color: getComputedStyle(root).color,
    width: root.getBoundingClientRect().width,
    fills: [...root.querySelectorAll('.idsNovaSpinner-facet')].map(facet => getComputedStyle(facet).fill),
  }));
  const colorOf = selector => page.locator(selector).evaluate(element => getComputedStyle(element).color);
  const expected = {primary:'rgb(38, 110, 225)', neutral:await colorOf('#neutral-color'), inverse:await colorOf('#inverse-color')};

  for (const [color, variant] of pairs) {
    const spinner = page.getByRole('status', {name:`Spinner ${color}`, exact:true});
    const nova = page.getByRole('status', {name:`NovaSpinner ${variant}`, exact:true});
    const actual = await paint(spinner);
    expect(actual, color).toEqual(await paint(nova));
    expect(actual.className, color).toMatch(new RegExp(`(^|\\s)idsNovaSpinner-${variant}(\\s|$)`));
    expect(actual.color, color).toBe(expected[color]);
    expect(actual.width, color).toBe(32);
    await expect(spinner, color).not.toHaveAttribute('color', /./);
  }
  const inverseBackground = await page.locator('[data-pair="inverse"]').evaluate(element => getComputedStyle(element).backgroundColor);
  expect(expected.inverse).not.toBe(inverseBackground);
  expect(expected.neutral).not.toBe(expected.primary);
  expect(expected.inverse).not.toBe(expected.primary);

  const fallback = page.getByRole('status', {name:'기본 색', exact:true});
  await expect(fallback).toHaveClass(/(^|\s)idsNovaSpinner-brand(\s|$)/);
  await expect(fallback).toHaveCSS('color', expected.primary);
  await expect(fallback).toHaveCSS('width', '24px');
});
