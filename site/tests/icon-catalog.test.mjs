import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {publicAliases, requirePackage, siteRoot} from '../scripts/runtime.mjs';
const {build}=requirePackage('esbuild');
const {iconNames,fillIconNames}=requirePackage('@idenflu/idf-ui-react/icons/names');
const result=await build({
  absWorkingDir:siteRoot,entryPoints:['pages/foundations/icons/icon-catalog.ts'],
  alias:publicAliases,bundle:true,write:false,format:'esm',platform:'node',
});
const catalog=await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].contents).toString('base64')}`);
const {catalogItem,iconExample,allIconsCategory,fallbackIconCategory,iconCategoryLabels,iconCategoriesOf,iconDescriptions,facilityLogisticsIconGroups,filterIcons,fillIconGroups,supportsFill}=catalog;

const sprite=await readFile(new URL('../../packages/react/assets/icons/icons.svg',import.meta.url),'utf8');
const names=[...sprite.matchAll(/<symbol\b[^>]*?\sid="([a-z0-9-]+)"/g)].map(match=>match[1]).sort();
const componentOf=name=>name.split('-').map(part=>part[0].toUpperCase()+part.slice(1)).join('')+'Icon';
const items=names.map(catalogItem);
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
  assert.equal(names.length,259);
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
  assert.deepEqual(search('pin'),['pin','pin-column-end','pin-column-start','pin-off']);
  assert.deepEqual(search('CalendarClockIcon'),['calendar-clock']);
  assert.deepEqual(search('BookmarkFillIcon'),['bookmark']);
  assert.deepEqual(search('forkliftICON'),['forklift']);
  assert.deepEqual(search('agv'),['agv']);
  assert.deepEqual(search('list-','데이터·화면'),['list-checks','list-expand','list-fold']);
});

test('the Fill comparison lists exactly the Fill drawings and the generated FillIconName type',async()=>{
  const fillSprite=await readFile(new URL('../../packages/react/assets/icons/icons-fill.svg',import.meta.url),'utf8');
  const fillSymbols=[...fillSprite.matchAll(/<symbol\b[^>]*?\sid="([a-z0-9-]+)"/g)].map(match=>match[1]).sort();
  const generated=await readFile(new URL('../../packages/react/src/icons/names.ts',import.meta.url),'utf8');
  const typed=generated.match(/export type FillIconName = ([^;]+);/)[1].split(' | ').map(value=>JSON.parse(value));
  assert.equal(fillIconNames.length,22);
  assert.equal(new Set(fillIconNames).size,22);
  assert.deepEqual(iconNames,names);
  assert.deepEqual(fillIconNames,fillSymbols);
  assert.deepEqual(fillIconGroups.flatMap(group=>group.names).sort(),fillIconNames);
  assert.deepEqual([...fillIconNames].sort(),typed);
  assert.deepEqual(fillIconGroups.map(group=>group.names.length),[4,1,5,5,4,3]);
  // Fill names are a subset of the outline catalog, which keeps its 259 names.
  for(const name of fillIconNames) assert.ok(names.includes(name),name);
  assert.equal(names.length,259);
  for(const name of ['circle-dashed','circle-dot','bell-dot','search']) assert.equal(supportsFill(name),false,name);
  assert.equal(supportsFill('bookmark'),true);
});

// #108: Korean names, synonyms and purposes find icons without knowing the English name.
test('Korean names, synonyms and purposes find the Fill and common icons once each',()=>{
  assert.deepEqual(search('북마크'),['bookmark']);
  assert.deepEqual(search('즐겨찾기'),['star']);
  assert.deepEqual(search('경고'),['warning']);
  assert.deepEqual(search('검색'),['search']);
  assert.deepEqual(search('좋아요'),['heart']);
  assert.deepEqual(search(' 좋아요 '),['heart']);
  // Every Fill icon has a Korean name, and that name finds the icon.
  for(const name of fillIconNames){
    const description=iconDescriptions[name];
    assert.ok(description?.label.trim(),`${name} label`);
    assert.ok(description.keywords.some(word=>/[가-힣]/.test(word)),`${name} Korean keyword`);
    for(const word of [description.label,...description.keywords]) assert.ok(search(word).includes(name),`${name}: ${word}`);
  }
  for(const name of ['search','plus','edit','trash','save','download','upload','x','check']) assert.ok(iconDescriptions[name]?.keywords.length,name);
  // Several words of one icon match the query, and a word shared by icons lists each icon once.
  assert.deepEqual(search('정렬'),['sort','sort-ascending','sort-descending']);
  assert.deepEqual(search('더 보기'),['more-horizontal','more-vertical']);
  for(const word of Object.values(iconDescriptions).flatMap(item=>[item.label,...item.keywords])){
    const found=search(word);
    assert.equal(new Set(found).size,found.length,word);
  }
});

test('Korean search combines with categories and the Fill list, and clearing the query restores the filter',()=>{
  const fillItems=items.filter(item=>supportsFill(item.name));
  const fillSearch=(query,category=allIconsCategory)=>filterIcons(fillItems,category,query).map(item=>item.name);
  assert.deepEqual(search('검색','탐색·화살표'),['search']);
  assert.deepEqual(search('검색','데이터·화면'),[]);
  assert.deepEqual(search('즐겨찾기','소통·미디어'),['star']);
  assert.deepEqual(fillSearch('검색'),[]);
  assert.deepEqual(fillSearch('search'),[]);
  assert.deepEqual(fillSearch('북마크'),['bookmark']);
  assert.deepEqual(fillSearch('경고'),['warning']);
  assert.deepEqual(fillSearch('경고','소통·미디어'),[]);
  assert.deepEqual(fillSearch('알림','소통·미디어'),['bell']);
  assert.deepEqual(fillSearch('필터'),['filter']);
  assert.deepEqual(search('필터'),['filter','filter-clear']);
  // An empty query returns the current filter list in its original order.
  assert.deepEqual(fillSearch(''),fillItems.map(item=>item.name));
  assert.deepEqual(fillSearch('','소통·미디어'),fillItems.map(item=>item.name).filter(name=>iconCategoriesOf(name).includes('소통·미디어')));
  assert.deepEqual(search('없는아이콘이름'),[]);
  assert.deepEqual(search('bookmark'),['bookmark']);
  assert.deepEqual(search('지게차'),['forklift']);
});

test('each catalog entry copies a standalone example for the chosen form and size',()=>{
  const icons=requirePackage('@idenflu/idf-ui-react/icons');
  for(const item of items) {
    const name=componentOf(item.name);
    for(const form of ['outline','fill']) {
      const component=form==='fill' && supportsFill(item.name) ? name.replace(/Icon$/, 'FillIcon') : name;
      assert.ok(icons[component],component);
      const code=iconExample(item,20,form);
      assert.ok(code.includes(`import { ${component} } from '@idenflu/idf-ui-react/icons';`));
      assert.ok(code.includes(`return <${component} size={20} />;`));
      assert.ok(!code.includes('/dynamic'));
    }
  }
});
