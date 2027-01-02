import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {dirname,relative,resolve} from 'node:path';
import {packageRequire,siteRoot} from './runtime.mjs';
import {readTemplates,templatePage} from './template-projects.mjs';

const ts=packageRequire('typescript');

/**
 * Section search index for the document search.
 *
 * Each document in pages/index.ts is followed from its page component through the site
 * components it renders. The headings the contents list (see DocumentShell) are read in
 * document order: every <Section>, other h2 elements and example headings marked with
 * data-document-section. Each becomes an entry at the address the contents link to, with
 * its title, the item names of the reference tables inside it (props, events, keys) and
 * short example words such as example titles, labels and icon names. Nothing is rendered:
 * the source is read once at build time, so the browser only downloads the index when the
 * reader searches, and a section removed from the source leaves no link.
 *
 * A heading without an explicit id gets the number the contents give it at runtime:
 * doc-<route>-section-<n> counts every h2 that is not marked data-unnumbered, and an id
 * already taken on the page, such as an example kept at a former numbered address, adds
 * a -2, -3 suffix (uniqueSectionId in document-routes.ts).
 */

const unresolved=Symbol('unresolved');
// Placeholder for a template substitution that cannot be resolved statically.
const gap='\u0000';
const labelAttributes=new Set(['label','aria-label','title']);
const headingTags=new Set(['h3','h4']);
const headerTags=new Set(['TableHeader','thead']);
const maxKeyword=48;
const maxDepth=3;
/**
 * The title ExampleSource gives a document's shared copy code when it has none of its own.
 * Many documents repeat it, so the heading stays in the contents but is not searched; its
 * labels remain keywords of the section that shows it.
 */
export const commonExampleTitle='React 사용 예시';
// The contents leave out headings inside a dialog. Drawer, ImageViewer and CommandPalette render one too.
const dialogComponents=new Set(['Dialog','Drawer','ImageViewer','CommandPalette']);

function moduleFile(from,specifier) {
  if(!specifier.startsWith('.')) return null;
  const base=resolve(dirname(from),specifier);
  for(const candidate of [base,`${base}.tsx`,`${base}.ts`,resolve(base,'index.tsx'),resolve(base,'index.ts')]) {
    if(/\.tsx?$/.test(candidate) && existsSync(candidate)) return candidate;
  }
  return null;
}

