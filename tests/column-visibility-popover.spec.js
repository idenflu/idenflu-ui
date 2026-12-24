const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

// #35: a press on a label, text or a gap moves focus to the nearest focusable ancestor.
// DataGrid and many app regions use tabIndex={-1}, which used to take that focus and close
// the popover before the label reached its checkbox. Only the public package is loaded.
const fixture = buildSync({
  stdin: {
    contents: `
      import {createElement as h} from 'react';
      import {createRoot} from 'react-dom/client';
      import {Button, Checkbox, DataGrid, Popover} from './dist/index.js';
      const rows = [
        {id:'a', name:'디자인 시스템', team:'디자인', owner:'김민수'},
        {id:'b', name:'결제 개선', team:'개발', owner:'이서연'},
      ];
      const columns = [
        {id:'name', header:'프로젝트', accessor:row => row.name},
        {id:'team', header:'담당 팀', accessor:row => row.team},
        {id:'owner', header:'담당자', accessor:row => row.owner},
      ];
      function App() {
        return h('main', {style:{display:'grid', gap:24, padding:16}},
          h('h1', null, '열 표시 회귀'),
          h('section', {tabIndex:-1, 'aria-label':'보기 영역', style:{padding:8}},
            h(Popover, {trigger:h(Button, {variant:'outline'}, '보기 설정'), label:'보기 설정'},
              h('p', null, '표시할 항목을 고릅니다.'),
              h(Checkbox, {label:'격자 표시'}),
              h(Checkbox, {label:'눈금자 표시'}))),
          h(DataGrid, {label:'프로젝트 목록', rows, columns, getRowId:row => row.id, searchable:false, pagination:false}));
      }
      createRoot(document.getElementById('fixture')).render(h(App));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020',
});

async function mount(page, theme = 'light') {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${theme}"><head></head><body style="margin:0;background:var(--ids-canvas)"><div id="fixture"></div></body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.addScriptTag({content:fixture.outputFiles[0].text});
  await expect(page.getByRole('heading', {name:'열 표시 회귀'})).toBeVisible();
}

// A point in the row after the end of its label text.
async function rowMargin(row) {
  const point = await row.evaluate(label => {
    const text = label.querySelector('.idsSelection-labelText');
    const range = document.createRange();
    range.selectNodeContents(text);
    const textEnd = range.getBoundingClientRect().right;
    const box = label.getBoundingClientRect();
    return {x:box.right - 6, y:box.top + box.height / 2, textEnd};
  });
  expect(point.x - point.textEnd, 'the row reaches past its text').toBeGreaterThan(24);
  return point;
}

test('a Popover inside a tabIndex={-1} region stays open while labels toggle its checkboxes', {tag:'@mobile'}, async ({page}) => {
  await mount(page);
  const trigger = page.getByRole('button', {name:'보기 설정', exact:true});
  await trigger.click();
  const popover = page.getByRole('dialog', {name:'보기 설정', exact:true});
  await expect(popover).toBeVisible();
  const grid = popover.getByRole('checkbox', {name:'격자 표시', exact:true});
  const ruler = popover.getByRole('checkbox', {name:'눈금자 표시', exact:true});

  const labelText = name => popover.locator('.idsSelection-labelText').filter({hasText:name});
  await labelText('격자 표시').click();
  await expect(grid).toBeChecked();
  await expect(popover).toBeVisible();
  await popover.getByText('표시할 항목을 고릅니다.').click();
  await expect(popover).toBeVisible();
  await labelText('눈금자 표시').click();
  await expect(ruler).toBeChecked();
  await expect(grid).toBeChecked();
  await expect(popover).toBeVisible();
  await expect.poll(() => popover.evaluate(element => element.contains(document.activeElement))).toBe(true);

  await page.keyboard.press('Escape');
  await expect(popover).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(popover).toBeVisible();
  // A press on the tabIndex={-1} region itself is outside the popover.
  await page.getByRole('region', {name:'보기 영역'}).click({position:{x:4, y:4}});
  await expect(popover).toBeHidden();
});

test('DataGrid column rows toggle once from the box, the name or the space after it', {tag:['@theme', '@mobile']}, async ({page, isMobile}, testInfo) => {
  await mount(page, testInfo.project.use.colorScheme);
  const grid = page.getByRole('group', {name:'프로젝트 목록', exact:true});
  const trigger = grid.getByRole('button', {name:'표시 열', exact:true});
  const header = name => grid.locator('thead th').filter({hasText:name});
  await trigger.click();
  const popover = grid.getByRole('dialog', {name:'프로젝트 목록 표시 열', exact:true});
  await expect(popover).toBeVisible();
  const row = name => popover.locator('.idsSelection-label').filter({hasText:name});
  const checkbox = name => popover.getByRole('checkbox', {name, exact:true});

  if (!isMobile) {
    const hoverTint = await page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--ids-surface-hover)';
      document.body.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    });
    await row('담당 팀').hover({position:{x:4, y:4}});
    await expect(row('담당 팀')).toHaveCSS('background-color', hoverTint);
    await expect(row('담당자')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  }

  await row('담당 팀').locator('.idsSelection-labelText').click();
  await expect(checkbox('담당 팀')).not.toBeChecked();
  await expect(header('담당 팀')).toHaveCount(0);
  await expect(popover).toBeVisible();

  const margin = await rowMargin(row('담당자'));
  await page.mouse.click(margin.x, margin.y);
  await expect(checkbox('담당자')).not.toBeChecked();
  await expect(header('담당자')).toHaveCount(0);
  await expect(popover).toBeVisible();

  // The last visible column cannot be hidden from any part of its row.
  await expect(checkbox('프로젝트')).toBeDisabled();
  const lastMargin = await rowMargin(row('프로젝트'));
  await row('프로젝트').locator('.idsSelection-labelText').click({force:true});
  await page.mouse.click(lastMargin.x, lastMargin.y);
  await expect(checkbox('프로젝트')).toBeChecked();
  await expect(header('프로젝트')).toHaveCount(1);
  await expect(popover).toBeVisible();
  if (!isMobile) {
    await row('프로젝트').hover({position:{x:4, y:4}, force:true});
    await expect(row('프로젝트')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  }

  await checkbox('담당 팀').click();
  await expect(checkbox('담당 팀')).toBeChecked();
  await expect(header('담당 팀')).toHaveCount(1);
  await expect(popover).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(popover).toBeHidden();
  await expect(trigger).toBeFocused();
});

// #98: restoring the default columns keeps the popover open with focus on the action.
test('DataGrid restores the default columns from the keyboard and keeps focus in the popover', {tag:'@mobile'}, async ({page}) => {
  await mount(page);
  const grid = page.getByRole('group', {name:'프로젝트 목록', exact:true});
  const trigger = grid.getByRole('button', {name:'표시 열', exact:true});
  const header = name => grid.locator('thead th').filter({hasText:name});
  await trigger.click();
  const popover = grid.getByRole('dialog', {name:'프로젝트 목록 표시 열', exact:true});
  const checkbox = name => popover.getByRole('checkbox', {name, exact:true});
  const restore = popover.getByRole('button', {name:'기본 열 복원', exact:true});
  await checkbox('담당 팀').focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(header('담당 팀')).toHaveCount(0);
  await expect(header('담당자')).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(restore).toBeFocused();
  await page.keyboard.press('Enter');
  for (const name of ['프로젝트', '담당 팀', '담당자']) {
    await expect(checkbox(name)).toBeChecked();
    await expect(header(name)).toHaveCount(1);
  }
  await expect(restore).toBeFocused();
  await expect(popover).toBeVisible();
  await page.keyboard.press('Shift+Tab');
  await expect(checkbox('담당자')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(popover).toBeHidden();
  await expect(trigger).toBeFocused();
});
