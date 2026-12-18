import { readFile } from "node:fs/promises";
import ts from "typescript";

// Value factories without side effects. A call is annotated only when it
// initialises a module-level binding and its callee is bound by an import from
// the listed module, so local helpers and shadowed names are never matched.
const pureFactories = new Map([
  ["react", new Set(["createContext", "forwardRef", "memo"])],
  ["class-variance-authority", new Set(["cva"])],
]);
const annotation = "/* @__PURE__ */ ";

function unwrap(expression) {
  while (ts.isAsExpression(expression) || ts.isSatisfiesExpression(expression)
    || ts.isParenthesizedExpression(expression) || ts.isNonNullExpression(expression)) {
    expression = expression.expression;
  }
  return expression;
}

export function annotatePureCalls(source, fileName) {
  const kind = fileName.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, kind);
  const named = new Set();
  const namespaces = new Map();
  for (const statement of file.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const factories = pureFactories.get(statement.moduleSpecifier.text);
    const clause = statement.importClause;
    if (!factories || !clause || clause.isTypeOnly) continue;
    const bindings = clause.namedBindings;
    if (bindings && ts.isNamespaceImport(bindings)) namespaces.set(bindings.name.text, factories);
    if (bindings && ts.isNamedImports(bindings)) {
      for (const element of bindings.elements) {
        if (!element.isTypeOnly && factories.has((element.propertyName ?? element.name).text)) named.add(element.name.text);
      }
    }
  }
  const isPureFactory = callee => ts.isIdentifier(callee)
    ? named.has(callee.text)
    : ts.isPropertyAccessExpression(callee) && ts.isIdentifier(callee.expression)
      && Boolean(namespaces.get(callee.expression.text)?.has(callee.name.text));
  const positions = [];
  for (const statement of file.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const { initializer } of statement.declarationList.declarations) {
      const call = initializer && unwrap(initializer);
      if (!call || !ts.isCallExpression(call) || !isPureFactory(call.expression)) continue;
      const start = call.getStart(file);
      if (!source.slice(call.getFullStart(), start).includes("__PURE__")) positions.push(start);
    }
  }
  let output = source;
  for (const position of positions.reverse()) output = output.slice(0, position) + annotation + output.slice(position);
  return { code: output, count: positions.length };
}

// esbuild plugin for the package sources. It changes only the code handed to
// esbuild and leaves the TypeScript sources and declaration build untouched.
export function pureCallsPlugin({ include, onFile } = {}) {
  return {
    name: "pure-calls",
    setup(build) {
      build.onLoad({ filter: /\.tsx?$/ }, async ({ path }) => {
        if (include && !include(path)) return undefined;
        const source = await readFile(path, "utf8");
        const { code, count } = annotatePureCalls(source, path);
        onFile?.(path, count);
        return { contents: code, loader: path.endsWith(".tsx") ? "tsx" : "ts" };
      });
    },
  };
}