function createIndexer(root) {
  const modules=new Map();
  const load=async file=>{
    if(modules.has(file)) return modules.get(file);
    const module=parse(file,await readFile(file,'utf8'));
    modules.set(file,module);
    return module;
  };
  // A copy example is a module of its own; it resolves only its own declarations and imports.
  const parse=(file,text)=>{
    const source=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const declarations=new Map(), imports=new Map();
    for(const statement of source.statements) {
      if(ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
        const target=moduleFile(file,statement.moduleSpecifier.text);
        const clause=statement.importClause;
        if(!clause) continue;
        const external=statement.moduleSpecifier.text;
        if(clause.name) imports.set(clause.name.text,{file:target,name:'default',external});
        if(clause.namedBindings && ts.isNamedImports(clause.namedBindings)) {
          for(const element of clause.namedBindings.elements) {
            imports.set(element.name.text,{file:target,name:(element.propertyName ?? element.name).text,external});
          }
        }
      } else if((ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement)) && statement.name) {
        declarations.set(statement.name.text,statement);
      } else if(ts.isVariableStatement(statement)) {
        for(const declaration of statement.declarationList.declarations) {
          if(ts.isIdentifier(declaration.name) && declaration.initializer) declarations.set(declaration.name.text,declaration);
        }
      }
    }
    return {file,source,declarations,imports};
  };

  /** The top-level declaration a name refers to, following relative imports. */
  const lookup=async (module,name,seen=new Set())=>{
    if(module.declarations.has(name)) return {module,name,node:module.declarations.get(name)};
    const imported=module.imports.get(name);
    if(!imported?.file) return null;
    const key=`${imported.file}#${imported.name}`;
    if(seen.has(key)) return null;
    seen.add(key);
    return lookup(await load(imported.file),imported.name,seen);
  };
  const isSectionTag=async (module,tag)=>{
    if(!ts.isIdentifier(tag)) return false;
    const found=await lookup(module,tag.text);
    return !!found && found.name==='Section' && relative(root,found.module.file).replaceAll('\\','/')==='components/Section.tsx';
  };

  // Static values: literals, templates, arrays, objects, constants and component props.
  const evaluate=async (node,module,env,seen=new Set())=>{
    if(!node) return unresolved;
    if(ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
    // Flags such as numbered={false} decide whether a heading is counted.
    if(node.kind===ts.SyntaxKind.TrueKeyword) return true;
    if(node.kind===ts.SyntaxKind.FalseKeyword) return false;
    if(node.kind===ts.SyntaxKind.NullKeyword) return null;
    if(ts.isNumericLiteral(node)) return Number(node.text);
    if(ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isNonNullExpression(node)) return evaluate(node.expression,module,env,seen);
    if(ts.isJsxExpression(node)) return evaluate(node.expression,module,env,seen);
    if(ts.isTemplateExpression(node)) {
      let text=node.head.text;
      for(const span of node.templateSpans) {
        const value=await evaluate(span.expression,module,env,seen);
        text+=(typeof value==='string' || typeof value==='number' ? String(value) : gap)+span.literal.text;
      }
      return text;
    }
    if(ts.isBinaryExpression(node) && node.operatorToken.kind===ts.SyntaxKind.PlusToken) {
      const [left,right]=[await evaluate(node.left,module,env,seen),await evaluate(node.right,module,env,seen)];
      return left===unresolved || right===unresolved || typeof left==='object' || typeof right==='object' ? unresolved : left+right;
    }
    if(ts.isArrayLiteralExpression(node)) {
      const values=[];
      for(const element of node.elements) {
        if(ts.isSpreadElement(element)) {
          const spread=await evaluate(element.expression,module,env,seen);
          if(Array.isArray(spread)) values.push(...spread);
        } else values.push(await evaluate(element,module,env,seen));
      }
      return values;
    }
    if(ts.isObjectLiteralExpression(node)) {
      const value={};
      for(const property of node.properties) {
        if(ts.isPropertyAssignment(property) && (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name))) value[property.name.text]=await evaluate(property.initializer,module,env,seen);
        else if(ts.isShorthandPropertyAssignment(property)) value[property.name.text]=await evaluate(property.name,module,env,seen);
      }
      return value;
    }
    if(ts.isPropertyAccessExpression(node)) {
      const target=await evaluate(node.expression,module,env,seen);
      if(target===unresolved || target===null || typeof target!=='object' && typeof target!=='string') return unresolved;
      const value=node.name.text==='length' && (Array.isArray(target) || typeof target==='string') ? target.length : target[node.name.text];
      return value===undefined ? unresolved : value;
    }
    if(ts.isIdentifier(node)) {
      if(env.has(node.text)) return env.get(node.text);
      // A list item such as {key:'filter', id:undefined} renders a Section without an id.
      if(node.text==='undefined') return undefined;
      const found=await lookup(module,node.text);
      if(!found || !ts.isVariableDeclaration(found.node)) return unresolved;
      if(!(found.node.parent.flags & ts.NodeFlags.Const)) return unresolved;
      const key=`${found.module.file}#${found.name}`;
      if(seen.has(key)) return unresolved;
      return evaluate(found.node.initializer,found.module,new Map(),new Set([...seen,key]));
    }
    return unresolved;
  };
  const text=value=>typeof value==='string' ? value : typeof value==='number' ? String(value) : null;

  /** A JSX element's literal attributes, used as the props of the component it renders. */
  const attributesOf=async (element,module,env)=>{
    const attributes=new Map();
    for(const attribute of element.attributes.properties) {
      if(!ts.isJsxAttribute(attribute) || !ts.isIdentifier(attribute.name)) continue;
      attributes.set(attribute.name.text,attribute.initializer ? await evaluate(attribute.initializer,module,env) : true);
    }
    return attributes;
  };
  /** Destructured props of a function component bound to the attributes it was given. */
  const propsEnvironment=async (node,module,attributes)=>{
    const fn=ts.isVariableDeclaration(node) ? node.initializer : node;
    const env=new Map();
    const parameter=fn && (ts.isFunctionDeclaration(fn) || ts.isArrowFunction(fn) || ts.isFunctionExpression(fn)) ? fn.parameters[0] : undefined;
    if(!parameter || !ts.isObjectBindingPattern(parameter.name)) return env;
    for(const element of parameter.name.elements) {
      if(!ts.isIdentifier(element.name) || element.dotDotDotToken) continue;
      const prop=(element.propertyName && ts.isIdentifier(element.propertyName) ? element.propertyName : element.name).text;
      if(attributes.has(prop)) env.set(element.name.text,attributes.get(prop));
      else if(element.initializer) env.set(element.name.text,await evaluate(element.initializer,module,new Map()));
    }
    return env;
  };
  const bodyOf=node=>ts.isVariableDeclaration(node) ? node.initializer : node;
  const environmentKey=env=>JSON.stringify([...env].map(([key,value])=>[key,typeof value==='symbol' ? null : value]));
  const isReference=node=>{
    const parent=node.parent;
    if(!parent) return false;
    if(ts.isPropertyAccessExpression(parent) && parent.name===node) return false;
    if((ts.isPropertyAssignment(parent) || ts.isJsxAttribute(parent) || ts.isBindingElement(parent) || ts.isVariableDeclaration(parent) || ts.isParameter(parent) || ts.isFunctionDeclaration(parent) || ts.isImportSpecifier(parent) || ts.isImportClause(parent)) && parent.name===node) return false;
    if(ts.isBindingElement(parent) && parent.propertyName===node) return false;
    if((ts.isJsxOpeningElement(parent) || ts.isJsxSelfClosingElement(parent) || ts.isJsxClosingElement(parent)) && parent.tagName===node) return false;
    return true;
  };
  const jsxChildren=node=>ts.isJsxElement(node) ? node.children : [];
  const openingOf=node=>ts.isJsxElement(node) ? node.openingElement : node;
  const isJsxTagged=node=>ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node);
  const plainText=async (node,module,env)=>{
    let value='';
    for(const child of jsxChildren(node)) {
      if(ts.isJsxText(child)) value+=child.text;
      else if(ts.isJsxExpression(child)) value+=text(await evaluate(child.expression,module,env)) ?? ' ';
      else if(isJsxTagged(child)) value+=await plainText(child,module,env);
    }
    return value.replace(/\s+/g,' ').trim();
  };
  /** Heading text as textContent reads it; a value only known at runtime becomes a gap. */
  const headingText=async (node,module,env)=>{
    let value='';
    for(const child of jsxChildren(node)) {
      if(ts.isJsxText(child)) value+=child.text;
      else if(ts.isJsxExpression(child)) {
        if(!child.expression) continue;
        const part=await evaluate(child.expression,module,env);
        value+=typeof part==='string' || typeof part==='number' ? String(part) : part===undefined || part===null || typeof part==='boolean' ? '' : gap;
      } else if(isJsxTagged(child)) value+=await headingText(child,module,env);
    }
    return value.replace(/\s+/g,' ').trim();
  };
  const isComponent=found=>!!found && (ts.isFunctionDeclaration(found.node) || ts.isVariableDeclaration(found.node));
  const visibleTitle=title=>{
    const raw=(title ?? gap).replace(/\s+/g,' ').trim();
    // An unresolved count, such as `Outline과 Fill ${names.length}종`, ends the visible title.
    return raw.split(gap)[0].trim() || raw.replaceAll(gap,' ').replace(/\s+/g,' ').trim();
  };
  /**
   * An example heading the contents list: an element with data-document-section and an id,
   * such as the h3 of ExampleSource. Returns null for other elements.
   */
  const anchorOf=async (element,module,env)=>{
    if(!isJsxTagged(element)) return null;
    const opening=openingOf(element);
    if(!ts.isIdentifier(opening.tagName) || !/^[a-z]/.test(opening.tagName.text)) return null;
    const attributes=await attributesOf(opening,module,env);
    const marker=attributes.get('data-document-section');
    if(!attributes.has('data-document-section') || marker===undefined || marker===null || marker===false || !attributes.has('id')) return null;
    const id=attributes.get('id');
    if(id===undefined || id===null || id==='') return null;
    const explicit=typeof id==='string' && !id.includes(gap) ? id : null;
    return {explicit,unknown:!explicit,title:await headingText(element,module,env)};
  };
  // An example heading with its own title is searched by itself; ExampleSource's shared title is not.
  const searchable=anchor=>!!anchor?.explicit && visibleTitle(anchor.title)!=='' && visibleTitle(anchor.title)!==commonExampleTitle;
  /** The searchable example heading a group element, such as ExampleSource's wrapper, shows directly. */
  const groupAnchor=async (element,module,env)=>{
    for(const child of jsxChildren(element)) {
      const anchor=await anchorOf(child,module,env);
      if(searchable(anchor)) return anchor;
    }
    return null;
  };
  /** The searchable example heading a site component renders, such as an ExampleSource with a title. */
  const instanceAnchor=async (found,env)=>{
    let result=null;
    const find=async node=>{
      if(result) return;
      if(isJsxTagged(node)) {
        const anchor=await anchorOf(node,found.module,env);
        if(anchor) { if(searchable(anchor)) result=anchor; return; }
      }
      for(const child of node.getChildren(found.module.source)) await find(child);
    };
    await find(bodyOf(found.node));
    return result;
  };

  /**
   * Terms of one section, limited to what the reader sees as names: the item column of
   * its reference tables, example headings and the label attributes of rendered elements,
   * including those in the section's copy code. Data constants such as icon catalogs are
   * not followed, so a word shared by many lists does not tie unrelated sections to it.
   * An example heading searched by itself keeps its code and labels in its own entry.
   */
  const collectTerms=async (node,module,env,terms,depth,visited,own=null)=>{
    // A label built from a value only known at runtime is skipped instead of cut short.
    const add=(set,value)=>{
      const word=typeof value==='string' && !value.includes(gap) ? value.replace(/\s+/g,' ').trim() : '';
      if(word && word.length<=maxKeyword) set.add(word);
    };
    const walk=async node=>{
      if(!isJsxTagged(node)) {
        for(const child of node.getChildren(module.source)) await walk(child);
        return;
      }
      const opening=openingOf(node);
      const tag=ts.isIdentifier(opening.tagName) ? opening.tagName.text : '';
      if(await isSectionTag(module,opening.tagName)) return;
      // Column headers repeat on every table; they do not describe the section.
      if(headerTags.has(tag)) return;
      if(node!==own && /^[a-z]/.test(tag) && await groupAnchor(node,module,env)) return;
      const attributes=await attributesOf(opening,module,env);
      if(/^[A-Z]/.test(tag) && !attributes.has('rows')) {
        const found=await lookup(module,tag);
        if(isComponent(found) && await instanceAnchor(found,await propsEnvironment(found.node,found.module,attributes))) {
          // The heading and code belong to the example's own entry; its preview still describes this section.
          for(const child of jsxChildren(node)) await walk(child);
          return;
        }
      }
      for(const [name,value] of attributes) {
        if(labelAttributes.has(name)) add(terms.labels,value);
        if(name==='rows' && Array.isArray(value)) {
          for(const row of value) {
            const first=Array.isArray(row) ? text(row[0]) : null;
            for(const part of first?.split(/\s*[/·]\s*/) ?? []) if(part) terms.names.add(part);
          }
        }
        // Copy code is its own module: read its labels without following anything else.
        if(name==='code' && typeof value==='string' && /<[A-Za-z]/.test(value) && depth<maxDepth) {
          const example=parse(`${module.file}.example.tsx`,value);
          await collectTerms(example.source,example,new Map(),terms,maxDepth,visited);
        }
      }
      if(headingTags.has(tag) || (tag==='ExampleSource' && attributes.has('title'))) {
        add(terms.headings,headingTags.has(tag) ? await plainText(node,module,env) : attributes.get('title'));
      }
      // A rendered site component adds its own headings and labels. A reference table is
      // described by its rows, not by the markup that renders them.
      if(/^[A-Z]/.test(tag) && depth<maxDepth && !attributes.has('rows')) {
        const found=await lookup(module,tag);
        if(found && (ts.isFunctionDeclaration(found.node) || ts.isVariableDeclaration(found.node))) {
          const childEnv=await propsEnvironment(found.node,found.module,attributes);
          const key=`${found.module.file}#${found.name}#${environmentKey(childEnv)}`;
          if(!visited.has(key)) {
            visited.add(key);
            await collectTerms(bodyOf(found.node),found.module,childEnv,terms,depth+1,visited);
          }
        }
      }
      for(const attribute of opening.attributes.properties) await walk(attribute);
      for(const child of jsxChildren(node)) await walk(child);
    };
    await walk(node);
  };

  // A static list can supply each Section's id and title through a map callback.
  const mappedSections=async (call,module,env)=>{
    if(!ts.isPropertyAccessExpression(call.expression) || call.expression.name.text!=='map') return;
    const [callback]=call.arguments;
    if(!callback || !ts.isArrowFunction(callback) || !callback.parameters[0] ||
       !ts.isObjectBindingPattern(callback.parameters[0].name)) return;
    const body=ts.skipParentheses(callback.body);
    if(!isJsxTagged(body) || !await isSectionTag(module,openingOf(body).tagName)) return;
    const items=await evaluate(call.expression.expression,module,env);
    if(Array.isArray(items) && items.every(item=>item && typeof item==='object')) return {callback,body,items};
  };

  const newTerms=()=>({names:new Set(),headings:new Set(),labels:new Set()});
  // An id written in the source, one only known at runtime, or none.
  const idState=(attributes,name='id')=>{
    const value=attributes.get(name);
    if(value===undefined || value===null || value==='') return {explicit:null,unknown:false};
    return typeof value==='string' && !value.includes(gap) ? {explicit:value,unknown:false} : {explicit:null,unknown:true};
  };

  /**
   * Headings a document renders, in the order the contents read them: Sections, other h2
   * elements and example headings. state.ids collects the ids written on the page, which a
   * numbered heading cannot take. Headings inside a dialog are marked and left out later.
   */
  const collectSections=async (module,node,env,state,visited,dialog=false)=>{
    const {entries,ids}=state;
    const walk=async (node,inDialog)=>{
      if(ts.isCallExpression(node)) {
        const sections=await mappedSections(node,module,env);
        if(sections) {
          for(const item of sections.items) {
            const bindings=await propsEnvironment(sections.callback,module,new Map(Object.entries(item)));
            await collectSections(module,sections.body,new Map([...env,...bindings]),state,visited,inDialog);
          }
          return;
        }
      }
      if(isJsxTagged(node)) {
        const opening=openingOf(node);
        const tag=ts.isIdentifier(opening.tagName) ? opening.tagName.text : '';
        const attributes=await attributesOf(opening,module,env);
        const written=idState(attributes);
        if(written.explicit) ids.add(written.explicit);
        // A demo can render an h2 or let the reader choose its rank. Like the
        // shell, ignore those headings while keeping the outer Section searchable.
        if(attributes.has('data-document-example')) return;
        const childDialog=inDialog || tag==='dialog' || dialogComponents.has(tag);
        if(await isSectionTag(module,opening.tagName)) {
          if(written.explicit) ids.add(`${written.explicit}-title`);
          // Section marks its h2 data-unnumbered only when it also has an id.
          const numbered=!((written.explicit || written.unknown) && attributes.has('numbered') && attributes.get('numbered')===false);
          const terms=newTerms();
          for(const child of jsxChildren(node)) await collectTerms(child,module,env,terms,0,new Set());
          entries.push({kind:'section',...written,title:text(attributes.get('title')),numbered,dialog:inDialog,terms});
        } else if(/^[a-z]/.test(tag) || attributes.get('as')==='h2') {
          const anchor=tag==='h2' || attributes.get('as')==='h2' ? null : await anchorOf(node,module,env);
          if(tag==='h2' || attributes.get('as')==='h2') {
            const marked=attributes.has('data-unnumbered') && attributes.get('data-unnumbered')!==undefined && attributes.get('data-unnumbered')!==null;
            entries.push({kind:'heading',...written,title:await headingText(node,module,env),numbered:!marked,dialog:inDialog,terms:newTerms()});
          } else if(anchor) {
            // The group around the heading, such as ExampleSource's code, describes it.
            // ExampleFrame takes the heading as an attribute.
            const owner=node.parent && ts.isJsxExpression(node.parent) && ts.isJsxAttribute(node.parent.parent) ? node.parent.parent.parent.parent : node.parent;
            const host=owner && ts.isJsxOpeningElement(owner) ? owner.parent : owner;
            const group=searchable(anchor) && host && isJsxTagged(host) ? host : node;
            const terms=newTerms();
            if(searchable(anchor)) await collectTerms(group,module,env,terms,0,new Set(),group);
            entries.push({kind:'anchor',explicit:anchor.explicit,unknown:anchor.unknown,title:anchor.title,numbered:false,dialog:inDialog,terms});
          }
        } else if(/^[A-Z]/.test(tag)) {
          const found=await lookup(module,tag);
          if(isComponent(found)) {
            const childEnv=await propsEnvironment(found.node,found.module,attributes);
            const key=`${found.module.file}#${found.name}#${environmentKey(childEnv)}`;
            if(!visited.has(key)) {
              visited.add(key);
              await collectSections(found.module,bodyOf(found.node),childEnv,state,visited,childDialog);
            }
          }
        }
        for(const attribute of opening.attributes.properties) await walk(attribute,childDialog);
        for(const child of jsxChildren(node)) await walk(child,childDialog);
        return;
      }
      if(ts.isIdentifier(node) && isReference(node) && !env.has(node.text)) {
        const found=await lookup(module,node.text);
        if(isComponent(found)) {
          const key=`${found.module.file}#${found.name}#[]`;
          if(!visited.has(key)) {
            visited.add(key);
            await collectSections(found.module,bodyOf(found.node),new Map(),state,visited,inDialog);
          }
        }
      }
      for(const child of node.getChildren(module.source)) await walk(child,inDialog);
    };
    if(node) await walk(node,dialog);
  };

  return {load,lookup,collectSections,visibleTitle};
}

