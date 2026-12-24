import { posix } from 'node:path';
import ts from 'typescript';

export const componentOf = file => file.match(/^src\/components\/([^/]+)\//)?.[1];

// Export stars and namespace imports evaluate the target too. A list with only
// type specifiers has no bindings at runtime in the package's build.
function runtimeModule(node) {
  if (ts.isImportDeclaration(node)) {
    const clause = node.importClause;
    if (clause?.isTypeOnly) return;
    const bindings = clause?.namedBindings;
    if (!clause?.name && bindings && ts.isNamedImports(bindings) &&
        bindings.elements.length && bindings.elements.every(item => item.isTypeOnly)) return;
    return node.moduleSpecifier;
  }
  if (ts.isExportDeclaration(node)) {
    const clause = node.exportClause;
    if (node.isTypeOnly || (clause && ts.isNamedExports(clause) &&
        clause.elements.length && clause.elements.every(item => item.isTypeOnly))) return;
    return node.moduleSpecifier;
  }
  if (ts.isImportEqualsDeclaration(node) && !node.isTypeOnly &&
      ts.isExternalModuleReference(node.moduleReference)) return node.moduleReference.expression;
  if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(node.expression) && node.expression.text === 'require'))) return node.arguments[0];
}

function localModule(file, specifier, sources) {
  if (!specifier.startsWith('.')) return;
  const path = posix.join(posix.dirname(file), specifier).replace(/\.jsx?$/, '');
  return [path, path + '.ts', path + '.tsx', path + '/index.ts', path + '/index.tsx']
    .find(candidate => sources.has(candidate));
}

export function runtimeGraph(sources) {
  const graph = new Map();
  for (const [file, source] of sources) {
    const edges = [];
    function visit(node) {
      const specifier = runtimeModule(node);
      if (specifier && ts.isStringLiteralLike(specifier)) {
        const target = localModule(file, specifier.text, sources);
        if (target) edges.push({
          target,
          line: source.getLineAndCharacterOfPosition(specifier.getStart()).line + 1,
          exported: ts.isExportDeclaration(node),
        });
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
    graph.set(file, edges);
  }
  return graph;
}

// Unknown components are checked as ordinary components, including new ones.
// Shared modules may depend on other foundations, never on product features.
const composites = new Set(['data-grid', 'filter-bar', 'tree-select', 'datetime-picker', 'command-palette']);
function tier(file) {
  const component = componentOf(file);
  if (component === 'locale' || /^src\/(shared|icons)\//.test(file)) return 0;
  if (composites.has(component)) return 2;
  return component ? 1 : undefined;
}

export function checkDependencies(graph, report) {
  const stack = [];
  const visited = new Set();
  function walk(file) {
    if (visited.has(file)) return;
    visited.add(file);
    stack.push(file);
    for (const { target, line } of graph.get(file)) {
      const cycle = stack.indexOf(target);
      if (cycle >= 0) report('runtime-cycle', file, line, [...stack.slice(cycle), target].join(' → '));
      else walk(target);
    }
    stack.pop();
  }
  for (const file of graph.keys()) walk(file);

  // Follow intermediate barrels as well as direct imports. Report the path
  // starting at the forbidden import, even without a cycle in the opposite direction.
  for (const [file, edges] of graph) {
    const level = tier(file);
    if (level === undefined) continue;
    const seen = new Set([file]);
    function check({ target, line }, path, firstLine = line) {
      if (seen.has(target)) return;
      seen.add(target);
      const next = [...path, target];
      if (tier(target) > level) report('reverse-import', file, firstLine, next.join(' → '));
      else if (tier(target) === undefined) {
        for (const edge of graph.get(target)) {
          check(edge, next, firstLine);
        }
      }
    }
    for (const edge of edges) check(edge, [file]);
  }
}
