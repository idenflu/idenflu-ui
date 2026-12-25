// Option matching and selection calculations of the Select family, checked from the source
// without mounting a component or touching a DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const bundled = await build({
  entryPoints:[fileURLToPath(new URL('../src/components/select/select-model.ts', import.meta.url))],
  bundle:true, format:'esm', platform:'neutral', write:false,
});
const model = await import(`data:text/javascript,${encodeURIComponent(bundled.outputFiles[0].text)}`);

const options = [
  { value:'gn', label:'강남 점' },
  { value:'gd', label:'강동점', disabled:true },
  { value:'bs', label:'Busan' },
];
const values = items => items.map(item => item.value);
function resolve(overrides = {}) {
  const { server, custom, selected, options:items, knownOptions, status, memory, savedDisabled } = {
    server:false, custom:false, selected:new Set(), options, status:'success',
    memory:new Map(), savedDisabled:new Set(), ...overrides,
  };
  return model.resolveSelection(server, custom, selected, items, knownOptions, status, memory, savedDisabled);
}

test('a local selection keeps option order and ignores values without an option', () => {
  const result = resolve({ selected:new Set(['bs', 'gn', 'gone']) });
  assert.deepEqual(values(result.selectedOptions), ['gn', 'bs']);
  assert.equal(result.unresolved, undefined);
});

test('custom values without an option are labelled by their value', () => {
  const result = resolve({ custom:true, selected:new Set(['직접 입력', '', 'bs']) });
  assert.deepEqual(result.selectedOptions.map(item => item.label), ['Busan', '직접 입력']);
  assert.deepEqual([...result.unresolved], ['직접 입력']);
});

test('a server selection takes its label from results, then saved options, then memory', () => {
  const memory = new Map([['a', { value:'a', label:'기억 A' }], ['b', { value:'b', label:'기억 B' }], ['c', { value:'c', label:'기억 C' }]]);
  const result = resolve({
    server:true, memory, selected:new Set(['a', 'b', 'c', 'd']),
    options:[{ value:'a', label:'결과 A' }], knownOptions:[{ value:'b', label:'저장 B' }],
  });
  assert.deepEqual(result.selectedOptions.map(item => item.label), ['결과 A', '저장 B', '기억 C', 'd']);
  assert.deepEqual([...result.unresolved], ['d']);
});

test('pending results do not re-enable a remembered unavailable value', () => {
  const memory = new Map([['a', { value:'a', label:'A', disabled:true }]]);
  const sources = { server:true, memory, selected:new Set(['a']), options:[{ value:'a', label:'A' }] };
  for (const status of ['loading', 'error'])
    assert.equal(resolve({ ...sources, status }).selectedOptions[0].disabled, true, status);
  assert.equal(Boolean(resolve(sources).selectedOptions[0].disabled), false);
});

test('a saved option changes availability only when its flag changes', () => {
  const memory = new Map([['a', { value:'a', label:'A' }]]);
  const sources = { server:true, memory, selected:new Set(['a']), options:[] };
  const disabled = [{ value:'a', label:'A', disabled:true }];
  assert.equal(resolve({ ...sources, knownOptions:disabled }).selectedOptions[0].disabled, true);
  // The flag was applied before and the memory has since learned the value is available.
  assert.equal(Boolean(resolve({ ...sources, knownOptions:disabled, savedDisabled:new Set(['a']) }).selectedOptions[0].disabled), false);
  // The app lifts the flag.
  memory.set('a', { value:'a', label:'A', disabled:true });
  assert.equal(Boolean(resolve({ ...sources, knownOptions:[{ value:'a', label:'A' }], savedDisabled:new Set(['a']) }).selectedOptions[0].disabled), false);
});

