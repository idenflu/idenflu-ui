import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {dirname,relative,resolve} from 'node:path';
import {packageRequire,siteRoot} from './runtime.mjs';

const ts=packageRequire('typescript');

/**
 * Section search index for the document search.
 *
 * Each document in pages/index.ts is followed from its page component through the site
 * components it renders. Every <Section> with a resolvable id becomes an entry with
 * its title, the item names of the reference tables inside it (props, events, keys)
 * and short example words such as example titles, labels and icon names. Nothing is
 * rendered: the source is read once at build time, so the browser only downloads the
 * index when the reader searches, and a section removed from the source leaves no link.
 */

const unresolved=Symbol('unresolved');
// Placeholder for a template substitution that cannot be resolved statically.
const gap='\u0000';
const labelAttributes=new Set(['label','aria-label','title']);
const headingTags=new Set(['h3','h4']);
const headerTags=new Set(['TableHeader','thead']);
const maxKeyword=48;
const maxDepth=3;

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

  /**
   * Terms of one section, limited to what the reader sees as names: the item column of
   * its reference tables, example headings and the label attributes of rendered elements,
   * including those in the section's copy code. Data constants such as icon catalogs are
   * not followed, so a word shared by many lists does not tie unrelated sections to it.
   */
  const collectTerms=async (node,module,env,terms,depth,visited)=>{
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
      const attributes=await attributesOf(opening,module,env);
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

  /** Sections a document renders, in the order its components appear. */
  const collectSections=async (module,node,env,entries,visited)=>{
    const walk=async node=>{
      if(ts.isCallExpression(node)) {
        const sections=await mappedSections(node,module,env);
        if(sections) {
          for(const item of sections.items) {
            const bindings=await propsEnvironment(sections.callback,module,new Map(Object.entries(item)));
            await collectSections(module,sections.body,new Map([...env,...bindings]),entries,visited);
          }
          return;
        }
      }
      if(isJsxTagged(node)) {
        const opening=openingOf(node);
        const attributes=await attributesOf(opening,module,env);
        if(await isSectionTag(module,opening.tagName)) {
          const id=text(attributes.get('id'));
          const title=text(attributes.get('title'));
          if(id && !id.includes(gap) && title) {
            const terms={names:new Set(),headings:new Set(),labels:new Set()};
            for(const child of jsxChildren(node)) await collectTerms(child,module,env,terms,0,new Set());
            entries.push({id,title,terms});
          }
        } else if(ts.isIdentifier(opening.tagName) && /^[A-Z]/.test(opening.tagName.text)) {
          const found=await lookup(module,opening.tagName.text);
          if(found && (ts.isFunctionDeclaration(found.node) || ts.isVariableDeclaration(found.node))) {
            const childEnv=await propsEnvironment(found.node,found.module,attributes);
            const key=`${found.module.file}#${found.name}#${environmentKey(childEnv)}`;
            if(!visited.has(key)) {
              visited.add(key);
              await collectSections(found.module,bodyOf(found.node),childEnv,entries,visited);
            }
          }
        }
        for(const attribute of opening.attributes.properties) await walk(attribute);
        for(const child of jsxChildren(node)) await walk(child);
        return;
      }
      if(ts.isIdentifier(node) && isReference(node) && !env.has(node.text)) {
        const found=await lookup(module,node.text);
        if(found && (ts.isFunctionDeclaration(found.node) || ts.isVariableDeclaration(found.node))) {
          const key=`${found.module.file}#${found.name}#[]`;
          if(!visited.has(key)) {
            visited.add(key);
            await collectSections(found.module,bodyOf(found.node),new Map(),entries,visited);
          }
        }
      }
      for(const child of node.getChildren(module.source)) await walk(child);
    };
    if(node) await walk(node);
  };

  return {load,lookup,collectSections};
}

/** Route → page component pairs registered in pages/index.ts. */
async function documentPageComponents(indexer,root) {
  const module=await indexer.load(resolve(root,'pages/index.ts'));
  const declaration=module.declarations.get('documentPages');
  const pages=[];
  if(!declaration || !ts.isObjectLiteralExpression(declaration.initializer)) throw new Error('pages/index.ts의 documentPages를 찾을 수 없습니다.');
  for(const property of declaration.initializer.properties) {
    if(!ts.isPropertyAssignment(property) || !ts.isObjectLiteralExpression(property.initializer)) continue;
    const route=ts.isStringLiteral(property.name) || ts.isIdentifier(property.name) ? property.name.text : null;
    const page=property.initializer.properties.find(item=>ts.isPropertyAssignment(item) && ts.isIdentifier(item.name) && item.name.text==='Page');
    if(route && page && ts.isIdentifier(page.initializer)) pages.push({route,component:page.initializer.text});
  }
  return {module,pages};
}

/**
 * Search entries for every document section with a stable id, in navigation order:
 * {route, section, title, names, keywords}. names are reference table item names such as
 * props and events; keywords are example titles, labels and icon names in the section.
 */
export async function generateSearchIndex(root=siteRoot) {
  const routes=JSON.parse(await readFile(resolve(root,'routes.json'),'utf8'));
  const indexer=createIndexer(root);
  const {module,pages}=await documentPageComponents(indexer,root);
  const order=new Map(routes.map((item,index)=>[item.route,index]));
  const sections=[];
  for(const {route,component} of pages.filter(page=>order.has(page.route)).sort((a,b)=>order.get(a.route)-order.get(b.route))) {
    const found=await indexer.lookup(module,component);
    if(!found) throw new Error(`${route} 문서의 페이지 컴포넌트 ${component}를 찾을 수 없습니다.`);
    const entries=[];
    await indexer.collectSections(found.module,found.node,new Map(),entries,new Set([`${found.module.file}#${found.name}#[]`]));
    const ids=new Set();
    for(const {id,title,terms} of entries) {
      if(ids.has(id)) continue;
      ids.add(id);
      // An unresolved count, such as `Outline과 Fill ${names.length}종`, ends the visible title.
      const visible=title.split(gap)[0].replace(/\s+/g,' ').trim() || title.replaceAll(gap,' ').replace(/\s+/g,' ').trim();
      const names=[...terms.names];
      // Headings come before labels; a word already in the title or names is not repeated.
      const known=new Set([visible,...names].map(item=>item.toLocaleLowerCase()));
      const keywords=[...new Set([...terms.headings,...terms.labels])].filter(item=>!known.has(item.toLocaleLowerCase()));
      sections.push({route,section:id,title:visible,names,keywords});
    }
  }
  return sections;
}
