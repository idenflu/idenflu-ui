import {readFile,readdir} from 'node:fs/promises';
import {join,relative} from 'node:path';
import {packageRequire,siteRoot} from './runtime.mjs';

const ts=packageRequire('typescript');
// Generated output, tooling and tests are not documentation sources.
const ignoredDirectories=new Set(['dist','scripts','tests','node_modules']);
const publicImport=/\bfrom\s+['"]@idenflu\/idf-ui-react(?:\/icons(?:\/(?:dynamic|names))?)?['"]/;
const exportDeclaration=/^export\s/m;
// A copied module imports the public package and exports what the reader pastes into an app.
export const isCopiedModule=code=>publicImport.test(code) && exportDeclaration.test(code);

async function* sourceFiles(directory) {
  for(const entry of await readdir(directory,{withFileTypes:true})) {
    const path=join(directory,entry.name);
    if(entry.isDirectory()) { if(!ignoredDirectories.has(entry.name)) yield* sourceFiles(path); }
    else if(/\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')) yield path;
  }
}

// A self-contained demo is also its copy source. Only the consuming app needs
// the stylesheet import, as the documentation shell already loads it.
export async function collectDemoSources() {
  const root=join(siteRoot,'pages');
  const sources={};
  for await(const file of sourceFiles(root)) {
    if(!file.endsWith('.example.tsx')) continue;
    // Component demos keep their short key; others start with their folder, such as patterns/save-form/.
    const key=relative(root,file).replaceAll('\\','/').replace(/^components\//,'').replace(/\.example\.tsx$/,'');
    sources[key]="import '@idenflu/idf-ui-react/styles.css';\n"+(await readFile(file,'utf8')).trimEnd();
  }
  return sources;
}

// Resolves the string a CodeBlock or an example frame receives: literals, templates whose
// substitutions name constants in the same file, string concatenation and JSON.stringify.
function evaluator(source,root) {
  const constants=new Map();
  for(const statement of source.statements) {
    if(!ts.isVariableStatement(statement) || !(statement.declarationList.flags & ts.NodeFlags.Const)) continue;
    for(const declaration of statement.declarationList.declarations) if(ts.isIdentifier(declaration.name) && declaration.initializer) constants.set(declaration.name.text,declaration.initializer);
  }
  const evaluate=(node,seen=new Set())=>{
    if(ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
    if(ts.isTemplateExpression(node)) return node.head.text+node.templateSpans.map(span=>evaluate(span.expression,seen)+span.literal.text).join('');
    if(ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) return evaluate(node.expression,seen);
    if(ts.isBinaryExpression(node) && node.operatorToken.kind===ts.SyntaxKind.PlusToken) return evaluate(node.left,seen)+evaluate(node.right,seen);
    if(ts.isIdentifier(node) && constants.has(node.text) && !seen.has(node.text)) return evaluate(constants.get(node.text),new Set([...seen,node.text]));
    if(ts.isCallExpression(node) && node.arguments.length===1 && node.expression.getText(source)==='JSON.stringify') return JSON.stringify(evaluate(node.arguments[0],seen));
    const {line}=source.getLineAndCharacterOfPosition(node.getStart(source));
    throw new Error(`복사 예제 문자열을 해석할 수 없습니다: ${relative(root,source.fileName)}:${line+1} ${node.getText(source).slice(0,80)}`);
  };
  return evaluate;
}

/** Copy-ready modules written inline in docs site pages, keyed by `file:line`. */
export async function collectInlineExamples(root=siteRoot) {
  const examples={};
  for await(const file of sourceFiles(root)) {
    const text=await readFile(file,'utf8');
    if(!publicImport.test(text)) continue;
    const source=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const evaluate=evaluator(source,root);
    const visit=node=>{
      const literal=ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node);
      if(literal && isCopiedModule(ts.isTemplateExpression(node) ? node.getText(source) : node.text)) {
        const {line}=source.getLineAndCharacterOfPosition(node.getStart(source));
        const code=evaluate(node);
        if(isCopiedModule(code)) examples[`${relative(root,file).replaceAll('\\','/')}:${line+1}`]=code;
        return;
      }
      ts.forEachChild(node,visit);
    };
    visit(source);
  }
  return examples;
}
