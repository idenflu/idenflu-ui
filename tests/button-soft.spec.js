const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #202: soft keeps a pale background at rest for Button, ButtonLink and IconButton. Only the public
// package and styles.css are loaded, and each test compares both themes itself.
const themes = ['light', 'dark'];
const colors = ['primary', 'secondary', 'danger'];
const still = '* { transition: none !important; }';
const source = `
  import { PlusIcon } from './dist/icons/index.js';
  const colors = ${JSON.stringify(colors)};
  const Row = ({ label, ...props }) => <div role="group" aria-label={label} style={{ display: 'flex', gap: 8, padding: 8, ...props.style }}>
    {colors.map(color => <React.Fragment key={color}>
      <ui.Button variant="soft" color={color}>{color}</ui.Button>
      <ui.IconButton variant="soft" color={color} label={color + ' icon'}><PlusIcon /></ui.IconButton>
    </React.Fragment>)}
  </div>;
  export default function () {
    return <>
      <Row label="화면" />
      <Row label="카드" style={{ background: 'var(--ids-surface-raised)' }} />
      <Row label="선택 행" style={{ background: 'var(--ids-surface-selected)' }} />
      <div className="app"><Row label="앱 색상" /></div>
      <div className="brand"><Row label="브랜드 색상" /></div>
      <ui.Button variant="soft" className="custom">재정의</ui.Button>
      <ui.Button variant="soft" disabled onClick={() => { window.ran = true; }}>비활성</ui.Button>
      <ui.Button variant="soft" loading onClick={() => { window.ran = true; }}>처리 중</ui.Button>
      <ui.IconButton variant="soft" color="primary" label="비활성 아이콘" disabled onClick={() => { window.ran = true; }}><PlusIcon /></ui.IconButton>
      <ui.Button>기본</ui.Button>
    </>;
  }
`;

const paint = locator => locator.evaluate(element => {
  const { backgroundColor, color, boxShadow, borderRadius } = getComputedStyle(element);
  return { background: backgroundColor, color, shadow: boxShadow, radius: borderRadius };
});
// Computed colors are rgb() or, for color-mix() values, color(srgb ...). Ratios are not rounded.
const channels = value => {
  const srgb = value.match(/^color\(srgb ([\d.e+-]+) ([\d.e+-]+) ([\d.e+-]+)\)$/);
  if (srgb) return srgb.slice(1, 4).map(Number);
  const rgb = value.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
  if (!rgb) throw new Error(`Expected an opaque color: ${value}`);
  return rgb.slice(1, 4).map(channel => Number(channel) / 255);
};
const luminance = value => channels(value).map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
  .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};
const setTheme = async (page, theme) => {
  await page.mouse.move(0, 0);
  await page.evaluate(value => { document.activeElement?.blur(); document.documentElement.dataset.theme = value; }, theme);
};
const button = (scope, name) => scope.getByRole('button', { name, exact: true });

