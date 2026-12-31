import { assertIcon } from './assert-icon.mjs';
import { Icon } from '../dist/icons/dynamic.js';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLSelectElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'CustomEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { act } = React;
const { TextField, Checkbox, Switch, Select, SearchSelect, MultiSelect, Tabs, Tree, Segmented, Spinner, CircleProgress, SegmentedProgress, Toast, Divider, Tooltip, Chip, Table, TableContainer, TableHeader, TableBody, TableFooter, TableRow, TableHeaderCell, TableCell } = await import('../dist/index.js');
const h = React.createElement;

function fixture() {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  return {
    container,
    async render(element) { await act(async () => root.render(element)); },
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}
async function click(element) { assert.ok(element, 'expected a clickable element'); await act(async () => element.click()); }
async function key(element, value) { await act(async () => element.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }))); }
after(() => dom.window.close());

test('search TextField clears controlled values through onChange and preserves its ref and focus', async () => {
  const f=fixture(), ref=React.createRef(), changes=[];
  function Search() {
    const [value,setValue]=React.useState('디자인');
    return h(TextField,{label:'프로젝트 검색',type:'search',name:'query',ref,value,onChange:event=>{changes.push(event.target.value);setValue(event.target.value);}});
  }
  try {
    await f.render(h(Search));
    const input=f.container.querySelector('input'), clear=f.container.querySelector('button[aria-label$=" 지우기"]');
    assert.equal(ref.current,input);assert.equal(clear.hidden,false);
    await click(clear);
    assert.equal(input.value,'');assert.deepEqual(changes,['']);assert.equal(document.activeElement,input);assert.equal(clear.hidden,true);assert.equal(ref.current,input);
  } finally {await f.dispose();}
});

test('uncontrolled search TextField clears the real named input and follows permitted form resets', async () => {
  const f=fixture(), changes=[];let preventReset=false;
  try {
    await f.render(h('form',{onReset:event=>{if(preventReset)event.preventDefault();}},h(TextField,{label:'문서 검색',type:'search',name:'query',defaultValue:'원래 검색어',onChange:event=>changes.push(event.target.value)})));
    const input=f.container.querySelector('input'),clear=f.container.querySelector('button[aria-label$=" 지우기"]'),form=f.container.querySelector('form');
    await click(clear);assert.equal(input.value,'');assert.deepEqual(changes,['']);assert.equal(new dom.window.FormData(form).get('query'),'');
    preventReset=true;await act(async()=>form.reset());assert.equal(input.value,'');assert.equal(clear.hidden,true);
    preventReset=false;await act(async()=>form.reset());assert.equal(input.value,'원래 검색어');assert.equal(clear.hidden,false);
    assert.deepEqual(changes,['']);
  } finally {await f.dispose();}
});

test('search clear respects controlled rejection, readonly, disabled and custom actions', async () => {
  const f=fixture(), changes=[];
  try {
    await f.render(h(TextField,{label:'검색',type:'search',value:'유지',onChange:event=>changes.push(event.target.value)}));
    await click(f.container.querySelector('button[aria-label$=" 지우기"]'));assert.equal(f.container.querySelector('input').value,'유지');assert.equal(f.container.querySelector('button[aria-label$=" 지우기"]').hidden,false);assert.deepEqual(changes,['']);
    for(const state of [{readOnly:true},{disabled:true}]) {
      await f.render(h(TextField,{label:'검색',type:'search',value:'유지',...state,onChange:event=>changes.push(event.target.value)}));
      const clear=f.container.querySelector('button[aria-label$=" 지우기"]');assert.equal(clear.hidden,true);await click(clear);assert.equal(f.container.querySelector('input').value,'유지');
    }
    await f.render(h(TextField,{label:'검색',type:'search',defaultValue:'검색어',action:h('button',{type:'button'},'사용자 동작')}));
    assert.equal(f.container.querySelectorAll('button').length,1);assert.equal(f.container.querySelector('button[aria-label$=" 지우기"]'),null);
    await f.render(h(TextField,{label:'일반 입력',defaultValue:'텍스트'}));assert.equal(f.container.querySelector('button[aria-label$=" 지우기"]'),null);
  } finally {await f.dispose();}
});

test('TextField clearable enables text clearing and preserves native form reset', async () => {
  const f = fixture();
  const changes = [];
  try {
    await f.render(h('form', null, h(TextField, {
      label: h('span', null, '제목'),
      name: 'title',
      defaultValue: '처음 값',
      clearable: true,
      onChange: event => changes.push(event.target.value),
    })));
    const form = f.container.querySelector('form');
    const input = form.querySelector('input');
    const clear = form.querySelector('button[aria-label$=" 지우기"]');
    assert.equal(input.type, 'text');
    assert.equal(input.hasAttribute('clearable'), false);
    assert.equal(clear.getAttribute('aria-label'), '입력값 지우기');
    assert.equal(clear.hidden, false);

    await click(clear);
    assert.deepEqual(changes, ['']);
    assert.equal(new dom.window.FormData(form).get('title'), '');
    assert.equal(document.activeElement, input);
    assert.equal(clear.hidden, true);

    await act(async () => form.reset());
    assert.equal(input.value, '처음 값');
    assert.equal(clear.hidden, false);
    assert.deepEqual(changes, ['']);
  } finally { await f.dispose(); }
});

test('TextField clearable can disable search clearing and yields to a custom action', async () => {
  const f = fixture();
  const clear = () => f.container.querySelector('button[aria-label$=" 지우기"]');
  const render = props => f.render(h(TextField, {
    label: '검색', type: 'search', defaultValue: '검색어', ...props,
  }));
  try {
    await render({ clearable: false });
    assert.equal(f.container.querySelector('input').type, 'search');
    assert.equal(clear(), null);

    await render({ clearable: true });
    assert.equal(clear().hidden, false);

    await render({ clearable: true, action: h('button', { type: 'button' }, '확인') });
    assert.equal(clear(), null);
    assert.equal(f.container.querySelector('button').textContent, '확인');
  } finally { await f.dispose(); }
});

