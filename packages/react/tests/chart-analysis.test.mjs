import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { GaugeChart, LocaleProvider, WaterfallChart } from '../dist/index.js';

const markup = element => JSDOM.fragment(renderToString(element));

test('waterfall computes totals without adding a subtotal twice', () => {
  const items = [
    { id: 'open', label: '기초', type: 'start', value: 0.1 },
    { id: 'in', label: '입고', value: 0.2 },
    { id: 'sub', label: '소계', type: 'total' },
    { id: 'out', label: '출고', value: -0.5 },
    { id: 'check', label: '중간', type: 'total' },
    { id: 'end', label: '기말', type: 'total' },
  ];
  const plot = (props = {}) => markup(h(WaterfallChart, { label: '재고', items, ...props })).querySelector('[role=slider]');
  assert.equal(plot().getAttribute('aria-valuemax'), '6');
  assert.match(plot().getAttribute('aria-valuetext'), /기말, 합계 -0.2$/);
  assert.equal(plot({ defaultValue: 'in' }).getAttribute('aria-valuetext'), '입고, 증가 +0.2, 합계 0.3');
  assert.equal(plot({ defaultValue: 'out' }).getAttribute('aria-valuetext'), '출고, 감소 -0.5, 합계 -0.2');
  assert.equal(plot({ items: [] }), null);
});

test('gauge announces the reading, target and status', () => {
  const gauge = (props = {}) => markup(h(GaugeChart, {
    label: '부하', value: 80, target: 60, bands: [
      { from: 0, to: 80, label: '정상' }, { from: 80, to: 100, label: '주의' },
    ], formatValue: n => n + '%', ...props,
  })).firstElementChild;
  assert.equal(gauge().getAttribute('aria-valuetext'), '80%, 주의, 목표 60%');
  assert.equal(gauge({ value: 130 }).getAttribute('aria-valuenow'), '100');
  assert.equal(gauge({ value: 130 }).getAttribute('aria-valuetext'), '130%, 목표 60%');
  assert.equal(gauge({ value: -5 }).getAttribute('aria-valuenow'), '0');
  assert.equal(gauge({ value: 0 }).getAttribute('role'), 'meter');
  for (const props of [{ min: 100 }, { value: null }, { value: NaN }, { max: Infinity }]) {
    assert.equal(gauge(props).getAttribute('aria-label'), '부하, 없음');
    assert.equal(gauge(props).hasAttribute('aria-valuenow'), false);
  }
  const en = markup(h(LocaleProvider, { locale: 'en-US' }, h(GaugeChart, { label: 'Load', value: 0.0001, target: 1 })));
  assert.equal(en.querySelector('[role=meter]').getAttribute('aria-valuetext'), '0.0001, Target 1');
});
