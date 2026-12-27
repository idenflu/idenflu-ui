import {test} from 'node:test';
import assert from 'node:assert/strict';
import {packageRequire,publicAliases,siteRoot} from '../scripts/runtime.mjs';

const {build}=packageRequire('esbuild');
const result=await build({
  stdin:{contents:'export * from "./theme-editor/library";export {defaultThemeSettings} from "./theme-editor/settings"',resolveDir:siteRoot},
  bundle:true,write:false,format:'esm',platform:'node',target:'es2020',alias:publicAliases,
});
const lib=await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
const defaults=lib.defaultThemeSettings;
const red={...defaults,name:'red',light:'#b60816',radius:4,density:'compact'};

/** A browser store in memory. refuse names the error setItem throws. */
function memory(raw) {
  const values=new Map(raw===undefined?[]:[[lib.libraryKey,raw]]);
  const store={
    refuse:'',
    getItem:key=>values.get(key)??null,
    setItem(key,value){if(store.refuse) throw Object.assign(new Error('refused'),{name:store.refuse});values.set(key,value);},
    removeItem:key=>{values.delete(key);},
  };
  return {store,access:()=>store,raw:()=>values.get(lib.libraryKey),keys:()=>[...values.keys()]};
}
const titles=access=>lib.readLibrary(access).themes.map(({title})=>title);
const at=minute=>new Date(Date.UTC(2026,11,26,1,minute));

test('a theme comes back by its name with every setting, newest first',()=>{
  const {access,keys}=memory();
  assert.deepEqual(lib.readLibrary(access),{status:'ready',themes:[],unreadable:[]});
  assert.ok(lib.saveTheme('  운영   화면 ',red,{access,now:at(1)}).ok);
  const second=lib.saveTheme('기본',defaults,{access,now:at(2)});
  assert.deepEqual(second.library,lib.readLibrary(access));
  assert.deepEqual(lib.readLibrary(access).themes,[
    {title:'기본',savedAt:at(2).toISOString(),settings:defaults},
    {title:'운영 화면',savedAt:at(1).toISOString(),settings:red},
  ]);
  // The tab's edit and the site's preferences live under other keys.
  assert.deepEqual(keys(),['idenflu-ui-saved-themes']);
});

test('a used name is refused until the saved version the reader saw is named',()=>{
  const {access,raw}=memory();
  lib.saveTheme('Brand 가',defaults,{access,now:at(1)});
  const before=raw();
  // Case, outer spaces and decomposed Hangul do not make another name.
  for(const title of ['Brand 가',' brand 가 ','BRAND  가'.normalize('NFD')]) {
    const refused=lib.saveTheme(title,red,{access,now:at(2)});
    assert.deepEqual([refused.ok,refused.reason,refused.theme.savedAt],[false,'exists',at(1).toISOString()]);
    assert.match(lib.failureText(refused),/덮어쓰기/);
  }
  assert.equal(raw(),before);
  // Another tab saved a newer version after the reader was asked.
  lib.saveTheme('Brand 가',{...defaults,radius:2},{access,now:at(3),replace:at(1).toISOString()});
  const stale=lib.saveTheme('Brand 가',red,{access,now:at(4),replace:at(1).toISOString()});
  assert.deepEqual([stale.ok,stale.theme.settings.radius],[false,2]);
  assert.ok(lib.saveTheme('Brand 가',red,{access,now:at(5),replace:at(3).toISOString()}).ok);
  assert.deepEqual(lib.readLibrary(access).themes,[{title:'Brand 가',savedAt:at(5).toISOString(),settings:red}]);
});

test('empty and long names are refused, and the count has a limit that overwriting does not meet',()=>{
  const {access,raw}=memory();
  for(const title of ['','   ','가'.repeat(lib.maxThemeTitle+1)]) assert.equal(lib.saveTheme(title,red,{access}).reason,'invalid');
  assert.equal(raw(),undefined);
  for(let index=0;index<lib.maxSavedThemes;index++) assert.ok(lib.saveTheme(`테마 ${index}`,red,{access,now:at(index)}).ok);
  assert.equal(lib.saveTheme('하나 더',red,{access}).reason,'limit');
  assert.ok(lib.saveTheme('테마 0',defaults,{access,replace:at(0).toISOString()}).ok);
  assert.equal(titles(access).length,lib.maxSavedThemes);
});