test('TextField preserves the input, value, and focus when switching between standalone and grouped layouts', async () => {
  const f = fixture();
  const ref = React.createRef();
  const render = (slots = {}) => f.render(h(TextField, {
    ref, label: '주소', defaultValue: '초기 주소', ...slots,
  }));

  try {
    await render();
    const input = ref.current;
    input.value = '입력 중인 주소';
    input.focus();

    for (const slots of [
      { prefix: 'https://' },
      { suffix: '.com', action: h('button', { type: 'button' }, '확인') },
      {},
    ]) {
      await render(slots);
      assert.ok(f.container.querySelector('input') === input, 'input node was replaced');
      assert.ok(ref.current === input, 'ref points to a different input');
      assert.equal(input.value, '입력 중인 주소');
      assert.ok(document.activeElement === input, 'input lost focus');
    }
  } finally {
    await f.dispose();
  }
});


test('Chip merges caller classes with its appearance and forwards native button props', async () => {
  const f = fixture(), ref = React.createRef();
  try {
    await f.render(h(Chip, {
      ref, color:'primary', shape:'pill', size:'sm',
      className:'project-filter', id:'project-filter', type:'submit',
      'data-project':'idenflu',
    }, '프로젝트'));
    // An explicit native type keeps a handler-less Chip a button with the bordered default.
    const chip = f.container.querySelector('button');
    assert.equal(ref.current,chip);
    assert.equal(chip.type,'submit');
    assert.equal(chip.dataset.size,'sm');
    assert.equal(chip.dataset.project,'idenflu');
    assert.equal(chip.id,'project-filter');
    assert.equal(chip.hasAttribute('color'),false);
    assert.equal(chip.className,'idsChip-root idsChip-primary idsChip-pill project-filter');
  } finally { await f.dispose(); }
});

test('Chip without an action is a read-only span outside the tab order', async () => {
  const f = fixture(), ref = React.createRef();
  const chip = () => f.container.firstElementChild;
  try {
    await f.render(h('div', { 'data-size':'sm' }, h(Chip, {
      ref, color:'info', className:'status', id:'state', title:'상태', 'data-state':'running',
      tabIndex:0, contentEditable:true, onMouseEnter() {},
    }, '진행 중')));
    const status = f.container.querySelector('.idsChip-root');
    assert.equal(status.tagName,'SPAN');
    assert.equal(ref.current,status);
    assert.equal(f.container.querySelector('button'),null);
    // Read-only chips default to soft and inherit the surrounding size.
    assert.equal(status.className,'idsChip-root idsChip-info idsChip-soft status');
    assert.equal(status.hasAttribute('data-size'),false);
    assert.deepEqual([status.id,status.title,status.dataset.state],['state','상태','running']);
    for (const name of ['tabindex','contenteditable','type','aria-pressed','aria-disabled','color','variant']) {
      assert.equal(status.hasAttribute(name),false,name);
    }
    assert.equal(status.tabIndex,-1);

    // variant changes the appearance only; size and disabled are reflected on the span.
    for (const variant of ['soft','outline','tintedOutline','fill']) {
      await f.render(h(Chip, { variant, size:'lg', disabled:true }, '완료'));
      assert.equal(chip().tagName,'SPAN',variant);
      assert.equal(chip().className,`idsChip-root idsChip-neutral idsChip-${variant}`);
      assert.equal(chip().dataset.size,'lg');
      assert.equal(chip().getAttribute('aria-disabled'),'true');
      assert.equal(chip().hasAttribute('disabled'),false);
    }
    // An undefined handler keeps the Chip read-only.
    await f.render(h(Chip, { onClick:undefined, 'aria-pressed':undefined, closable:false }, '표시'));
    assert.equal(chip().tagName,'SPAN');
  } finally { await f.dispose(); }
});

test('Chip becomes a button for an action, a pressed state or a native button attribute', async () => {
  const f = fixture();
  const chip = () => f.container.firstElementChild;
  try {
    const cases = [
      [{ onClick() {} }, 'button'], [{ onClickCapture() {} }, 'button'], [{ 'aria-pressed':false }, 'button'],
      [{ type:'button' }, 'button'], [{ type:'reset' }, 'reset'], [{ type:'submit' }, 'submit'],
      [{ name:'filter' }, 'button'], [{ value:'design' }, 'button'], [{ form:'search' }, 'button'], [{ formNoValidate:true }, 'button'],
    ];
    for (const [props, type] of cases) {
      const name = Object.keys(props)[0];
      await f.render(h(Chip, props, '필터'));
      assert.equal(chip().tagName,'BUTTON',name);
      assert.equal(chip().type,type,name);
      // Without a variant a button keeps the bordered default and the md size.
      assert.equal(chip().className,'idsChip-root idsChip-neutral',name);
      assert.equal(chip().dataset.size,'md',name);
    }
    await f.render(h(Chip, { name:'filter', value:'design', type:'submit' }, '필터'));
    assert.deepEqual([chip().name,chip().value],['filter','design']);
    for (const variant of ['soft','outline','tintedOutline','fill']) {
      await f.render(h(Chip, { variant, color:'success', 'aria-pressed':true, onClick() {} }, '필터'));
      assert.equal(chip().tagName,'BUTTON');
      assert.equal(chip().className,`idsChip-root idsChip-success idsChip-${variant}`);
      assert.equal(chip().getAttribute('aria-pressed'),'true');
      // A variant alone never selects or makes the chip interactive.
      await f.render(h(Chip, { variant, color:'success' }, '필터'));
      assert.equal(chip().tagName,'SPAN');
      assert.equal(chip().hasAttribute('aria-pressed'),false);
    }
  } finally { await f.dispose(); }
});

