const { React, C, h, renderToStaticMarkup, renderCases } = require('./package-style-cases.cjs');

// #239: samples for the style policy checks. Only public props and app classes are used, so
// renaming internal classes and variables (#242, #244) does not touch these files.
//
// `fixed` samples reproduce the numbers in #238 and never change: 356 elements, 39 looks, 36 states.
// `added` samples cover looks that came later. They are reported apart, so a new sample cannot
// hide a failure of a fixed one.
const APP = 'app-look';
const options = [{ value: 'one', label: '디자인' }, { value: 'two', label: '개발' }];
const looks = require('./style-policy-looks.cjs')(React, C);

const buttonLooks = ['button', 'button-outline', 'button-soft', 'button-ghost', 'icon-button', 'chip'];
const fieldLooks = ['text-field', 'text-field-fill', 'text-area', 'number-field', 'date-picker', 'select', 'select-fill'];

// What the app writes after its own class to reach a state. #244 settles these attributes.
const disabled = { state: 'disabled', props: { disabled: true }, selector: ':disabled' };
const selected = { state: 'selected', props: { 'aria-pressed': true }, selector: '[aria-pressed="true"]' };
const current = { state: 'current', props: { 'aria-current': true }, selector: '[aria-current="true"]' };
const invalid = { state: 'error', props: { error: '내용을 확인해주세요.' }, selector: '[aria-invalid="true"]' };
const readOnly = id => ({ state: 'readonly', props: { readOnly: true }, selector: id.startsWith('select') ? '[aria-readonly="true"]' : '[readonly]' });
const withStates = (ids, states) => ids.flatMap(look => states(look).map(entry => ({ ...entry, look, id: `${look}:${entry.state}` })));

const fixedStates = [
  ...withStates(buttonLooks, () => [disabled, selected]),
  ...withStates(fieldLooks, id => [disabled, invalid, readOnly(id)]),
  ...withStates(['selectable-list-item'], () => [disabled, selected, current]),
];
const addedStates = [
  ...withStates(['chip-outline', 'chip-fill'], () => [disabled, selected]),
  ...withStates(['text-area-fill'], id => [disabled, invalid, readOnly(id)]),
  ...withStates(['checkbox', 'radio', 'switch'], () => [{ ...disabled, selector: ':has(:disabled)' }]),
];

// Focus belongs to the actual input or button. Container samples such as
// Checkbox and Tabs put the app class on a non-focusable wrapper.
const focusable = new Set([
  ...buttonLooks, ...fieldLooks, 'selectable-list-item', 'slider', 'table', 'multi-select',
  'button-danger-soft', 'button-link', 'chip-outline', 'chip-fill', 'text-area-fill',
]);
const lookSamples = entries => Object.keys(entries).map(id => ({ id, focusable: focusable.has(id) }));
const samples = {
  looks: { fixed: lookSamples(looks.fixed), added: lookSamples(looks.added) },
  states: { fixed: fixedStates, added: addedStates },
};
const counts = { cases: 46, elements: 356, looks: 39, states: 36 };

/** The 46 cases shared with the other package checks. */
const commonCases = () => renderCases();
/** Looks the common screen lacks. Each one has a rule of its own per theme. */
function addedCases() {
  const cases = [
    ...['primary', 'secondary', 'danger'].map(color => [`button-soft-${color}`, h(C.Button, { variant: 'soft', color }, '저장')]),
    ['button-danger', h(C.Button, { color: 'danger' }, '삭제')],
    ['button-group', h(C.ButtonGroup, null, ...['primary', 'danger'].map(color => h(C.Button, { key: color, color, variant: 'outline' }, '저장')))],
    ['card-fill', h(C.Card, { variant: 'fill' }, '작업 설명')],
    ...['info', 'success', 'warning', 'danger'].map(severity => [`alert-${severity}`, h(C.Alert, { severity }, '저장했습니다.')]),
    ...['soft', 'outline', 'fill'].map(variant => [`badge-${variant}`, h(C.Badge, { color: 'primary', variant }, '진행')]),
    ...['soft', 'outline', 'fill'].map(variant => [`chip-${variant}`, h(C.Chip, { color: 'primary', variant, type: 'button', 'aria-pressed': true }, '선택')]),
    ['checkbox-off', h(C.Checkbox, { label: '동의' })],
    ['switch-off', h(C.Switch, { label: '알림' })],
    ['text-field-fill', h(C.TextField, { label: '이름', variant: 'fill' })],
    ['select-fill', h(C.Select, { label: '팀', options, variant: 'fill' })],
    ...['default', 'subtle', 'vivid'].map(highlight => [`code-block-${highlight}`, h(C.CodeBlock, { code: 'const total = 1;', language: 'ts', highlight })]),
    ['table', h(C.TableContainer, { label: '작업 목록' }, h(C.Table, null, h(C.TableBody, null, h(C.TableRow, { 'aria-selected': true }, h(C.TableCell, null, '디자인 시스템')))))],
  ];
  return {
    cases: cases.map(([name]) => ({ name })),
    markup: renderToStaticMarkup(h(React.Fragment, null, ...cases.map(([name, content]) => h('section', { 'data-case': name, key: name }, content)))),
  };
}

module.exports = { APP, samples, counts, commonCases, addedCases };
