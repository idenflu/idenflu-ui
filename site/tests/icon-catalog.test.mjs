import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {requirePackage} from '../scripts/runtime.mjs';
const ts=requirePackage('typescript');

const source=await readFile(new URL('../pages/foundations/icons/icon-catalog.ts',import.meta.url),'utf8');
const javascript=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText;
const catalog=await import(`data:text/javascript;base64,${Buffer.from(javascript).toString('base64')}`);
const {allIconsCategory,fallbackIconCategory,iconCategoryLabels,iconCategoriesOf,iconDescriptions,facilityLogisticsIconGroups,filterIcons,fillIconGroups,fillIconNames,supportsFill}=catalog;

const sprite=await readFile(new URL('../../packages/react/assets/icons/icons.svg',import.meta.url),'utf8');
const names=[...sprite.matchAll(/<symbol\b[^>]*?\sid="([a-z0-9-]+)"/g)].map(match=>match[1]).sort();
const componentOf=name=>name.split('-').map(part=>part[0].toUpperCase()+part.slice(1)).join('')+'Icon';
const items=names.map(name=>({name,component:componentOf(name)}));
const search=(query,category=allIconsCategory)=>filterIcons(items,category,query).map(item=>item.name);

const added={
  'parts':['motor','sensor','roller','gear','valve','pump'],
  'automation':['robot-arm','agv','amr','lift','sorter'],
  'conveyors':['conveyor-belt','conveyor-roller','conveyor-chain','conveyor-curve','conveyor-junction'],
  'equipment':['forklift','pallet','storage-rack','platform-cart','cargo-container'],
  'operations':['inbound','outbound','picking','sorting','packing','returns'],
  'maintenance':['emergency-stop','preventive-maintenance','fault','vibration','pressure'],
};
const addedNames=Object.values(added).flat();

test('the 32 equipment and logistics icons exist in the sprite with Korean purposes and search words',()=>{
  assert.equal(addedNames.length,32);
  assert.equal(new Set(addedNames).size,32);
  assert.equal(names.length,205);
  assert.deepEqual(Object.fromEntries(facilityLogisticsIconGroups.map(group=>[group.id,[...group.names]])),added);
  for(const name of addedNames){
    assert.ok(names.includes(name),name);
    const description=iconDescriptions[name];
    assert.ok(description?.label.trim(),`${name} label`);
    assert.ok(description.keywords.length>0,`${name} keywords`);
    assert.ok(description.keywords.every(word=>/[가-힣]/.test(word)||/^[A-Z][A-Za-z-]+$/.test(word)),`${name} keywords`);
  }
  // Every described icon is a real symbol, so search words cannot point at a missing icon.
  for(const name of Object.keys(iconDescriptions)) assert.ok(names.includes(name),name);
});

test('the former equipment and logistics filter is split and shared icons appear in each matching category',()=>{
  assert.ok(!iconCategoryLabels.includes('설비·물류'));
  for(const label of ['설비','물류']) assert.ok(iconCategoryLabels.includes(label),label);
  assert.equal(iconCategoryLabels.at(-1),fallbackIconCategory);
  for(const name of addedNames){
    const categories=iconCategoriesOf(name);
    assert.ok(categories.includes('설비')||categories.includes('물류'),name);
    assert.ok(!categories.includes(fallbackIconCategory),name);
  }
  for(const name of ['barcode','qr-code','scan-line']) assert.deepEqual(iconCategoriesOf(name),['소통·미디어','물류'],name);
  for(const name of ['conveyor',...added.conveyors,'agv','amr','sorter','lift']) assert.deepEqual(iconCategoriesOf(name),['설비','물류'],name);
  assert.deepEqual(iconCategoriesOf('activity'),['데이터·화면','설비']);
  for(const name of ['sorter','sorting']) assert.ok(!iconCategoriesOf(name).includes('데이터·화면'),name);
  for(const name of ['sort','sort-ascending','sort-descending']) assert.deepEqual(iconCategoriesOf(name),['데이터·화면'],name);
  assert.deepEqual(search('',"설비").filter(name=>!addedNames.includes(name)),['activity','conveyor','factory','gauge','power','thermometer','wrench','zap']);
  assert.deepEqual(search('',"물류").filter(name=>!addedNames.includes(name)),['barcode','conveyor','package','qr-code','scan-line','truck','warehouse']);
});

test('the full list shows every icon once and each category filter keeps the sprite order without duplicates',()=>{
  assert.deepEqual(search(''),names);
  for(const label of iconCategoryLabels){
    const visible=search('',label);
    assert.ok(visible.length>0,label);
    assert.equal(new Set(visible).size,visible.length,label);
  }
  const covered=new Set(iconCategoryLabels.flatMap(label=>search('',label)));
  assert.equal(covered.size,names.length);
});

test('Korean words find equipment and logistics icons while English names and components still work',()=>{
  assert.deepEqual(search('지게차'),['forklift']);
  assert.deepEqual(search('컨베이어'),['conveyor','conveyor-belt','conveyor-chain','conveyor-curve','conveyor-junction','conveyor-roller']);
  assert.deepEqual(search('입고'),['inbound']);
  assert.deepEqual(search('출고'),['outbound']);
  assert.deepEqual(search('바코드'),['barcode']);
  assert.deepEqual(search('무인 운반차'),['agv']);
  assert.deepEqual(search('무인운반차'),['agv']);
  assert.deepEqual(search('  자율 이동 로봇 '),['amr']);
  assert.deepEqual(search('포장'),['packing']);
  assert.deepEqual(search('바코드','소통·미디어'),['barcode']);
  assert.deepEqual(search('바코드','설비'),[]);
  assert.deepEqual(search('pin'),['pin','pin-off']);
  assert.deepEqual(search('CalendarClockIcon'),['calendar-clock']);
  assert.deepEqual(search('forkliftICON'),['forklift']);
  assert.deepEqual(search('agv'),['agv']);
  assert.deepEqual(search('list-','데이터·화면'),['list-checks','list-expand','list-fold']);
});

test('the Fill comparison lists exactly the Fill drawings and the generated FillIconName type',async()=>{
  const fillSprite=await readFile(new URL('../../packages/react/assets/icons/icons-fill.svg',import.meta.url),'utf8');
  const fillSymbols=[...fillSprite.matchAll(/<symbol\b[^>]*?\sid="([a-z0-9-]+)"/g)].map(match=>match[1]).sort();
  const generated=await readFile(new URL('../../packages/react/src/icons/icon-names.ts',import.meta.url),'utf8');
  const typed=generated.match(/export type FillIconName = ([^;]+);/)[1].split(' | ').map(value=>JSON.parse(value));
  assert.equal(fillIconNames.length,22);
  assert.equal(new Set(fillIconNames).size,22);
  assert.deepEqual([...fillIconNames].sort(),fillSymbols);
  assert.deepEqual([...fillIconNames].sort(),typed);
  assert.deepEqual(fillIconGroups.map(group=>group.names.length),[4,1,5,5,4,3]);
  // Fill names are a subset of the outline catalog, which keeps its 205 names.
  for(const name of fillIconNames) assert.ok(names.includes(name),name);
  assert.equal(names.length,205);
  for(const name of ['circle-dashed','circle-dot','bell-dot','search']) assert.equal(supportsFill(name),false,name);
  assert.equal(supportsFill('bookmark'),true);
});