test('Chip with onClose alone is closable and closable={false} hides the close button', async () => {
  const f = fixture(), ref = React.createRef(); let removed = 0;
  try {
    await f.render(h(Chip, { ref, variant:'outline', onClose:() => removed++ }, '디자인'));
    const chip = f.container.querySelector('.idsChip-root');
    assert.equal(chip.className,'idsChip-root idsChip-neutral idsChip-outline idsChip-closable');
    assert.equal(chip.dataset.size,'md');
    assert.equal(chip.querySelectorAll('button').length,1);
    assert.equal(ref.current,chip.querySelector('.idsChip-remove'));
    assert.equal(ref.current.getAttribute('aria-label'),'디자인 제거');
    await click(ref.current);
    assert.equal(removed,1);
    await f.render(h(Chip, { closable:false, onClose:() => removed++ }, '디자인'));
    assert.equal(f.container.querySelector('button'),null);
    assert.equal(f.container.firstElementChild.tagName,'SPAN');
    assert.equal(f.container.querySelector('.idsChip-closable'),null);
  } finally { await f.dispose(); }
});

test('Chip with an action defaults to a medium button and supports pressed and disabled states', async () => {
  const f = fixture(), ref = React.createRef(); let clicks = 0, captured = 0;
  try {
    const render = disabled => f.render(h(Chip, {
      ref, disabled, 'aria-pressed':clicks > 0, onClick:() => clicks++, onClickCapture:() => captured++,
    }, '필터'));
    await render(false);
    const chip = f.container.querySelector('button');
    assert.equal(ref.current,chip);
    assert.equal(chip.type,'button');
    assert.equal(chip.dataset.size,'md');
    assert.equal(chip.getAttribute('aria-pressed'),'false');
    await click(chip);
    await render(true);
    assert.equal(chip.getAttribute('aria-pressed'),'true');
    await click(chip);
    assert.deepEqual([clicks,captured],[1,1]);
  } finally { await f.dispose(); }
});

test('Chip exposes only the remove button when the label has no action', async () => {
  const f = fixture(), ref = React.createRef();
  let removed = 0;
  try {
    await f.render(h(Chip, { ref, closable:true, onClose:() => removed++ }, '홍길동'));
    const chip = f.container.querySelector('.idsChip-root');
    const remove = chip.querySelector('button');
    assert.equal(chip.querySelectorAll('button').length,1);
    assert.equal(remove,ref.current);
    assert.equal(remove.type,'button');
    assert.equal(remove.getAttribute('aria-label'),'홍길동 제거');
    await click(chip.querySelector('.idsChip-label'));
    assert.equal(removed,0);
    await click(remove);
    assert.equal(removed,1);
  } finally { await f.dispose(); }
});

test('Closable Chip keeps only a remove button when action props are supplied', async () => {
  const f = fixture(), ref = React.createRef();
  let clicked = 0, captured = 0, removed = 0;
  try {
    const render = disabled => f.render(h(Chip, {
      ref, disabled, closable:true, closeLabel:'프로젝트 제거', className:'project-chip',
      type:'submit', 'aria-pressed':true, onClick:() => clicked++,
      onClickCapture:() => captured++, onClose:() => removed++,
    }, '프로젝트'));
    await render(false);
    const chip = f.container.querySelector('.project-chip');
    const label = chip.querySelector('.idsChip-label');
    const [remove] = chip.querySelectorAll('button');
    assert.equal(chip.querySelectorAll('button').length,1);
    assert.equal(label.tagName,'SPAN');
    assert.equal(label.tabIndex,-1);
    assert.equal(remove,ref.current);
    assert.equal(remove.type,'button');
    assert.equal(remove.getAttribute('aria-label'),'프로젝트 제거');
    assert.equal(chip.querySelector('[aria-pressed]'),null);
    await click(label);
    assert.deepEqual([clicked,captured,removed],[0,0,0]);
    await click(remove);
    assert.deepEqual([clicked,captured,removed],[0,0,1]);
    await render(true);
    assert.ok(remove.disabled);
    await click(remove);
    assert.deepEqual([clicked,captured,removed],[0,0,1]);
  } finally { await f.dispose(); }
});

test('Tooltip activation dismisses without stealing focus or replacing the child click handler', async () => {
  const f = fixture(); let activations = 0;
  try {
    await f.render(h(Tooltip, {content:'버튼 설명'}, h('button', {type:'button', onClick:event => { event.stopPropagation(); activations++; }}, '실행')));
    const button = f.container.querySelector('button'), wrapper = f.container.querySelector('.idsTooltip-root');
    await act(async () => button.focus());
    assert.equal(wrapper.matches('[data-open="true"]'),true);
    await click(button);
    assert.equal(activations,1);
    assert.equal(document.activeElement,button);
    assert.equal(wrapper.matches('[data-open="true"]'),false);
    await act(async () => button.dispatchEvent(new MouseEvent('mouseout',{bubbles:true,relatedTarget:document.body})));
    assert.equal(wrapper.matches('[data-open="true"]'),false);
    await act(async () => button.blur());
    await act(async () => button.focus());
    assert.equal(wrapper.matches('[data-open="true"]'),true);
    assert.equal(document.getElementById(button.getAttribute('aria-describedby')).textContent,'버튼 설명');
  } finally { await f.dispose(); }
});

test('Divider exposes its orientation and label while decorative lines stay hidden', async () => {
  const f = fixture(); const ref = React.createRef();
  try {
    await f.render(h(Divider, {ref, 'data-example':'divider', label:h('strong', null, '추가 정보')}));
    const divider = f.container.querySelector('[role="separator"]');
    assert.equal(ref.current, divider);
    assert.equal(divider.getAttribute('data-example'), 'divider');
    assert.equal(divider.getAttribute('aria-orientation'), 'horizontal');
    assert.equal(document.getElementById(divider.getAttribute('aria-labelledby')).querySelector('strong').textContent, '추가 정보');
    assert.equal(divider.hasAttribute('label'), false);
    assert.equal(divider.tabIndex, -1);
    await f.render(h(Divider, {orientation:'vertical', 'aria-label':'도구 그룹 구분'}));
    assert.equal(divider.getAttribute('aria-orientation'), 'vertical');
    assert.equal(divider.getAttribute('aria-label'), '도구 그룹 구분');
    assert.equal(divider.hasAttribute('aria-labelledby'), false);
    await f.render(h(Divider, {decorative:true, label:'장식'}));
    assert.equal(divider.getAttribute('role'), 'presentation');
    assert.equal(divider.getAttribute('aria-hidden'), 'true');
    assert.equal(divider.hasAttribute('aria-orientation'), false);
    assert.equal(divider.hasAttribute('aria-labelledby'), false);
    assert.equal(divider.textContent, '장식');
  } finally { await f.dispose(); }
});

