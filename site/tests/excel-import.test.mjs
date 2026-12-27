import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {crc32,deflateRawSync} from 'node:zlib';
import {packageRequire,packageRoot,siteRoot} from '../scripts/runtime.mjs';

// The .xlsx reader and row rules of the excel-import template, on files built here byte by byte.
const {build}=packageRequire('esbuild');
const {JSDOM}=packageRequire('jsdom');
const dom=new JSDOM('');
globalThis.DOMParser=dom.window.DOMParser;
const temporary=await mkdtemp(join(tmpdir(),'idf-ui-excel-import-'));
after(async()=>{await rm(temporary,{recursive:true,force:true});dom.window.close();});
const root=join(siteRoot,'templates/excel-import');
const bundled=await build({
  stdin:{contents:['xlsx','rules','samples','data','api'].map(name=>`export * from './${name}';`).join('\n'),resolveDir:root,loader:'ts'},
  bundle:true,write:false,format:'esm',platform:'node',
  // The samples need only the workbook writer of the package, which has no build step.
  alias:{'@idenflu/idf-ui-react':join(packageRoot,'src/components/data-grid/data-grid-xlsx.ts')},
});
await writeFile(join(temporary,'template.mjs'),bundled.outputFiles[0].text);
const {openWorkbook,WorkbookError,limits,columnName,samples,guessHeader,guessMapping,checkMapping,normalize,toImportRows,issuesOf,departments,createAssetsApi}=
  await import(pathToFileURL(join(temporary,'template.mjs')).href);

