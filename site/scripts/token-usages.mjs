import {readFile} from 'node:fs/promises';
import {basename, dirname, resolve} from 'node:path';
import {componentStyles} from '../../packages/react/scripts/styles.mjs';
import {undeclaredTokens} from '../../packages/react/scripts/check-styles.mjs';
import {packageRoot} from './runtime.mjs';

/*
 * Where the package CSS reads each design token, for the token details in the docs site.
 * The index is documentation data only; the public tokens.json keeps its format. It is
 * generated alongside the example data for both dev and production builds.
 */
export const sharedComponent = 'Shared';
const tokenDocumentPath = resolve(packageRoot, 'src/tokens.json');
const indexSource = 'packages/react/scripts/styles.mjs';
const sourceRoot = 'packages/react/';
const defaultThemes = {light: ':root', dark: '[data-theme="dark"]'};
const documentFields = new Set(['schemaVersion', 'source', 'themes', 'units', 'scoped']);
// Group rules whose declarations still belong to the enclosing selector.
const conditionRules = new Set(['media', 'supports', 'container', 'scope', 'layer', 'starting-style', 'document']);

/** Split on a separator outside parentheses, brackets and strings. */
export function splitTopLevel(text, separator = ',') {
  const parts = [];
  let depth = 0, quote = '', start = 0;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quote) {
      if (char === '\\') index++;
      else if (char === quote) quote = '';
    } else if (char === '"' || char === "'") quote = char;
    else if (char === '(' || char === '[') depth++;
    else if (char === ')' || char === ']') depth = Math.max(0, depth - 1);
    else if (char === separator && !depth) {
      parts.push(text.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map(part => part.trim()).filter(Boolean);
}

const tidy = text => text.replace(/\s+/g, ' ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim();

/** Nested selectors resolved against their parents: & is replaced, anything else is a descendant. */
function nestSelectors(parents, prelude) {
  const children = splitTopLevel(prelude).map(tidy);
  if (!parents.length) return children;
  const parent = parents.length > 1 ? `:is(${parents.join(', ')})` : parents[0];
  return children.map(child => (child.includes('&') ? child.replaceAll('&', parent) : `${parent} ${child}`));
}

function openBlock(prelude, parent) {
  if (parent.kind === 'skip') return parent;
  // Keyframe selectors such as 50% keep the @keyframes rule as their condition.
  if (parent.kind === 'keyframes') return {kind: 'rule', selectors: [tidy(prelude)], conditions: parent.conditions};
  const at = /^@([\w-]+)\s*([\s\S]*)$/.exec(prelude);
  if (!at) return {kind: 'rule', selectors: nestSelectors(parent.selectors, prelude), conditions: parent.conditions};
  const name = at[1].toLowerCase();
  const condition = tidy(`@${name} ${at[2]}`);
  if (name === 'keyframes' || name.endsWith('-keyframes')) return {kind: 'keyframes', selectors: [], conditions: [...parent.conditions, condition]};
  if (conditionRules.has(name)) return {...parent, conditions: [...parent.conditions, condition]};
  // @font-face, @property and similar rules declare no styles that read tokens.
  return {kind: 'skip', selectors: [], conditions: []};
}

function parseDeclaration(statement) {
  const match = /^(--[\w-]+|-?[a-zA-Z][\w-]*)\s*:([\s\S]*)$/.exec(statement);
  if (!match) return null;
  const property = match[1].startsWith('--') ? match[1] : match[1].toLowerCase();
  return {property, value: match[2].replace(/!\s*important\s*$/i, '').replace(/\s+/g, ' ').trim()};
}

/**
 * Every declaration in a stylesheet with the selector and the conditions it applies under.
 * Nesting, multi-line selectors and values, comments, strings and @media, @supports,
 * @container, @scope, @layer and @keyframes blocks are understood; line and end are the
 * first and last source lines of the declaration.
 */
export function parseDeclarations(text, file) {
  const declarations = [];
  const stack = [{kind: 'group', selectors: [], conditions: []}];
  let buffer = '', first = 0, last = 0, line = 1, depth = 0, quote = '';
  const take = char => {
    if (!/\s/.test(char)) {
      if (!first) first = line;
      last = line;
    }
    buffer += char;
  };
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '\n') line++;
    if (quote) {
      take(char);
      if (char === '\\' && index + 1 < text.length) {
        const next = text[++index];
        if (next === '\n') line++;
        take(next);
      } else if (char === quote) quote = '';
      continue;
    }
    if (char === '/' && text[index + 1] === '*') {
      const close = text.indexOf('*/', index + 2);
      const end = close < 0 ? text.length : close + 2;
      line += (text.slice(index, end).match(/\n/g) ?? []).length;
      buffer += ' ';
      index = end - 1;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      take(char);
      continue;
    }
    if (char === '(') depth++;
    else if (char === ')') depth = Math.max(0, depth - 1);
    else if (!depth && (char === '{' || char === ';' || char === '}')) {
      const statement = buffer.trim();
      const start = first, end = last;
      buffer = '';
      first = last = 0;
      const context = stack.at(-1);
      if (char === '{') {
        stack.push(openBlock(statement, context));
        continue;
      }
      if (statement && context.kind === 'rule') {
        const declaration = parseDeclaration(statement);
        if (declaration) declarations.push({file, line: start, end, selector: context.selectors.join(', '), conditions: context.conditions, ...declaration});
      }
      if (char === '}' && stack.length > 1) stack.pop();
      continue;
    }
    take(char);
  }
  return declarations;
}