test('Toast exposes urgency and keeps its action separate from dismissing the notice', async () => {
  const f = fixture(); let retries = 0, dismissals = 0;
  try {
    await f.render(h(Toast, {severity:'danger', onClose:() => dismissals++, action:h('button', {type:'button', onClick:() => retries++}, '다시 시도')}, '저장 실패'));
    const toast = f.container.querySelector('.idsToast-root');
    assert.equal(toast.getAttribute('role'), 'alert');
    assert.equal(toast.getAttribute('aria-atomic'), 'true');
    assert.equal(toast.querySelector('p').textContent, '저장 실패');
    await click(toast.querySelector('.idsToast-action button'));
    assert.equal(retries, 1);
    assert.equal(dismissals, 0);
    await click(toast.querySelector('[aria-label="알림 닫기"]'));
    assert.equal(dismissals, 1);
    await f.render(h(Toast, {severity:'danger', role:'status'}, '우선순위 조정'));
    assert.equal(f.container.querySelector('.idsToast-root').getAttribute('role'), 'status');
    await f.render(h(Toast, {severity:'success'}, '저장 완료'));
    assert.equal(f.container.querySelector('.idsToast-root').getAttribute('role'), 'status');
  } finally { await f.dispose(); }
});

test('Toast supplies status icons and supports replacing or hiding them', async () => {
  const f = fixture();
  try {
    for (const variant of ['default','fill']) for (const [severity,icon] of [['info','info'],['success','check-circle'],['warning','warning'],['danger','x-circle']]) {
      await f.render(h(Toast, {severity,variant}, '상태 안내'));
      assertIcon(f.container.querySelector('.idsToast-icon svg'), icon);
      assert.equal(f.container.querySelector('.idsToast-icon').getAttribute('aria-hidden'), 'true');
      const toast = f.container.querySelector('.idsToast-root');
      assert.equal(toast.hasAttribute('severity'), false);
      assert.equal(toast.hasAttribute('variant'), false);
      assert.ok(toast.classList.contains(`idsToast-${severity}`));
      assert.equal(toast.classList.contains('idsToast-fill'), variant === 'fill');
      assert.equal(toast.getAttribute('role'), severity === 'danger' ? 'alert' : 'status');
    }
    await f.render(h(Toast, {icon:h(Icon,{name:'download'})}, '다운로드 완료'));
    assertIcon(f.container.querySelector('.idsToast-icon svg'), 'download');
    assert.equal(f.container.querySelectorAll('.idsToast-icon svg').length, 1);
    await f.render(h(Toast, {icon:null}, '텍스트 안내'));
    assert.equal(f.container.querySelector('.idsToast-icon'), null);
    assert.equal(f.container.querySelector('.idsToast-root').getAttribute('role'), 'status');
  } finally {await f.dispose();}
});

test('inline MultiSelect removes chips and clears the remaining values', async () => {
  const f = fixture();
  try {
    await f.render(h('form', null, h(MultiSelect, { label:'팀', name:'team', presentation:'inline', clearable:true, defaultValue:['a','b'], options:[{value:'a',label:'디자인'},{value:'b',label:'개발'}] })));
    const form = f.container.querySelector('form');
    await click(f.container.querySelector('[aria-label="디자인 제거"]'));
    assert.deepEqual(new dom.window.FormData(form).getAll('team'), ['b']);
    await click(f.container.querySelector('[aria-label="팀 모두 지우기"]'));
    assert.deepEqual(new dom.window.FormData(form).getAll('team'), []);
  } finally { await f.dispose(); }
});

test('loading variants expose their status', async () => {
  const f = fixture();
  try {
    await f.render(h('div', null, h(Spinner, {variant:'dots',label:'동기화 중'}), h(Spinner, {variant:'bars',label:'처리 중'})));
    assert.equal(f.container.querySelectorAll('.idsSpinner-dots .idsSpinner-mark').length, 3);
    assert.equal(f.container.querySelectorAll('.idsSpinner-bars .idsSpinner-mark').length, 3);
  } finally { await f.dispose(); }
});

test('progress variants expose their actual value and completed segments', async () => {
  const f = fixture();
  try {
    await f.render(h('div', null, h(CircleProgress,{value:25,max:50,label:'업로드'}), h(SegmentedProgress,{value:3,total:5,label:'단계'})));
    const [circle, segmented] = f.container.querySelectorAll('[role=progressbar]');
    assert.equal(circle.getAttribute('aria-valuenow'), '25');
    assert.equal(circle.textContent, '50%');
    assert.equal(segmented.getAttribute('aria-valuenow'), '3');
    assert.equal(segmented.querySelectorAll('.idsSegmentedProgress-segment[data-complete]').length, 3);
  } finally { await f.dispose(); }
});

test('password TextField keeps its visibility button alongside a custom action when disabled', async () => {
  const f = fixture();
  try {
    const render = (disabled) => h(TextField, {
      label: '비밀번호', type: 'password', disabled, value: 'idenflu', onChange() {},
      action: h('button', { type: 'button' }, '사용자 동작'),
    });
    await f.render(render(false));
    const input = f.container.querySelector('input');
    const toggle = f.container.querySelector('button[aria-controls]');
    assert.equal(toggle.getAttribute('aria-controls'), input.id);
    await act(async () => toggle.click());
    assert.equal(input.type, 'text');
    assert.equal(input.value, 'idenflu');

    await f.render(render(true));
    assert.equal(f.container.querySelector('button[aria-controls]'), toggle);
    assert.equal(toggle.disabled, true);
    assert.equal(input.type, 'password');
    assert.equal(f.container.querySelector('button:not([aria-controls])').textContent, '사용자 동작');
    await act(async () => toggle.click());
    assert.equal(input.type, 'password');
  } finally { await f.dispose(); }
});

