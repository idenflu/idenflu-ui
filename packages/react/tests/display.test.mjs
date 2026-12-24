import { assertIcon } from './assert-icon.mjs';
import { Icon } from '../dist/icons/dynamic.js';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { Avatar, Card, CardTitle, CardDescription, CardLabel, CardFooter, Skeleton } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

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

test('Avatar renders a span with md, circle and primary defaults', async () => {
  const f = fixture();
  try {
    await f.render(h(Avatar, null, '김'));
    const avatar = f.container.firstElementChild;
    assert.equal(avatar.tagName, 'SPAN');
    const defaults = 'idsAvatar-root idsAvatar-md idsAvatar-circle';
    assert.equal(avatar.className, defaults);
    assert.equal(avatar.textContent, '김');
    assert.equal(avatar.hasAttribute('role'), false);
    // An app that passes a missing value through gets the same look as an explicit circle.
    for (const shape of [undefined, 'circle']) {
      await f.render(h(Avatar, { shape }, '김'));
      assert.equal(f.container.firstElementChild.className, defaults, String(shape));
    }
    await f.render(h(Avatar, { shape: 'square' }, '김'));
    assert.equal(f.container.firstElementChild.className, 'idsAvatar-root idsAvatar-md');
  } finally { await f.dispose(); }
});

test('Avatar maps every size, shape and color without leaking them as attributes', async () => {
  const f = fixture();
  try {
    for (const size of ['sm', 'md', 'lg']) {
      for (const shape of ['square', 'circle']) {
        for (const color of ['primary', 'neutral']) {
          await f.render(h(Avatar, { size, shape, color }, 'A'));
          const avatar = f.container.firstElementChild;
          assert.equal(avatar.className,
            `idsAvatar-root idsAvatar-${size}${shape === 'circle' ? ' idsAvatar-circle' : ''}${color === 'neutral' ? ' idsAvatar-neutral' : ''}`);
          for (const name of ['size', 'shape', 'color']) assert.equal(avatar.hasAttribute(name), false);
        }
      }
    }
  } finally { await f.dispose(); }
});

test('Avatar forwards the image role, accessible name and native props to the span', async () => {
  const f = fixture(); let clicks = 0;
  try {
    await f.render(h(Avatar, {
      role: 'img', 'aria-label': '김민수', id: 'owner', className: 'owner-avatar', title: '담당자',
      style: { marginInlineEnd: '4px' }, 'data-user': '42', onClick: () => clicks++,
    }, h(Icon, { name: 'user' })));
    const avatar = f.container.querySelector('#owner');
    assert.equal(avatar.getAttribute('role'), 'img');
    assert.equal(avatar.getAttribute('aria-label'), '김민수');
    assert.equal(avatar.className, 'idsAvatar-root idsAvatar-md idsAvatar-circle owner-avatar');
    assert.equal(avatar.title, '담당자');
    assert.equal(avatar.style.marginInlineEnd, '4px');
    assert.equal(avatar.dataset.user, '42');
    assert.equal(assertIcon(avatar.querySelector('svg'), 'user').getAttribute('aria-hidden'), 'true');
    await act(async () => avatar.click());
    assert.equal(clicks, 1);
  } finally { await f.dispose(); }
});

test('Card renders an article with its root class and no inline radius by default', async () => {
  const f = fixture();
  try {
    await f.render(h(Card, null, '내용'));
    const card = f.container.firstElementChild;
    assert.equal(card.tagName, 'ARTICLE');
    assert.equal(card.className, 'idsCard-root');
    assert.equal(card.getAttribute('style'), null);
    assert.equal(card.textContent, '내용');
  } finally { await f.dispose(); }
});

test('Card variant toggles the fill class and preserves style overrides', async () => {
  const f = fixture();
  try {
    await f.render(h(Card, { variant: 'fill', className: 'project-card' }));
    const card = f.container.firstElementChild;
    assert.equal(card.className, 'idsCard-root idsCard-fill project-card');
    assert.equal(card.getAttribute('style'), null);
    assert.equal(card.hasAttribute('variant'), false);
    await f.render(h(Card, { variant: 'default' }));
    assert.equal(card.className, 'idsCard-root');
    await f.render(h(Card, { variant: 'fill', style: { borderRadius: '2px', padding: '12px' } }));
    assert.equal(card.style.borderRadius, '2px');
    assert.equal(card.style.padding, '12px');
    await f.render(h(Card, { style: { padding: '4px' } }));
    assert.equal(card.style.borderRadius, '');
    assert.equal(card.style.padding, '4px');
  } finally { await f.dispose(); }
});

test('Card and its parts render their elements, classes and native props', async () => {
  const f = fixture(); let clicks = 0;
  try {
    await f.render(h(Card, { id: 'project', className: 'project-card', 'aria-labelledby': 'project-title', onClick: () => clicks++ },
      h(CardLabel, { className: 'label', 'data-part': 'label' }, 'PROJECT'),
      h(CardTitle, { id: 'project-title', className: 'title' }, '디자인 시스템'),
      h(CardDescription, { className: 'description' }, '공통 기준을 만듭니다.'),
      h(CardFooter, { className: 'footer', role: 'group' }, '진행 중')));
    const card = f.container.querySelector('#project');
    assert.equal(card.className, 'idsCard-root project-card');
    assert.equal(card.getAttribute('aria-labelledby'), 'project-title');
    assert.deepEqual([...card.children].map(child => [child.tagName, child.className]), [
      ['SPAN', 'idsCard-label label'],
      ['H3', 'idsCard-title title'],
      ['P', 'idsCard-description description'],
      ['DIV', 'idsCard-footer footer'],
    ]);
    assert.equal(card.querySelector('.idsCard-label').dataset.part, 'label');
    assert.equal(card.querySelector('.idsCard-footer').getAttribute('role'), 'group');
    await act(async () => card.querySelector('.idsCard-footer').click());
    assert.equal(clicks, 1);

    await f.render(h('div', null, h(CardLabel), h(CardTitle), h(CardDescription), h(CardFooter)));
    assert.deepEqual([...f.container.firstElementChild.children].map(child => child.className),
      ['idsCard-label', 'idsCard-title', 'idsCard-description', 'idsCard-footer']);
  } finally { await f.dispose(); }
});

