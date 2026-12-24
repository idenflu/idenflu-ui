const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

// #69: ButtonGroup shares a neutral hover and pressed background, so each label must keep
// its action color and 4.5:1 on that background. Only the public package and styles.css are
// loaded. The same group as the Button Group document, app overrides, a loading button and
// a Button outside the group are compared in both themes.
const fixture = buildSync({
  stdin: {
    contents: `
      import {createElement as h} from 'react';
      import {createRoot} from 'react-dom/client';
      import {Button, ButtonGroup} from './dist/index.js';
      import {CopyIcon, DownloadIcon, TrashIcon, UndoIcon} from './dist/icons/index.js';
      window.selected = [];
      const select = name => () => window.selected.push(name);
      function App() {
        return h('main', {style:{display:'grid', gap:16, justifyItems:'start', padding:16}},
          h(ButtonGroup, {'aria-label':'파일 작업'},
            h(Button, {onClick:select('복사')}, h(CopyIcon), '복사'),
            h(Button, {color:'secondary', onClick:select('내보내기')}, h(DownloadIcon), '내보내기'),
            h(Button, {color:'danger', onClick:select('삭제')}, h(TrashIcon), '삭제'),
            h(Button, {color:'danger', disabled:true}, h(UndoIcon), '복원')),
          h(ButtonGroup, {'aria-label':'재정의 작업'},
            h(Button, {style:{'--ids-button-text-pressed':'rgb(0, 90, 30)'}}, h(CopyIcon), '눌림 재정의'),
            h(Button, {color:'danger', style:{'--ids-button-text':'rgb(120, 0, 60)'}}, h(TrashIcon), '글자 재정의'),
            h(Button, {color:'secondary', loading:true}, '불러오기')),
          h(Button, {color:'danger'}, h(TrashIcon), '단독 삭제'));
      }
      createRoot(document.getElementById('fixture')).render(h(App));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020',
});

async function mount(page, theme) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${theme}"><head></head><body style="margin:0;background:var(--ids-canvas)"><div id="fixture"></div></body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.addScriptTag({content:fixture.outputFiles[0].text});
  await expect(page.getByRole('button', {name:'복사', exact:true})).toBeVisible();
}

function tokens(page, names) {
  return page.evaluate(names => {
    const probe = document.createElement('span');
    document.body.append(probe);
    const result = Object.fromEntries(names.map(name => {
      probe.style.color = `var(--ids-${name})`;
      return [name, getComputedStyle(probe).color];
    }));
    probe.remove();
    return result;
  }, names);
}

// Read the SVG stroke after every running transition ends.
const settled = button => button.evaluate(async element => {
  await Promise.all(element.getAnimations({subtree:true}).filter(a => a instanceof CSSTransition).map(animation => animation.finished));
  const style = getComputedStyle(element);
  const icon = element.querySelector('svg.idsIcon-root');
  return {
    color:style.color,
    icon:icon && getComputedStyle(icon).stroke,
    background:style.backgroundColor,
    shadow:style.boxShadow,
  };
});

// Computed colors are rgb() or, for color-mix() roles, color(srgb ...). Ratios are not rounded.
const channels = value => {
  const srgb = value.match(/^color\(srgb ([\d.e+-]+) ([\d.e+-]+) ([\d.e+-]+)/);
  return srgb ? srgb.slice(1, 4).map(Number) : value.match(/[\d.]+/g).slice(0, 3).map(channel => Number(channel) / 255);
};
const luminance = value => {
  const [r, g, b] = channels(value).map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

test('ButtonGroup labels and icons keep their action color and 4.5:1 while hovered and pressed', {tag:'@theme'}, async ({page}, testInfo) => {
  const theme = testInfo.project.use.colorScheme;
  await mount(page, theme);
  const color = await tokens(page, ['primary', 'primary-pressed', 'text', 'danger', 'danger-pressed', 'danger-dark',
    'text-disabled', 'surface-raised', 'surface-hover', 'surface-pressed', 'focus']);
  const group = page.getByRole('group', {name:'파일 작업', exact:true});
  const expected = {
    '복사': {hover:color.primary, pressed:color['primary-pressed']},
    '내보내기': {hover:color.text, pressed:color.text},
    '삭제': {hover:color.danger, pressed:theme === 'dark' ? color['danger-dark'] : color['danger-pressed']},
  };

  for (const [name, colors] of Object.entries(expected)) {
    const button = group.getByRole('button', {name, exact:true});
    const report = (state, sample) => `${theme} ${name} ${state}: ${sample.color} on ${sample.background}, ${contrast(sample.color, sample.background).toFixed(2)}:1`;
    await page.mouse.move(0, 0);
    const rest = await settled(button);
    await button.hover();
    const hover = await settled(button);
    expect(hover.background, report('hover', hover)).toBe(color['surface-hover']);
    expect(hover.color, report('hover', hover)).toBe(colors.hover);
    expect(hover.icon, report('hover icon', hover)).toBe(hover.color);
    expect(contrast(hover.color, hover.background), report('hover', hover)).toBeGreaterThanOrEqual(4.5);

    await page.mouse.down();
    const pressed = await settled(button);
    expect(pressed.background, report('pressed', pressed)).toBe(color['surface-pressed']);
    expect(pressed.color, report('pressed', pressed)).toBe(colors.pressed);
    expect(pressed.icon, report('pressed icon', pressed)).toBe(pressed.color);
    expect(contrast(pressed.color, pressed.background), report('pressed', pressed)).toBeGreaterThanOrEqual(4.5);
    await page.mouse.up();
    await expect.poll(() => page.evaluate(() => window.selected.at(-1))).toBe(name);
    // Releasing over the button returns to the hover colors, and leaving it to the resting ones.
    expect(await settled(button), `${theme} ${name} released`).toEqual(hover);
    await page.mouse.move(0, 0);
    expect(await settled(button), `${theme} ${name} rest`).toEqual(rest);
  }
  // Primary and Danger stay apart from the neutral label while pressed.
  expect(new Set(Object.values(expected).map(({pressed}) => pressed)).size).toBe(3);
});

test('Space keeps the pressed label readable and the focus ring visible on a ButtonGroup button', {tag:'@theme'}, async ({page}, testInfo) => {
  const theme = testInfo.project.use.colorScheme;
  await mount(page, theme);
  const color = await tokens(page, ['danger', 'danger-pressed', 'danger-dark', 'surface-raised', 'surface-pressed', 'focus']);
  const group = page.getByRole('group', {name:'파일 작업', exact:true});
  const remove = group.getByRole('button', {name:'삭제', exact:true});
  const ring = `${color.focus} 0px 0px 0px 2px inset`;
  await group.getByRole('button', {name:'내보내기', exact:true}).focus();
  await page.keyboard.press('Tab');
  await expect(remove).toBeFocused();
  await page.keyboard.down('Space');
  const pressed = await settled(remove);
  const report = `${theme} Space: ${pressed.color} on ${pressed.background}, ${contrast(pressed.color, pressed.background).toFixed(2)}:1`;
  expect(pressed.background, report).toBe(color['surface-pressed']);
  expect(pressed.color, report).toBe(theme === 'dark' ? color['danger-dark'] : color['danger-pressed']);
  expect(pressed.icon, report).toBe(pressed.color);
  expect(contrast(pressed.color, pressed.background), report).toBeGreaterThanOrEqual(4.5);
  expect(pressed.shadow, report).toBe(ring);
  await page.keyboard.up('Space');
  await expect.poll(() => page.evaluate(() => window.selected)).toEqual(['삭제']);
  const released = await settled(remove);
  expect([released.color, released.icon, released.background, released.shadow]).toEqual([color.danger, color.danger, color['surface-raised'], ring]);
  await expect(remove).toBeFocused();
});

test('disabled and loading group buttons, app overrides and buttons outside a group keep their pressed colors', {tag:'@theme'}, async ({page}, testInfo) => {
  const theme = testInfo.project.use.colorScheme;
  await mount(page, theme);
  const color = await tokens(page, ['text-disabled', 'surface-raised', 'surface-pressed', 'danger-pressed', 'text-on-color']);
  const press = async button => {
    await page.mouse.move(0, 0);
    await button.hover({force:true});
    await page.mouse.down();
    const sample = await settled(button);
    await page.mouse.move(0, 0);
    await page.mouse.up();
    return sample;
  };

  for (const name of ['복원', '불러오기']) {
    const button = page.getByRole('button', {name, exact:true});
    await expect(button).toBeDisabled();
    const pressed = await press(button);
    expect([pressed.color, pressed.background], `${theme} ${name}`).toEqual([color['text-disabled'], color['surface-raised']]);
  }

  const overrides = page.getByRole('group', {name:'재정의 작업', exact:true});
  const pressedOverride = await press(overrides.getByRole('button', {name:'눌림 재정의', exact:true}));
  expect([pressedOverride.color, pressedOverride.icon, pressedOverride.background]).toEqual(['rgb(0, 90, 30)', 'rgb(0, 90, 30)', color['surface-pressed']]);
  const textOverride = await press(overrides.getByRole('button', {name:'글자 재정의', exact:true}));
  expect([textOverride.color, textOverride.icon]).toEqual(['rgb(120, 0, 60)', 'rgb(120, 0, 60)']);

  // A Danger button outside a group keeps its own fill and on-color label.
  const alone = await press(page.getByRole('button', {name:'단독 삭제', exact:true}));
  expect(alone.background, `${theme} danger fill`).toBe(color['danger-pressed']);
  expect(alone.color, `${theme} danger label`).toBe(theme === 'dark' ? 'rgb(255, 255, 255)' : color['text-on-color']);
});
