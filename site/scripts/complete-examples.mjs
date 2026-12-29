import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {packageRequire,siteRoot} from './runtime.mjs';
import {componentStyleFiles} from './styles.mjs';

const ts=packageRequire('typescript');
export const completeExampleEntries = {
  'components/box':['page','ProjectInfoBox','BoxExample'],
  'patterns/page-header':['page','PageHeaderExample','PageHeaderUsageExample'],
  'patterns/project-list':['example',null,'ProjectListDemo'],
  'patterns/project-workflow':['example',null,'ProjectWorkflowDemo'],
  'patterns/project-planning':['example',null,'ProjectPlanningDemo'],
  'patterns/project-planning/export':['example',null,'PlanningExportExample'],
  'patterns/project-detail':['example',null,'ProjectDetailDemo'],
  'patterns/master-detail':['example',null,'MasterDetailDemo'],
  'patterns/data-states/latest-request':['example',null,'LatestRequestExample'],
  'patterns/bulk-actions':['example',null,'BulkActionsDemo'],
  'patterns/save-form':['example',null,'SaveFormDemo'],
  'patterns/dashboard':['example',null,'DashboardDemo'],
  'patterns/files':['example',null,'FilesDemo'],
  'patterns/permissions':['example',null,'PermissionsDemo'],
  // Screens written for the layout comparison on the patterns overview.
  'patterns/overview/order-items':['example',null,'OrderItemsDemo'],
  'patterns/overview/org-users':['example',null,'OrgUsersDemo'],
  'patterns/overview/request-tabs':['example',null,'RequestTabsDemo'],
  'patterns/overview/partner-form':['example',null,'PartnerFormDemo'],
  'patterns/overview/order-form':['example',null,'OrderFormDemo'],
  'patterns/overview/equipment-cards':['example',null,'EquipmentCardsDemo'],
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
// Every class an example renders must come from the package styles.css or from this block
// (checked by checkExampleClasses), so a copied example looks like the documented one.
export const exampleStyles = `
.idenflu-ui-copy-example { font-family:var(--ids-font-family-body); font-size:var(--ids-font-size-body); line-height:var(--ids-line-height-body); color:var(--ids-text); }

.idenflu-ui-section { padding-block:var(--ids-space-10); border-top:1px solid var(--ids-border); }
.idenflu-ui-section-title { margin:0; font-size:calc(var(--ids-font-size-base) + 6px); line-height:calc(var(--ids-line-height-base) + 6px); font-weight:var(--ids-font-weight-semibold); letter-spacing:-0.35px; }
@media (max-width:600px) {
.idenflu-ui-section-title { font-size:var(--ids-font-size-heading); line-height:calc(var(--ids-line-height-base) + 4px); }
}
.idenflu-ui-section-description { margin:var(--ids-space-02) 0 0; max-width:680px; color:var(--ids-text-secondary); }
.idenflu-ui-section-content { display:grid; gap:var(--ids-space-04); margin-top:var(--ids-space-06); min-width:0; }

.page-header { box-sizing:border-box; display:flex; align-items:flex-end; justify-content:space-between; flex-wrap:wrap; gap:var(--ids-space-04); min-width:0; color:var(--ids-text); }
.page-header-content { display:flex; flex:1 1 20rem; flex-direction:column; gap:var(--ids-space-02); min-width:0; max-width:100%; }
.page-header-eyebrow { color:var(--ids-text-secondary); font-size:max(10px,calc(var(--ids-font-size-base) - 4px)); line-height:var(--ids-line-height-caption); letter-spacing:1px; overflow-wrap:anywhere; }
.page-header-title { margin:0; color:inherit; font-family:var(--ids-font-family-body); font-size:calc(var(--ids-font-size-base) + 12px); line-height:1.3; font-weight:var(--ids-font-weight-semibold); letter-spacing:-.7px; overflow-wrap:anywhere; }
.page-header-description { margin:0; color:var(--ids-text-secondary); font-size:max(10px,calc(var(--ids-font-size-base) - 1px)); line-height:var(--ids-line-height-body); overflow-wrap:anywhere; }
.page-header-actions { display:flex; flex:0 1 auto; align-items:center; justify-content:flex-end; flex-wrap:wrap; gap:var(--ids-space-02); min-width:0; max-width:100%; margin-inline-start:auto; }
.page-header-actions > * { min-width:0; max-width:100%; }
@media (max-width:600px) {
.page-header { align-items:flex-start; }
.page-header-title { font-size:calc(var(--ids-font-size-base) + 9px); }
.page-header-actions { flex-basis:100%; justify-content:flex-start; margin-inline-start:0; }
}

.component-helper, .site-caption { margin:0; color:var(--ids-text-secondary); font-size:var(--ids-font-size-caption); line-height:var(--ids-line-height-caption); }
.site-demo, .site-stack { display:grid; gap:var(--ids-space-05); min-width:0; }
.react-pattern-stack { display:grid; align-content:start; gap:var(--ids-space-02); min-width:0; }
.react-pattern-form { display:grid; gap:var(--ids-space-05); max-width:720px; min-width:0; }
.react-pattern-form-states { align-items:start; }
.site-row, .form-pattern-actions { display:flex; flex-wrap:wrap; align-items:center; gap:var(--ids-space-02); min-width:0; }
.site-field-meta { display:flex; justify-content:space-between; gap:var(--ids-space-03); }
fieldset { min-width:0; margin:0; padding:0; border:0; }
legend { margin-bottom:var(--ids-space-04); padding:0; font-weight:var(--ids-font-weight-semibold); }
.form-example-group { display:grid; gap:var(--ids-space-05); }
.form-pattern-choices { display:grid; align-content:start; }
.form-pattern-required, .form-pattern-optional { margin-left:4px; font-size:var(--ids-font-size-caption); }
.form-pattern-required { color:var(--ids-primary); }
.form-pattern-optional { color:var(--ids-text-muted); }
.react-pattern-form .field-error { margin-top:var(--ids-space-01); }
.react-pattern-form .form-pattern-number:not(:has(.form-pattern-error)) { padding-block-end:calc(var(--ids-line-height-caption) + var(--ids-space-01)); }
.react-pattern-form .form-pattern-error[hidden] { display:block !important; min-height:var(--ids-line-height-caption); visibility:hidden; }
.field-label { margin:0; }
.form-pattern-result:empty { display:none; }
.form-pattern-result:not(:empty) { margin:0; color:var(--ids-success); font-size:var(--ids-font-size-caption); line-height:var(--ids-line-height-caption); }
.form-pattern-preview { display:grid; gap:var(--ids-space-02); min-width:0; }
.form-pattern-preview pre, .field-binding-output { max-width:100%; max-height:320px; margin:0; overflow:auto; padding:var(--ids-space-04); background:var(--ids-surface); color:var(--ids-text); font:13px/1.65 ui-monospace, SFMono-Regular, Consolas, monospace; }
.form-pattern-preview pre:focus-visible, .field-binding-output:focus-visible { outline:2px solid var(--ids-focus); outline-offset:-2px; }

.site-table-toolbar, .site-table-footer { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:var(--ids-space-03) var(--ids-space-04); min-width:0; }
.site-table-toolbar [role="group"], .site-table-footer nav { flex:0 0 auto; margin-inline-start:auto; }
.site-table { table-layout:fixed; }
.site-table--projects { min-width:640px; }
.site-table--members { min-width:720px; }
.site-table--billing { min-width:800px; }
.site-table--files { min-width:760px; }
.site-table--projects .table-col-project { width:44%; }
.site-table--projects .table-col-team { width:20%; }
.site-table--projects :is(.table-col-owner, .table-col-status) { width:18%; }
.site-table--members .table-col-member { width:40%; }
.site-table--members :is(.table-col-team, .table-col-date, .table-col-status) { width:20%; }
.site-table--billing .table-col-invoice { width:36%; }
.site-table--billing .table-col-date { width:18%; }
.site-table--billing .table-col-quantity { width:10%; }
.site-table--billing .table-col-amount { width:20%; }
.site-table--billing .table-col-status { width:16%; }
.site-table--files .table-col-select { width:60px; }
.site-table--files .table-col-file { width:44%; }
.site-table--files .table-col-owner { width:18%; }
.site-table--files .table-col-size { width:14%; }
.site-table-person { display:flex; align-items:center; gap:var(--ids-space-03); min-width:0; }

.site-example { display:grid; align-content:start; gap:var(--ids-space-04); min-width:0; padding:var(--ids-space-05); border:1px solid var(--ids-border); }
.site-size-grid > .site-example { align-self:stretch; }
.site-example-title { font-size:var(--ids-font-size-body); line-height:var(--ids-line-height-body); font-weight:var(--ids-font-weight-semibold); }
.site-chip-palette .site-example-title { display:grid; gap:var(--ids-space-01); }
`;

// Structural wrappers and test hooks that need no style of their own, here or on the docs site.
export const exampleHookClasses = new Set(['idenflu-ui-section-heading', 'form-pattern-grid', 'form-pattern-field--wide', 'site-size-chip']);

// Parsed modules are cached per generation, so a rebuild reads the edited sources again.
function createLoader() {
  const modules=new Map();
  return async function load(file) {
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
  };
}

const printer=ts.createPrinter({newLine:ts.NewLineKind.LineFeed});
const printDeclaration = ({node,source}) =>
  printer.printNode(ts.EmitHint.Unspecified,node,source).replace(/^export\s+(?:default\s+)?/,'');

// An example may show a template screen, whose shared logic is kept in .ts files.
const localModule = (file,from) => ['.tsx','.ts'].map(type=>resolve(dirname(file),`${from}${type}`)).find(path=>existsSync(path))??resolve(dirname(file),`${from}.tsx`);

// Gathers the declarations and package imports that the collected names depend on.
function createCollector(load) {
  const nodes=[],seen=new Set(),imports=new Map(),names=new Map();
  async function collect(file,name) {
    const key=`${file}:${name}`;
    if(seen.has(key)) return; seen.add(key);
    const module=await load(file), imported=module.imports.get(name);
    if(imported) {
      if(imported.from.startsWith('.') && imported.from!=='../src') {
        if(imported.kind!=='named') throw new Error(`복사 예제에서 지원하지 않는 가져오기: ${name}`);
        await collect(localModule(file,imported.from),imported.name);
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
  return {collect,nodes,imports};
}

function importLines(imports) {
  const lines=[];
  for(const [from,items] of imports) {
    const values=[...items.values()];
    for(const item of values.filter(item=>item.kind==='namespace')) lines.push(`import * as ${item.name} from '${from}';`);
    for(const item of values.filter(item=>item.kind==='default')) lines.push(`import ${item.name} from '${from}';`);
    const named=values.filter(item=>item.kind==='named').map(item=>`${item.typeOnly?'type ':''}${item.name}${item.alias!==item.name?` as ${item.alias}`:''}`);
    if(named.length) lines.push(`import { ${named.join(', ')} } from '${from}';`);
  }
  return lines;
}

// A copied file cannot import a neighbour. Each local import of a standalone example is
// replaced by the declarations it needs; the authored text and comments of the example stay.
export async function inlineSharedModules(file, load=createLoader()) {
  const {source,imports}=await load(file);
  const statements=source.statements.filter(ts.isImportDeclaration);
  const local=statements.filter(node=>node.moduleSpecifier.text.startsWith('.'));
  if(!local.length) return source.text;
  const shared=createCollector(load);
  for(const node of local) {
    const bindings=node.importClause?.namedBindings;
    const unsupported=new Error(`복사 예제에서 지원하지 않는 가져오기: ${node.getText()}`);
    if(node.importClause?.name || !bindings || !ts.isNamedImports(bindings)) throw unsupported;
    for(const item of bindings.elements) {
      const module=await load(localModule(file,node.moduleSpecifier.text));
      if(item.propertyName || !module.declarations.has(item.name.text)) throw unsupported;
      await shared.collect(file,item.name.text);
    }
  }
  // Names the example already imports are not repeated.
  const added=importLines(new Map([...shared.imports].map(([from,items])=>
    [from,new Map([...items].filter(([name])=>!imports.has(name)))])));
  const end=statements.at(-1).end;
  let head=source.text.slice(0,end);
  for(const node of [...local].reverse()) head=head.slice(0,node.getStart())+head.slice(node.end).replace(/^\n/,'');
  return [head.trimEnd(),...added,'',shared.nodes.map(node=>printDeclaration(node).replace(/^export\s+/m,'')).join('\n\n')].join('\n')+source.text.slice(end);
}

export async function createCompleteExamples() {
  const result={},load=createLoader();
  for(const [route,[filename,target,exportName]] of Object.entries(completeExampleEntries)) {
    // Standalone workflow modules already export their demo. Preserve the author's
    // formatting and comments without bundling the unrelated form/section styles.
    if (target === null) {
      const source = await inlineSharedModules(resolve(siteRoot, 'pages', route, `${filename}.tsx`), load);
      result[route] = "import '@idenflu/idf-ui-react/styles.css';\n" + source.trimEnd();
      continue;
    }
    const {collect,nodes,imports}=createCollector(load);
    await collect(resolve(siteRoot,'pages',route,`${filename}.tsx`),target);
    const lines=importLines(imports);
    lines.push(...componentStyleFiles.map(name => `import '@idenflu/idf-ui-react/${name}';`),'');
    for(const node of nodes) lines.push(printDeclaration(node),'');
    lines.push('const exampleStyles = `'+exampleStyles.replaceAll('`','\\`').replaceAll('${','\\${')+'`;','',`export function ${exportName}() {\n  return <div className="idenflu-ui-copy-example">\n    <style>{exampleStyles}</style>\n    <${target} />\n  </div>;\n}`);
    result[route]=lines.join('\n');
  }
  return result;
}