/** Route, page component and the module that names it, as registered in pages/index.ts. */
async function documentPageComponents(indexer,root) {
  const module=await indexer.load(resolve(root,'pages/index.ts'));
  const declaration=module.declarations.get('documentPages');
  const pages=[];
  if(!declaration || !ts.isObjectLiteralExpression(declaration.initializer)) throw new Error('pages/index.ts의 documentPages를 찾을 수 없습니다.');
  for(const property of declaration.initializer.properties) {
    // The template documents come from the catalog, so the index does not need the generated module.
    if(ts.isSpreadAssignment(property)) {
      if(!ts.isIdentifier(property.expression) || property.expression.text!=='templatePages') throw new Error(`pages/index.ts에서 읽을 수 없는 문서 목록입니다: ${property.getText(module.source)}`);
      for(const {route,folder,component} of (await readTemplates(root)).map(templatePage)) pages.push({route,component,module:await indexer.load(resolve(root,'pages',folder,'page.tsx'))});
      continue;
    }
    if(!ts.isPropertyAssignment(property) || !ts.isObjectLiteralExpression(property.initializer)) continue;
    const route=ts.isStringLiteral(property.name) || ts.isIdentifier(property.name) ? property.name.text : null;
    const page=property.initializer.properties.find(item=>ts.isPropertyAssignment(item) && ts.isIdentifier(item.name) && item.name.text==='Page');
    if(route && page && ts.isIdentifier(page.initializer)) pages.push({route,component:page.initializer.text,module});
  }
  return pages;
}

