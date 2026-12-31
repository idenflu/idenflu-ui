const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');

// #115: read-only Chips replace status Badges, selectable and closable Chips keep their
// buttons, and one Badge places a dot or count over its target.
const variants = ['soft', 'outline', 'tintedOutline', 'fill'];
const colors = ['neutral', 'info', 'primary', 'secondary', 'success', 'warning', 'danger'];
const transparent = 'rgba(0, 0, 0, 0)';

const bundle = buildSync({
  stdin: {
    resolveDir: resolve(__dirname, '../packages/react'),
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {Chip, Badge, IconButton, MultiSelect, FilterBar} from './dist/index.js';
      import {BellIcon} from './dist/icons/index.js';
      const variants = ${JSON.stringify(variants)};
      const colors = ${JSON.stringify(colors)};
      const options = [{value:'one', label:'디자인'}, {value:'two', label:'개발'}];
      function App() {
        const [selected, setSelected] = useState({});
        const [tags, setTags] = useState(['디자인', '개발', '기획', '운영']);
        const [filters, setFilters] = useState([
          {id:'team', label:'담당 팀', value:'플랫폼 개발'},
          {id:'state', label:'상태', value:'진행 중'},
          {id:'scope', label:'조회 범위', value:'내 프로젝트', removable:false},
        ]);
        const [unread, setUnread] = useState(true);
        const [count, setCount] = useState(3);
        const [offset, setOffset] = useState(undefined);
        return h('main', null,
          h('section', {id:'status'},
            variants.map(variant => h(Chip, {key:variant, variant, color:'info', 'data-case':'status ' + variant}, '진행 중')),
            h(Chip, {color:'success', 'data-case':'done'}, '완료'),
            h(Chip, {color:'primary', 'data-case':'brand'}, '브랜드'),
            h(Chip, {color:'info', tabIndex:0, contentEditable:true, 'data-case':'guarded'}, '검토 중')),
          h('section', {id:'select'},
            ['default', ...variants].map(name => h(Chip, {
              key:name, variant:name === 'default' ? undefined : name, color:'primary',
              'aria-pressed':!!selected[name], onClick:() => setSelected(state => ({...state, [name]:!state[name]})),
            }, '필터 ' + name))),
          h('section', {id:'remove'},
            tags.map((tag, index) => h(Chip, {key:tag, variant:variants[index], onClose:() => setTags(list => list.filter(item => item !== tag))}, tag))),
          h('section', {id:'palette'},
            colors.flatMap(color => variants.map(variant => h(Chip, {key:color + variant, color, variant, 'data-case':'palette ' + color + ' ' + variant}, '상태')))),
          h('section', {id:'parity'},
            colors.flatMap(color => [
              h(Chip, {key:color + 'display', color, shape:'pill', variant:'tintedOutline', 'data-case':'display ' + color}, '작동 원리'),
              h(Chip, {key:color + 'button', color, shape:'pill', 'aria-pressed':false, onClick() {}, 'data-case':'button ' + color}, '작동 원리'),
            ])),
          h('section', {id:'fields'},
            h(MultiSelect, {label:'참여 팀', options, readOnly:true, presentation:'inline', defaultValue:['one', 'two']}),
            h(FilterBar, {label:'검색', filters, filtersLabel:'적용된 조건', onFilterRemove:filter => setFilters(list => list.filter(item => item.id !== filter.id))})),
          h('section', {id:'badge'},
            h(Badge, {dot:unread, className:'unreadBadge'},
              h(IconButton, {label:unread ? '알림, 읽지 않은 알림 있음' : '알림', onClick:() => setUnread(value => !value)}, h(BellIcon))),
            h(Badge, {count, max:99, offset, className:'countBadge'},
              h(IconButton, {label:'배송 알림 ' + count + '건', onClick:() => setCount(value => value === 3 ? 124 : value === 124 ? 0 : 3)}, h(BellIcon))),
            h('button', {type:'button', onClick:() => setOffset({bottom:-4, left:-6})}, '위치 변경')),
          h('section', {id:'disabled'},
            variants.flatMap(variant => [
              h(Chip, {key:variant + 'rest', variant, color:'success', disabled:true, type:'button', 'data-case':'disabled ' + variant}, '비활성'),
              h(Chip, {key:variant + 'pressed', variant, color:'success', disabled:true, 'aria-pressed':true, 'data-case':'disabled pressed ' + variant}, '비활성 선택'),
              h(Chip, {key:variant + 'aria', variant, color:'success', 'aria-disabled':true, 'aria-pressed':true, 'data-case':'aria-disabled pressed ' + variant}, '비활성 선택'),
            ])));
      }
      createRoot(document.querySelector('#app')).render(h(App));
    `,
  },
  bundle:true, write:false,
}).outputFiles[0].text;

async function mount(page, testInfo) {
  const theme = testInfo.project.use.colorScheme ?? 'light';
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${theme}">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>
      *, *::before, *::after { transition:none !important; }
      body { background:var(--ids-canvas); }
      section { display:flex; flex-wrap:wrap; gap:8px; margin:16px; }
      /* Fields keep a real width: an inline Select collapses its tags into a count when it cannot fit them. */
      #fields { display:block; width:min(560px, calc(100vw - 32px)); }
      #fields > * + * { margin-top:16px; }
    </style>
    <div id="app"></div></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.addScriptTag({content:bundle});
  await page.locator('#badge').waitFor();
  await page.evaluate(() => document.fonts.ready);
  return theme;
}

const appearance = locator => locator.evaluate(element => {
  const style = getComputedStyle(element);
  return {
    background:style.backgroundColor, text:style.color, shadow:style.boxShadow,
    outline:style.outlineStyle === 'none' ? 'none' : `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}`,
  };
});
const token = (page, name) => page.evaluate(name => {
  const probe = document.createElement('span');
  probe.style.color = `var(${name})`;
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}, name);
const channels = color => color.match(/[\d.]+/g).slice(0, 3).map(Number);
const luminance = color => channels(color)
  .map(value => value / 255)
  .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

test('read-only Chips are not buttons, stay out of the tab order and keep info apart from the brand', {tag:'@theme'}, async ({page}, testInfo) => {
  const theme = await mount(page, testInfo);
  const status = page.locator('#status');
  await expect(status.getByRole('button')).toHaveCount(0);
  for (const chip of await status.locator('.idsChip-root').all()) {
    expect(await chip.evaluate(element => [element.tagName, element.tabIndex, element.isContentEditable])).toEqual(['SPAN', -1, false]);
    await expect(chip).not.toHaveCSS('cursor', 'pointer');
    await page.mouse.move(0, 0);
    const rest = await appearance(chip);
    await chip.hover();
    expect(await appearance(chip), `${theme} hover does not hint at a click`).toEqual(rest);
  }
  await expect(status.getByText('진행 중', {exact:true})).toHaveCount(variants.length);
  await expect(status.getByText('완료', {exact:true})).toBeVisible();

  // soft: tint without a border. outline: transparent with a border. tintedOutline:
  // the bordered default of selectable chips. fill: solid with on-color text.
  const [soft, outline, tinted, fill] = await Promise.all(variants.map(variant => appearance(page.locator(`[data-case="status ${variant}"]`))));
  expect(soft.background).toBe(await token(page, '--ids-info-lightest'));
  expect(soft.shadow).toContain(transparent);
  expect(soft.text).toBe(await token(page, '--ids-info'));
  expect(outline.background).toBe(transparent);
  expect(outline.shadow).toContain(await token(page, '--ids-info-light'));
  expect(outline.text).toBe(await token(page, '--ids-info'));
  expect(tinted.background).toBe(soft.background);
  expect(tinted.shadow).toContain(await token(page, '--ids-info-lighter'));
  expect(tinted.text).toBe(soft.text);
  expect(fill.background).toBe(await token(page, '--ids-info'));
  expect(fill.shadow).toContain(transparent);
  expect(fill.text).toBe(await token(page, '--ids-text-on-color'));
  // A read-only Chip defaults to soft.
  await expect(page.locator('[data-case="done"]')).toHaveClass(/\bidsChip-soft\b/);

  // Every colour stays readable in each appearance on the page canvas.
  const canvas = await token(page, '--ids-canvas');
  const low = [];
  for (const color of colors) {
    for (const variant of variants) {
      const chip = await appearance(page.locator(`[data-case="palette ${color} ${variant}"]`));
      const ratio = contrast(chip.text, chip.background === transparent ? canvas : chip.background);
      if (ratio < 4.5) low.push(`${color} ${variant} ${ratio.toFixed(2)}`);
    }
    await expect(page.locator(`[data-case="palette ${color} outline"]`)).toHaveCSS('background-color', transparent);
    // A read-only tintedOutline Chip looks exactly like the unselected button without a variant.
    const display = await appearance(page.locator(`[data-case="display ${color}"]`));
    expect(display, `${theme} ${color} parity`).toEqual(await appearance(page.locator(`[data-case="button ${color}"]`)));
    if (color === 'neutral') expect(display.background).toBe(transparent);
    else expect(display.background, color).not.toBe(transparent);
  }
  expect(low, `${theme} read-only Chip text below 4.5:1`).toEqual([]);

  const parity = page.locator('#parity');
  const hooks = {'--ids-chip-background':'rgb(1, 2, 3)', '--ids-chip-border':'rgb(4, 5, 6)', '--ids-chip-text':'rgb(7, 8, 9)'};
  await parity.evaluate((element, values) => Object.entries(values).forEach(entry => element.style.setProperty(...entry)), hooks);
  for (const chip of [parity.locator('[data-case="display primary"]'), parity.locator('[data-case="button primary"]')]) {
    await expect(chip).toHaveCSS('background-color', hooks['--ids-chip-background']);
    await expect(chip).toHaveCSS('color', hooks['--ids-chip-text']);
    expect((await appearance(chip)).shadow).toContain(hooks['--ids-chip-border']);
  }
  await parity.evaluate(element => element.removeAttribute('style'));

  // A brand change moves the primary Chip and leaves the info status where it was.
  const before = {info:await appearance(page.locator('[data-case="status soft"]')), brand:await appearance(page.locator('[data-case="brand"]'))};
  await page.addStyleTag({content:`:root {
    --ids-color-brand-100: #f3edff; --ids-color-brand-200: #d9c8fb; --ids-color-brand-300: #b79cf2;
    --ids-color-brand-400: #9370e4; --ids-color-brand-500: #6d28d9; --ids-color-brand-600: #5b21b6;
    --ids-color-brand-700: #4c1d95; --ids-color-brand-800: #3b1773; --ids-color-brand-900: #261050;
  }`});
  expect(await appearance(page.locator('[data-case="status soft"]'))).toEqual(before.info);
  expect(await appearance(page.locator('[data-case="brand"]'))).not.toEqual(before.brand);
});

test('selection and keyboard focus stay distinguishable in every Chip appearance', {tag:'@theme'}, async ({page}, testInfo) => {
  const theme = await mount(page, testInfo);
  const names = ['default', ...variants];
  const chip = name => page.getByRole('button', {name:`필터 ${name}`, exact:true});
  const states = {};
  for (const name of names) states[name] = {rest:await appearance(chip(name))};

  // The read-only Chips above are skipped: the first Tab stop is the first selectable Chip.
  for (const name of names) {
    await page.keyboard.press('Tab');
    await expect(chip(name)).toBeFocused();
    await expect(chip(name)).toHaveAttribute('aria-pressed', 'false');
    states[name].focus = await appearance(chip(name));
    await page.keyboard.press(name === 'outline' ? 'Enter' : 'Space');
    await expect(chip(name)).toHaveAttribute('aria-pressed', 'true');
    states[name].pressedFocus = await appearance(chip(name));
  }
  // Only the remove buttons of the closable Chips take focus next.
  for (const tag of ['디자인', '개발', '기획', '운영']) {
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', {name:`${tag} 제거`, exact:true})).toBeFocused();
  }
  for (const name of names) {
    states[name].pressed = await appearance(chip(name));
    const {rest, focus, pressed, pressedFocus} = states[name];
    const label = `${theme} ${name}`;
    expect(pressed, `${label} selected differs from unselected`).not.toEqual(rest);
    expect(focus, `${label} focus differs from rest`).not.toEqual(rest);
    expect(pressedFocus, `${label} selected focus differs from selected`).not.toEqual(pressed);
    expect(pressedFocus, `${label} selected focus differs from unselected focus`).not.toEqual(focus);
    expect(contrast(pressed.text, pressed.background), `${label} selected text`).toBeGreaterThanOrEqual(4.5);
  }

  // A disabled Chip keeps the disabled background and text when it is selected, in every
  // appearance: the selected fill must not show through under the disabled text.
  const disabledColors = {background:await token(page, '--ids-surface-disabled'), text:await token(page, '--ids-text-disabled')};
  for (const variant of variants) {
    const rest = await appearance(page.locator(`[data-case="disabled ${variant}"]`));
    expect({background:rest.background, text:rest.text}, `${theme} ${variant} disabled`).toEqual(disabledColors);
    for (const state of ['disabled pressed', 'aria-disabled pressed']) {
      const pressed = page.locator(`[data-case="${state} ${variant}"]`);
      await expect(pressed).toHaveAttribute('aria-pressed', 'true');
      expect(await appearance(pressed), `${theme} ${variant} ${state} matches the unselected disabled chip`).toEqual(rest);
      await expect(pressed).toHaveCSS('cursor', 'not-allowed');
    }
  }
  // An enabled selected fill Chip keeps its fill.
  expect(states.fill.pressed.background).toBe(await token(page, '--ids-primary'));

  // Hovering a fill Chip keeps its fill and text, so the contrast holds, and only draws the edge.
  const fill = chip('fill');
  await fill.click();
  await expect(fill).toHaveAttribute('aria-pressed', 'false');
  await page.mouse.move(0, 0);
  await page.locator('#remove button').first().focus();
  const fillRest = await appearance(fill);
  await fill.hover();
  const fillHover = await appearance(fill);
  expect(fillHover.background).toBe(fillRest.background);
  expect(fillHover.text).toBe(fillRest.text);
  expect(fillHover.shadow).not.toBe(fillRest.shadow);
});

test('closable Chips, read-only Select values and FilterBar conditions remove only their own value', async ({page}, testInfo) => {
  await mount(page, testInfo);
  const remove = page.locator('#remove');
  await expect(remove.getByRole('button')).toHaveCount(variants.length);
  await expect(remove.locator('.idsChip-label')).toHaveText(['디자인', '개발', '기획', '운영']);
  await remove.getByRole('button', {name:'개발 제거', exact:true}).focus();
  await page.keyboard.press('Enter');
  await expect(remove.locator('.idsChip-label')).toHaveText(['디자인', '기획', '운영']);

  // Read-only Select values are spans; the field has no remove buttons.
  const values = page.getByRole('group', {name:'참여 팀 선택 항목'});
  await expect(values.locator('span.idsSelect-tag.idsChip-root')).toHaveText(['디자인', '개발']);
  await expect(values.locator('.idsChip-remove')).toHaveCount(0);
  await expect(values.locator('.idsSelect-tag').first()).not.toHaveCSS('cursor', 'pointer');

  // FilterBar: a removable condition has one button, a fixed one is a read-only outline Chip.
  const conditions = page.locator('.idsFilterBar-filter');
  await expect(conditions).toHaveCount(3);
  const fixed = page.locator('.idsFilterBar-staticFilter');
  await expect(fixed).toHaveText('조회 범위 · 내 프로젝트');
  expect(await fixed.evaluate(element => [element.tagName, element.tabIndex, element.classList.contains('idsChip-outline')])).toEqual(['SPAN', -1, true]);
  await expect(fixed.getByRole('button')).toHaveCount(0);
  const fixedBox = await fixed.boundingBox();
  const removableBox = await conditions.first().boundingBox();
  expect(fixedBox.height).toBeCloseTo(removableBox.height, 0);
  await page.getByRole('button', {name:'담당 팀 필터 해제: 플랫폼 개발', exact:true}).click();
  await expect(conditions).toHaveCount(2);
  await expect(conditions.first()).toContainText('상태 · 진행 중');
  await expect(page.getByRole('button', {name:'상태 필터 해제: 진행 중', exact:true})).toBeFocused();
});

test('one Badge shows a dot, 3 and 99+ over its target without taking its clicks, name or focus', {tag:'@theme'}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const area = page.locator('#badge');
  const countBadge = area.locator('.countBadge');
  const overlay = countBadge.locator('.idsBadge-overlay');
  const indicator = overlay.locator('.idsBadge-root');
  const target = name => area.getByRole('button', {name, exact:true});

  // 3: a circle in the danger fill, announced only by the target's name. Without an offset it sits
  // 6px above and 4px right of the top right corner so more of the icon stays visible.
  await expect(indicator).toHaveText('3');
  await expect(indicator).toHaveCSS('background-color', await token(page, '--ids-danger'));
  await expect(indicator).toHaveCSS('color', await token(page, '--ids-text-on-color'));
  await expect(overlay).toHaveAttribute('aria-hidden', 'true');
  await expect(overlay).toHaveCSS('pointer-events', 'none');
  await expect(target('배송 알림 3건')).toHaveCount(1);
  await expect(area.getByText('3', {exact:true})).toHaveCount(1);
  expect(await area.getByRole('button').count()).toBe(3);
  const circle = await indicator.boundingBox();
  expect(circle.width).toBeCloseTo(circle.height, 0);
  const anchor = await countBadge.boundingBox();
  expect(circle.y).toBeCloseTo(anchor.y - 6, 0);
  expect(circle.x + circle.width).toBeCloseTo(anchor.x + anchor.width + 4, 0);

  // A click on the overlay reaches the target: 3 → 124, capped to 99+ in a capsule.
  await page.mouse.click(circle.x + circle.width / 2, circle.y + circle.height / 2);
  await expect(indicator).toHaveText('99+');
  await expect(target('배송 알림 124건')).toHaveCount(1);
  const capsule = await indicator.boundingBox();
  expect(capsule.width).toBeGreaterThan(capsule.height);
  expect(capsule.height).toBeCloseTo(circle.height, 0);
  // The capsule grows to the left from the same corner and leaves the lower half of the target clear.
  expect(capsule.x + capsule.width).toBeCloseTo(anchor.x + anchor.width + 4, 0);
  expect(capsule.y + capsule.height).toBeLessThanOrEqual(anchor.y + anchor.height / 2);

  // Moving the overlay keeps the target's click and keyboard behaviour.
  await area.getByRole('button', {name:'위치 변경', exact:true}).click();
  const moved = await indicator.boundingBox();
  expect(moved.x).toBeCloseTo(anchor.x - 6, 0);
  expect(moved.y + moved.height).toBeCloseTo(anchor.y + anchor.height + 4, 0);
  const countTarget = target('배송 알림 124건');
  await countTarget.evaluate(element => { element.dataset.mounted = 'kept'; });
  await countTarget.focus();
  await page.keyboard.press('Enter');
  // 0 hides the overlay; the same button stays mounted and focused.
  await expect(overlay).toHaveCount(0);
  await expect(target('배송 알림 0건')).toBeFocused();
  await expect(target('배송 알림 0건')).toHaveAttribute('data-mounted', 'kept');
  await page.keyboard.press('Space');
  await expect(indicator).toHaveText('3');
  await expect(target('배송 알림 3건')).toBeFocused();

  // The dot comes and goes with dot={hasUnread}; the button is never remounted and keeps focus.
  const unreadBadge = area.locator('.unreadBadge');
  const dot = unreadBadge.locator('.idsBadge-overlay .idsBadge-dot');
  await expect(dot).toHaveCount(1);
  await expect(dot).toHaveCSS('background-color', await token(page, '--ids-danger'));
  // A dot stays in the top right corner of its target.
  const dotBox = await dot.boundingBox();
  const dotAnchor = await unreadBadge.boundingBox();
  expect(dotBox.y).toBeCloseTo(dotAnchor.y, 0);
  expect(dotBox.x + dotBox.width).toBeCloseTo(dotAnchor.x + dotAnchor.width, 0);
  const unreadTarget = target('알림, 읽지 않은 알림 있음');
  await unreadTarget.evaluate(element => { element.dataset.mounted = 'kept'; });
  await unreadTarget.focus();
  await page.keyboard.press('Enter');
  await expect(dot).toHaveCount(0);
  await expect(target('알림')).toBeFocused();
  await expect(target('알림')).toHaveAttribute('data-mounted', 'kept');
  expect(await unreadBadge.evaluate(element => [element.classList.contains('idsBadge-anchor'), element.classList.contains('idsBadge-root'), element.children.length])).toEqual([true, false, 1]);
  await page.keyboard.press('Enter');
  await expect(dot).toHaveCount(1);
  await expect(target('알림, 읽지 않은 알림 있음')).toBeFocused();
  await expect(target('알림, 읽지 않은 알림 있음')).toHaveAttribute('data-mounted', 'kept');
});
