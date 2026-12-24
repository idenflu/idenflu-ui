const { test, expect } = require('@playwright/test');
const { React, C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');
const { UserIcon } = require('../packages/react/dist/icons/index.cjs');

// #145: Avatar is a circle unless shape is "square". Only the public stylesheet is loaded.
const sizes = {sm:32, md:38, lg:44};
const shapes = [['default', {}], ['undefined', {shape:undefined}], ['circle', {shape:'circle'}], ['square', {shape:'square'}]];
const stack = (id, props) => h('div', {id, className:'stack'},
  ['김', '이', '박'].map((name, index) => h(C.Avatar, {key:name, color:index === 1 ? 'neutral' : 'primary', ...props}, name)),
  h(C.Avatar, {color:'neutral', ...props}, '+1'));

const markup = renderToStaticMarkup(h(React.Fragment, null,
  ...shapes.map(([name, props]) => h('div', {key:name, id:name},
    ...Object.keys(sizes).flatMap(size => ['primary', 'neutral'].flatMap(color => [
      h(C.Avatar, {key:`${size}-${color}-text`, size, color, 'data-size-name':size, ...props}, '김'),
      h(C.Avatar, {key:`${size}-${color}-icon`, size, color, 'data-size-name':size, ...props}, h(UserIcon)),
    ])))),
  stack('stack-circle', {}),
  stack('stack-square', {shape:'square'}),
));

test('sizes, initials and icons stay centered and unclipped in both shapes', {tag:['@theme', '@mobile']}, async ({page}, testInfo) => {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${testInfo.project.use.colorScheme}"><head><style>
    body { margin:0; padding:16px; background:var(--ids-canvas); }
    div { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-bottom:16px; }
    .stack { gap:0; }
    .stack > * + * { margin-inline-start:-8px; }
  </style></head><body>${markup}</body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.evaluate(() => document.fonts.ready);
  const read = id => page.locator(`#${id} > .idsAvatar-root`).evaluateAll(nodes => nodes.map(node => {
    const style = getComputedStyle(node), box = node.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(node);
    const content = (node.querySelector('svg') ?? range).getBoundingClientRect();
    return {
      size:node.dataset.sizeName, width:box.width, height:box.height, top:box.top,
      radius:style.borderTopLeftRadius, background:style.backgroundColor, color:style.color,
      offsetX:content.left + content.width / 2 - box.left - box.width / 2,
      offsetY:content.top + content.height / 2 - box.top - box.height / 2,
      clipped:node.scrollWidth > node.clientWidth || node.scrollHeight > node.clientHeight,
    };
  }));

  const explicit = await read('circle');
  for (const [name] of shapes) {
    const avatars = await read(name);
    expect(avatars, name).toHaveLength(12);
    for (const [index, avatar] of avatars.entries()) {
      const label = `${name} ${index}`;
      expect([avatar.width, avatar.height], label).toEqual([sizes[avatar.size], sizes[avatar.size]]);
      expect(avatar.radius, label).toBe(name === 'square' ? '0px' : '50%');
      expect(avatar.clipped, label).toBe(false);
      expect(Math.abs(avatar.offsetX), label).toBeLessThanOrEqual(1);
      expect(Math.abs(avatar.offsetY), label).toBeLessThanOrEqual(1);
      // The shape changes only the corners.
      expect([avatar.background, avatar.color], label).toEqual([explicit[index].background, explicit[index].color]);
    }
  }
  for (const id of ['stack-circle', 'stack-square']) {
    const avatars = await read(id);
    expect(new Set(avatars.map(avatar => avatar.top)).size, `${id} shares one line`).toBe(1);
    for (const avatar of avatars) {
      expect([avatar.width, avatar.height, avatar.clipped], id).toEqual([38, 38, false]);
    }
  }
});
