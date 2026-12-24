import assert from 'node:assert/strict';
import test from 'node:test';
import { inspectStyles } from '../scripts/style-policy.mjs';

const table = 'src/components/table/Table.tsx';
const grid = 'src/components/data-grid/DataGrid.tsx';
const barrel = 'src/components/table/index.ts';
const check = entries => inspectStyles(Object.entries(entries).map(([file, text]) => ({ file, text }))).findings;

test('the whole runtime cycle is reported through re-exports, with the forbidden dependency line', () => {
  const problems = check({
    [grid]: 'import {Table} from "../table"; export const DataGrid = Table;',
    [barrel]: 'export * from "./Table.js";',
    [table]: '// Table\nexport {DataGrid as Table} from "../data-grid/DataGrid";',
  });
  assert.deepEqual(problems.find(i => i.rule === 'runtime-cycle'), {
    rule: 'runtime-cycle', file: table, line: 2, detail: [grid, barrel, table, grid].join(' → '),
  });
  assert.deepEqual(problems.find(i => i.rule === 'reverse-import'), {
    rule: 'reverse-import', file: table, line: 2, detail: [table, grid].join(' → '),
  });
});

test('new ordinary components and shared modules cannot import higher features even without a cycle', () => {
  const problems = check({
    'src/shared/measure.ts': 'import "../components/table/Table";',
    [table]: 'export const Table = 1;',
    'src/components/fresh/Fresh.tsx': 'import { DataGrid } from "../../barrel";',
    'src/barrel.ts': 'export * from "./components/data-grid/DataGrid";',
    [grid]: 'export const DataGrid = 1;',
  });
  assert.deepEqual(problems.map(i => i.rule), ['reverse-import', 'reverse-import']);
  assert.match(problems[1].detail, /Fresh.tsx → src\/barrel.ts → .*DataGrid.tsx/);
});

test('composition and explicit type-only references do not create reverse runtime paths', () => {
  assert.deepEqual(check({
    [grid]: 'import {Table, type Column} from "../table"; export const DataGrid = Table;',
    [barrel]: 'export * from "./Table";',
    [table]: `
      import type {DataGrid} from "../data-grid/DataGrid";
      import {type DataGrid as Grid} from "../data-grid/DataGrid";
      export type * from "../data-grid/DataGrid";
      export {type DataGrid as Shape} from "../data-grid/DataGrid";
      export type Column = Grid;
      export const Table = 1;`,
  }), []);
});
