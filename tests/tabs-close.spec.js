const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');

// Issue #38: a tablist may own only tabs, so each closable tab has one visible, named close button
// beside the tablist. The same component is rendered on the server first and hydrated later, so the
// static markup and the live widget are checked against the same contract.
const labels = ['대시보드', '작성 중', '검토 대기', '비활성', '배포 기록', '권한 설정', '알림 설정', '활동 기록'];
const bundle = buildSync({
  stdin: {
    contents: `
      import {createElement as h, Fragment, useState} from 'react';
      import {hydrateRoot} from 'react-dom/client';
      import {renderToString} from 'react-dom/server';
      import {Tabs} from './dist/index.js';
      const labels = ${JSON.stringify(labels)};
      window.closedTabs = [];
      function Workspace({orientation}) {
        const [items, setItems] = useState(labels);
        const [value, setValue] = useState('작성 중');
        const label = orientation === 'vertical' ? '세로 작업' : '열린 작업';
        return h(Tabs, {
          label, orientation, value, onValueChange:setValue,
          onClose:key => { window.closedTabs.push(label + ':' + key); setItems(list => list.filter(item => item !== key)); },
          items:items.map(item => ({value:item, label:item, closable:item !== '대시보드', disabled:item === '비활성', content:h('p', null, item + ' 화면')})),
        });
      }
      const app = h(Fragment, null,
        h('div', {id:'horizontal-case'}, h(Workspace, {orientation:'horizontal'})),
        h('div', {id:'vertical-case'}, h(Workspace, {orientation:'vertical'})));
      const container = document.getElementById('tabs-fixture');
      container.innerHTML = renderToString(app);
      window.hydrateTabs = () => new Promise(done => { hydrateRoot(container, app); requestAnimationFrame(() => requestAnimationFrame(done)); });
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true,
  write: false,
});

async function mount(page, testInfo) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><style>
    body { margin:0; padding:16px; background:var(--ids-canvas); }
    #horizontal-case { width:min(280px, calc(100vw - 32px)); margin-bottom:24px; }
    #vertical-case { width:min(480px, calc(100vw - 32px)); }
  </style></head><body><main id="tabs-fixture"></main></body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.evaluate(() => document.fonts.ready);
}

// Mirrors axe-core aria-required-children: generic wrappers are transparent, hidden subtrees are skipped.
const ownedRoles = list => list.evaluate(element => {
  const implicit = node => node.getAttribute('role') || ({BUTTON:'button', INPUT:'textbox', SELECT:'combobox', TEXTAREA:'textbox', A:node.hasAttribute('href') ? 'link' : null})[node.tagName] || null;
  const roles = [];
  const visit = node => { for (const child of node.children) {
    if (child.getAttribute('aria-hidden') === 'true' || child.hidden) continue;
    const role = implicit(child);
    if (role && role !== 'none' && role !== 'presentation') roles.push(role); else visit(child);
  } };
  visit(element);
  return roles;
});

// The close button must be the element a pointer actually reaches, at the end of its own tab.
const geometry = async (tab, close) => close.evaluate((button, tabElement) => {
  const box = button.getBoundingClientRect(), tabBox = tabElement.getBoundingClientRect();
  const x = box.left + box.width / 2, y = box.top + box.height / 2;
  return {
    width:box.width, height:box.height,
    insideTab:box.left >= tabBox.left - 0.5 && box.right <= tabBox.right + 0.5 && box.top >= tabBox.top - 0.5 && box.bottom <= tabBox.bottom + 0.5,
    endGap:tabBox.right - box.right,
    centered:Math.abs((box.top + box.bottom) / 2 - (tabBox.top + tabBox.bottom) / 2),
    hit:button.contains(document.elementFromPoint(x, y)),
  };
}, await tab.elementHandle());

test('closable tabs expose one named close button per tab outside the tablist before and after hydration', {tag:['@theme', '@mobile']}, async ({page, isMobile}, testInfo) => {
  await mount(page, testInfo);
  const horizontal = page.locator('#horizontal-case');
  const list = horizontal.getByRole('tablist', {name:'열린 작업', exact:true});
  const closeGroup = horizontal.getByRole('group', {name:'열린 작업 탭 닫기', exact:true});

  // Server markup: semantics and disabled state are present before any script runs.
  expect(await ownedRoles(list)).toEqual(labels.map(() => 'tab'));
  await expect(list.getByRole('button')).toHaveCount(0);
  await expect(closeGroup.getByRole('button')).toHaveCount(labels.length - 1);
  await expect(horizontal.getByRole('button', {name:'비활성 탭 닫기', exact:true})).toBeDisabled();
  await expect(horizontal.getByRole('button', {name:'작성 중 탭 닫기', exact:true})).toBeEnabled();
  await expect(horizontal.getByRole('button', {name:'대시보드 탭 닫기', exact:true})).toHaveCount(0);

  await page.evaluate(() => window.hydrateTabs());
  expect(await ownedRoles(list)).toEqual(labels.map(() => 'tab'));
  await expect(horizontal.getByRole('button', {name:'비활성 탭 닫기', exact:true})).toBeDisabled();

  const tab = name => list.getByRole('tab', {name, exact:true});
  const close = name => horizontal.getByRole('button', {name:`${name} 탭 닫기`, exact:true});
  // The all-tabs trigger reserves the end of the row. Bring the target tab
  // fully into the remaining space before checking its independent close layer.
  const reveal = async name => {
    await tab(name).evaluate(node => node.scrollIntoView({inline:'nearest', block:'nearest', behavior:'instant'}));
    await expect.poll(() => geometry(tab(name), close(name))).toMatchObject({insideTab:true, hit:true});
  };
  for (const name of ['작성 중', '검토 대기']) {
    await reveal(name);
    const box = await geometry(tab(name), close(name));
    expect(box.insideTab, `${name} close sits on its tab`).toBe(true);
    expect(box.hit, `${name} close receives the pointer`).toBe(true);
    expect(box.centered).toBeLessThan(1);
    // Desktop keeps the 22px icon button; coarse pointers get the full tab-height target.
    if (isMobile) {
      expect(box.width).toBeGreaterThanOrEqual(36);
      expect(box.height).toBeGreaterThanOrEqual(36);
      expect(box.endGap).toBeLessThan(1);
    } else {
      expect(box.width).toBe(22);
      expect(box.height).toBe(22);
      expect(box.endGap).toBeGreaterThan(0);
    }
  }

  // The tabs overflow; scrolling the tablist carries the close buttons with their tabs and clips hidden ones.
  await expect.poll(() => list.evaluate(element => element.scrollWidth - element.clientWidth)).toBeGreaterThan(0);
  const tabLeft = name => tab(name).evaluate(element => element.getBoundingClientRect().left);
  const closeLeft = name => close(name).evaluate(element => element.getBoundingClientRect().left);
  const before = {tab:await tabLeft('검토 대기'), close:await closeLeft('검토 대기')};
  await list.evaluate(element => element.scrollBy({left:40, behavior:'instant'}));
  await expect.poll(() => tabLeft('검토 대기')).toBeCloseTo(before.tab - 40, 0);
  await expect.poll(() => closeLeft('검토 대기')).toBeCloseTo(before.close - 40, 0);
  await expect(close('작성 중')).toBeInViewport();
  await list.evaluate(element => element.scrollTo({left:element.scrollWidth, behavior:'instant'}));
  await expect(tab('작성 중')).not.toBeInViewport();
  await expect(close('작성 중')).not.toBeInViewport();
  await expect(close('활동 기록')).toBeInViewport();
  // The separate close layer follows the scroll event, which may run after scrollTo returns.
  const aligned = name => expect.poll(() => geometry(tab(name), close(name))).toMatchObject({insideTab:true, hit:true});
  await aligned('활동 기록');

  // A wheel over a close button scrolls the tablist rather than the page.
  if (!isMobile) {
    await list.evaluate(element => element.scrollTo({left:0, behavior:'instant'}));
    await aligned('작성 중');
    await close('작성 중').hover();
    await page.mouse.wheel(80, 0);
    await expect.poll(() => list.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
    await list.evaluate(element => element.scrollTo({left:0, behavior:'instant'}));
  }

  // Closing an inactive tab keeps the current screen; closing the selected one moves focus to its neighbour.
  await tab('작성 중').focus();
  await reveal('검토 대기');
  const activate = locator => isMobile ? locator.tap() : locator.click();
  await activate(close('검토 대기'));
  expect(await page.evaluate(() => window.closedTabs)).toEqual(['열린 작업:검토 대기']);
  await expect(tab('검토 대기')).toHaveCount(0);
  await expect(close('검토 대기')).toHaveCount(0);
  await expect(tab('작성 중')).toHaveAttribute('aria-selected', 'true');
  await expect(tab('작성 중')).toBeFocused();
  await activate(close('작성 중'));
  await expect(tab('대시보드')).toHaveAttribute('aria-selected', 'true');
  await expect(tab('대시보드')).toBeFocused();
  await expect(close('비활성')).toBeDisabled();
  await expect(tab('비활성')).toHaveCount(1);

  // Delete on a focused closable tab is announced as a shortcut and closes it.
  await tab('배포 기록').click();
  await expect(tab('배포 기록')).toHaveAttribute('aria-keyshortcuts', 'Delete');
  await expect(tab('배포 기록')).toHaveAccessibleDescription('Delete 키로 탭을 닫을 수 있습니다.');
  await page.keyboard.press('Delete');
  await expect(tab('배포 기록')).toHaveCount(0);
  await expect(list.getByRole('tab', {selected:true})).toBeFocused();
  expect(await page.evaluate(() => window.closedTabs)).toEqual(['열린 작업:검토 대기', '열린 작업:작성 중', '열린 작업:배포 기록']);
  expect(await ownedRoles(list)).toEqual(Array(labels.length - 3).fill('tab'));
  // The overflow trigger is the only Tab stop between the tablist and its panel.
  await page.keyboard.press('Tab');
  await expect(horizontal.getByRole('button', {name:'전체 탭', exact:true})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(horizontal.getByRole('tabpanel')).toBeFocused();

  // Vertical tabs place each close button at the end of its own row.
  const vertical = page.locator('#vertical-case');
  const verticalList = vertical.getByRole('tablist', {name:'세로 작업', exact:true});
  expect(await ownedRoles(verticalList)).toEqual(labels.map(() => 'tab'));
  for (const name of ['작성 중', '활동 기록']) {
    const box = await geometry(verticalList.getByRole('tab', {name, exact:true}), vertical.getByRole('button', {name:`${name} 탭 닫기`, exact:true}));
    expect(box.insideTab, `vertical ${name} close sits on its tab`).toBe(true);
    expect(box.hit).toBe(true);
  }
  await activate(vertical.getByRole('button', {name:'활동 기록 탭 닫기', exact:true}));
  await expect(verticalList.getByRole('tab', {name:'활동 기록', exact:true})).toHaveCount(0);
  await expect(verticalList.getByRole('tab', {name:'작성 중', exact:true})).toHaveAttribute('aria-selected', 'true');
});