test('the memory drops deselected values, keeps saved ones and skips temporary labels', () => {
  const memory = new Map([['gone', { value:'gone', label:'지움' }], ['saved', { value:'saved', label:'저장' }]]);
  const savedDisabled = new Set(['old']);
  const selected = new Set(['a', 'unknown']);
  const resolved = resolve({
    server:true, memory, savedDisabled, selected,
    options:[{ value:'a', label:'A' }], knownOptions:[{ value:'saved', label:'저장', disabled:true }],
  });
  model.updateSelectionMemory(memory, savedDisabled, selected, resolved);
  assert.deepEqual([...memory.keys()], ['saved', 'a']);
  assert.deepEqual([...savedDisabled], []);
});

test('matching ignores case and spaces', () => {
  assert.equal(model.matchesSearch(options[0], '강남점'), true);
  assert.equal(model.matchesSearch(options[2], 'bus'), true);
  assert.equal(model.newCustomValue('  강남점 ', options), null);
  assert.equal(model.newCustomValue('bs', options), null);
  assert.equal(model.newCustomValue('  ', options), null);
  assert.equal(model.newCustomValue(' 대전 ', options), '대전');
});

test('results follow the local filter or the server query', () => {
  const emptyOption = { value:'', label:'지정 안 함' };
  const custom = { value:'직접', label:'직접' };
  const listed = [emptyOption, ...options, custom];
  const search = ({ filter = false, serverQuery = false }) => values(model.searchResults(listed, filter, serverQuery, emptyOption, [custom]));
  assert.deepEqual(search({ filter:'강' }), ['gn', 'gd']);
  assert.deepEqual(search({ filter:'' }), values(listed));
  assert.deepEqual(search({ serverQuery:' ' }), values(listed));
  assert.deepEqual(search({ serverQuery:'사번' }), ['gn', 'gd', 'bs']);
  assert.deepEqual(search({ serverQuery:'직' }), ['gn', 'gd', 'bs', '직접']);
});

test('the keyboard position wraps and starts from an end', () => {
  const enabled = [options[0], options[2]];
  assert.equal(model.stepValue(enabled, 'bs', 1), 'gn');
  assert.equal(model.stepValue(enabled, 'gn', -1), 'bs');
  assert.equal(model.stepValue(enabled, null, 1), 'gn');
  assert.equal(model.stepValue(enabled, null, -1), 'bs');
  assert.equal(model.stepValue([], 'gn', 1), null);
});

test('the empty item starts an open list only while nothing is selected', () => {
  const emptyOption = { value:'', label:'지정 안 함' };
  const items = [emptyOption, options[0]];
  assert.equal(model.firstValue(items, emptyOption, false), '');
  assert.equal(model.firstValue(items, emptyOption, true), 'gn');
  assert.equal(model.firstValue([], emptyOption, false), null);
});

test('left text names an enabled option by label before value', () => {
  const listed = [{ value:'서울', label:'수도' }, { value:'x', label:'서울' }, { value:'y', label:'부산', disabled:true }];
  assert.equal(model.optionForText(listed, ' 서 울 ').value, 'x');
  assert.equal(model.optionForText(listed, '수도').value, '서울');
  assert.equal(model.optionForText(listed, '부산'), undefined);
});

test('toggle and bulk calculations return new selections', () => {
  const selected = ['a', 'b'];
  assert.deepEqual(model.toggleValue(selected, 'a'), ['b']);
  assert.deepEqual(model.toggleValue(selected, 'c'), ['a', 'b', 'c']);
  assert.deepEqual(selected, ['a', 'b']);
  const set = new Set(selected);
  assert.equal(model.bulkDeselects([], set), false);
  assert.equal(model.bulkDeselects(['a', 'c'], set), false);
  assert.equal(model.bulkDeselects(['a'], set), true);
  assert.deepEqual(model.applyBulkValues(set, ['a', 'c'], false), ['a', 'b', 'c']);
  assert.deepEqual(model.applyBulkValues(set, ['a'], true), ['b']);
  assert.deepEqual([...set], ['a', 'b']);
});

test('custom items cover only values no option has', () => {
  assert.deepEqual(values(model.customOptionsOf(['gn', '새', '새'], options)), ['새']);
});