test('soft rests on a tint, deepens on hover and press, and keeps labels at 4.5:1', async ({ page }) => {
  // The app area changes only the base roles, as a brand change on a scope does.
  expect(await mountPackage(page, source, { css: `${still}
    .app { --ids-primary: #6d28d9; --ids-danger: #b45309; }
    .brand { --ids-primary: #d97706; }
    [data-theme="dark"] .brand { --ids-primary: #1062d3; }
    [data-theme="dark"] .app { --ids-primary: #c4b5fd; --ids-danger: #fbbf24; }` })).toEqual([]);
  for (const theme of themes) {
    await setTheme(page, theme);
    const rests = {};
    for (const area of ['화면', '카드', '선택 행', '앱 색상', '브랜드 색상']) for (const color of colors) {
      const group = page.getByRole('group', { name: area, exact: true });
      const states = [];
      for (const name of [color, `${color} icon`]) {
        const target = button(group, name);
        const looks = [await paint(target)];
        await target.hover();
        looks.push(await paint(target));
        await page.mouse.down();
        looks.push(await paint(target));
        await page.mouse.move(0, 0);
        await page.mouse.up();
        states.push(looks);
      }
      const label = `${theme} ${area} ${color}`;
      expect(states[1], `${label} IconButton`).toEqual(states[0]);
      const [rest, hover, pressed] = states[0];
      expect(new Set([rest, hover, pressed].map(look => look.background)).size, label).toBe(3);
      for (const [state, look] of Object.entries({ rest, hover, pressed })) {
        const ratio = contrast(look.color, look.background);
        expect(ratio, `${label} ${state}: ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast(rest.background, pressed.background), label).toBeGreaterThan(contrast(rest.background, hover.background));
      expect(rest.shadow, label).toBe('none');
      rests[`${area} ${color}`] = rest.background;
    }
    // The tint is opaque, so the area below it does not change it.
    for (const color of colors) for (const area of ['카드', '선택 행']) expect(rests[`${area} ${color}`]).toBe(rests[`화면 ${color}`]);
    // Both the tint and its label follow --ids-primary and --ids-danger alone.
    for (const color of ['primary', 'danger']) expect(rests[`앱 색상 ${color}`], `${theme} ${color}`).not.toBe(rests[`화면 ${color}`]);
    expect(rests['앱 색상 secondary']).toBe(rests['화면 secondary']);
  }
});

test('secondary soft matches the secondary fill in every state and still follows the button variables', async ({ page }) => {
  const elements = {
    Button: (props, name) => `<ui.Button ${props}>${name}</ui.Button>`,
    ButtonLink: (props, name) => `<ui.ButtonLink href="#target" ${props}>${name}</ui.ButtonLink>`,
    IconButton: (props, name) => `<ui.IconButton label="${name}" ${props}><PlusIcon /></ui.IconButton>`,
  };
  const markup = Object.entries(elements).flatMap(([type, render]) => [
    render('color="secondary" variant="default"', `${type} 기본형`),
    render('color="secondary" variant="soft"', `${type} soft`),
    render('color="secondary" variant="soft" className="custom"', `${type} 재정의`),
  ]).join('');
  expect(await mountPackage(page, `import { PlusIcon } from './dist/icons/index.js'; export default function () { return <>${markup}</>; }`, { css: `${still}
    .custom { --ids-button-text: #3b0764; --ids-button-text-pressed: #111827; --ids-button-tint-hover: #ede9fe; --ids-button-tint-pressed: #ddd6fe; }` })).toEqual([]);
  const states = async target => {
    await page.mouse.move(0, 0);
    const looks = [await paint(target)];
    await target.hover();
    looks.push(await paint(target));
    await page.mouse.down();
    looks.push(await paint(target));
    await page.mouse.move(0, 0);
    await page.mouse.up();
    return looks;
  };
  for (const theme of themes) {
    await setTheme(page, theme);
    for (const type of Object.keys(elements)) {
      const target = name => page.getByRole(type === 'ButtonLink' ? 'link' : 'button', { name: `${type} ${name}`, exact: true });
      expect(await states(target('soft')), `${theme} ${type}`).toEqual(await states(target('기본형')));
      const [rest, hover, pressed] = await states(target('재정의'));
      expect([rest.color, hover.color, pressed.color], `${theme} ${type} labels`).toEqual(['rgb(59, 7, 100)', 'rgb(59, 7, 100)', 'rgb(17, 24, 39)']);
      expect([hover.background, pressed.background], `${theme} ${type} tints`).toEqual(['rgb(237, 233, 254)', 'rgb(221, 214, 254)']);
      // An app tint also reaches the rest color, mixed toward the raised surface.
      const [red, green, blue] = channels(rest.background);
      expect(blue, `${theme} ${type} rest`).toBeGreaterThan(red);
      expect(red).toBeGreaterThan(green);
    }
  }
});

test('soft shares the corners, public variables, focus ring and disabled behavior of other buttons', async ({ page }) => {
  await mountPackage(page, source, { css: `${still}
    .custom { --ids-button-text: #3b0764; --ids-button-tint-hover: #ede9fe; --ids-button-tint-pressed: #ddd6fe; }` });
  const group = page.getByRole('group', { name: '화면', exact: true });
  for (const theme of themes) {
    await setTheme(page, theme);
    for (const radius of ['0px', '10px']) {
      await page.evaluate(value => document.documentElement.style.setProperty('--ids-control-radius', value), radius);
      for (const target of [button(group, 'primary'), button(group, 'primary icon'), button(page, '기본')]) expect((await paint(target)).radius).toBe(radius);
    }

    const custom = button(page, '재정의');
    expect((await paint(custom)).color).toBe('rgb(59, 7, 100)');
    await custom.hover();
    expect(await paint(custom), `${theme} hover variable`).toMatchObject({ background: 'rgb(237, 233, 254)', color: 'rgb(59, 7, 100)' });
    await page.mouse.down();
    expect((await paint(custom)).background, `${theme} pressed variable`).toBe('rgb(221, 214, 254)');
    await page.mouse.move(0, 0);
    await page.mouse.up();

    const token = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('i'));
      const read = name => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color; };
      const result = { focus: read('--ids-focus'), canvas: read('--ids-canvas'), disabled: read('--ids-text-disabled') };
      probe.remove();
      return result;
    });
    await button(group, 'primary').focus();
    await page.keyboard.press('Tab');
    await expect(button(group, 'primary icon')).toBeFocused();
    expect((await paint(button(group, 'primary icon'))).shadow, `${theme} focus`).toBe(`${token.focus} 0px 0px 0px 2px inset, ${token.canvas} 0px 0px 0px 3px inset`);

    const disabled = [];
    for (const name of ['비활성', '처리 중', '비활성 아이콘']) {
      const target = button(page, name);
      await expect(target).toBeDisabled();
      const rest = await paint(target);
      expect(rest.color).toBe(token.disabled);
      await target.hover({ force: true });
      await page.mouse.down();
      expect(await paint(target), `${theme} ${name}`).toEqual(rest);
      await page.mouse.up();
      disabled.push(rest);
    }
    expect(new Set(disabled.map(look => look.background)).size).toBe(1);
  }
  expect(await page.evaluate(() => window.ran)).toBeUndefined();

  // Forced colors drop the tint, so the edge has to remain.
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(button(group, 'danger')).toHaveCSS('outline-style', 'solid');
});
