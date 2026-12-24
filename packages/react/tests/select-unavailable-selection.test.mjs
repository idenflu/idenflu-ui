// Issue #106: a selected value the server later returns as disabled stays visible, is marked and
// explained in the field, and is left out of FormData and required validation. Only a successful
// result, the user's choice or an explicit change to a saved option's disabled flag changes that;
// a value missing from the results or stale options shown while loading or after an error do not.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window','document','navigator','HTMLElement','HTMLInputElement','HTMLSelectElement','Node','Event','MouseEvent','KeyboardEvent','FormData']) {
  Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { MultiSelect, SearchSelect, Select } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

const A = { value:'A', label:'사용자 A' };
const offA = { ...A, disabled:true };
const B = { value:'B', label:'사용자 B' };
const C = { value:'C', label:'사용자 C' };
const variants = [
  { name:'SearchSelect', Component:SearchSelect, multiple:false, props:{} },
  { name:'default MultiSelect', Component:MultiSelect, multiple:true, props:{ searchable:true } },
  { name:'inline MultiSelect', Component:MultiSelect, multiple:true, props:{ searchable:true, presentation:'inline' } },
];
const required = '항목을 선택해주세요.';
const unavailable = labels => `제출에서 제외된 항목(${labels.join(', ')})`;

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return { node, render:element => act(async () => root.render(element)), dispose:async () => { await act(async () => root.unmount()); node.remove(); } };
}
async function click(element) { assert.ok(element); await act(async () => element.click()); }
async function focus(element) { assert.ok(element); await act(async () => element.focus()); }
const control = node => node.querySelector('[id$="-trigger"]');
const form = node => node.querySelector('form');
const message = node => node.querySelector('.idsField-error');
const messageText = node => message(node)?.textContent ?? null;
const tags = node => [...node.querySelectorAll('.idsSelect-tag')];
const unavailableTags = node => [...node.querySelectorAll('.idsSelect-tag .idsSelect-tagContent[data-unavailable] .idsSelect-tagLabel')].map(label => label.textContent);
/** What the field shows for the selection: the input text, the trigger labels or the tags. */
function shown(node, variant) {
  if (!variant.multiple) return control(node).value;
  if (variant.props.presentation === 'inline') return [...node.querySelectorAll('.idsSelect-tag .idsSelect-tagLabel')].map(tag => tag.textContent).join(', ');
  return node.querySelector('.idsSelect-valueText').textContent;
}
const submitted = (node, variant, name) => variant.multiple ? new FormData(form(node)).getAll(name) : new FormData(form(node)).get(name);
const submit = (variant, ...values) => variant.multiple ? values : values[0] ?? '';
/** checkValidity fires invalid, which shows the required error and focuses the field. */
async function validity(node) {
  let valid;
  await act(async () => { valid = form(node).checkValidity(); });
  return valid;
}
/** Asserts what the field shows, which values it marks, what it submits and what it says. */
function expectState(node, variant, { label, marked, values, text }, step) {
  assert.equal(shown(node, variant), label, `${step}: shown`);
  assert.deepEqual(submitted(node, variant, 'people'), submit(variant, ...values), `${step}: FormData`);
  assert.equal(messageText(node), text, `${step}: message`);
  assert.equal(control(node).getAttribute('aria-invalid') === 'true', text != null, `${step}: aria-invalid`);
  if (text != null) assert.ok(control(node).getAttribute('aria-describedby').split(' ').includes(message(node).id), `${step}: described by the message`);
  if (variant.props.presentation === 'inline') assert.deepEqual(unavailableTags(node), marked, `${step}: marked tags`);
}

