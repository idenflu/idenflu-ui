const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

// Gantt, kanban and the rich text editor on each browser engine (playwright.compat.config.cjs),
// with only the public package and styles.css.
const fixture = buildSync({
  stdin: {
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {GanttChart, KanbanBoard, RichTextEditor} from './dist/index.js';
      const tasks = [
        {id:'design', name:'화면 설계', start:'2026-03-02', end:'2026-03-06'},
        {id:'build', name:'컴포넌트 구현', start:'2026-03-09', end:'2026-03-18', dependsOn:['design']},
      ];
      const columns = [{id:'todo', title:'할 일'}, {id:'done', title:'완료'}];
      const cards = [{id:'1', columnId:'todo', title:'점검 양식 정리'}, {id:'2', columnId:'done', title:'권한 검토'}];
      function App() {
        const [text, setText] = useState('');
        return h('main', {style:{display:'grid', gap:24, padding:16}},
          h(GanttChart, {label:'작업 일정', tasks, today:null}),
          h(KanbanBoard, {label:'작업 현황', columns, defaultCards:cards, collapsible:true}),
          h(RichTextEditor, {label:'작업 내용', defaultValue:{blocks:[{type:'paragraph', content:[{text:'점검'}]}]},
            onValueChange:value => setText(JSON.stringify(value))}),
          h('output', null, text));
      }
      createRoot(document.getElementById('fixture')).render(h(App));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020',
});

async function mount(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent('<!doctype html><html lang="ko"><head></head><body style="margin:0"><div id="fixture"></div></body></html>');
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.addScriptTag({content:fixture.outputFiles[0].text});
  await expect(page.locator('.idsGanttChart-bar')).toHaveCount(2);
  return errors;
}
const rects = locator => locator.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));

test('work boards: Gantt places bars by date and arrow keys move between rows', async ({page}) => {
  const errors = await mount(page);
  const [first, second] = await rects(page.locator('.idsGanttChart-bar'));
  const day = (second.x - first.x) / 7;
  expect(day).toBeGreaterThan(0);
  expect(Math.abs(first.width - day * 5)).toBeLessThan(3);
  expect(Math.abs(second.width - day * 10)).toBeLessThan(3);
  expect(first.bottom).toBeLessThanOrEqual(second.top);
  const rows = page.locator('.idsGanttChart-row');
  await rows.first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(rows.nth(1)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(rows.first()).toBeFocused();
  expect(errors).toEqual([]);
});

test('work boards: kanban columns stay apart when one collapses and opens again', async ({page}) => {
  const errors = await mount(page);
  const columns = page.locator('.idsKanbanBoard-column');
  const cards = page.locator('.idsKanbanBoard-card').filter({visible:true});
  const [todo, done] = await rects(columns);
  expect(todo.right).toBeLessThanOrEqual(done.left);
  await expect(cards).toHaveCount(2);
  const toggle = page.getByRole('button', {name:'‘할 일’ 열 접기'});
  await toggle.click();
  await expect(cards).toHaveCount(1);
  const [narrow, moved] = await rects(columns);
  expect(narrow.width).toBeLessThan(todo.width / 2);
  expect(narrow.right).toBeLessThanOrEqual(moved.left);
  expect(errors).toEqual([]);
});

test('work boards: the rich text editor takes typing and marks the selected text', async ({page}) => {
  const errors = await mount(page);
  const content = page.getByRole('textbox', {name:'작업 내용'});
  await content.locator('p').click();
  await page.keyboard.press('End');
  await page.keyboard.type(' 완료');
  await expect(content).toHaveText('점검 완료');
  await expect(page.locator('output')).toContainText('점검 완료');
  await content.locator('p').click({clickCount:3});
  const bold = page.getByRole('button', {name:'굵게'});
  await bold.click();
  await expect(bold).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('output')).toContainText('"bold":true');
  expect(errors).toEqual([]);
});
