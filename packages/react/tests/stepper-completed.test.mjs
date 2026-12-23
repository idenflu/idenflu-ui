// #177: completed steps say so in text. The check mark alone is hidden from assistive technology.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LocaleProvider, Stepper } from '../dist/index.js';

const steps = ['기본 정보', '하위 유닛', '검토'];
/** Text of every step without the parts hidden from assistive technology. */
const read = element => [...JSDOM.fragment(renderToStaticMarkup(element)).querySelectorAll('li')].map(item => {
  for (const hidden of item.querySelectorAll('[aria-hidden=true]')) hidden.remove();
  return [[...item.children].map(child => child.textContent), item.getAttribute('aria-current')];
});

test('only completed steps add the completed text', () => {
  assert.deepEqual(read(h(Stepper, { steps, currentStep:1 })), [
    [['기본 정보', '완료'], null], [['하위 유닛'], 'step'], [['검토'], null],
  ]);
  assert.deepEqual(read(h(Stepper, { steps, currentStep:0 })).map(([text]) => text.length), [1, 1, 1]);
  assert.deepEqual(read(h(Stepper, { steps, currentStep:3 })).map(([text]) => text.at(-1)), ['완료', '완료', '완료']);
});

test('the text follows LocaleProvider and can be replaced', () => {
  const stepper = h(Stepper, { steps, currentStep:1 });
  const first = element => read(element)[0][0][1];
  assert.equal(first(h(LocaleProvider, { locale:'en' }, stepper)), 'Completed');
  assert.equal(first(h(LocaleProvider, { locale:'fr' }, stepper)), '완료');
  assert.equal(first(h(LocaleProvider, { messages:{ stepper:{ completed:'마침' } } }, stepper)), '마침');
  assert.equal(first(h(LocaleProvider, { messages:{ stepper:{ completed:'마침' } } },
    h(LocaleProvider, { messages:{ stepper:{ completed:undefined } } }, stepper))), '마침');
});