for (const variant of variants) {
  const render = (f, props) => f.render(h('form', null, h(variant.Component, {
    label:'담당자', name:'people', searchMode:'server', selectedOptions:[A],
    defaultValue:submit(variant, 'A'), ...variant.props, ...props,
  })));

  test(`${variant.name} keeps a value the latest result disabled out of the form until a result enables it`, async () => {
    const f = fixture();
    try {
      await render(f, { options:[] });
      const valid = { label:'사용자 A', marked:[], values:['A'], text:null };
      const blocked = { label:'사용자 A', marked:['사용자 A'], values:[], text:unavailable(['사용자 A']) };
      expectState(f.node, variant, valid, 'empty results');

      await render(f, { options:[offA] });
      expectState(f.node, variant, blocked, 'A returned disabled');

      await render(f, { options:[] });
      expectState(f.node, variant, blocked, 'empty results again: leaving the list does not re-enable A');
      await render(f, { options:[B] });
      expectState(f.node, variant, blocked, 'other results do not re-enable A');

      // Options shown while loading or after an error belong to an earlier search.
      await render(f, { options:[A], searchStatus:'loading' });
      expectState(f.node, variant, blocked, 'stale enabled options while loading');
      await render(f, { options:[A], searchStatus:'error' });
      expectState(f.node, variant, blocked, 'stale enabled options after an error');

      await render(f, { options:[A] });
      expectState(f.node, variant, valid, 'A returned enabled');
      await render(f, { options:[offA], searchStatus:'loading' });
      expectState(f.node, variant, valid, 'stale disabled options while loading');
      await render(f, { options:[] });
      expectState(f.node, variant, valid, 'empty results after recovery');
    } finally { await f.dispose(); }
  });

  test(`${variant.name} applies an explicit change of the saved disabled flag but not a label change`, async () => {
    const f = fixture();
    try {
      await render(f, { options:[], selectedOptions:[offA] });
      expectState(f.node, variant, { label:'사용자 A', marked:['사용자 A'], values:[], text:unavailable(['사용자 A']) }, 'saved as disabled');

      await render(f, { options:[], selectedOptions:[A] });
      expectState(f.node, variant, { label:'사용자 A', marked:[], values:['A'], text:null }, 'saved option enabled by the app');

      await render(f, { options:[offA] });
      await render(f, { options:[], selectedOptions:[{ value:'A', label:'사용자 A (퇴사)', description:'운영팀' }] });
      expectState(f.node, variant, { label:'사용자 A (퇴사)', marked:['사용자 A (퇴사)'], values:[], text:unavailable(['사용자 A (퇴사)']) },
        'a new saved label shows, but the result that disabled A still decides');

      await render(f, { options:[], selectedOptions:[{ value:'A', label:'사용자 A (퇴사)', disabled:true }] });
      expectState(f.node, variant, { label:'사용자 A (퇴사)', marked:['사용자 A (퇴사)'], values:[], text:unavailable(['사용자 A (퇴사)']) }, 'the app marks the saved option disabled');
      await render(f, { options:[], selectedOptions:[{ value:'A', label:'사용자 A (복직)', disabled:false }] });
      expectState(f.node, variant, { label:'사용자 A (복직)', marked:[], values:['A'], text:null }, 'changing the saved disabled flag to false re-enables A');
      await render(f, { options:[offA], searchStatus:'error' });
      expectState(f.node, variant, { label:'사용자 A', marked:[], values:['A'], text:null }, 'stale disabled options after an error do not undo it');
    } finally { await f.dispose(); }
  });

  test(`${variant.name} applies saved availability that arrives late, but not a late label alone`, async () => {
    const f = fixture();
    try {
      const valid = label => ({ label, marked:[], values:['A'], text:null });
      const blocked = label => ({ label, marked:[label], values:[], text:unavailable([label]) });
      await render(f, { options:[offA], searchStatus:'loading', selectedOptions:[] });
      expectState(f.node, variant, valid('사용자 A'), 'stale results cannot disable an initial selection');
      await f.render(h('div'));
      await render(f, { options:[], selectedOptions:[] });
      expectState(f.node, variant, valid('A'), 'no saved label yet');
      await render(f, { options:[], selectedOptions:[{ value:'A', label:'A', disabled:true }] });
      expectState(f.node, variant, blocked('A'), 'a saved option arrives disabled');
      await render(f, { options:[], selectedOptions:[{ value:'A', label:'A', disabled:false }] });
      expectState(f.node, variant, valid('A'), 'the app enables the saved option');

      await f.render(h('div'));
      await render(f, { options:[], selectedOptions:[] });
      await render(f, { options:[offA], selectedOptions:[] });
      expectState(f.node, variant, blocked('사용자 A'), 'the server disables A before its saved label arrives');
      await render(f, { options:[], selectedOptions:[{ value:'A', label:'사용자 A (저장)' }] });
      expectState(f.node, variant, blocked('사용자 A (저장)'), 'a saved label arriving later keeps A disabled');
      await render(f, { options:[], selectedOptions:[{ value:'A', label:'사용자 A (저장)', disabled:false }] });
      expectState(f.node, variant, blocked('사용자 A (저장)'), 'an explicit false is no change from a saved option without the flag');
    } finally { await f.dispose(); }
  });

  test(`${variant.name} blocks a required submit with only an unavailable value and explains both`, async () => {
    const f = fixture();
    try {
      await render(f, { options:[offA], required:true });
      assert.equal(shown(f.node, variant), '사용자 A');
      assert.equal(await validity(f.node), false);
      assert.equal(messageText(f.node), `${required} ${unavailable(['사용자 A'])}`);
      assert.equal(message(f.node).getAttribute('role'), 'alert');

      await render(f, { options:[A], required:true });
      assert.equal(await validity(f.node), true);
      assert.equal(messageText(f.node), null);
      assert.deepEqual(submitted(f.node, variant, 'people'), submit(variant, 'A'));
    } finally { await f.dispose(); }
  });
}