test('TextField links its label and descriptions and reflects controlled value', async () => {
  const f = fixture();
  try {
    const render = (value) => h(TextField, { id: 'website', label: '웹사이트', value, onChange() {}, prefix: 'https://', helperText: '주소 입력', error: '주소 확인', labelPosition: 'left' });
    await f.render(render('one.test'));
    const input = f.container.querySelector('input');
    assert.equal(f.container.querySelector('label').control, input);
    assert.equal(input.value, 'one.test');
    assert.equal(input.getAttribute('aria-invalid'), 'true');
    const descriptions = input.getAttribute('aria-describedby').split(' ').map(id => document.getElementById(id)?.textContent);
    assert.deepEqual(descriptions, ['https://', '주소 입력', '주소 확인']);
    await f.render(render('two.test'));
    assert.equal(input.value, 'two.test');
  } finally { await f.dispose(); }
});

test('TextField supports an accessible action without treating it as descriptive text', async () => {
  const f = fixture(); let called = 0;
  try {
    await f.render(h(TextField, {label:'검색', action:h('button', {type:'button', 'aria-label':'검색어 지우기', onClick:() => called++}, '지우기')}));
    assert.equal(f.container.querySelector('label').control, f.container.querySelector('input'));
    assert.equal(f.container.querySelector('input').getAttribute('aria-describedby'), null);
    await click(f.container.querySelector('button'));
    assert.equal(called, 1);
  } finally { await f.dispose(); }
});

test('controlled TextField reports edits and updates through React state', async () => {
  const f = fixture(); const edits = [];
  function Form() {
    const [value, setValue] = React.useState('초기');
    return h(TextField, { label: '이름', value, onChange: event => { edits.push(event.target.value); setValue(event.target.value); } });
  }
  try {
    await f.render(h(Form));
    const input = f.container.querySelector('input');
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set;
      setter.call(input, '변경');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    assert.deepEqual(edits, ['변경']);
    assert.equal(input.value, '변경');
  } finally { await f.dispose(); }
});

test('Checkbox and Switch expose native checked state and respond to their labels', async () => {
  const f = fixture(); const changes = [];
  try {
    await f.render(h('div', null, h(Checkbox, { label: '동의', indeterminate: true, onChange: event => changes.push(event.target.checked) }), h(Switch, { label: '알림' })));
    const [checkbox, toggle] = f.container.querySelectorAll('input');
    assert.equal(checkbox.indeterminate, true);
    assert.equal(toggle.getAttribute('role'), 'switch');
    await click(checkbox);
    assert.deepEqual(changes, [true]);
    assert.equal(checkbox.checked, true);
    assert.equal(checkbox.indeterminate, true);
    await click(toggle);
    assert.equal(toggle.checked, true);
  } finally { await f.dispose(); }
});

test('required Select validates, submits its selected value and restores default on reset', async () => {
  const f = fixture();
  try {
    const options = [{ value: 'a', label: '알파' }, { value: 'b', label: '베타' }];
    await f.render(h('form', null, h(Select, { label: '프로젝트', name: 'project', required: true, options })));
    const form = f.container.querySelector('form');
    let valid;
    await act(async () => { valid = form.checkValidity(); });
    assert.equal(valid, false);
    assert.equal(f.container.querySelector('[role=combobox]').getAttribute('aria-invalid'), 'true');
    assert.match(f.container.querySelector('[role=alert]').textContent, /선택/);
    await click(f.container.querySelector('[role=combobox]'));
    await click([...f.container.querySelectorAll('[role=option]')].find(option => option.textContent.includes('베타')));
    assert.equal(form.checkValidity(), true);
    assert.equal(new dom.window.FormData(form).get('project'), 'b');
    await act(async () => form.reset());
    assert.equal(new dom.window.FormData(form).get('project'), '');
    assert.notEqual(f.container.querySelector('[role=combobox]').getAttribute('aria-invalid'), 'true');
  } finally { await f.dispose(); }
});

test('Select option descriptions and decorative icons preserve keyboard selection and submitted values', async () => {
  const f = fixture();
  try {
    const options = [
      {value:'a', label:'디자인', description:'제품을 설계합니다.', icon:h('span', {'aria-label':'장식 이미지'}, '★')},
      {value:'b', label:'개발', description:'제품을 구현합니다.', icon:h('span', null, '◆')},
    ];
    await f.render(h('form', null, h(Select, {label:'팀', name:'team', options, defaultValue:'a'})));
    const form = f.container.querySelector('form'), trigger = form.querySelector('[role=combobox]');
    assert.equal(trigger.getAttribute('aria-label'), '팀: 디자인');
    assert.equal(trigger.querySelector('.idsSelect-optionIcon').getAttribute('aria-hidden'), 'true');
    await click(trigger);
    const items = [...form.querySelectorAll('[role=option]')];
    assert.match(items[0].textContent, /제품을 설계합니다/);
    assert.equal(items[0].querySelector('.idsSelect-optionIcon').getAttribute('aria-hidden'), 'true');
    await key(trigger, 'ArrowDown');
    await key(trigger, 'Enter');
    assert.equal(trigger.getAttribute('aria-label'), '팀: 개발');
    assert.equal(new dom.window.FormData(form).get('team'), 'b');
    assert.equal(trigger.querySelector('.idsSelect-optionIcon').textContent, '◆');
  } finally { await f.dispose(); }
});

test('Select prefix icon remains decorative across selection and form reset', async () => {
  const f = fixture();
  try {
    const options = [{value:'a',label:'디자인'}, {value:'b',label:'개발'}];
    await f.render(h('form', null, h(Select, {label:'팀', name:'team', options, prefixIcon:h('span', {'aria-label':'장식'}, '★')})));
    const form = f.container.querySelector('form'), trigger = form.querySelector('[role=combobox]');
    assert.equal(trigger.getAttribute('aria-label'), '팀: 선택하세요');
    assert.equal(trigger.querySelector('.idsSelect-prefixIcon').getAttribute('aria-hidden'), 'true');
    await click(trigger);
    await click([...form.querySelectorAll('[role=option]')].find(option => option.textContent.includes('개발')));
    assert.equal(trigger.getAttribute('aria-label'), '팀: 개발');
    assert.equal(new dom.window.FormData(form).get('team'), 'b');
    assert.equal(trigger.querySelector('.idsSelect-prefixIcon').textContent, '★');
    await act(async () => form.reset());
    assert.equal(trigger.getAttribute('aria-label'), '팀: 선택하세요');
    assert.equal(trigger.querySelector('.idsSelect-prefixIcon').textContent, '★');
  } finally { await f.dispose(); }
});

