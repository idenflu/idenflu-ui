import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

// Issue #114: rangeLayout="auto" | "inline" | "stacked" on DateRangePicker and DateTimeRangePicker.
const React = await import('react');
const { renderToStaticMarkup } = await import('react-dom/server');
const { DatePicker, DateRangePicker, DateTimePicker, DateTimeRangePicker } = await import('../dist/index.js');
const h = React.createElement;
const css = (await readFile(new URL('../dist/styles.css', import.meta.url), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');

const cases = [
  ['DateRangePicker', DateRangePicker, 'idsField-group idsField-pickerGroup idsField-pickerRangeGroup', [
    { label: '조회 기간' },
    { label: '계약 기간', name: 'contract', defaultValue: ['2026-01-01', '2026-12-31'], startLabel: '계약 시작일', endLabel: '계약 종료일', helperText: '연 단위', required: true },
    { label: '채움', variant: 'fill', defaultValue: ['2026-11-02', '2026-11-06'], size: 'lg' },
    { label: '읽기 전용', defaultValue: ['2026-11-02', '2026-11-06'], readOnly: true },
    { label: '비활성', disabled: true, size: 'sm' },
  ]],
  ['DateTimeRangePicker', DateTimeRangePicker, 'idsField-group idsField-pickerGroup idsField-pickerRangeGroup idsDateTimePicker-rangeGroup', [
    { label: '점검 기간' },
    { label: '이용 기간', name: 'booking', defaultValue: ['2026-11-12T09:00', '2026-11-12T17:30'], startLabel: '이용 시작 일시', endLabel: '이용 종료 일시', minuteStep: 15, required: true },
    { label: '채움', variant: 'fill', defaultValue: ['2026-11-12T09:00:05', '2026-11-12T17:30:10'], showSeconds: true },
    { label: '읽기 전용', defaultValue: ['2026-11-12T09:00', '2026-11-12T17:30'], readOnly: true },
    { label: '비활성', disabled: true },
  ]],
];
const layoutClass = { inline: 'idsField-pickerRangeInline', stacked: 'idsField-pickerRangeStacked' };
const groupClass = markup => /class="([^"]*idsField-pickerRangeGroup[^"]*)"/.exec(markup)?.[1];

for (const [name, Picker, base, propsList] of cases) {
  test(`${name} keeps the automatic layout unless rangeLayout fixes one`, () => {
    for (const props of propsList) {
      const automatic = renderToStaticMarkup(h(Picker, props));
      assert.equal(groupClass(automatic), base, `${props.label}: no layout class by default`);
      assert.equal(renderToStaticMarkup(h(Picker, { ...props, rangeLayout: 'auto' })), automatic, `${props.label}: auto is the default`);
      assert.equal(renderToStaticMarkup(h(Picker, { ...props, rangeLayout: undefined })), automatic, `${props.label}: undefined is the default`);

      for (const [rangeLayout, added] of Object.entries(layoutClass)) {
        const fixed = renderToStaticMarkup(h(Picker, { ...props, rangeLayout }));
        assert.equal(groupClass(fixed), `${base} ${added}`, `${props.label}: ${rangeLayout} adds one class to the range group`);
        // Names, ids, labels, order, the popup button and hidden form values are the same in every layout.
        assert.equal(fixed.replace(` ${added}`, ''), automatic, `${props.label}: ${rangeLayout} changes nothing else`);
        assert.equal(fixed.split(added).length, 2, `${props.label}: ${rangeLayout} class appears once`);
      }
    }
  });
}

test('single pickers ignore the range layout classes', () => {
  for (const markup of [renderToStaticMarkup(h(DatePicker, { label: '등록일' })), renderToStaticMarkup(h(DateTimePicker, { label: '게시 일시' }))]) {
    assert.doesNotMatch(markup, /idsField-pickerRange(Group|Inline|Stacked)/);
  }
});

test('the automatic switch keeps 18em and 27em and skips an inline range', () => {
  const rules = [...css.matchAll(/@container picker-range\s*\(\s*width\s*<\s*([\d.]+em)\s*\)\s*\{\s*([^{]+)\{/g)].map(match => [match[1], match[2].trim()]);
  assert.deepEqual(rules, [
    ['18em', '.idsField-pickerRangeGroup:where(:not(.idsField-pickerRangeInline))'],
    ['27em', '.idsDateTimePicker-rangeGroup:where(:not(.idsField-pickerRangeInline))'],
  ]);
  // stacked uses the declarations of the automatic two-row layout, outside any container query.
  const body = selector => new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css)?.[1].replace(/\s+/g, '');
  const stacked = body('.idsField-pickerRangeStacked');
  assert.ok(stacked, '.idsField-pickerRangeStacked is a top-level rule');
  for (const selector of rules.map(rule => rule[1])) assert.equal(body(selector), stacked, `${selector} matches the stacked layout`);
  assert.match(stacked, /grid-template:var\(--_ids-range-stacked\)/);
  assert.doesNotMatch(css, /\.idsField-pickerRangeInline\s*\{/, 'inline needs no declarations of its own');
});

test('range pickers accept only the three layouts in their public types', () => {
  const program = ts.createProgram([fileURLToPath(new URL('./range-layout.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n',
  }));
});
