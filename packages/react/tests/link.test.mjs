import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { Link, LocaleProvider } from '../dist/index.js';

const label = '정산 기준';

test('Link renders only its anchor and text by default', () => {
  assert.equal(render(h(Link, { href: '/rules' }, label)), `<a href="/rules" class="idsLink-root idsLink-accent idsLink-underlined">${label}</a>`);
  const html = render(h(Link, { href: '/rules', color: 'inherit', underline: 'hover', className: 'mine' }, label));
  assert.match(html, /class="idsLink-root idsLink-inherit idsLink-underlineOnHover mine"/);
  assert.doesNotMatch(html, /color="|underline="/, 'component props stay out of the anchor');
});

test('a new tab adds the note to the name and an icon outside it', () => {
  const html = render(h(Link, { href: '/rules', target: '_blank' }, label));
  assert.match(html, /<span class="idsLink-note"> \(새 탭에서 열림\)<\/span><span class="idsLink-external" aria-hidden="true">/);
  const english = render(h(LocaleProvider, { locale: 'en' }, h(Link, { href: '/rules', target: '_blank' }, 'Rules')));
  assert.match(english, / \(opens in a new tab\)/);
  const quiet = render(h(Link, { href: '/rules', target: '_blank', showExternalIcon: false }, label));
  assert.match(quiet, /idsLink-note/);
  assert.doesNotMatch(quiet, /idsIcon/);
  const icon = render(h(Link, { href: 'https://example.com', showExternalIcon: true }, label));
  assert.doesNotMatch(icon, /idsLink-note/);
  assert.match(icon, /idsIcon/);
});

test('a router element keeps its own target, text and address', () => {
  const html = render(h(Link, { render: h('a', { href: '/rules', target: '_blank' }, label) }));
  assert.match(html, /^<a href="\/rules" target="_blank"/);
  assert.ok(html.includes(`>${label}<span class="idsLink-note">`));
  // The value on Link wins, so one screen can keep a shared element in the same tab.
  const same = render(h(Link, { target: '_self', render: h('a', { href: '/rules', target: '_blank' }) }, label));
  assert.match(same, /target="_self"/);
  assert.doesNotMatch(same, /idsLink-note|idsIcon/);
});