/**
 * The custom properties a value reads, outermost first. overrides lists the properties that
 * come first when the name sits in a var() fallback: var(--button-text, var(--primary)) reads
 * --primary only when --button-text is not set.
 */
export function variableReferences(value) {
  const found = new Map();
  const visit = (text, overrides) => {
    const pattern = /var\(\s*(--[\w-]+)/g;
    for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
      const name = match[1];
      let depth = 1, index = pattern.lastIndex;
      for (; index < text.length && depth; index++) {
        if (text[index] === '(') depth++;
        else if (text[index] === ')') depth--;
      }
      const rest = text.slice(pattern.lastIndex, depth ? index : index - 1).trim();
      const known = found.get(name);
      if (!known || known.length > overrides.length) found.set(name, overrides);
      if (rest.startsWith(',')) visit(rest.slice(1), [...overrides, name]);
      pattern.lastIndex = index;
    }
  };
  visit(value, []);
  return [...found].map(([name, overrides]) => ({name, overrides}));
}

/** Root token names in tokens.json order, then the scoped ones. */
export function tokenNames(document) {
  const roots = Object.keys(document).filter(key => !documentFields.has(key)).flatMap(category => Object.keys(document[category] ?? {}));
  return [...roots, ...Object.keys(document.scoped ?? {})];
}

const unwrapWhere = selector => /^:where\((.*)\)$/.exec(selector)?.[1].trim() ?? selector;
const rootScope = themes => {
  const roots = new Set([':root', 'html', themes.light, themes.dark, `:root${themes.dark}`]);
  return selector => splitTopLevel(selector).every(part => roots.has(unwrapWhere(part)));
};
const pascal = text => text.replace(/(?:^|[-_])(\w)/g, (_, letter) => letter.toUpperCase());
const squash = text => text.toLowerCase().replace(/[^a-z0-9]/g, '');
const prefixesIn = text => [...new Set([...text.matchAll(/\.ids([A-Z][A-Za-z0-9]*)/g)].map(match => match[1]))];
const classesIn = selector => new Set([...selector.replace(/:not\([^()]*\)/g, '').matchAll(/\.(ids[\w-]+)/g)].map(match => match[1]));

/** The component a declaration styles: the class prefix its file owns, else the first prefix in the selector. */
function declarationComponent(declaration) {
  if (declaration.file.startsWith('src/styles/')) return sharedComponent;
  const prefixes = prefixesIn(`${declaration.selector} ${declaration.conditions.join(' ')}`);
  const folder = basename(dirname(declaration.file));
  const owners = [basename(declaration.file, '.css'), folder].map(squash);
  const owner = owners.map(name => prefixes.find(prefix => squash(prefix) === name)).find(Boolean);
  return owner ?? prefixes[0] ?? pascal(folder);
}