test('prefix icons activate search and inline multi-select without enabling disabled controls', async () => {
  const f = fixture();
  try {
    const options = [{value:'a',label:'디자인'}, {value:'b',label:'개발'}];
    const prefixIcon = h('span', null, '★');
    await f.render(h('div', null,
      h(SearchSelect, {label:'검색', options, prefixIcon}),
      h(MultiSelect, {label:'팀', options, prefixIcon, presentation:'inline'}),
      h(SearchSelect, {label:'비활성', options, prefixIcon, disabled:true}),
    ));
    const [search, multi, disabled] = f.container.querySelectorAll('.idsSelect-root');
    await click(search.querySelector('.idsSelect-prefixIcon'));
    assert.equal(document.activeElement, search.querySelector('[role=combobox]'));
    assert.equal(search.querySelector('[role=combobox]').getAttribute('aria-expanded'), 'true');
    await click(multi.querySelector('.idsSelect-prefixIcon'));
    assert.equal(multi.querySelector('[role=combobox]').getAttribute('aria-expanded'), 'true');
    await click(multi.querySelector('[role=option]'));
    assert.ok(multi.querySelector('[aria-label="디자인 제거"]'));
    assert.equal(multi.querySelector('.idsSelect-prefixIcon').getAttribute('aria-hidden'), 'true');
    await click(disabled.querySelector('.idsSelect-prefixIcon'));
    assert.equal(disabled.querySelector('[role=combobox]').getAttribute('aria-expanded'), 'false');
  } finally { await f.dispose(); }
});

test('MultiSelect submits repeated values and reset restores its initial selection', async () => {
  const f = fixture();
  try {
    const options = [{ value: 'a', label: '알파' }, { value: 'b', label: '베타' }];
    await f.render(h('form', null, h(MultiSelect, { label: '태그', name: 'tags', options, defaultValue: ['a'] })));
    const form = f.container.querySelector('form');
    assert.deepEqual(new dom.window.FormData(form).getAll('tags'), ['a']);
    await click(f.container.querySelector('[role=combobox]'));
    await click([...f.container.querySelectorAll('[role=option]')].find(option => option.textContent.includes('베타')));
    assert.deepEqual(new dom.window.FormData(form).getAll('tags'), ['a', 'b']);
    await act(async () => form.reset());
    assert.deepEqual(new dom.window.FormData(form).getAll('tags'), ['a']);
  } finally { await f.dispose(); }
});

test('controlled Select reports selection and follows the parent value on form reset', async () => {
  const f = fixture(); const changes = [];
  function Form() {
    const [value, setValue] = React.useState('a');
    return h('form', null, h(Select, { label: '선택', name: 'choice', value, onValueChange: next => { changes.push(next); setValue(next); }, options: [{ value: 'a', label: '알파' }, { value: 'b', label: '베타' }] }));
  }
  try {
    await f.render(h(Form));
    const form = f.container.querySelector('form');
    await click(f.container.querySelector('[role=combobox]'));
    await click([...f.container.querySelectorAll('[role=option]')].find(option => option.textContent.includes('베타')));
    assert.deepEqual(changes, ['b']);
    assert.equal(new dom.window.FormData(form).get('choice'), 'b');
    await act(async () => form.reset());
    assert.equal(new dom.window.FormData(form).get('choice'), 'b');
  } finally { await f.dispose(); }
});

test('Segmented keeps native button and form contracts with its size and slots', async () => {
  const f = fixture(), changes = [];
  const options = [
    {value:'a', label:'알파'},
    {value:'b', label:'베타'},
    {value:'c', label:'비활성', disabled:true},
  ];
  const render = (props = {}) => f.render(h('form', null,
    h(Segmented, {label:'보기', name:'segment', options, className:'custom-segmented', onValueChange:value=>changes.push(value), ...props})));
  try {
    await render();
    const root = f.container.querySelector('[role=group]');
    const items = [...root.querySelectorAll('.idsSegmented-item')];
    const form = f.container.querySelector('form');
    assert.equal(root.dataset.size, 'md');
    assert.ok(root.classList.contains('custom-segmented'));
    assert.equal(root.getAttribute('aria-label'), '보기');
    assert.equal(root.hasAttribute('aria-disabled'), false);
    assert.equal(items[0].getAttribute('aria-pressed'), 'true');
    assert.equal(items[2].disabled, true);
    await click(items[1]);
    assert.equal(items[1].getAttribute('aria-pressed'), 'true');
    assert.deepEqual(changes, ['b']);
    assert.equal(new dom.window.FormData(form).get('segment'), 'b');
    await act(async () => form.reset());
    assert.equal(new dom.window.FormData(form).get('segment'), 'a');

    await render({size:'sm'});
    assert.equal(root.dataset.size, 'sm');
    await render({size:'lg', disabled:true});
    assert.equal(root.dataset.size, 'lg');
    assert.equal(root.getAttribute('aria-disabled'), 'true');
    assert.ok(items.every(item=>item.disabled));
    assert.equal(new dom.window.FormData(form).has('segment'), false);
  } finally { await f.dispose(); }
});

test('canceled form reset preserves selection and tree expansion', async () => {
  const f = fixture();
  const options = [{ value: 'a', label: '알파' }, { value: 'b', label: '베타' }];
  try {
    await f.render(h('form', { onReset: event => event.preventDefault() },
      h(Select, { label: '선택', name: 'select', options, defaultValue: 'a' }),
      h(Segmented, { label: '구분', name: 'segment', options, defaultValue: 'a' }),
      h(Tree, { label: '트리', name: 'tree', items: [{ value: 'root', label: '폴더', children: [{ value: 'leaf', label: '파일' }] }] }),
    ));
    await click(f.container.querySelector('[role=combobox]'));
    await click([...f.container.querySelectorAll('[role=option]')][1]);
    await click(f.container.querySelectorAll('.idsSegmented-item')[1]);
    await click(f.container.querySelector('.idsTree-summary'));
    await click(f.container.querySelector('.idsTree-item'));
    const form = f.container.querySelector('form');
    await act(async () => form.reset());
    assert.deepEqual([...new dom.window.FormData(form).entries()], [['select', 'b'], ['segment', 'b'], ['tree', 'leaf']]);
    assert.equal(f.container.querySelector('.idsTree-summary').getAttribute('aria-expanded'), 'true');
  } finally { await f.dispose(); }
});