for (const variant of variants.slice(1)) {
  test(`${variant.name} keeps valid values beside an unavailable one`, async () => {
    const f = fixture();
    try {
      const render = props => f.render(h('form', null, h(MultiSelect, {
        label:'담당자', name:'people', searchMode:'server', required:true, selectedOptions:[A, B, C],
        defaultValue:['A', 'B', 'C'], ...variant.props, ...props,
      })));
      await render({ options:[offA, B] });
      const mixed = { label:'사용자 A, 사용자 B, 사용자 C', marked:['사용자 A'], values:['B', 'C'], text:unavailable(['사용자 A']) };
      expectState(f.node, variant, mixed, 'mixed results');
      assert.equal(await validity(f.node), true, 'valid values satisfy required');
      assert.equal(messageText(f.node), unavailable(['사용자 A']), 'required does not add its error');

      await render({ options:[{ ...C, label:'사용자 C (새 이름)' }] });
      expectState(f.node, variant, { ...mixed, label:'사용자 A, 사용자 B, 사용자 C (새 이름)' }, 'other results keep A disabled and B, C submitted');

      await render({ options:[offA, { ...B, disabled:true }] });
      // Outside the results, saved labels come before remembered ones, as before.
      expectState(f.node, variant, { label:'사용자 A, 사용자 B, 사용자 C', marked:['사용자 A', '사용자 B'], values:['C'], text:unavailable(['사용자 A', '사용자 B']) }, 'two unavailable values');
    } finally { await f.dispose(); }
  });
}

test('selection changes recover: SearchSelect choice, inline tag removal and a parent value change', async () => {
  const f = fixture(), values = [];
  try {
    // SearchSelect: choosing another person replaces the unavailable one.
    const single = props => f.render(h('form', null, h(SearchSelect, {
      label:'담당자', name:'people', searchMode:'server', selectedOptions:[A], defaultValue:'A',
      onValueChange:value => values.push(value), ...props,
    })));
    await single({ options:[offA, B] });
    assert.equal(new FormData(form(f.node)).get('people'), '');
    await focus(control(f.node));
    await click(control(f.node));
    await click([...f.node.querySelectorAll('[role="option"]')].find(option => option.textContent.includes('사용자 B')));
    assert.deepEqual(values, ['B']);
    assert.equal(control(f.node).value, '사용자 B');
    assert.equal(new FormData(form(f.node)).get('people'), 'B');
    assert.equal(messageText(f.node), null);
    assert.notEqual(control(f.node).getAttribute('aria-invalid'), 'true');

    // Inline tags: an unavailable tag stays removable.
    await f.render(h('form', null, h(MultiSelect, {
      key:'inline', label:'담당자', name:'people', searchable:true, presentation:'inline', searchMode:'server',
      selectedOptions:[A, B], defaultValue:['A', 'B'], options:[offA],
    })));
    const remove = tags(f.node)[0].querySelector('button');
    assert.equal(remove.disabled, false);
    assert.equal(remove.getAttribute('aria-label'), '사용자 A 제거');
    await click(remove);
    assert.deepEqual(new FormData(form(f.node)).getAll('people'), ['B']);
    assert.equal(messageText(f.node), null);
    assert.deepEqual(unavailableTags(f.node), []);

    // A controlled MultiSelect recovers as soon as the parent drops the value.
    const controlled = value => f.render(h('form', null, h(MultiSelect, {
      key:'controlled', label:'담당자', name:'people', searchable:true, searchMode:'server',
      selectedOptions:[A, B], value, onValueChange() {}, options:[offA],
    })));
    await controlled(['A', 'B']);
    assert.equal(messageText(f.node), unavailable(['사용자 A']));
    await controlled(['B']);
    assert.equal(messageText(f.node), null);
    assert.deepEqual(new FormData(form(f.node)).getAll('people'), ['B']);
  } finally { await f.dispose(); }
});

test('form reset restores a saved value with the availability last received for it', async () => {
  const f = fixture();
  try {
    const render = options => f.render(h('form', null, h(SearchSelect, {
      label:'담당자', name:'people', searchMode:'server', selectedOptions:[A], defaultValue:'A', options,
    })));
    await render([offA, B]);
    await focus(control(f.node));
    await click(control(f.node));
    await click([...f.node.querySelectorAll('[role="option"]')].find(option => option.textContent.includes('사용자 B')));
    await render([]);
    assert.equal(new FormData(form(f.node)).get('people'), 'B');
    await act(async () => form(f.node).reset());
    assert.equal(control(f.node).value, '사용자 A');
    assert.equal(new FormData(form(f.node)).get('people'), '');
    assert.equal(messageText(f.node), unavailable(['사용자 A']));
  } finally { await f.dispose(); }
});

test('local options and disabled fields follow the same rule', async () => {
  const f = fixture();
  try {
    await f.render(h('form', null, h(Select, { label:'팀', name:'team', options:[A, { ...B, disabled:true }], defaultValue:'B' })));
    assert.equal(control(f.node).textContent.includes('사용자 B'), true);
    assert.equal(new FormData(form(f.node)).get('team'), '');
    assert.equal(messageText(f.node), unavailable(['사용자 B']));

    // A disabled field submits nothing, so it does not single out the value.
    await f.render(h('form', null, h(MultiSelect, {
      key:'disabled', label:'담당자', name:'people', searchable:true, presentation:'inline', searchMode:'server',
      selectedOptions:[A], defaultValue:['A'], options:[offA], disabled:true,
    })));
    assert.equal(messageText(f.node), null);
    assert.deepEqual(unavailableTags(f.node), []);
  } finally { await f.dispose(); }
});