/**
 * Why a heading in the contents has no search entry. Every other heading is searched.
 * - common-example: ExampleSource's shared title 'React 사용 예시', repeated on many pages.
 * - unresolved-id / unresolved-title: the id or the whole title is only known at runtime.
 * - duplicate: an earlier heading of the document already links to the same address.
 */
export const searchExclusions=Object.freeze(['common-example','unresolved-id','unresolved-title','duplicate']);

async function readDocuments(root) {
  const routes=JSON.parse(await readFile(resolve(root,'routes.json'),'utf8'));
  const indexer=createIndexer(root);
  const pages=await documentPageComponents(indexer,root);
  const order=new Map(routes.map((item,index)=>[item.route,index]));
  const documents=[];
  for(const {route,component,module} of pages.filter(page=>order.has(page.route)).sort((a,b)=>order.get(a.route)-order.get(b.route))) {
    const found=await indexer.lookup(module,component);
    if(!found) throw new Error(`${route} 문서의 페이지 컴포넌트 ${component}를 찾을 수 없습니다.`);
    const state={entries:[],ids:new Set()};
    await indexer.collectSections(found.module,found.node,new Map(),state,new Set([`${found.module.file}#${found.name}#[]`]));
    // Number the h2 headings the way DocumentShell does, after every written id is known.
    const taken=new Set(state.ids), addresses=new Set();
    const contents=[];
    let number=0;
    for(const entry of state.entries) {
      if(entry.dialog) continue;
      let id=entry.kind==='section' ? entry.explicit && `${entry.explicit}-title` : entry.explicit;
      if(entry.kind!=='anchor' && entry.numbered) {
        number+=1;
        if(!id && !entry.unknown) {
          const candidate=`doc-${route.replace(/\//g,'-')}-section-${number}`;
          id=candidate;
          for(let suffix=2; taken.has(id); suffix+=1) id=`${candidate}-${suffix}`;
          taken.add(id);
        }
      }
      // A Section keeps the address it has been shared with; the contents add -title.
      const section=entry.kind==='section' && entry.explicit ? entry.explicit : id;
      const text=(entry.title ?? gap).replace(/\s+/g,' ').trim();
      const title=indexer.visibleTitle(entry.title);
      const exclusion=!id ? 'unresolved-id'
        : !title ? 'unresolved-title'
        : title===commonExampleTitle ? 'common-example'
        : addresses.has(section) ? 'duplicate' : null;
      if(!exclusion) addresses.add(section);
      contents.push({id:id || null,section:section || null,title,text,exclusion,terms:entry.terms});
    }
    documents.push({route,contents});
  }
  return documents;
}