test('CardTitle uses the requested heading level', async () => {
  const f = fixture();
  try {
    for (const as of ['h1', 'h2', 'h3', 'h4', 'h5', 'h6']) {
      await f.render(h(CardTitle, { as }, '제목'));
      const title = f.container.firstElementChild;
      assert.equal(title.tagName, as.toUpperCase());
      assert.equal(title.className, 'idsCard-title');
      assert.equal(title.hasAttribute('as'), false);
    }
  } finally { await f.dispose(); }
});

test('Skeleton defaults to a decorative square pulse placeholder', async () => {
  const f = fixture();
  try {
    await f.render(h(Skeleton));
    const skeleton = f.container.firstElementChild;
    assert.equal(skeleton.tagName, 'SPAN');
    assert.equal(skeleton.className, 'idsSkeleton-root idsSkeleton-square idsSkeleton-motion-pulse');
    assert.equal(skeleton.getAttribute('aria-hidden'), 'true');
    assert.equal(skeleton.style.width, '');
    assert.equal(skeleton.style.height, '');
  } finally { await f.dispose(); }
});

test('Skeleton maps every shape and animation, including disabled animation', async () => {
  const f = fixture();
  const animations = [['pulse', ' idsSkeleton-motion-pulse'], ['wave', ' idsSkeleton-motion-wave'], [false, '']];
  try {
    for (const shape of ['square', 'rounded', 'circle']) {
      for (const [animation, suffix] of animations) {
        await f.render(h(Skeleton, { shape, animation }));
        const skeleton = f.container.firstElementChild;
        assert.equal(skeleton.className, `idsSkeleton-root idsSkeleton-${shape}${suffix}`);
        for (const name of ['shape', 'animation', 'width', 'height']) assert.equal(skeleton.hasAttribute(name), false);
      }
    }
  } finally { await f.dispose(); }
});

test('Skeleton sizes accept pixels or CSS strings and style takes precedence', async () => {
  const f = fixture();
  try {
    await f.render(h(Skeleton, { shape: 'circle', width: 44, height: 44 }));
    const skeleton = f.container.firstElementChild;
    assert.equal(skeleton.style.width, '44px');
    assert.equal(skeleton.style.height, '44px');
    await f.render(h(Skeleton, { width: '72%', height: '1em' }));
    assert.equal(skeleton.style.width, '72%');
    assert.equal(skeleton.style.height, '1em');
    await f.render(h(Skeleton, { width: 100, height: 20, style: { width: '50%', marginTop: '2px' } }));
    assert.equal(skeleton.style.width, '50%');
    assert.equal(skeleton.style.height, '20px');
    assert.equal(skeleton.style.marginTop, '2px');
  } finally { await f.dispose(); }
});

test('Skeleton stays hidden from assistive technology while forwarding native props', async () => {
  const f = fixture();
  try {
    await f.render(h('div', { role: 'status', 'aria-label': '콘텐츠를 불러오는 중' },
      h(Skeleton, { id: 'line', className: 'line', 'data-row': '1', 'aria-hidden': false })));
    const skeleton = f.container.querySelector('#line');
    assert.equal(skeleton.getAttribute('aria-hidden'), 'true');
    assert.equal(skeleton.className, 'idsSkeleton-root idsSkeleton-square idsSkeleton-motion-pulse line');
    assert.equal(skeleton.dataset.row, '1');
    assert.equal(skeleton.parentElement.getAttribute('role'), 'status');
  } finally { await f.dispose(); }
});

test('Avatar, Card and Skeleton render the same structure on the server', () => {
  const markup = new JSDOM(renderToString(h('div', null,
    h(Avatar, { size: 'lg', shape: 'circle', color: 'neutral', role: 'img', 'aria-label': '사용자' }, 'U'),
    h(Card, { variant: 'fill' }, h(CardTitle, { as: 'h2' }, '제목')),
    h(Skeleton, { shape: 'rounded', width: 24, animation: 'wave' }))));
  try {
    const document = markup.window.document;
    const avatar = document.querySelector('.idsAvatar-root');
    assert.equal(avatar.className, 'idsAvatar-root idsAvatar-lg idsAvatar-circle idsAvatar-neutral');
    assert.equal(avatar.getAttribute('aria-label'), '사용자');
    const card = document.querySelector('article.idsCard-root');
    assert.equal(card.className, 'idsCard-root idsCard-fill');
    assert.equal(card.querySelector('h2.idsCard-title').textContent, '제목');
    const skeleton = document.querySelector('.idsSkeleton-root');
    assert.equal(skeleton.className, 'idsSkeleton-root idsSkeleton-rounded idsSkeleton-motion-wave');
    assert.equal(skeleton.getAttribute('aria-hidden'), 'true');
    assert.equal(skeleton.style.width, '24px');
  } finally { markup.window.close(); }
});