test('deleting removes one theme, and one already gone is reported',()=>{
  const {access}=memory();
  for(const [index,title] of ['가','나','다'].entries()) lib.saveTheme(title,red,{access,now:at(index)});
  assert.ok(lib.deleteTheme('나',access).ok);
  assert.deepEqual(titles(access),['다','가']);
  assert.equal(lib.deleteTheme('나',access).reason,'missing');
  assert.deepEqual(titles(access),['다','가']);
});

test('a refused write keeps what was saved and says why',()=>{
  const {store,access,raw}=memory();
  lib.saveTheme('가',red,{access,now:at(1)});
  const before=raw();
  for(const [name,reason] of [['QuotaExceededError','full'],['NS_ERROR_DOM_QUOTA_REACHED','full'],['SecurityError','blocked']]) {
    store.refuse=name;
    for(const refused of [lib.saveTheme('나',red,{access}),lib.deleteTheme('가',access)]) {
      assert.deepEqual([refused.ok,refused.reason],[false,reason]);
      assert.ok(lib.failureText(refused).length>10);
    }
    assert.equal(raw(),before);
  }
  const blocked=()=>{throw Object.assign(new Error('denied'),{name:'SecurityError'});};
  assert.deepEqual(lib.readLibrary(blocked),{status:'blocked'});
  for(const refused of [lib.saveTheme('가',red,{access:blocked}),lib.deleteTheme('가',blocked),lib.clearLibrary(blocked)]) assert.equal(refused.reason,'blocked');
});

test('damaged text is kept and never written over until it is cleared',()=>{
  for(const raw of ['{','null','[]','"text"','{"themes":[]}','{"schemaVersion":2,"themes":[]}','{"schemaVersion":1,"themes":{}}','']) {
    const {access,raw:now}=memory(raw);
    const library=lib.readLibrary(access);
    assert.deepEqual(library,{status:'damaged',raw},raw);
    assert.equal(lib.backupText(library),raw);
    assert.equal(lib.saveTheme('가',red,{access}).reason,'damaged');
    assert.equal(lib.deleteTheme('가',access).reason,'damaged');
    assert.equal(now(),raw);
    assert.ok(lib.clearLibrary(access).ok);
    assert.ok(lib.saveTheme('가',red,{access}).ok);
  }
});

test('one bad entry does not hide the others, and stays until it is removed on purpose',()=>{
  const good={title:'가',savedAt:at(1).toISOString(),settings:{brand:{name:'red',light:{'--ids-primary':'#b60816'}},density:'compact'}};
  const bad=[
    null,'text',{...good,title:''},{...good,title:3},{...good,title:'나',savedAt:'어제'},{...good,title:'다',settings:null},
    {...good,title:'라',settings:{brand:{name:'red',light:{'--ids-primary':'url(https://example.com)'}}}},
    {...good,title:'마',settings:{brand:{name:'}body{display:none'}}},
    // A second entry of one name: the first keeps it.
    {...good,settings:{brand:{name:'blue'}}},
  ];
  const {access}=memory(JSON.stringify({schemaVersion:1,themes:[good,...bad]}));
  const library=lib.readLibrary(access);
  assert.deepEqual(library.themes.map(({title,settings})=>[title,settings.light,settings.density]),[['가','#b60816','compact']]);
  assert.deepEqual(library.unreadable,bad);
  assert.deepEqual(JSON.parse(lib.backupText(library)),bad);
  lib.saveTheme('바',defaults,{access,now:at(2)});
  lib.deleteTheme('가',access);
  // The duplicate becomes readable once the name is free; the rest is untouched.
  const left=lib.readLibrary(access);
  assert.deepEqual(left.themes.map(({title,settings})=>[title,settings.name]),[['바','my-brand'],['가','blue']]);
  assert.deepEqual(left.unreadable,bad.slice(0,-1));
  assert.ok(lib.dropUnreadable(access).ok);
  assert.deepEqual([titles(access),lib.readLibrary(access).unreadable],[['바','가'],[]]);
});
