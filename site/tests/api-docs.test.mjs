import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, writeFile, rm, readFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {packageRoot, repositoryRoot, siteRoot} from '../scripts/runtime.mjs';
import {
  apiMetadataPath, assertDeclarationsCurrent, assertMetadataCurrent,
  canonicalType, checkAPIDocuments, collectMissingOwnProperties, collectPublicAPI,
  metadataDifferences, sourceDocumentedContracts, validateAPICoverage, validateAPIDocument,
  validateContractCompleteness, validateSourceDocumentation,
} from '../scripts/check-api-docs.mjs';


test('Docs site API tables cover the selected public contracts and use current declaration types', async () => {
  const result = await checkAPIDocuments();
  assert.ok(result.tables > 0);
  assert.ok(result.properties > 0);
  const {contracts} = JSON.parse(await readFile(apiMetadataPath, 'utf8'));
  assert.equal(contracts.Select.label.type, 'string');
  assert.match(contracts.SearchSelect.ref.type, /HTMLInputElement/);
  assert.match(contracts.NumberField.ref.type, /HTMLInputElement/);
  assert.match(contracts.DateRangePicker.endInputRef.type, /HTMLInputElement/);
  assert.match(contracts.TimePicker['aria-invalid'].type, /"grammar"/);
  assert.match(contracts.DateTimeRangePicker.endInputRef.type, /HTMLInputElement/);
  assert.match(contracts['DataGrid<T>'].rows.type, /readonly T\[\]/);
  assert.doesNotMatch(JSON.stringify(contracts), /Size\$|import\("\/|__api_docs_probe__/);
});

test('public API metadata stays identical from repository, docs site and package working directories', async () => {
  const expected = JSON.parse(await readFile(apiMetadataPath, 'utf8'));
  const scriptURL = pathToFileURL(resolve(siteRoot, 'scripts/check-api-docs.mjs')).href;
  const source = `import {collectPublicAPI} from ${JSON.stringify(scriptURL)};
process.stdout.write(JSON.stringify(collectPublicAPI()));`;
  for (const cwd of [repositoryRoot, siteRoot, packageRoot]) {
    const output = execFileSync(process.execPath, ['--input-type=module', '-e', source], {cwd, encoding: 'utf8'});
    assertMetadataCurrent(expected, JSON.parse(output));
  }
});

test('an exported type or optionality change fails the metadata check and stale declarations are rejected', async () => {
  const temporary = await mkdtemp(join(tmpdir(), 'idf-ui-site-api-docs-'));
  try {
    const entryPath = join(temporary, 'index.d.ts');
    const definitions = {Widget: 'UI.WidgetProps'};
    await writeFile(entryPath, 'export interface WidgetProps { value?: string; }');
    const original = collectPublicAPI({entryPath, definitions});
    assert.equal(original.contracts.Widget.value.type, 'string | undefined');
    assert.equal(original.contracts.Widget.value.optional, true);

    await writeFile(entryPath, 'export interface WidgetProps { value?: readonly string[]; }');
    const changedType = collectPublicAPI({entryPath, definitions});
    assert.match(changedType.contracts.Widget.value.type, /readonly string\[\]/);
    assert.throws(() => assertMetadataCurrent(original, changedType), /metadata is stale[\s\S]*contracts\.Widget\.value\.type: expected "string \| undefined"; actual "readonly string\[\] \| undefined"/);
    assert.throws(() => assertDeclarationsCurrent(changedType, original), /do not match the source exports/);

    await writeFile(entryPath, 'export interface WidgetProps { value: string; }');
    const changedOptionality = collectPublicAPI({entryPath, definitions});
    assert.equal(changedOptionality.contracts.Widget.value.optional, false);
    assert.throws(() => assertMetadataCurrent(original, changedOptionality), /metadata is stale/);
  } finally {
    await rm(temporary, {recursive: true, force: true});
  }
});

test('table validation follows shared arrays and rejects a misspelled documented property', () => {
  const metadata = {contracts: {Widget: {
    label: {type: 'string', optional: false},
    value: {type: 'string | undefined', optional: true},
  }}};
  const source = `const common = [['label', '필수', '입력 이름']];
const rows = [...common, ['value', 'undefined', '입력 값']] as const;
export const reference = <ReferenceTable contracts="Widget" rows={rows} />;`;
  const result = validateAPIDocument(source, metadata);
  assert.equal(result.tables, 1);
  assert.equal(result.properties, 2);
  validateAPICoverage(metadata, result.documented);
  assert.throws(() => validateAPIDocument(source.replace("['value',", "['vaule',"), metadata), /Unknown property vaule/);
  assert.throws(() => validateAPIDocument(source.replace('contracts="Widget"', 'contracts="Missing"'), metadata), /Unknown public API contract/);
});

test('removing a documented row or adding an undocumented public property fails coverage', () => {
  const metadata = {contracts: {Widget: {
    label: {type: 'string', optional: false},
    value: {type: 'string | undefined', optional: true},
  }}};
  const result = validateAPIDocument('<ReferenceTable contracts="Widget" rows={[["label", "필수", "입력 이름"]]} />', metadata);
  assert.throws(() => validateAPICoverage(metadata, result.documented), /Widget\.value/);
  const documented = new Map([['Widget', new Set(['label', 'value'])]]);
  validateAPICoverage(metadata, documented);
  metadata.contracts.Widget.newOption = {type: 'boolean | undefined', optional: true};
  assert.throws(() => validateAPICoverage(metadata, documented), /Widget\.newOption/);
});

test('property tables cannot reintroduce handwritten types and editorial defaults are not treated as verified types', () => {
  const metadata = {contracts: {Widget: {value: {type: 'string', optional: false}}}};
  assert.throws(() => validateAPIDocument('<ReferenceTable contracts="Widget" rows={[["value", "string", "", "값"]]} />', metadata), /types come from public declarations/);
  const first = validateAPIDocument('<ReferenceTable contracts="Widget" rows={[["value", "서술 기본값", "설명"]]} />', metadata);
  const second = validateAPIDocument('<ReferenceTable contracts="Widget" rows={[["value", "다른 서술", "수정한 설명"]]} />', metadata);
  assert.deepEqual(first.documented, second.documented);
});

test('a Pick contract must list every prop the component declares, not inherited HTML attributes', () => {
  assert.deepEqual(collectMissingOwnProperties(), []);
  const definitions = {Alert: "Pick<ComponentProps<typeof UI.Alert>, 'action' | 'role'>"};
  const missing = collectMissingOwnProperties({definitions, exclusions: {}});
  assert.deepEqual(missing, ['Alert.icon', 'Alert.severity', 'Alert.variant']);
  assert.ok(!missing.some(name => /Alert\.(id|title|onClick|className)$/.test(name)));
  assert.deepEqual(collectMissingOwnProperties({definitions, exclusions: {Alert: {icon: 'reason', severity: 'reason', variant: 'reason'}}}), []);
  assert.throws(() => validateContractCompleteness(missing), /Alert\.severity/);
});

test('union normalization ignores order but preserves nullability and nested function types', () => {
  assert.equal(canonicalType('"absolute" | "fixed" | undefined'), canonicalType('undefined | "fixed" | "absolute"'));
  assert.equal(canonicalType('((value: string | null) => void) | undefined'), canonicalType('undefined | ((value: null | string) => void)'));
  assert.notEqual(canonicalType('string | null'), canonicalType('string | undefined'));
});

const widgetDeclarations = ({size = '크기를 정합니다. 값을 생략하면\n   * 상위 컨트롤 크기를 따릅니다.', label = ''} = {}) => `import type * as React from 'react';
type Tone = 'calm' | 'loud';
export interface WidgetProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * ${size}
   * @defaultValue 상위 컨트롤 크기, 없으면 'md'
   * @example
   * \`\`\`tsx
   * <Toolbar size="sm"><Widget /></Toolbar>
   * \`\`\`
   */
  size?: 'sm' | 'md';
  /** 필수 이름입니다.${label} */
  label: string;
  plain?: boolean;
  /** 강조 정도입니다. @defaultValue 'calm' */
  tone?: Tone;
}
// Like the bundled declarations, only the listed names are exported, so Tone stays private.
export {};`;
const widgetContract = {Widget: "Pick<UI.WidgetProps, 'size' | 'label' | 'plain' | 'tone' | 'aria-label' | 'onClick'>"};

test('source-documented contracts read package TSDoc while inherited React props stay editorial', async () => {
  const temporary = await mkdtemp(join(tmpdir(), 'idf-ui-site-api-tsdoc-'));
  try {
    const entryPath = join(temporary, 'index.d.ts');
    await writeFile(entryPath, widgetDeclarations());
    const {contracts: {Widget}} = collectPublicAPI({entryPath, definitions: widgetContract, documented: ['Widget']});
    assert.deepEqual(Widget.size, {
      type: '"md" | "sm" | undefined', optional: true, source: 'package',
      description: '크기를 정합니다. 값을 생략하면 상위 컨트롤 크기를 따릅니다.',
      defaultValue: "상위 컨트롤 크기, 없으면 'md'",
      examples: ['```tsx\n<Toolbar size="sm"><Widget /></Toolbar>\n```'],
    });
    assert.equal(Widget.label.description, '필수 이름입니다.');
    // @types/react documents aria-label in English; that text must not reach the tables.
    assert.deepEqual(Object.keys(Widget['aria-label']), ['type', 'optional', 'source']);
    assert.equal(Widget['aria-label'].source, 'inherited');
    assert.deepEqual(Widget.plain, {type: 'boolean | undefined', optional: true, source: 'package'});
    const editorial = collectPublicAPI({entryPath, definitions: widgetContract, documented: []});
    assert.deepEqual(Object.keys(editorial.contracts.Widget.size), ['type', 'optional']);

    const metadata = {contracts: {Widget}};
    assert.throws(() => validateSourceDocumentation(metadata, new Map(), {}),
      /Missing TSDoc descriptions[^\n]*: Widget\.plain\n[^\n]*Missing @defaultValue[^\n]*: Widget\.plain$/);
    const plainRow = new Map([['Widget', new Set(['plain'])]]);
    assert.deepEqual(validateSourceDocumentation(metadata, plainRow, {Widget: {plain: 'The table explains the native fallback.'}}), {described: 3, inherited: 2, excepted: 1});
    assert.throws(() => validateSourceDocumentation(metadata, new Map(), {Widget: {plain: 'reason'}}), /Unused descriptionExceptions entries: Widget\.plain \(the table reads its TSDoc\)/);
    assert.throws(() => validateSourceDocumentation(metadata, plainRow, {Widget: {plain: 'reason', onClick: 'reason'}}), /Widget\.onClick \(not a package prop/);

    await writeFile(entryPath, widgetDeclarations({label: '\n   * @defaultValue \'이름\''}));
    const requiredDefault = collectPublicAPI({entryPath, definitions: widgetContract, documented: ['Widget']});
    assert.throws(() => validateSourceDocumentation(requiredDefault, plainRow, {Widget: {plain: 'reason'}}), /Required props cannot declare @defaultValue: Widget\.label/);

    await writeFile(entryPath, widgetDeclarations({size: 'Tone 값으로 크기를 정합니다.'}));
    assert.throws(() => collectPublicAPI({entryPath, definitions: widgetContract, documented: ['Widget']}), /internal types that users cannot import: Widget\.size \(Tone\)/);
  } finally {
    await rm(temporary, {recursive: true, force: true});
  }
});

test('table rows read TSDoc by name, keep editorial rows for inherited props and reject repeated or diverging text', () => {
  const size = {type: '"md" | "sm" | undefined', optional: true, source: 'package', description: '크기를 정합니다.', defaultValue: "'md'"};
  const metadata = {contracts: {
    Widget: {size, onClick: {type: 'React.MouseEventHandler | undefined', optional: true, source: 'inherited'}},
    Gadget: {size: {...size, description: '높이를 정합니다.'}},
    Legacy: {value: {type: 'string | undefined', optional: true}},
  }};
  const valid = validateAPIDocument('<ReferenceTable contracts="Widget" rows={[["size"], ["onClick", "undefined", "클릭 처리기입니다."]]} />', metadata);
  assert.deepEqual([...valid.documented.get('Widget')], ['size', 'onClick']);
  assert.deepEqual([...valid.editorial.get('Widget')], ['onClick']);
  validateSourceDocumentation({contracts: {Widget: metadata.contracts.Widget}}, valid.editorial, {});

  assert.throws(() => validateAPIDocument('<ReferenceTable contracts="Widget" rows={[["onClick"]]} />', metadata), /Widget\.onClick has no TSDoc description because React declares it/);
  assert.throws(() => validateAPIDocument('<ReferenceTable contracts="Legacy" rows={[["value"]]} />', metadata), /Legacy\.value has no TSDoc description because its contract does not read TSDoc/);
  assert.throws(() => validateAPIDocument('<ReferenceTable contracts="Widget" rows={[["size / onClick"]]} />', metadata), /names one property/);
  assert.throws(() => validateAPIDocument('<ReferenceTable contracts={["Widget", "Gadget"]} rows={[["size"]]} />', metadata), /Widget \/ Gadget\.size: the TSDoc descriptions or defaults differ/);
  const repeated = validateAPIDocument('<ReferenceTable contracts="Widget" rows={[["size", "\'md\'", "크기를 정합니다."], ["onClick", "undefined", "클릭"]]} />', metadata);
  assert.throws(() => validateSourceDocumentation({contracts: {Widget: metadata.contracts.Widget}}, repeated.editorial, {}), /repeat descriptions that live in TSDoc[^\n]*: Widget\.size$/);
});

test('one TSDoc edit without regenerating fails the check with the component and prop name', async () => {
  const temporary = await mkdtemp(join(tmpdir(), 'idf-ui-site-api-stale-'));
  try {
    const entryPath = join(temporary, 'index.d.ts');
    await writeFile(entryPath, widgetDeclarations());
    const generated = collectPublicAPI({entryPath, definitions: widgetContract, documented: ['Widget']});
    await writeFile(entryPath, widgetDeclarations({size: '높이와 여백을 정합니다.'}));
    const edited = collectPublicAPI({entryPath, definitions: widgetContract, documented: ['Widget']});
    assert.deepEqual(metadataDifferences(edited, generated), ['Widget.size (description)']);
    assert.throws(() => assertMetadataCurrent(edited, generated), /metadata is stale: Widget\.size \(description\)\. Build/);
    assert.throws(() => assertDeclarationsCurrent(edited, generated), /do not match the source exports: Widget\.size \(description\)\. Build/);
    const {contracts: {Widget: {plain: _plain, ...rest}}} = generated;
    assert.deepEqual(metadataDifferences(generated, {...generated, contracts: {Widget: rest}}), ['Widget.plain (missing from the generated file)']);
  } finally {
    await rm(temporary, {recursive: true, force: true});
  }
});

test('pilot descriptions, conditional defaults and composition examples survive in the built declarations', async () => {
  const {contracts} = JSON.parse(await readFile(apiMetadataPath, 'utf8'));
  for (const name of sourceDocumentedContracts) {
    for (const [property, entry] of Object.entries(contracts[name])) {
      if (entry.source === 'inherited') {
        assert.equal(entry.description, undefined, `${name}.${property}`);
        continue;
      }
      assert.equal(entry.source, 'package', `${name}.${property}`);
      assert.match(entry.description, /[가-힣]/, `${name}.${property} is described in Korean`);
      assert.ok(entry.optional ? entry.defaultValue?.trim() : entry.defaultValue === undefined, `${name}.${property} default`);
    }
  }
  assert.equal(contracts.Button.onClick.source, 'inherited');
  assert.equal(contracts.Button.type.defaultValue, "'button'");
  assert.equal(contracts.TextField.type.defaultValue, "'text'");
  // A default that depends on the parent is written as the condition, not as a fixed value.
  assert.equal(contracts.Button.size.defaultValue, "상위 컨트롤 크기, 없으면 'md'");
  assert.equal(contracts.TextField.clearable.defaultValue, "type이 'search'이면 true, 그 밖에는 false");
  assert.match(contracts.Button.size.examples[0], /toolbarSize="sm"[\s\S]*<Button>/);
  assert.match(contracts.TextField.prefixDecorative.examples[0], /prefixDecorative/);
  for (const file of ['index.d.ts', 'index.d.cts']) {
    const declarations = await readFile(resolve(packageRoot, 'dist', file), 'utf8');
    assert.match(declarations, /\* @defaultValue 상위 컨트롤 크기, 없으면 'md'\n\s+\* @example\n\s+\* ```tsx/, file);
    assert.match(declarations, /\* 입력값의 가로 정렬입니다\. start, center, end 중에서 지정합니다\./, file);
  }
});