/**
 * The contents of every document as the shell builds them, in navigation order:
 * {route, contents:[{id, section, title, text, exclusion}]}. id is the contents link target
 * and section the search address (a Section's own id, otherwise the heading id). text is the
 * heading text with \u0000 for parts only known at runtime; exclusion names why a heading
 * has no search entry (see searchExclusions) and is null for searched headings.
 */
export async function generateDocumentContents(root=siteRoot) {
  return (await readDocuments(root)).map(({route,contents})=>({
    route,contents:contents.map(({terms,...item})=>item),
  }));
}

/**
 * Search entries for every searchable heading in the contents, in navigation order:
 * {route, section, title, names, keywords}. names are reference table item names such as
 * props and events; keywords are example titles, labels and icon names in the section.
 */
export async function generateSearchIndex(root=siteRoot) {
  const sections=[];
  for(const {route,contents} of await readDocuments(root)) {
    for(const {section,title,exclusion,terms} of contents) {
      if(exclusion) continue;
      const names=[...terms.names];
      // Headings come before labels; a word already in the title or names is not repeated.
      const known=new Set([title,...names].map(item=>item.toLocaleLowerCase()));
      const keywords=[...new Set([...terms.headings,...terms.labels])].filter(item=>!known.has(item.toLocaleLowerCase()));
      sections.push({route,section,title,names,keywords});
    }
  }
  return sections;
}