test('Tabs keyboard navigation skips disabled tabs and activates the matching panel', async () => {
  const f = fixture(); const changes = [];
  try {
    await f.render(h(Tabs, { label: '설정', items: [{ value: 'a', label: '일반', content: '일반 내용' }, { value: 'b', label: '비활성', content: '비활성 내용', disabled: true }, { value: 'c', label: '보안', content: '보안 내용' }], onValueChange: value => changes.push(value) }));
    const tabs = [...f.container.querySelectorAll('[role=tab]')];
    tabs[0].focus();
    await key(tabs[0], 'ArrowRight');
    assert.equal(document.activeElement, tabs[2]);
    assert.equal(tabs[2].getAttribute('aria-selected'), 'true');
    assert.deepEqual(changes, ['c']);
    const panel = document.getElementById(tabs[2].getAttribute('aria-controls'));
    assert.equal(panel.hidden, false);
    assert.equal(panel.textContent, '보안 내용');
  } finally { await f.dispose(); }
});

test('Select scrolls keyboard-active options into view', async () => {
  const f = fixture();
  try {
    const options = Array.from({ length: 30 }, (_, index) => ({ value: String(index), label: `옵션 ${index}` }));
    await f.render(h(Select, { label: '목록', options }));
    const trigger = f.container.querySelector('[role=combobox]');
    await click(trigger);
    const list = f.container.querySelector('[role=listbox]');
    const lastOption = list.querySelectorAll('[role=option]')[29];
    list.getBoundingClientRect = () => ({top: 0, bottom: 100});
    lastOption.getBoundingClientRect = () => ({top: 290, bottom: 300});
    await key(trigger, 'End');
    assert.equal(list.scrollTop, 200);
    assert.equal(trigger.getAttribute('aria-activedescendant'), lastOption.id);
  } finally {
    await f.dispose();
  }
});

test('Tree expands branches, selects a leaf and resets the initial state', async () => {
  const f = fixture(); const changes = [];
  try {
    const items = [{ value: 'design', label: '디자인', children: [{ value: 'system', label: '시스템' }, { value: 'brand', label: '브랜드' }] }];
    await f.render(h('form', null, h(Tree, { label: '프로젝트', items, name: 'item', onValueChange: value => changes.push(value) })));
    const form = f.container.querySelector('form'), branch = f.container.querySelector('.idsTree-branch');
    const summary = branch.querySelector('[role=treeitem]'), group = branch.querySelector('[role=group]');
    assert.equal(f.container.querySelector('.idsTree-root').dataset.variant, 'tree');
    assert.equal(summary.getAttribute('aria-expanded'), 'false');
    assert.equal(group.hidden, true);
    await click(summary);
    assert.equal(summary.getAttribute('aria-expanded'), 'true');
    assert.equal(group.hidden, false);
    await click([...group.querySelectorAll('[role=treeitem]')].find(item => item.textContent === '브랜드'));
    assert.deepEqual(changes, ['brand']);
    assert.equal(new dom.window.FormData(form).get('item'), 'brand');
    assert.equal(group.querySelector('[aria-current=true]').textContent, '브랜드');
    await act(async () => form.reset());
    assert.equal(summary.getAttribute('aria-expanded'), 'false');
    assert.equal(new dom.window.FormData(form).get('item'), '');
  } finally { await f.dispose(); }
});

test('Tree links navigate on ordinary activation and leave selection intact on modified clicks', async () => {
  const f = fixture();
  const changes = [];
  try {
    await f.render(h(Tree, {
      label: '문서 목록',
      defaultValue: 'overview',
      onValueChange: value => changes.push(value),
      items: [
        { value: 'overview', label: '개요', href: '#overview' },
        { value: 'guide', label: '가이드', href: '#guide' },
        { value: 'disabled', label: '준비 중', href: '#disabled', disabled: true },
      ],
    }));
    const [overview, guide, disabled] = f.container.querySelectorAll('a');
    assert.equal(overview.getAttribute('aria-current'), 'page');
    assert.equal(guide.getAttribute('href'), '#guide');
    assert.equal(disabled.hasAttribute('href'), false);
    assert.equal(disabled.getAttribute('aria-disabled'), 'true');

    const modified = new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true });
    await act(async () => guide.dispatchEvent(modified));
    assert.equal(modified.defaultPrevented, false);
    await click(disabled);
    assert.deepEqual(changes, []);
    assert.equal(overview.getAttribute('aria-current'), 'page');

    const ordinary = new MouseEvent('click', { bubbles: true, cancelable: true });
    await act(async () => guide.dispatchEvent(ordinary));
    assert.equal(ordinary.defaultPrevented, false);
    assert.deepEqual(changes, ['guide']);
    assert.equal(guide.getAttribute('aria-current'), 'page');
    assert.equal(overview.hasAttribute('aria-current'), false);
  } finally {
    await f.dispose();
  }
});