/** A component that styles another one inside it, such as ButtonGroup around Button, owns the path. */
function pathComponent(declarations) {
  const components = declarations.map(declarationComponent);
  const owned = [...new Set(components.filter(name => name !== sharedComponent))];
  if (owned.length <= 1) return owned[0] ?? sharedComponent;
  const composite = owned.find(name => declarations.some((declaration, index) => {
    if (components[index] !== name) return false;
    const prefixes = prefixesIn(declaration.selector);
    return owned.every(other => other === name || prefixes.includes(other));
  }));
  return composite ?? components.findLast(name => name !== sharedComponent);
}

const push = (map, key, value) => {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
};
const union = (list, values) => {
  for (const value of values) if (!list.includes(value)) list.push(value);
};

/**
 * Trace each token from the declarations that read it, through the package's own custom
 * properties, to the properties that use it. Paths from one component with the same property,
 * kind and steps are merged. Custom properties in a reference cycle stop the trace and are
 * reported instead, and a token nothing reads keeps an empty list.
 */
export function collectTokenUsages({sheets, document, undeclared = undeclaredTokens}) {
  const names = tokenNames(document);
  const tokens = new Set(names);
  const isRoot = rootScope(document.themes ?? defaultThemes);
  const scopedSelectors = new Map(Object.entries(document.scoped ?? {}).map(([name, token]) => [name, new Set(token.variants.map(variant => variant.selector))]));
  const declarations = sheets.flatMap(sheet => parseDeclarations(sheet.text, sheet.file));
  // Token definitions are tokens.json's own references; the index follows what components read.
  const definition = ({property, selector}) => tokens.has(property) && (isRoot(selector) || Boolean(scopedSelectors.get(property)?.has(selector)));
  const entries = declarations
    .map((declaration, index) => ({
      declaration,
      index,
      references: variableReferences(declaration.value),
      rule: [declaration.file, declaration.selector, ...declaration.conditions].join('\n'),
      classes: classesIn(declaration.selector),
    }))
    .filter(entry => !definition(entry.declaration));
  const readers = new Map(), writers = new Map(), local = new Map(), classOwners = new Map();
  for (const entry of entries) {
    for (const reference of entry.references) push(readers, reference.name, {entry, reference});
    const {property, selector} = entry.declaration;
    if (!property.startsWith('--')) continue;
    push(writers, property, entry);
    push(local, entry.rule, property);
    if (/^\.[\w-]+$/.test(selector)) push(classOwners, selector.slice(1), property);
  }

  // Custom properties in a dependency cycle are invalid where the cycle forms, so no path uses them.
  const cyclic = new Map();
  const order = new Map(), low = new Map(), stack = [], onStack = new Set();
  const edges = name => [...new Set((writers.get(name) ?? []).flatMap(entry => entry.references.map(reference => reference.name)))].filter(next => writers.has(next));
  const connect = name => {
    order.set(name, order.size);
    low.set(name, order.get(name));
    stack.push(name);
    onStack.add(name);
    for (const next of edges(name)) {
      if (!order.has(next)) {
        connect(next);
        low.set(name, Math.min(low.get(name), low.get(next)));
      } else if (onStack.has(next)) low.set(name, Math.min(low.get(name), order.get(next)));
    }
    if (low.get(name) !== order.get(name)) return;
    const members = [];
    let member;
    do {
      member = stack.pop();
      onStack.delete(member);
      members.push(member);
    } while (member !== name);
    if (members.length > 1 || edges(name).includes(name)) {
      const cycle = members.sort();
      for (const item of cycle) cyclic.set(item, cycle);
    }
  };
  for (const name of writers.keys()) if (!order.has(name)) connect(name);

  /*
   * Whether a reader can receive a writer's value. A rule that declares the property itself
   * keeps its own value unless the writer is a more specific form of its selector, and a class
   * that declares the property, such as .idsButton-secondary, keeps it from other classes.
   */
  const extendsSelector = (selector, base) => selector === base || (selector.startsWith(base) && /^[\s:.[#>+~]/.test(selector.slice(base.length)));
  const visible = (writer, reader, name) => {
    if ((local.get(reader.rule) ?? []).includes(name) && writer.rule !== reader.rule && !extendsSelector(writer.declaration.selector, reader.declaration.selector)) return false;
    for (const owner of reader.classes) {
      if (!writer.classes.has(owner) && (classOwners.get(owner) ?? []).includes(name)) return false;
    }
    return true;
  };

  const usages = new Map();
  for (const token of names) {
    const rows = new Map(), cycles = new Map();
    const record = path => {
      const last = path.at(-1).entry;
      const via = path.slice(0, -1).map(step => step.entry.declaration.property);
      const overrides = [...new Set(path.flatMap(step => step.reference.overrides))];
      const {property} = last.declaration;
      const kind = overrides.length ? 'fallback' : via.length || property.startsWith('--') ? 'alias' : 'direct';
      const component = pathComponent(path.map(step => step.entry.declaration));
      const key = [component, property, kind, ...via].join('\n');
      const row = rows.get(key) ?? {component, property, kind, via, overrides: [], from: [], through: [], at: []};
      rows.set(key, row);
      union(row.overrides, overrides);
      if (path.length > 1) union(row.from, [path[0].entry.index]);
      union(row.through, path.slice(1, -1).map(step => step.entry.index));
      union(row.at, [last.index]);
    };
    const walk = (name, steps, seen) => {
      for (const {entry, reference} of readers.get(name) ?? []) {
        const previous = steps.at(-1);
        if (previous && !visible(previous.entry, entry, name)) continue;
        const path = [...steps, {entry, reference}];
        const {property} = entry.declaration;
        const cycle = property.startsWith('--') ? cyclic.get(property) : undefined;
        if (cycle) cycles.set(cycle.join('\n'), cycle);
        // A component that sets another token, such as --text-on-color, ends the path there.
        else if (!property.startsWith('--') || tokens.has(property)) record(path);
        else if (!seen.has(property)) walk(property, path, new Set(seen).add(property));
      }
    };
    walk(token, [], new Set([token]));
    usages.set(token, {
      rows: [...rows.values()],
      cycles: [...cycles.values()].map(cycle => ({names: cycle, sites: cycle.flatMap(member => writers.get(member).map(entry => entry.index))})),
    });
  }

  const used = new Set();
  for (const {rows, cycles} of usages.values()) {
    for (const row of rows) for (const index of [...row.from, ...row.through, ...row.at]) used.add(index);
    for (const cycle of cycles) for (const index of cycle.sites) used.add(index);
  }
  const siteOrder = [...used].sort((left, right) => left - right);
  const position = new Map(siteOrder.map((index, site) => [index, site]));
  const files = [...new Set(siteOrder.map(index => declarations[index].file))];
  const sites = siteOrder.map(index => {
    const {file, line, end, selector, conditions} = declarations[index];
    return {file: files.indexOf(file), line, ...(end > line ? {end} : {}), selector, ...(conditions.length ? {when: conditions} : {})};
  });
  const positions = list => [...new Set(list.map(index => position.get(index)))].sort((left, right) => left - right);
  const hookKind = name =>
    undeclared.find(entry => (entry.names ? entry.names.includes(name) : entry.pattern.test(name)))?.kind ??
    (tokens.has(name) ? 'token' : writers.has(name) ? 'package' : 'undeclared');
  const hooks = new Set();
  const tokenEntries = names.map(name => {
    const {rows, cycles} = usages.get(name);
    for (const row of rows) for (const hook of row.overrides) hooks.add(hook);
    const usage = {
      reads: rows.map(row => ({...row, from: positions(row.from), through: positions(row.through), at: positions(row.at)})),
    };
    if (cycles.length) usage.cycles = cycles.map(cycle => ({names: cycle.names, sites: positions(cycle.sites)}));
    return [name, usage];
  });
  return {
    schemaVersion: 1,
    source: indexSource,
    sourceRoot,
    files,
    sites,
    hooks: Object.fromEntries([...hooks].sort().map(name => [name, hookKind(name)])),
    tokens: Object.fromEntries(tokenEntries),
  };
}

export async function readPackageSheets(files = componentStyles) {
  return Promise.all(files.map(async file => ({file, text: await readFile(resolve(packageRoot, file), 'utf8')})));
}

export async function readTokenDocument() {
  return JSON.parse(await readFile(tokenDocumentPath, 'utf8'));
}

export async function generateTokenUsages() {
  const [sheets, document] = await Promise.all([readPackageSheets(), readTokenDocument()]);
  return collectTokenUsages({sheets, document});
}
