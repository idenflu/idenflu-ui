const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

// #58: Tree fills the current leaf by default and can turn only that fill off.
// The page loads nothing but the public styles.css next to a plain app stylesheet.
const packageDirectory = resolve(__dirname, '../packages/react');
const transparent = 'rgba(0, 0, 0, 0)';

const fixture = `
  import {createElement as h} from 'react';
  import {createRoot} from 'react-dom/client';
  import {Tree} from './dist/index.js';
  const items = [{value:'projects', label:'프로젝트', children:[
    {value:'design', label:'디자인', children:[{value:'system', label:'디자인 시스템'}, {value:'brand', label:'브랜드 가이드'}]},
    {value:'about', label:'프로젝트 소개'},
    {value:'archived', label:'보관된 파일', disabled:true},
  ]}];
  const links = [{value:'work', label:'업무 공간', children:[
    {value:'guide', label:'사용 안내', href:'#guide'},
    {value:'notes', label:'변경 기록', href:'#notes'},
  ]}];
  createRoot(document.getElementById('cases')).render([
    h(Tree, {key:'on', label:'기본 트리', items, defaultExpanded:['projects', 'design'], defaultValue:'system'}),
    h(Tree, {key:'category', label:'카테고리 링크', variant:'category', items:links, defaultValue:'guide'}),
    h(Tree, {key:'off', label:'배경 없는 트리', items, defaultExpanded:['projects', 'design'], defaultValue:'system', showSelectedBackground:false}),
  ]);
`;

