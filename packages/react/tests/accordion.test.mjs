import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import * as React from 'react';
import {Accordion, AccordionItem} from '../dist/index.js';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {url:'http://localhost/', pretendToBeVisual:true});
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent']) {
  Object.defineProperty(globalThis, name, {configurable:true, value:dom.window[name]});
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const {createRoot} = await import('react-dom/client');
const {act, createElement:h} = React;
after(() => dom.window.close());

function fixture() {
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container);
  return {container, render:element => act(async () => root.render(element)), dispose:async () => {await act(async () => root.unmount()); container.remove();}};
}

test('AccordionItem passes onToggle, open and native attributes through to details', async () => {
  const f = fixture(), ref = React.createRef(), toggles = [];
  try {
    await f.render(h(Accordion, {className:'app-accordion', 'aria-label':'설정'},
      h(AccordionItem, {ref, title:'알림', open:true, className:'app-item', id:'notice', onToggle:event => toggles.push(event.currentTarget.open)}, '본문'),
      h(AccordionItem, {title:'보안'}, '두 번째')));
    const root = f.container.querySelector('.idsAccordion-root');
    const [first, second] = root.querySelectorAll('details');
    assert.ok(root.matches('.app-accordion[aria-label=설정]'));
    assert.equal(ref.current, first);
    assert.ok(first.matches('.idsAccordion-item.app-item#notice[open]'));
    assert.equal(second.open, false);
    assert.equal(first.querySelector('summary.idsAccordion-header .idsAccordion-title').textContent, '알림');
    assert.equal(first.querySelector('.idsAccordion-body').textContent, '본문');

    // One arrow per header; its direction comes from the native [open] state in CSS.
    assert.equal(first.querySelectorAll('.idsAccordion-header svg').length, 1);
    assert.ok(first.querySelector('.idsAccordion-header .idsAccordion-icon'));

    // The browser queues a toggle event for each open change; the caller's handler receives it.
    const settle = () => act(async () => new Promise(resolve => setTimeout(resolve, 0)));
    await settle();
    toggles.length = 0;
    first.open = false;
    await settle();
    assert.deepEqual(toggles, [false]);
  } finally { await f.dispose(); }
});
