import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {url:'http://localhost/',pretendToBeVisual:true});
for (const name of ['window','document','navigator','HTMLElement','HTMLInputElement','Node','Event','MouseEvent','KeyboardEvent']) {
  Object.defineProperty(globalThis,name,{configurable:true,value:dom.window[name]});
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let gridWidth = 390;
Object.defineProperty(dom.window.HTMLElement.prototype,'offsetWidth',{configurable:true,get() { return this.classList.contains('idsDataGrid-root') ? gridWidth : 0; }});
let csv = '';
window.showSaveFilePicker = async () => ({createWritable:async () => ({write:async blob => { csv = await blob.text(); },close:async () => {}})});

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { DataGrid, LocaleProvider } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

const rows = Array.from({length:12},(_,index) => ({id:`r${index + 1}`,name:`주문 ${index + 1}`}));
const base = {label:'주문',rows,columns:[{id:'name',header:'이름',accessor:row => row.name}],getRowId:row => row.id,getRowLabel:row => row.name,
  selectable:true,exportable:true,exportFormats:['csv','xlsx'],pagination:true,defaultPageSize:10};

async function using(props,run,wrap = element => element) {
  gridWidth = 390;
  csv = '';
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  const render = next => act(async () => root.render(wrap(h(DataGrid,{...base,...props,...next}))));
  try { await render(); await run(node,render); }
  finally { await act(async () => root.unmount()); node.remove(); }
}
const click = async element => { assert.ok(element,'expected a control'); await act(async () => element.click()); };
const nameOf = element => element.getAttribute('aria-label') || element.textContent.trim();
const button = (node,name) => [...node.querySelectorAll('.idsDataGrid-tools button')].find(element => nameOf(element) === name);
const triggers = node => [...node.querySelectorAll('.idsDataGrid-tools button')].filter(element => element.dataset.gridExport && element.getAttribute('role') !== 'menuitem').map(nameOf);
const scopes = node => [...node.querySelectorAll('[role="menu"] [role="group"]')].map(group => [
  document.getElementById(group.getAttribute('aria-labelledby')).textContent,
  [...group.querySelectorAll('[role="menuitem"]')].map(item => item.textContent.trim()),
]);
const item = (node,value) => node.querySelector(`[role="menuitem"][data-grid-export="${value}"]`);
const saved = () => csv.trimEnd().split('\r\n').slice(1);

test('a narrow toolbar has one export menu that names each scope and its count', () => using({},async node => {
  assert.deepEqual(triggers(node),['내보내기']);
  assert.deepEqual(scopes(node),[['검색 결과 전체 12건',['CSV','Excel']]]);
  await click(node.querySelector('tbody input[type="checkbox"]'));
  assert.deepEqual(triggers(node),['내보내기']);
  assert.deepEqual(scopes(node),[['검색 결과 전체 12건',['CSV','Excel']],['선택한 행 1건',['CSV','Excel']]]);
  await click(button(node,'내보내기'));
  await click(item(node,'selected:csv'));
  assert.deepEqual(saved(),['주문 1']);
  assert.equal(document.activeElement,button(node,'내보내기'));
  await click(button(node,'내보내기'));
  await click(item(node,'all:csv'));
  assert.equal(saved().length,12);
}));

test('one format is a button until rows are selected, and focus survives the change', () => using({exportFormats:['csv'],selectedRowIds:[]},async (node,render) => {
  assert.deepEqual(triggers(node),['CSV 내보내기']);
  button(node,'CSV 내보내기').focus();
  await render({selectedRowIds:['r1','r2']});
  assert.deepEqual(triggers(node),['내보내기']);
  assert.deepEqual(scopes(node),[['검색 결과 전체 12건',['CSV']],['선택한 행 2건',['CSV']]]);
  assert.equal(document.activeElement,button(node,'내보내기'));
  await render({selectedRowIds:[]});
  assert.equal(document.activeElement,button(node,'CSV 내보내기'));
}));

test('clearing the selection still moves focus to the select-all checkbox', () => using({exportFormats:['csv'],defaultSelectedRowIds:['r1']},async node => {
  button(node,'선택 해제').focus();
  await click(button(node,'선택 해제'));
  assert.equal(document.activeElement,node.querySelector('thead input[type="checkbox"]'));
  assert.deepEqual(triggers(node),['CSV 내보내기']);
}));

test('a wide toolbar keeps separate buttons and passes focus to the menu when it narrows', () => using({defaultSelectedRowIds:['r1']},async (node,render) => {
  gridWidth = 900;
  await render();
  assert.equal(triggers(node).length,4);
  assert.equal(node.querySelectorAll('.idsDataGrid-tools [role="menu"]').length,0);
  button(node,'선택한 행 내보내기').focus();
  gridWidth = 390;
  await render();
  assert.equal(document.activeElement,button(node,'내보내기'));
}));

test('rows from a server are counted on this page, and a selection elsewhere cannot be exported', async () => {
  const request = {page:2,pageSize:10,query:'',filters:{},sortModel:[]};
  await using({rows:rows.slice(10),server:{request,rowCount:12,onRequestChange() {}},selectedRowIds:['r1']},async (node,render) => {
    assert.deepEqual(scopes(node).map(([name]) => name),['현재 페이지 2건','현재 페이지에서 선택한 행 0건']);
    assert.equal(item(node,'selected:csv').disabled,true);
    assert.equal(item(node,'all:csv').disabled,false);
    await render({selectedRowIds:['r1','r11']});
    assert.equal(scopes(node)[1][0],'현재 페이지에서 선택한 행 1건');
    assert.equal(item(node,'selected:csv').disabled,false);
  });
});

test('an app that places the tools keeps an export in each of them', async () => {
  const only = key => function Tools({tools}) { return tools[key]; };
  for (const [key,name] of [['export','검색 결과 전체 내보내기'],['selection','선택한 행 내보내기']]) {
    await using({defaultSelectedRowIds:['r1'],slots:{toolbar:only(key)}},async node => {
      assert.deepEqual(triggers(node),[name]);
      await click(button(node,name));
      await click(item(node,`${key === 'export' ? 'all' : 'selected'}:csv`));
      assert.equal(saved().length,key === 'export' ? 12 : 1);
    });
  }
});

test('toolbarOrder places the menu, and nothing is offered without a format', async () => {
  await using({toolbarOrder:['export','selection'],defaultSelectedRowIds:['r1']},async node => {
    const names = [...node.querySelectorAll('.idsDataGrid-tools button:not([role="menuitem"])')].map(nameOf);
    assert.deepEqual(names.slice(0,2),['내보내기','선택 해제']);
  });
  await using({exportFormats:[],defaultSelectedRowIds:['r1']},async node => {
    assert.deepEqual(triggers(node),[]);
    assert.ok(button(node,'선택 해제'));
  });
});

test('the menu is named in English', () => using({defaultSelectedRowIds:['r1']},async node => {
  assert.deepEqual(triggers(node),['Export']);
  assert.deepEqual(scopes(node).map(([name]) => name),['All results (12)','Selected rows (1)']);
},element => h(LocaleProvider,{locale:'en-US'},element)));

test('pressed settings look like every pressed button, not like a main action', () => using({defaultDensity:'compact',showDensityToggle:true},async node => {
  const toggle = button(node,'촘촘한 행 간격');
  assert.equal(toggle.getAttribute('aria-pressed'),'true');
  assert.ok(toggle.classList.contains('idsButton-outline') && toggle.classList.contains('idsButton-secondary'));
}));
