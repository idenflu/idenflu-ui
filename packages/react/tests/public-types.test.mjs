import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import ts from 'typescript';

// Reuse one compiler program per environment. Keep the different ambient types
// separate so an API cannot accidentally start depending on a wider DOM library.
const defaults = {
  target: ts.ScriptTarget.ES2020,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  strict: true,
  skipLibCheck: true,
  noEmit: true,
};
const dom = ['lib.es2020.d.ts', 'lib.dom.d.ts'];
const fixtures = new Set(readdirSync(import.meta.dirname).filter(file => file.endsWith('.types.tsx')));

function checkTypes(name, files, options) {
  for (const file of files) assert.ok(fixtures.delete(file), `Missing or repeated type fixture: ${file}`);
  test(`public types with ${name} (${files.length} files)`, () => {
    const paths = files.map(file => resolve(import.meta.dirname, file));
    const program = ts.createProgram(paths, { ...defaults, ...options });
    const errors = ts.getPreEmitDiagnostics(program);
    assert.equal(errors.length, 0, ts.formatDiagnostics(errors, {
      getCurrentDirectory: () => process.cwd(),
      getCanonicalFileName: file => file,
      getNewLine: () => '\n',
    }));
  });
}

checkTypes('the default TypeScript libraries', [
  'chart-view.types.tsx', 'combo-chart.types.tsx', 'data-grid-features.types.tsx',
], {});
checkTypes('DOM iterables', ['tabs.types.tsx'], { lib: [...dom, 'lib.dom.iterable.d.ts'] });
checkTypes('ES2022 and React', ['tree-grid.types.tsx'], { target: ts.ScriptTarget.ES2022, types: ['react'] });
checkTypes('ES2020 and DOM', [...fixtures], { lib: dom });