/** A ZIP as Excel writes it: deflated parts. change edits the fields of one entry. */
function zip(parts,{method=8,change=()=>({})}={}) {
  const local=[],central=[];
  let offset=0;
  for(const [name,text] of parts) {
    const data=Buffer.from(text),packed=method===8?deflateRawSync(data):data,path=Buffer.from(name);
    const entry={flags:0x0800,method,crc:crc32(data),size:data.length,...change(name,data)};
    const common=Buffer.alloc(26);
    common.writeUInt16LE(20,0);common.writeUInt16LE(entry.flags,2);common.writeUInt16LE(entry.method,4);
    common.writeUInt32LE(entry.crc,10);common.writeUInt32LE(packed.length,14);common.writeUInt32LE(entry.size,18);common.writeUInt16LE(path.length,22);
    const tail=Buffer.alloc(14);
    tail.writeUInt32LE(offset,10);
    local.push(Buffer.from('504b0304','hex'),common,path,packed);
    central.push(Buffer.from('504b01021400','hex'),common,tail,path);
    offset+=30+path.length+packed.length;
  }
  const directory=Buffer.concat(central),end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(parts.length,8);end.writeUInt16LE(parts.length,10);
  end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);
  return new Blob([Buffer.concat([...local,directory,end])]);
}
const main='http://schemas.openxmlformats.org/spreadsheetml/2006/main',office='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const relations=items=>`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items.map(([id,type,target])=>`<Relationship Id="${id}" Type="${office}/${type}" Target="${target}"/>`).join('')}</Relationships>`;
const worksheet=rows=>`<worksheet xmlns="${main}"><sheetData>${rows}</sheetData></worksheet>`;
const visible={자산:worksheet('<row r="1"><c r="A1"><v>1</v></c></row>')};
/** sheets: name to worksheet XML. A name starting with ! is hidden. */
function parts({sheets=visible,strings='',formats='',styles='',properties='',extra=[]}={}) {
  const names=Object.keys(sheets);
  return [
    ['[Content_Types].xml','<Types/>'],
    ['_rels/.rels',relations([['rId1','officeDocument','/xl/workbook.xml']])],
    ['xl/workbook.xml',`<workbook xmlns="${main}" xmlns:r="${office}">${properties}<sheets>${names.map((name,index)=>`<sheet name="${name.replace('!','')}" sheetId="${index+1}"${name.startsWith('!')?' state="hidden"':''} r:id="rId${index+1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels',relations([...names.map((_,index)=>[`rId${index+1}`,'worksheet',`worksheets/sheet${index+1}.xml`]),['s','sharedStrings','sharedStrings.xml'],['f','styles','styles.xml']])],
    ['xl/sharedStrings.xml',`<sst xmlns="${main}">${strings}</sst>`],
    ['xl/styles.xml',`<styleSheet xmlns="${main}"><numFmts>${formats}</numFmts><cellStyleXfs><xf numFmtId="14"/></cellStyleXfs><cellXfs>${styles||'<xf numFmtId="0"/>'}</cellXfs></styleSheet>`],
    ...names.map((name,index)=>[`xl/worksheets/sheet${index+1}.xml`,sheets[name]]),
    ...extra,
  ];
}
const texts=row=>row.cells.map(cell=>cell.text);
const readFirst=async options=>{const book=await openWorkbook(zip(parts(options)));return book.read(book.sheets[0]);};
const rejects=(work,message)=>assert.rejects(work,error=>{
  assert.ok(error instanceof WorkbookError,String(error?.stack??error));
  assert.match(error.message,message);
  return true;
});

test('shared, inline and formula strings are read with their escapes, without phonetic guides',async()=>{
  const [row]=await readFirst({
    strings:'<si><t xml:space="preserve"> 책상 &amp; 의자 </t></si><si><r><t>굵은 </t></r><r><rPr><b/></rPr><t>글자</t></r><rPh sb="0" eb="1"><t>발음</t></rPh></si><si><t>_x005F_x000D_</t></si>',
    sheets:{자산:worksheet('<row r="3"><c r="A3" t="s"><v>0</v></c><c r="B3" t="s"><v>1</v></c><c r="C3" t="s"><v>2</v></c><c r="E3" t="inlineStr"><is><t>직접</t></is></c><c r="F3" t="str"><f>A3</f><v>결과</v></c><c r="G3" t="b"><v>1</v></c></row>')},
  });
  assert.equal(row.line,3);
  assert.deepEqual(texts(row),[' 책상 & 의자 ','굵은 글자','_x000D_','','직접','결과','TRUE']);
});

test('numbers become dates only when their format says so, in both date systems',async()=>{
  const options={
    formats:'<numFmt numFmtId="164" formatCode="yyyy&quot;년&quot; m&quot;월&quot; d&quot;일&quot;;@"/><numFmt numFmtId="165" formatCode="[$₩-412]#,##0&quot;days&quot;"/><numFmt numFmtId="166" formatCode="h:mm"/>',
    styles:['0','14','164','165','166'].map(id=>`<xf numFmtId="${id}"/>`).join(''),
    sheets:{자산:worksheet('<row r="1"><c r="A1" s="1"><v>46357</v></c><c r="B1" s="2"><v>46357.75</v></c><c r="C1" s="3"><v>46357</v></c><c r="D1" s="4"><v>0.75</v></c><c r="E1" s="1"><v>1</v></c><c r="F1"><v>0.30000000000000004</v></c><c r="G1"><v>1.29E6</v></c><c r="H1" t="d"><v>2026-12-01T00:00:00</v></c></row>')},
  };
  const serial=(Date.UTC(2026,11,1)-Date.UTC(1899,11,30))/86_400_000;
  assert.equal(serial,46357);
  assert.deepEqual(texts((await readFirst(options))[0]),['2026-12-01','2026-12-01','46357','18:00','1900-01-01','0.3','1290000','2026-12-01']);
  const [from1904]=await readFirst({...options,properties:'<workbookPr date1904="1"/>',sheets:{자산:worksheet('<row><c s="1"><v>44895</v></c></row>')}});
  assert.deepEqual(texts(from1904),['2026-12-01']);
});

test('a formula without a stored result and an error value explain themselves; blank rows are skipped',async()=>{
  const rows=await readFirst({sheets:{자산:worksheet('<row r="1"><c r="A1"><f>1+1</f></c><c r="B1" t="e"><f>1/0</f><v>#DIV/0!</v></c></row><row r="2"><c r="A2" s="0"/></row><row r="9"><c><v>9</v></c><c><v>10</v></c></row>')}});
  assert.deepEqual(rows.map(row=>row.line),[1,9]);
  assert.match(rows[0].cells[0].problem,/수식의 결과/);
  assert.match(rows[0].cells[1].problem,/#DIV\/0!/);
  assert.deepEqual(texts(rows[1]),['9','10']);
});

test('visible sheets are offered in order and an empty one leaves the others readable',async()=>{
  const book=await openWorkbook(zip(parts({sheets:{안내:worksheet(''),'!숨김':worksheet(''),자산:visible.자산}}),{method:0}));
  assert.deepEqual(book.sheets,['안내','자산']);
  await rejects(()=>book.read('안내'),/값이 없습니다/);
  assert.deepEqual(texts((await book.read('자산'))[0]),['1']);
  await rejects(()=>openWorkbook(zip(parts({sheets:{'!숨김':worksheet('')}}))),/시트가 없습니다/);
});

test('the row and column limits include the title row',async()=>{
  const rows=count=>worksheet(Array.from({length:count},(_,index)=>`<row r="${index+1}"><c r="A${index+1}"><v>1</v></c></row>`).join(''));
  assert.equal((await readFirst({sheets:{자산:rows(limits.rows)}})).length,limits.rows);
  await rejects(()=>readFirst({sheets:{자산:rows(limits.rows+1)}}),/500행까지/);
  assert.equal(columnName(limits.columns),'AY');
  await rejects(()=>readFirst({sheets:{자산:worksheet('<row r="1"><c r="AY1"><v>1</v></c></row>')}}),/50개까지/);
  // Formatting alone does not count.
  assert.deepEqual(texts((await readFirst({sheets:{자산:worksheet('<row r="1"><c r="A1"><v>1</v></c><c r="XFD1" s="0"/></row>')}}))[0]),['1']);
});

test('other formats and locked files say what to do',async()=>{
  await rejects(()=>openWorkbook(new Blob([])),/빈 파일/);
  await rejects(()=>openWorkbook(new Blob([Buffer.from('d0cf11e0a1b11ae1','hex')])),/\.xls이거나 암호/);
  await rejects(()=>openWorkbook(new Blob(['자산번호,자산명'])),/엑셀 파일이 아닙니다/);
  await rejects(()=>openWorkbook(new Blob([new Uint8Array(limits.bytes+1)])),/2MB까지/);
  await rejects(()=>openWorkbook(zip([['a.txt','x']])),/통합 문서가 아닙니다/);
  await rejects(()=>openWorkbook(zip([['_rels/.rels',relations([['1','officeDocument','word/document.xml']])],['word/document.xml','<document/>']])),/통합 문서가 아닙니다/);
  await rejects(()=>openWorkbook(zip([['_rels/.rels',relations([['1','officeDocument','xl/workbook.bin']])],['xl/workbook.bin','x']])),/xlsb/);
  await rejects(()=>openWorkbook(zip(parts(),{change:()=>({flags:1})})),/암호가 걸린/);
});

test('damaged and hostile archives stop with one readable reason',async()=>{
  const book='xl/workbook.xml',only=change=>({change:(name,data)=>name===book?change(data):{}});
  const whole=Buffer.from(await zip(parts()).arrayBuffer());
  for(const cut of [10,200,whole.length-10]) await rejects(()=>openWorkbook(new Blob([whole.subarray(0,cut)])),/손상/);
  await rejects(()=>openWorkbook(zip(parts(),only(()=>({crc:1})))),/손상/);
  await rejects(()=>openWorkbook(zip(parts(),only(()=>({method:12})))),/손상/);
  // The size in the directory must hold: larger content stops while it unpacks.
  await rejects(()=>openWorkbook(zip(parts(),only(data=>({size:data.length-1})))),/손상/);
  await rejects(()=>openWorkbook(zip(parts(),only(data=>({size:data.length+1})))),/손상/);
  await rejects(()=>openWorkbook(zip(parts(),only(()=>({size:limits.part+1})))),/10MB를 넘습니다/);
  await rejects(()=>openWorkbook(zip([...parts(),['XL/workbook.xml','<workbook/>']])),/손상/);
  await rejects(()=>openWorkbook(zip(Array.from({length:limits.parts+1},(_,index)=>[`${index}`,'']))),/복잡/);
  await rejects(()=>openWorkbook(zip(parts().map(([name,text])=>[name,name===book?'<workbook>':text]))),/손상/);
  await rejects(()=>openWorkbook(zip(parts().map(([name,text])=>[name,name===book?`<!DOCTYPE workbook [<!ENTITY a "a">]>${text}`:text]))),/손상/);
  for(const rows of ['<row r="2"/><row r="2"/>','<row r="0"/>','<row r="1"><c r="1A"><v>1</v></c></row>','<row r="1"><c r="A1" t="s"><v>5</v></c></row>','<row r="1"><c r="A1"><v>글자</v></c></row>'])
    await rejects(()=>readFirst({sheets:{자산:worksheet(rows)}}),/손상/);
});

test('a small file that unpacks beyond its stated size is stopped before it is all read',async t=>{
  const strings='xl/sharedStrings.xml',Native=globalThis.DecompressionStream;
  const file=zip(parts().map(([name,text])=>[name,name===strings?' '.repeat(24*1024*1024):text]),{change:name=>name===strings?{size:1000}:{}});
  assert.ok(file.size<limits.bytes);
  let unpacked=0;
  t.after(()=>{globalThis.DecompressionStream=Native;});
  globalThis.DecompressionStream=class {
    constructor(format) {
      const {writable,readable}=new Native(format);
      this.writable=writable;
      this.readable=readable.pipeThrough(new TransformStream({transform(chunk,controller){unpacked+=chunk.length;controller.enqueue(chunk);}}));
    }
  };
  await rejects(()=>openWorkbook(file),/손상/);
  assert.ok(unpacked<16*1024*1024,`${unpacked} bytes`);
});

const readSample=async index=>{
  const book=await openWorkbook(new Blob([samples[index].create()]));
  const rows=await book.read(book.sheets[0]),header=guessHeader(rows);
  return {rows,header,mapping:guessMapping(header)};
};

test('the clean sample maps itself and passes every check',async()=>{
  const {rows,header,mapping}=await readSample(0);
  assert.equal(header.line,1);
  assert.deepEqual(checkMapping(mapping),[]);
  const items=toImportRows(rows,header.line,mapping,'a');
  assert.equal(items.length,4);
  assert.ok([...issuesOf(items,departments).values()].every(issues=>issues.length===0));
  assert.deepEqual(items[0].values,{assetNo:'IT-2026-051',name:'16인치 노트북',category:'노트북',department:'플랫폼팀',acquiredOn:'2026-12-01',price:'2890000',memo:''});
});

test('the mixed sample finds the title row below a heading and asks for the unknown column',async()=>{
  const {rows,header,mapping}=await readSample(1);
  assert.equal(header.line,2);
  assert.deepEqual(checkMapping(mapping).map(issue=>issue.field),['department']);
  assert.match(checkMapping({...mapping,department:mapping.name})[0].message,/자산명에 이미/);
  const items=toImportRows(rows,2,{...mapping,department:'2'},'a');
  const issues=issuesOf(items,departments);
  assert.deepEqual(items.map(({line})=>[line,issues.get(line).map(issue=>issue.field).join()]),[[3,'assetNo'],[4,'name'],[5,'category'],[6,'acquiredOn'],[7,'assetNo'],[8,''],[9,''],[10,'']]);
  assert.match(issues.get(3)[0].message,/^7행과/);
  assert.equal(items[4].values.price,'1290000');
  assert.equal(items[4].values.acquiredOn,'2026-11-03');
  // Fixing one of two equal numbers clears both rows.
  const fixed=items.map(row=>row.line===7?{...row,values:{...row.values,assetNo:'IT-2026-044'}}:row);
  assert.deepEqual([3,7].map(line=>issuesOf(fixed,departments).get(line)),[[],[]]);
});

test('only clear spellings are normalized, and the unread reason comes before the format',()=>{
  const values={assetNo:' it-2026-001 ',name:' 책상 ',category:'가구',department:'영업팀',acquiredOn:'2026년 3월 9일',price:'₩1,250,000',memo:''};
  assert.deepEqual(normalize(values),{...values,assetNo:'IT-2026-001',name:'책상',acquiredOn:'2026-03-09',price:'1250000'});
  assert.equal(normalize({...values,acquiredOn:'3/9/26',price:'약 100만'}).acquiredOn,'3/9/26');
  const header={line:1,cells:['자산번호','취득가'].map(text=>({text}))};
  const [row]=toImportRows([header,{line:2,cells:[{text:'IT-2026-001'},{text:'#N/A',problem:'수식 오류'}]}],1,guessMapping(header),'a');
  assert.equal(issuesOf([row],departments).get(2).find(issue=>issue.field==='price').message,'수식 오류');
});

test('the server refuses known numbers and registers a repeated request once',async()=>{
  const api=createAssetsApi(false),{rows,header,mapping}=await readSample(0);
  const items=toImportRows(rows,header.line,mapping,'a').map(({key,line,values})=>({key,line,values}));
  items[1]={...items[1],values:{...items[1].values,assetNo:'IT-2026-012'}};
  assert.deepEqual(Object.keys(await api.check(items)),['3']);
  const first=await api.register(items);
  assert.equal(first.assets.length,7);
  assert.match(first.rejected[3][0].message,/이미 등록된/);
  const again=await api.register(items);
  assert.equal(again.assets.length,7);
  assert.deepEqual(Object.keys(again.rejected),['3']);
});
