import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {basename,dirname,relative,resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {requirePackage} from '../scripts/runtime.mjs';
import {undeclaredTokens} from '../../packages/react/scripts/check-styles.mjs';

const ts=requirePackage('typescript');
const root=fileURLToPath(new URL('../..',import.meta.url));
const pages=resolve(root,'site/pages');
const packageSource=resolve(root,'packages/react/src');

/**
 * #237: the reference tables hold the public CSS variables. Each default they state is
 * compared with the package CSS, and every default in the CSS has to be stated somewhere.
 */
// Variables the package declares on the root or writes itself, so check-styles does not list them.
const declared=['--control-radius','--focus','--control-base-height','--font-size-base','--line-height-base','--space-unit','--font-family-body','--dialog-size'];
const publicVariables=[...undeclaredTokens.filter(entry=>entry.kind==='public').flatMap(entry=>entry.names),...declared];
// Grid reads its breakpoints in TypeScript because container styles cannot use variables.
const breakpoints=publicVariables.filter(name=>name.startsWith('--grid-breakpoint-'));
/** The stylesheet that defines the default. Toast and code blocks reuse button variables with values of their own. */
const ownerOf=name=>({'--icon-size':'select','--badge':'badge','--button':'button','--chart':'chart','--chip':'chip','--dialog':'dialog','--field':'field','--link':'link','--spinner':'spinner','--toast':'toast'})[name==='--icon-size' ? name : name.match(/^--[a-z]+/)[0]];
const colors=['neutral','info','primary','secondary','success','warning','danger','inverse','inherit'];

const files=async (folder,pattern)=>(await readdir(folder,{recursive:true})).filter(name=>pattern.test(name)).map(name=>resolve(folder,name)).sort();
const normalize=value=>value.replace(/\s+/g,' ').replace(/\( /g,'(').replace(/ \)/g,')').trim().toLowerCase();

/** Values, such as a token, a hex color, a length or a CSS keyword, written in a default. */
const literals=text=>[...text.matchAll(/--[a-z_][\w-]*|#[0-9a-f]{3,8}\b|(?<![\w.-])\d*\.?\d+(?:px|rem|ms|%)|\b(?:transparent|currentcolor|fit-content)\b|^0$/gi)].map(match=>match[0].toLowerCase());

/** `var(--name, fallback)` of a public variable, with the selector that reads it. */
function readStyles(sheets) {
  const fallbacks=new Map(), declarations=new Map();
  for(const {file,text} of sheets) {
    const css=text.replace(/\/\*[\s\S]*?\*\//g,comment=>' '.repeat(comment.length));
    const selectors=[]; let start=0;
    for(let index=0;index<css.length;index+=1) {
      const character=css[index];
      if(character==='{') { selectors.push(css.slice(start,index).trim()); start=index+1; }
      else if(character==='}') { selectors.pop(); start=index+1; }
      else if(character===';') start=index+1;
      if(!css.startsWith('--',index) || /[\w-]/.test(css[index-1] ?? '')) continue;
      const name=css.slice(index).match(/^--[\w-]+/)[0];
      const rest=css.slice(index+name.length);
      const separator=rest.match(/^\s*([:,])/);
      const inside=/var\(\s*$/.test(css.slice(Math.max(0,index-60),index));
      if(!separator || (separator[1]===',')!==inside) continue;
      let depth=0, end=separator[0].length;
      for(;end<rest.length;end+=1) {
        if(rest[end]==='(') depth+=1;
        else if(rest[end]===')' && --depth<0) break;
        else if(!inside && depth===0 && /[;}]/.test(rest[end])) break;
      }
      const target=inside ? fallbacks : declarations;
      if(!target.has(name)) target.set(name,[]);
      target.get(name).push({value:normalize(rest.slice(separator[0].length,end)),file,selector:selectors.join(' '),nested:inside && /var\(\s*--(?!_)[\w-]+\s*,\s*var\(\s*$/.test(css.slice(start,index))});
    }
  }
  return {fallbacks,declarations};
}

/** Every literal a default can lead to, following the tokens it names. */
function closure(value,declarations,seen=new Set()) {
  const found=new Set();
  for(const literal of literals(value)) {
    found.add(literal);
    if(!literal.startsWith('--') || seen.has(literal)) continue;
    seen.add(literal);
    for(const entry of declarations.get(literal) ?? []) for(const next of closure(entry.value,declarations,seen)) found.add(next);
  }
  return found;
}

/** Defaults a reader has to find in the documents: a token or a value read directly. */
function expectedDefaults(name,{fallbacks,declarations}) {
  const owner=ownerOf(name), groups=[];
  const plain=value=>/^var\(--[\w-]+(?:, .*)?\)$/.test(value) || /^(?:#[0-9a-f]+|[\d.]+(?:px|rem|ms)?|transparent|currentcolor|fit-content)$/.test(value);
  const add=value=>{
    if(!plain(value)) return;
    const token=value.match(/^var\((--[\w-]+)/)?.[1];
    if(!token) { groups.push(new Set([value])); return; }
    // A palette step is documented by its color value, a shared role by its name.
    if(!token.startsWith('--_') && !token.startsWith('--color-')) { groups.push(new Set([token])); return; }
    const values=[...new Set((declarations.get(token) ?? []).map(entry=>entry.value))];
    // A private step declared for each color is described in words.
    if(token.startsWith('--_')) { if(values.length<=3) values.forEach(add); return; }
    groups.push(new Set([token,...closure(token,declarations)]));
  };
  // A default inside another variable's fallback, such as --button-text in --button-text-pressed, belongs to that row.
  const own=(fallbacks.get(name) ?? []).filter(entry=>!entry.nested).filter(entry=>!owner || basename(dirname(entry.file))===owner);
  own.forEach(entry=>add(entry.value));
  if(!fallbacks.has(name)) (declarations.get(name) ?? []).forEach(entry=>add(entry.value));
  return groups;
}

/** Table rows such as ['--field-bg', 'CSS 변수', '--surface-raised', '…'] in the page sources. */
async function documentedRows() {
  const rows=[];
  for(const file of await files(pages,/\.tsx?$/)) {
    const source=ts.createSourceFile(file,await readFile(file,'utf8'),ts.ScriptTarget.Latest,true,file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const visit=node=>{
      if(ts.isArrayLiteralExpression(node) && node.elements.length>=3 && node.elements.every(ts.isStringLiteralLike) && node.elements[0].text.startsWith('--')) {
        const cells=node.elements.map(element=>element.text);
        rows.push({file:relative(root,file),names:cells[0].split(/\s*[/·]\s*/),initial:cells.length>3 ? cells[2] : cells[1],text:cells.slice(1).join(' ')});
      }
      ts.forEachChild(node,visit);
    };
    visit(source);
  }
  return rows;
}

/** Problems between the documented rows and the package styles. */
function compare(rows,styles) {
  const problems=[];
  const allowedFor=name=>{
    const allowed=new Set();
    for(const entry of [...(styles.fallbacks.get(name) ?? []),...(styles.fallbacks.has(name) ? [] : styles.declarations.get(name) ?? [])]) {
      for(const literal of closure(entry.value,styles.declarations)) allowed.add(literal);
      if(entry.value==='0') allowed.add('0');
    }
    return allowed;
  };
  for(const row of rows) {
    const names=row.names.filter(name=>publicVariables.includes(name) && !breakpoints.includes(name));
    if(!names.length) continue;
    const parts=row.initial.split(' / ');
    for(const [index,name] of row.names.entries()) {
      if(!names.includes(name)) continue;
      const initial=parts.length===row.names.length ? parts[index] : row.initial;
      const allowed=allowedFor(name);
      for(const literal of literals(initial)) if(!allowed.has(literal)) problems.push(`${row.file}: ${name}의 기본값 ${literal}이 패키지 CSS에 없습니다.`);
      for(const [,color,token] of initial.matchAll(/(?<![\w-])([a-z]+) (--[a-z][\w-]*|transparent|currentColor)/g)) {
        if(!colors.includes(color)) continue;
        const entries=(styles.fallbacks.get(name) ?? []).filter(entry=>entry.selector.includes(`-${color}`));
        if(!entries.some(entry=>closure(entry.value,styles.declarations).has(token.toLowerCase()))) problems.push(`${row.file}: ${name}의 ${color} 기본값이 ${token}이 아닙니다.`);
      }
    }
  }
  for(const name of publicVariables.filter(item=>!breakpoints.includes(item))) {
    const own=rows.filter(row=>row.names.includes(name));
    if(!own.length) { problems.push(`${name}을 설명하는 표가 없습니다.`); continue; }
    const written=new Set(own.flatMap(row=>literals(`${row.initial} ${row.text}`)));
    if(own.some(row=>row.initial.split(' / ').includes('0'))) written.add('0');
    for(const group of expectedDefaults(name,styles)) if(![...group].some(literal=>written.has(literal))) problems.push(`${name}의 기본값 ${[...group][0]}을 설명한 표가 없습니다.`);
  }
  return problems;
}

const sheets=await Promise.all((await files(packageSource,/\.css$/)).map(async file=>({file,text:await readFile(file,'utf8')})));
const rows=await documentedRows();

test('documented defaults of public CSS variables match the package styles',()=>{
  assert.deepEqual(compare(rows,readStyles(sheets)),[]);
});

test('Grid breakpoints in the Grid document match the values Grid reads',async()=>{
  const source=await readFile(resolve(packageSource,'components/grid/use-grid-breakpoint.ts'),'utf8');
  const minimum=source.match(/const minimum = \{([^}]*)\}/)[1];
  assert.equal(breakpoints.length,4);
  for(const name of breakpoints) {
    const value=minimum.match(new RegExp(`\\b${name.slice(-2)}: (\\d+)`))[1];
    const own=rows.filter(row=>row.names.includes(name));
    assert.ok(own.length,`${name}을 설명하는 표가 없습니다.`);
    for(const row of own) assert.equal(row.initial,`${value}rem`,`${row.file}: ${name}`);
  }
});

test('a changed default or a changed document is reported',()=>{
  const changed=(file,from,to)=>sheets.map(sheet=>{
    if(!sheet.file.endsWith(file)) return sheet;
    assert.ok(sheet.text.includes(from),`${file}: ${from}`);
    return {...sheet,text:sheet.text.replaceAll(from,to)};
  });
  const report=next=>compare(rows,readStyles(next)).join('\n');
  assert.match(report(changed('button/button.css','var(--button-bg, var(--danger))','var(--button-bg, var(--danger-dark))')),/--button-bg의 (danger )?기본값/);
  assert.match(report(changed('styles/shared.css','--_field-border: var(--color-neutral-450)','--_field-border: var(--color-neutral-400)')),/--field-border의 기본값 #939393/);
  assert.match(report(changed('spinner/spinner.css','1000ms','900ms')),/--spinner-duration의 기본값 1000ms/);
  const edited=rows.map(row=>row.names[0]==='--badge-text' ? {...row,initial:row.initial.replace('info --info','info --success')} : row);
  assert.match(compare(edited,readStyles(sheets)).join('\n'),/--badge-text의 info 기본값이 --success이 아닙니다/);
  assert.match(compare(rows.filter(row=>!row.names.includes('--chart-grid')),readStyles(sheets)).join('\n'),/--chart-grid을 설명하는 표가 없습니다/);
});
