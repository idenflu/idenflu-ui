import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {packageModules,packageRequire,packageRoot,publicTypePaths,siteRoot} from './runtime.mjs';
import {exampleHookClasses,exampleStyles} from './complete-examples.mjs';

const ts=packageRequire('typescript');
export function checkCompleteExamples(examples) {
  const sources=new Map(Object.entries(examples).map(([route,code])=>[resolve(siteRoot,'dist/checked-examples',`${route.replaceAll('/','-')}.tsx`),code]));
  const options={strict:true,noEmit:true,skipLibCheck:true,target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,lib:['lib.es2020.d.ts','lib.dom.d.ts','lib.dom.iterable.d.ts'],baseUrl:packageRoot,paths:publicTypePaths,typeRoots:[resolve(packageModules,'@types')]};
  const host=ts.createCompilerHost(options),original=host.getSourceFile.bind(host);
  host.getSourceFile=(file,languageVersion,...args)=>sources.has(file) ? ts.createSourceFile(file,sources.get(file),languageVersion,true,ts.ScriptKind.TSX) : original(file,languageVersion,...args);
  const program=ts.createProgram([...sources.keys()],options,host);
  const errors=ts.getPreEmitDiagnostics(program);
  if(errors.length) throw new Error(ts.formatDiagnosticsWithColorAndContext(errors,{getCurrentDirectory:()=>siteRoot,getCanonicalFileName:file=>file,getNewLine:()=> '\n'}));
  return sources.size;
}

const definedClasses = css => new Set([...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map(match => match[1]));

// Class names written in className attributes and className properties, including the static
// parts of template literals and both branches of conditional expressions.
export function exampleClassNames(code) {
  const source=ts.createSourceFile('example.tsx',code,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const names=new Set();
  const add=text=>{ for(const token of text.split(/\s+/)) if(/^-?[_a-zA-Z][\w-]*$/.test(token)) names.add(token); };
  const strings=node=>{
    if(ts.isStringLiteral(node)||ts.isNoSubstitutionTemplateLiteral(node)) add(node.text);
    else if(ts.isTemplateExpression(node)) { add(node.head.text); for(const span of node.templateSpans) add(span.literal.text); }
    ts.forEachChild(node,strings);
  };
  const visit=node=>{
    const named=(ts.isJsxAttribute(node)||ts.isPropertyAssignment(node)) && node.name.getText(source)==='className';
    if(named && node.initializer) strings(node.initializer);
    ts.forEachChild(node,visit);
  };
  visit(source);
  return names;
}

// A copied example must look like the documented one: every class it renders is styled by the
// public styles.css or by the example's own style block.
export function checkExampleClasses(examples, packageCss=readFileSync(resolve(packageRoot,'dist/styles.css'),'utf8')) {
  const defined=new Set([...definedClasses(packageCss),...definedClasses(exampleStyles),...exampleHookClasses]);
  const missing=Object.entries(examples).flatMap(([route,code])=>[...exampleClassNames(code)].filter(name=>!defined.has(name)).map(name=>`${route}: ${name}`));
  if(missing.length) throw new Error(`복사 예제에 스타일이 없는 클래스가 있습니다.\n${missing.join('\n')}`);
  return Object.keys(examples).length;
}
