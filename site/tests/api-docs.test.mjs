import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {packageRoot} from '../scripts/runtime.mjs';
import {apiMetadataPath, checkAPIDocuments, sourceDocumentedContracts} from '../scripts/check-api-docs.mjs';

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
