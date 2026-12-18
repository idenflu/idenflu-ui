import {readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {packageRequire,studioRoot} from './runtime.mjs';
import {componentStyleFiles} from './styles.mjs';

const ts=packageRequire('typescript');
export const completeExampleEntries = {
  'components/box':['page','ProjectInfoBox','BoxExample'],
  'patterns/page-header':['page','PageHeaderExample','PageHeaderUsageExample'],
  'components/table':['page','TableDemos','TableExample'],
  'components/chips':['page','ChipDemos','ChipsExample'],
  'patterns/form/basic':['page','BasicFormPattern','BasicFormExample'],
  'patterns/form/preferences':['page','PreferencesPattern','PreferencesExample'],
  'patterns/form/password':['page','PasswordPattern','PasswordExample'],
  'patterns/form/inquiry':['page','InquiryPattern','InquiryExample'],
  'patterns/form/project':['page','ProjectPattern','ProjectExample'],
  'patterns/form/booking':['page','BookingPattern','BookingExample'],
  'patterns/form/states':['page','FormStatesPattern','FormStatesExample'],
  'patterns/form/profile':['page','ProfilePattern','ProfileExample'],
  'components/select':['binding-example','SelectBindingExample','SelectExample'],
  'components/number-fields':['binding-example','NumberBindingExample','NumberFieldExample'],
  'components/date-picker':['binding-example','DateBindingExample','DatePickerExample'],
};

// Only presentation styles used by copied examples; no documentation shell or app reset.
const exampleStyles = `
.page-header { box-sizing:border-box; display:flex; align-items:flex-end; justify-content:space-between; flex-wrap:wrap; gap:var(--space-04); min-width:0; color:var(--text); }
.page-header-content { display:flex; flex:1 1 20rem; flex-direction:column; gap:var(--space-02); min-width:0; max-width:100%; }
.page-header-eyebrow { color:var(--text-secondary); font-size:max(10px,calc(var(--font-size-base) - 4px)); line-height:var(--line-height-caption); letter-spacing:1px; overflow-wrap:anywhere; }
.page-header-title { margin:0; color:inherit; font-family:var(--font-family-body); font-size:calc(var(--font-size-base) + 12px); line-height:1.3; font-weight:var(--font-weight-semibold); letter-spacing:-.7px; overflow-wrap:anywhere; }
.page-header-description { color:var(--text-secondary); font-size:max(10px,calc(var(--font-size-base) - 1px)); line-height:var(--line-height-body); overflow-wrap:anywhere; }
.page-header-actions { display:flex; flex:0 1 auto; align-items:center; justify-content:flex-end; flex-wrap:wrap; gap:var(--space-02); min-width:0; max-width:100%; margin-inline-start:auto; }
.page-header-actions > * { min-width:0; max-width:100%; }
.page-header-actions > .button { white-space:normal; overflow-wrap:anywhere; }
@media (max-width:600px) {
.page-header { align-items:flex-start; }
.page-header-title { font-size:calc(var(--font-size-base) + 9px); }
.page-header-actions { flex-basis:100%; justify-content:flex-start; margin-inline-start:0; }
}

.idenflu-ui-copy-example { font-family:var(--font-family-body); font-size:var(--font-size-body); line-height:var(--line-height-body); color:var(--text); }
.idenflu-ui-copy-example .react-studio-section { margin:0 0 32px; }
.idenflu-ui-copy-example .react-studio-section-heading { margin-bottom:20px; }
.idenflu-ui-copy-example .react-studio-section-heading h2 { font-size:22px; margin:0 0 8px; }
.idenflu-ui-copy-example .react-studio-section-heading p, .idenflu-ui-copy-example .react-studio-caption { color:var(--text-secondary); }
.idenflu-ui-copy-example .react-studio-demo, .idenflu-ui-copy-example .react-studio-stack, .idenflu-ui-copy-example .react-pattern-stack, .idenflu-ui-copy-example .react-pattern-form { display:grid; gap:20px; min-width:0; }
.idenflu-ui-copy-example .react-studio-row, .idenflu-ui-copy-example .form-pattern-actions, .idenflu-ui-copy-example .react-studio-table-toolbar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }
.idenflu-ui-copy-example .form-pattern-required { color:var(--primary); font-size:var(--font-size-caption); margin-left:4px; }
.idenflu-ui-copy-example .form-pattern-optional { color:var(--text-muted); font-size:var(--font-size-caption); margin-left:4px; }
.idenflu-ui-copy-example fieldset { min-width:0; border:0; padding:0; margin:0; }
.idenflu-ui-copy-example legend { padding:0; margin-bottom:16px; font-weight:600; }
.idenflu-ui-copy-example .form-example-group { display:grid; gap:20px; }
.idenflu-ui-copy-example .form-pattern-choices { display:grid; gap:12px; }
.idenflu-ui-copy-example .react-studio-field-meta { display:flex; justify-content:space-between; gap:12px; }
.idenflu-ui-copy-example .react-studio-table { min-width:640px; }
.idenflu-ui-copy-example .react-studio-table-person { display:flex; align-items:center; gap:12px; }
.idenflu-ui-copy-example pre { max-width:100%; overflow:auto; padding:16px; background:var(--surface); font-size:13px; }
`;

export async function createCompleteExamples() {
  const modules=new Map();
  async function load(file) {
    if(modules.has(file)) return modules.get(file);
    const text=await readFile(file,'utf8');
    const source=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    const declarations=new Map(),imports=new Map();
    for(const node of source.statements) {
      if(ts.isImportDeclaration(node)) {
        const from=node.moduleSpecifier.text, clause=node.importClause;
        if(clause?.name) imports.set(clause.name.text,{from,kind:'default',name:clause.name.text});
        const bindings=clause?.namedBindings;
        if(bindings && ts.isNamespaceImport(bindings)) imports.set(bindings.name.text,{from,kind:'namespace',name:bindings.name.text});
        if(bindings && ts.isNamedImports(bindings)) for(const item of bindings.elements) imports.set(item.name.text,{from,kind:'named',name:item.propertyName?.text || item.name.text,alias:item.name.text,typeOnly:item.isTypeOnly || clause.isTypeOnly});
      } else if(ts.isVariableStatement(node)) {
        for(const declaration of node.declarationList.declarations) if(ts.isIdentifier(declaration.name)) declarations.set(declaration.name.text,node);
      } else if(node.name && ts.isIdentifier(node.name)) declarations.set(node.name.text,node);
    }
    const module={source,declarations,imports};modules.set(file,module);return module;
  }
  const printer=ts.createPrinter({newLine:ts.NewLineKind.LineFeed});
  const result={};
  for(const [route,[filename,target,exportName]] of Object.entries(completeExampleEntries)) {
    const nodes=[],seen=new Set(),imports=new Map(),names=new Map();
    async function collect(file,name) {
      const key=`${file}:${name}`;
      if(seen.has(key)) return; seen.add(key);
      const module=await load(file), imported=module.imports.get(name);
      if(imported) {
        if(imported.from.startsWith('.') && imported.from!=='../src') {
          if(imported.kind!=='named') throw new Error(`복사 예제에서 지원하지 않는 가져오기: ${name}`);
          await collect(resolve(dirname(file),`${imported.from}.tsx`),imported.name);
        } else {
          const from=imported.from==='../src'?'@idenflu/idf-ui-react':imported.from;
          if(!imports.has(from)) imports.set(from,new Map());
          imports.get(from).set(name,{...imported,from});
        }
        return;
      }
      const node=module.declarations.get(name);
      if(!node) return;
      if(names.has(name) && names.get(name)!==file) throw new Error(`복사 예제 선언 이름 충돌: ${name}`);
      names.set(name,file);
      const refs=new Set();
      function visit(child) { if(ts.isIdentifier(child)) refs.add(child.text); ts.forEachChild(child,visit); }
      visit(node);
      for(const ref of refs) if(ref!==name && (module.declarations.has(ref)||module.imports.has(ref))) await collect(file,ref);
      if(!nodes.some(item=>item.node===node)) nodes.push({node,source:module.source});
    }
    await collect(resolve(studioRoot,'pages',route,`${filename}.tsx`),target);
    const lines=[];
    for(const [from,items] of imports) {
      const values=[...items.values()];
      for(const item of values.filter(item=>item.kind==='namespace')) lines.push(`import * as ${item.name} from '${from}';`);
      for(const item of values.filter(item=>item.kind==='default')) lines.push(`import ${item.name} from '${from}';`);
      const named=values.filter(item=>item.kind==='named').map(item=>`${item.typeOnly?'type ':''}${item.name}${item.alias!==item.name?` as ${item.alias}`:''}`);
      if(named.length) lines.push(`import { ${named.join(', ')} } from '${from}';`);
    }
    lines.push(...componentStyleFiles.map(name => `import '@idenflu/idf-ui-react/${name}';`),'');
    for(const {node,source} of nodes) {
      const code=printer.printNode(ts.EmitHint.Unspecified,node,source).replace(/^export\s+(?:default\s+)?/,'');
      lines.push(code,'');
    }
    lines.push('const exampleStyles = `'+exampleStyles.replaceAll('`','\\`').replaceAll('${','\\${')+'`;','',`export function ${exportName}() {\n  return <div className="idenflu-ui-copy-example">\n    <style>{exampleStyles}</style>\n    <${target} />\n  </div>;\n}`);
    result[route]=lines.join('\n');
  }
  return result;
}