async function mount(page, testInfo) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head>
    <style>
      *, *::before, *::after { transition:none !important; }
      body { margin:0; padding:16px; background:var(--ids-canvas); color:var(--ids-text); font:16px/1.5 Georgia, serif; }
      #cases { display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:16px; max-width:960px; }
    </style></head><body><main id="cases"></main></body></html>`);
  await page.locator('html').evaluate((root, theme) => { root.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  const bundle = buildSync({stdin:{contents:fixture, resolveDir:packageDirectory}, bundle:true, write:false, logLevel:'silent'});
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await expect(page.getByRole('tree', {name:'배경 없는 트리'})).toBeVisible();
}

// Computed token colors, serialized the same way as element backgrounds.
const tokens = page => page.evaluate(names => Object.fromEntries(names.map(name => {
  const probe = document.createElement('span');
  probe.style.backgroundColor = `var(--ids-${name})`;
  document.body.append(probe);
  const value = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return [name, value];
})), ['surface-selected', 'surface-selected-hover', 'surface', 'primary', 'focus', 'canvas']);

const channels = value => {
  const numbers = value.match(/-?\d*\.?\d+/g).slice(0, 3).map(Number);
  return value.startsWith('color(') ? numbers.map(number => number * 255) : numbers;
};
const contrast = (foreground, background) => {
  const luminance = color => channels(color).map(channel => channel / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
  const [high, low] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
};
const css = (locator, property) => locator.evaluate((element, property) => getComputedStyle(element)[property], property);

test('Tree fills the current leaf by default and keeps hover, focus and disabled states apart', {tag:['@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const t = await tokens(page);
  const tree = page.getByRole('tree', {name:'기본 트리'});
  const current = tree.getByRole('treeitem', {name:'디자인 시스템'});
  const neighbor = tree.getByRole('treeitem', {name:'브랜드 가이드'});
  const disabled = tree.getByRole('treeitem', {name:'보관된 파일'});
  const openBranch = tree.getByRole('treeitem', {name:'디자인', exact:true});
  expect(t['surface-selected']).not.toBe(t.surface);

  await expect(tree).toHaveClass(/\bidsTree-selectedBackground\b/);
  await expect(current).toHaveAttribute('aria-current', 'true');
  await expect(current).toHaveCSS('background-color', t['surface-selected']);
  await expect(current).toHaveCSS('border-inline-start-color', t.primary);
  await expect(current).toHaveCSS('color', t.primary);
  expect(contrast(t.primary, t['surface-selected']), 'current text').toBeGreaterThanOrEqual(4.5);
  // An expanded group is never the current location, so it keeps no fill.
  await expect(openBranch).toHaveCSS('background-color', transparent);
  await expect(disabled).toHaveCSS('background-color', transparent);

  // A neighbor uses the neutral hover while the current row keeps its selected fill.
  await neighbor.hover();
  await expect(neighbor).toHaveCSS('background-color', t.surface);
  await expect(current).toHaveCSS('background-color', t['surface-selected']);
  await current.hover();
  await expect(current).toHaveCSS('background-color', t['surface-selected-hover']);
  expect(contrast(t.primary, t['surface-selected-hover']), 'current text under the pointer').toBeGreaterThanOrEqual(4.5);
  await disabled.hover();
  await expect(disabled).toHaveCSS('background-color', transparent);

  // Selecting another leaf moves the fill and clears the previous row.
  await neighbor.click();
  await expect(neighbor).toHaveAttribute('aria-current', 'true');
  await expect(current).not.toHaveAttribute('aria-current', /.*/);
  await page.mouse.move(0, 0);
  await expect(neighbor).toHaveCSS('background-color', t['surface-selected']);
  await expect(current).toHaveCSS('background-color', transparent);

  // Keyboard focus draws its own ring on top of the selected fill.
  await neighbor.focus();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowDown');
  await expect(neighbor).toBeFocused();
  await expect(neighbor).toHaveCSS('outline-style', 'solid');
  await expect(neighbor).toHaveCSS('outline-color', t.focus);
  expect(contrast(t.focus, t['surface-selected']), 'focus ring on the selected fill').toBeGreaterThanOrEqual(3);
});

test('Tree category links fill the current page and move it on navigation', {tag:['@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const t = await tokens(page);
  const tree = page.getByRole('tree', {name:'카테고리 링크'});
  const guide = tree.getByRole('treeitem', {name:'사용 안내'});
  const notes = tree.getByRole('treeitem', {name:'변경 기록'});
  await expect(tree).toHaveClass(/\bidsTree-category\b.*\bidsTree-selectedBackground\b|\bidsTree-selectedBackground\b.*\bidsTree-category\b/);
  await expect(guide).toHaveAttribute('aria-current', 'page');
  await expect(guide).toHaveCSS('background-color', t['surface-selected']);
  await expect(tree.locator('.idsTree-categoryLabel')).toHaveCSS('background-color', transparent);

  await notes.click();
  await expect(page).toHaveURL(/#notes$/);
  await expect(notes).toHaveAttribute('aria-current', 'page');
  await expect(guide).not.toHaveAttribute('aria-current', /.*/);
  await page.mouse.move(0, 0);
  await expect(notes).toHaveCSS('background-color', t['surface-selected']);
  await expect(guide).toHaveCSS('background-color', transparent);
});

test('showSelectedBackground={false} keeps the line, text color, current state and focus without the fill', {tag:['@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const t = await tokens(page);
  const tree = page.getByRole('tree', {name:'배경 없는 트리'});
  const current = tree.getByRole('treeitem', {name:'디자인 시스템'});
  const neighbor = tree.getByRole('treeitem', {name:'브랜드 가이드'});
  await expect(tree).not.toHaveClass(/\bidsTree-selectedBackground\b/);
  await expect(current).toHaveAttribute('aria-current', 'true');
  await expect(current).toHaveCSS('background-color', transparent);
  await expect(current).toHaveCSS('border-inline-start-color', t.primary);
  await expect(current).toHaveCSS('color', t.primary);
  expect(contrast(await css(current, 'color'), t.canvas), 'current text on the canvas').toBeGreaterThanOrEqual(4.5);
  // Without the fill the current row keeps the ordinary neutral hover.
  await current.hover();
  await expect(current).toHaveCSS('background-color', t.surface);
  await neighbor.click();
  await expect(neighbor).toHaveAttribute('aria-current', 'true');
  await page.mouse.move(0, 0);
  await expect(neighbor).toHaveCSS('background-color', transparent);
  await neighbor.focus();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowDown');
  await expect(neighbor).toBeFocused();
  await expect(neighbor).toHaveCSS('outline-style', 'solid');
});