test('Tree category roots share selection and expansion with the default tree style', async () => {
  const f = fixture(), changes = [], expansion = [];
  const items = [{ value: 'root', label: '업무 공간', children: [
    { value: 'branch', label: '프로젝트 관리', children: [{ value: 'first', label: '전체 프로젝트' }, { value: 'second', label: '진행 중 프로젝트' }] },
    { value: 'disabled', label: '준비 중', disabled: true },
  ] }];
  const render = variant => h('form', null, h(Tree, { items, variant, label: '업무 메뉴', name: 'page', defaultValue: 'first', defaultExpanded: ['root', 'branch'], onValueChange: value => changes.push(value), onExpandedChange: values => expansion.push(values) }));
  try {
    await f.render(render('category'));
    const group = f.container.querySelector('.idsTree-root');
    assert.equal(group.dataset.variant, 'category');
    assert.equal(f.container.querySelectorAll('.idsTree-root').length, 1);
    assert.equal(group.querySelectorAll('.idsTree-branch').length, 1);
    // The visible category label names the group; a tree group may contain only treeitems.
    const category = group.querySelector('.idsTree-categoryGroup'), categoryLabel = category.querySelector('.idsTree-categoryLabel');
    assert.equal(categoryLabel.textContent, '업무 공간');
    assert.equal(category.getAttribute('aria-labelledby'), categoryLabel.id);
    assert.equal(category.querySelector('h1, h2, h3, h4, h5, h6'), null);
    const disabled = [...group.querySelectorAll('[role=treeitem]')].find(item => item.textContent === '준비 중');
    assert.equal(disabled.getAttribute('aria-disabled'), 'true');
    await click(disabled);
    assert.deepEqual(changes, [], 'a disabled item is not selected');
    await click([...group.querySelectorAll('[role=treeitem]')].find(item => item.textContent === '진행 중 프로젝트'));
    assert.deepEqual(changes, ['second']);
    await click(group.querySelector('.idsTree-summary'));
    assert.deepEqual(expansion, [['root']]);
    await f.render(render('tree'));
    assert.equal(group.dataset.variant, 'tree');
    const [rootBranch, innerBranch] = group.querySelectorAll('.idsTree-summary');
    assert.equal(group.querySelector('.idsTree-categoryGroup'), null);
    assert.equal(rootBranch.getAttribute('aria-expanded'), 'true');
    assert.equal(innerBranch.getAttribute('aria-expanded'), 'false');
    assert.equal(group.querySelector('[aria-current=true]').textContent, '진행 중 프로젝트');
    await f.render(render('category'));
    await act(async () => f.container.querySelector('form').reset());
    assert.equal(group.querySelector('.idsTree-summary').getAttribute('aria-expanded'), 'true');
    assert.equal(new dom.window.FormData(f.container.querySelector('form')).get('page'), 'first');
  } finally { await f.dispose(); }
});

test('Table sections, rows, and cells preserve native semantics and compose classes', async () => {
  const f = fixture();
  const headerRef = React.createRef(), footerRef = React.createRef();
  try {
    await f.render(h(Table, null,
      h(TableHeader, { ref: headerRef, className: 'custom-header' },
        h(TableRow, null, h(TableHeaderCell, { scope: 'col', colSpan: 2 }, '프로젝트'))),
      h(TableBody, null, h(TableRow, null, h(TableCell, { className: 'custom-cell' }, '디자인 시스템'))),
      h(TableFooter, { ref: footerRef }, h(TableRow, null, h(TableCell, null, '합계')))
    ));
    const table = f.container.querySelector('table');
    assert.equal(headerRef.current, table.tHead);
    assert.equal(footerRef.current, table.tFoot);
    assert.equal(table.tHead.className, 'idsTable-header custom-header');
    assert.equal(table.tBodies[0].className, 'idsTable-body');
    assert.equal(table.tFoot.className, 'idsTable-footer');
    assert.equal(table.rows[0].className, 'idsTable-row');
    const headerCell = table.rows[0].cells[0];
    assert.equal(headerCell.tagName, 'TH');
    assert.equal(headerCell.className, 'idsTable-cell idsTable-headerCell');
    assert.equal(headerCell.scope, 'col');
    assert.equal(headerCell.colSpan, 2);
    assert.equal(table.rows[1].cells[0].tagName, 'TD');
    assert.equal(table.rows[1].cells[0].className, 'idsTable-cell custom-cell');
  } finally { await f.dispose(); }
});

test('Table provides a scroll region and shares the existing TableContainer when present', async () => {
  const f = fixture();
  const tableRef = React.createRef(), containerRef = React.createRef();
  try {
    await f.render(h(Table, { ref: tableRef, 'aria-label': '프로젝트', fillHeight: true, scrollLabel: '프로젝트 표 스크롤' }));
    const region = f.container.querySelector('.idsTable-scroll');
    assert.equal(region.firstElementChild, tableRef.current);
    assert.equal(region.getAttribute('role'), 'region');
    assert.equal(region.getAttribute('aria-label'), '프로젝트 표 스크롤');
    assert.equal(region.tabIndex, 0);
    assert.equal(region.dataset.fillHeight, 'true');
    assert.equal(tableRef.current.getAttribute('aria-label'), '프로젝트');
    assert.equal(tableRef.current.hasAttribute('data-fill-height'), false);

    await f.render(h(TableContainer, { ref: containerRef, label: '기존 컨테이너' }, h(Table, { ref: tableRef })));
    assert.equal(f.container.querySelectorAll('.idsTable-scroll').length, 1);
    assert.equal(containerRef.current.firstElementChild, tableRef.current);
  } finally { await f.dispose(); }
});

test('Table enables row hover only when interactive and keeps selected rows marked', async () => {
  const f = fixture(), ref = React.createRef();
  const body = h(TableBody, null, h(TableRow, { 'data-selected': true }, h(TableCell, null, '디자인 시스템')));
  try {
    await f.render(h(Table, { ref, className: 'project-table' }, body));
    const table = f.container.querySelector('table');
    assert.equal(ref.current, table);
    assert.equal(table.className, 'idsTable-root project-table');
    assert.equal(table.dataset.density, 'md');
    assert.equal(table.hasAttribute('data-interactive'), false);
    await f.render(h(Table, { ref, size: 'sm', interactive: true }, body));
    assert.ok(table.matches('table[data-density=sm][data-interactive="true"]'));
    assert.equal(table.dataset.density, 'sm');
    assert.equal(table.getAttribute('data-interactive'), 'true');
    assert.equal(table.querySelector('tr').getAttribute('data-selected'), 'true');
    await f.render(h(Table, { ref, size: 'lg', interactive: false }, body));
    assert.equal(table.className, 'idsTable-root idsTable-lg');
    assert.equal(table.dataset.density, 'lg');
    assert.equal(table.hasAttribute('data-interactive'), false);
  } finally { await f.dispose(); }
});
