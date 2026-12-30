const { test, expect } = require('@playwright/test');
const { React, C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #44: an app restyles the package with public CSS variables loaded after styles.css.
// Only the public stylesheet and the app CSS below are loaded. The app CSS uses no
// internal class selectors and no !important. Each theme is checked inside the test.
const options = [{value:'design', label:'디자인'}, {value:'dev', label:'개발'}];
const appCSS = `
  :root { --ids-control-radius: 4px; --ids-focus: #6d28d9; }
  :root[data-theme="dark"] { --ids-focus: #c4b5fd; }
  .compactFilter { --ids-control-base-height: 32px; --ids-control-radius: 9px; --ids-focus: #0f766e; --ids-field-bg: #fff7d6; }
  .brandButton { --ids-button-bg: #6d28d9; --ids-button-bg-hover: #5b21b6; --ids-button-bg-pressed: #4c1d95; --ids-button-text: #ffffff; }
  .brightButton { --ids-button-bg: #ffeb3b; --ids-button-bg-hover: #e6d335; --ids-button-bg-pressed: #ccbb2f; --ids-button-text: #1c1c1c; --ids-button-text-pressed: #3b0764; }
  .brandOutline { --ids-button-border: #6d28d9; --ids-button-text: #6d28d9; --ids-button-text-pressed: #3b0764; --ids-button-tint-hover: #ede9fe; --ids-button-tint-pressed: #ddd6fe; }
  .customField { --ids-field-bg: #f5f3ff; --ids-field-border: #8b5cf6; --ids-field-border-hover: #6d28d9; --ids-field-text: #3b0764; }
  .customTrigger { --ids-control-radius: 13px; --ids-focus: #db2777; --ids-field-bg: #fdf2f8; --ids-field-border: #db2777; --ids-field-fill-bg: #fce7f3; }
`;
const rgb = {
  violet:'rgb(109, 40, 217)', lavender:'rgb(196, 181, 253)', teal:'rgb(15, 118, 110)', cream:'rgb(255, 247, 214)',
  brandHover:'rgb(91, 33, 182)', brandPressed:'rgb(76, 29, 149)', white:'rgb(255, 255, 255)',
  tintHover:'rgb(237, 233, 254)', tintPressed:'rgb(221, 214, 254)', plum:'rgb(59, 7, 100)',
  ink:'rgb(28, 28, 28)', bright:'rgb(255, 235, 59)',
  fieldBg:'rgb(245, 243, 255)', fieldBorder:'rgb(139, 92, 246)',
  pink:'rgb(219, 39, 119)', pinkBg:'rgb(253, 242, 248)', pinkFill:'rgb(252, 231, 243)', transparent:'rgba(0, 0, 0, 0)',
};

const markup = renderToStaticMarkup(h(React.Fragment, null,
  h('a', {href:'#global', id:'start'}, '시작'),
  h('section', {id:'global'},
    h(C.Button, null, '저장'),
    h(C.TextField, {label:'이름'}),
    h(C.Select, {label:'팀', options}),
    h(C.Button, {color:'secondary'}, '보조'),
    h(C.Button, {color:'secondary', disabled:true}, '보조 비활성'),
    h(C.SearchSelect, {label:'팀 검색', options}),
    h(C.MultiSelect, {label:'태그', options, presentation:'inline', defaultValue:['design']}),
  ),
  h('section', {id:'area', className:'compactFilter'},
    h(C.Button, null, '필터 적용'),
    h(C.TextField, {label:'검색어'}),
    h(C.Select, {label:'상태', options}),
  ),
  h('section', {id:'individual'},
    h(C.Button, {className:'brandButton'}, '브랜드'),
    h(C.Button, {className:'brandButton', disabled:true}, '브랜드 비활성'),
    h(C.Button, {className:'brandOutline', variant:'outline'}, '브랜드 외곽'),
    h(C.Button, {className:'brightButton', id:'bright'}, '처리 중',
      h(C.Spinner, {color:'inverse', size:'sm', label:'링 표시'}),
      h(C.Spinner, {variant:'bars', color:'inverse', size:'sm', label:'막대 표시'}),
      h(C.Badge, {color:'danger', variant:'fill'}, '3')),
    h(C.Badge, {color:'danger', variant:'fill', id:'outsideBadge'}, '오류'),
    h(C.TextField, {label:'메모', className:'customField'}),
    h(C.TextField, {label:'주소', prefix:'https://', className:'customField'}),
    h(C.TextField, {label:'오류 메모', error:'확인이 필요합니다.', className:'customField'}),
    h(C.TextField, {label:'비활성 메모', disabled:true, className:'customField'}),
    h(C.Select, {label:'담당', options, classNames:{trigger:'customTrigger'}}),
    h(C.Select, {label:'담당 오류', options, error:'선택이 필요합니다.', classNames:{trigger:'customTrigger'}}),
    h(C.Select, {label:'담당 비활성', options, disabled:true, classNames:{trigger:'customTrigger'}}),
    h(C.Select, {label:'담당 채움', options, variant:'fill', classNames:{trigger:'customTrigger'}}),
    h(C.SearchSelect, {label:'담당 검색', options, classNames:{trigger:'customTrigger'}}),
  ),
));

async function mount(page) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><style>
    body { margin:0; padding:16px; background:var(--ids-canvas); }
    section { display:grid; justify-items:start; gap:12px; width:320px; margin-bottom:16px; }
    section > * { width:100%; }
  </style></head><body>${markup}</body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.addStyleTag({content:'*, *::before, *::after { transition: none !important; }'});
}
const addAppCSS = page => page.addStyleTag({content:appCSS});
async function setTheme(page, theme) {
  await page.mouse.move(0, 0);
  await page.locator('html').evaluate((root, value) => { root.dataset.theme = value; }, theme);
}

function paint(locator) {
  return locator.evaluate(node => {
    const style = getComputedStyle(node), after = getComputedStyle(node, '::after');
    return {
      radius:style.borderTopLeftRadius, background:style.backgroundColor, border:style.borderTopColor,
      color:style.color, shadow:style.boxShadow, afterShadow:after.content === 'none' ? 'none' : after.boxShadow,
      height:node.getBoundingClientRect().height,
    };
  });
}
// The first inset band is the ring; Button adds a canvas line inside it.
const ringColor = shadow => /^(rgba?\([^)]*\)) 0px 0px 0px 2px inset/.exec(shadow)?.[1] ?? shadow;
// Resolves package tokens where the element sits, so area values are included.
function resolve(locator, names) {
  return locator.evaluate((node, names) => {
    const probe = document.createElement('span');
    node.parentElement.append(probe);
    const result = Object.fromEntries(names.map(name => { probe.style.color = `var(--${name.startsWith('_') ? '_ids-' + name.slice(1) : 'ids-' + name})`; return [name, getComputedStyle(probe).color]; }));
    probe.remove();
    return result;
  }, names);
}
async function keyboardFocus(page, locator) {
  await page.mouse.move(0, 0);
  await locator.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(locator).toBeFocused();
}
async function center(page, locator) {
  const box = await locator.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
}
async function pressed(page, locator) {
  await center(page, locator);
  await page.mouse.down();
  const state = await paint(locator);
  await page.mouse.up();
  await page.mouse.move(0, 0);
  return state;
}

const scope = (page, id) => page.locator(`#${id}`);
const button = (page, id, name) => scope(page, id).getByRole('button', {name, exact:true});
const input = (page, id, name) => scope(page, id).getByRole('textbox', {name, exact:true});
const trigger = (page, id, name) => scope(page, id).getByRole('combobox', {name:new RegExp(`^${name}:`)});
const searchGroup = (page, name) => scope(page, 'individual').getByRole('combobox', {name, exact:true}).locator('xpath=..');

// Button, TextField and Select read the same radius and focus variables.
async function sharedControls(page, id, names) {
  const [buttonName, fieldName, selectName] = names;
  const result = {};
  for (const [key, locator] of [['button', button(page, id, buttonName)], ['field', input(page, id, fieldName)], ['select', trigger(page, id, selectName)]]) {
    const rest = await paint(locator);
    await keyboardFocus(page, locator);
    const focused = await paint(locator);
    result[key] = {radius:rest.radius, height:rest.height, background:rest.background, ring:ringColor(focused.shadow)};
  }
  return result;
}

test('one set of public variables restyles Button, TextField and Select in light and dark', async ({page}) => {
  await mount(page);
  const defaults = {};
  for (const theme of ['light', 'dark']) {
    await setTheme(page, theme);
    const {focus} = await resolve(scope(page, 'global'), ['focus']);
    expect(focus, `${theme} package focus`).toBe(theme === 'dark' ? 'rgb(118, 175, 255)' : 'rgb(16, 98, 211)');
    defaults[theme] = await sharedControls(page, 'global', ['저장', '이름', '팀']);
    for (const [name, state] of Object.entries(defaults[theme])) {
      expect([state.radius, state.ring, state.height], `${theme} ${name} package default`).toEqual(['0px', focus, 36]);
    }
  }

  await addAppCSS(page);
  for (const theme of ['light', 'dark']) {
    await setTheme(page, theme);
    const focus = theme === 'dark' ? rgb.lavender : rgb.violet;
    const global = await sharedControls(page, 'global', ['저장', '이름', '팀']);
    for (const [name, state] of Object.entries(global)) {
      expect([state.radius, state.ring, state.height], `${theme} ${name} global override`).toEqual(['4px', focus, 36]);
      expect(state.background, `${theme} ${name} keeps its background`).toBe(defaults[theme][name].background);
    }
    // The area wins inside its subtree and leaves the controls above unchanged.
    const area = await sharedControls(page, 'area', ['필터 적용', '검색어', '상태']);
    for (const [name, state] of Object.entries(area)) {
      expect([state.radius, state.ring, state.height], `${theme} ${name} area override`).toEqual(['9px', rgb.teal, 32]);
    }
    expect([area.field.background, area.select.background], `${theme} area field background`).toEqual([rgb.cream, rgb.cream]);
    expect(area.button.background, 'field tokens do not reach Button').toBe(defaults[theme].button.background);
  }
});

test('Button tokens set the default, hover, pressed and outline colors without reaching disabled states', async ({page}) => {
  await mount(page);
  await addAppCSS(page);
  for (const theme of ['light', 'dark']) {
    await setTheme(page, theme);
    const brand = button(page, 'individual', '브랜드');
    expect(await paint(brand), `${theme} brand rest`).toMatchObject({background:rgb.violet, color:rgb.white});
    await center(page, brand);
    expect(await paint(brand), `${theme} brand hover`).toMatchObject({background:rgb.brandHover, color:rgb.white});
    expect(await pressed(page, brand), `${theme} brand pressed`).toMatchObject({background:rgb.brandPressed, color:rgb.white});
    await keyboardFocus(page, brand);
    expect(ringColor((await paint(brand)).shadow), `${theme} brand keeps the global focus`).toBe(theme === 'dark' ? rgb.lavender : rgb.violet);

    const outline = button(page, 'individual', '브랜드 외곽');
    const outlineRest = await paint(outline);
    expect([outlineRest.background, outlineRest.color, outlineRest.shadow], `${theme} outline rest`).toEqual([rgb.transparent, rgb.violet, `${rgb.violet} 0px 0px 0px 1px inset`]);
    await center(page, outline);
    expect((await paint(outline)).background, `${theme} outline hover`).toBe(rgb.tintHover);
    expect(await pressed(page, outline), `${theme} outline pressed`).toMatchObject({background:rgb.tintPressed, color:rgb.plum});

    // Inverse spinners on a filled Button follow its label, so they stay visible on a bright fill.
    // Other content, such as a Badge, keeps the inherited --ids-text-on-color.
    const bright = scope(page, 'individual').locator('#bright');
    const onFill = () => bright.evaluate(node => {
      const style = element => getComputedStyle(element);
      return {
        background:style(node).backgroundColor, label:style(node).color,
        ring:style(node.querySelector('.idsSpinner-ring .idsSpinner-arc')).stroke,
        bars:style(node.querySelector('.idsSpinner-bars > .idsSpinner-mark')).backgroundColor,
        badge:style(node.querySelector('.idsBadge-root')).color,
      };
    });
    const {['text-on-color']: onColor} = await resolve(scope(page, 'individual'), ['text-on-color']);
    expect(onColor, `${theme} package on-color`).toBe(theme === 'dark' ? 'rgb(29, 29, 29)' : rgb.white);
    expect(await onFill(), `${theme} inverse spinners on a custom fill`).toEqual({background:rgb.bright, label:rgb.ink, ring:rgb.ink, bars:rgb.ink, badge:onColor});
    await center(page, bright);
    await page.mouse.down();
    expect(await onFill(), `${theme} pressed spinners follow --ids-button-text-pressed`).toEqual({background:'rgb(204, 187, 47)', label:rgb.plum, ring:rgb.plum, bars:rgb.plum, badge:onColor});
    await page.mouse.up();
    await page.mouse.move(0, 0);
    expect((await paint(scope(page, 'individual').locator('#outsideBadge'))).color, `${theme} Badge outside Buttons`).toBe(onColor);

    // Disabled keeps the shared disabled colors even when the tokens are set.
    const tokens = await resolve(scope(page, 'individual'), ['surface-disabled', 'text-disabled', 'primary', 'secondary', 'text']);
    expect(await paint(button(page, 'individual', '브랜드 비활성')), `${theme} brand disabled`).toMatchObject({background:tokens['surface-disabled'], color:tokens['text-disabled']});
    // The filled secondary label now follows the disabled color like every other disabled Button.
    expect(await paint(button(page, 'global', '보조 비활성')), `${theme} secondary disabled`).toMatchObject({background:tokens['surface-disabled'], color:tokens['text-disabled']});
    expect(await paint(button(page, 'global', '보조')), `${theme} secondary enabled`).toMatchObject({background:tokens.secondary, color:tokens.text});
    // Buttons without the class keep the package fill.
    expect((await paint(button(page, 'global', '저장'))).background, `${theme} other Buttons`).toBe(theme === 'dark' ? 'rgb(31, 111, 235)' : tokens.primary);
  }
});

test('field tokens on className style TextField while focus, error and disabled keep their colors', async ({page}) => {
  await mount(page);
  await addAppCSS(page);
  for (const theme of ['light', 'dark']) {
    await setTheme(page, theme);
    const tokens = await resolve(scope(page, 'individual'), ['border-danger', 'surface-disabled', 'border-disabled', 'text-disabled', '_field-border', 'surface-raised']);
    const memo = input(page, 'individual', '메모');
    expect(await paint(memo), `${theme} field rest`).toMatchObject({background:rgb.fieldBg, border:rgb.fieldBorder, color:rgb.plum, radius:'4px'});
    await center(page, memo);
    expect((await paint(memo)).border, `${theme} field hover`).toBe(rgb.violet);
    await keyboardFocus(page, memo);
    const focused = await paint(memo);
    expect([focused.background, focused.border, ringColor(focused.shadow)], `${theme} field focus`).toEqual([rgb.fieldBg, rgb.transparent, theme === 'dark' ? rgb.lavender : rgb.violet]);

    // A grouped input draws the surface on its group.
    const group = input(page, 'individual', '주소').locator('xpath=..');
    expect(await paint(group), `${theme} grouped field`).toMatchObject({background:rgb.fieldBg, border:rgb.fieldBorder, radius:'4px'});
    await keyboardFocus(page, input(page, 'individual', '주소'));
    expect(ringColor((await paint(group)).afterShadow), `${theme} grouped focus`).toBe(theme === 'dark' ? rgb.lavender : rgb.violet);

    const error = input(page, 'individual', '오류 메모');
    expect((await paint(error)).border, `${theme} error border wins over --ids-field-border`).toBe(tokens['border-danger']);
    await center(page, error);
    expect((await paint(error)).border, `${theme} error hover`).toBe(tokens['border-danger']);
    await keyboardFocus(page, error);
    expect(ringColor((await paint(error)).shadow), `${theme} error ring`).toBe(tokens['border-danger']);

    expect(await paint(input(page, 'individual', '비활성 메모')), `${theme} disabled field`).toMatchObject({background:tokens['surface-disabled'], border:tokens['border-disabled'], color:tokens['text-disabled']});
    // Fields outside the class keep the package surface.
    expect(await paint(input(page, 'global', '이름')), `${theme} other fields`).toMatchObject({background:tokens['surface-raised'], border:tokens['_field-border']});
  }
});

test('classNames.trigger limits Select tokens to that box and keeps error, disabled and fill priority', async ({page}) => {
  await mount(page);
  await addAppCSS(page);
  for (const theme of ['light', 'dark']) {
    await setTheme(page, theme);
    const tokens = await resolve(scope(page, 'individual'), ['border-danger', 'surface-disabled', 'border-disabled', '_field-border-hover', 'surface-raised']);
    const select = trigger(page, 'individual', '담당');
    expect(await paint(select), `${theme} trigger rest`).toMatchObject({radius:'13px', background:rgb.pinkBg, border:rgb.pink});
    await keyboardFocus(page, select);
    expect(ringColor((await paint(select)).shadow), `${theme} trigger focus`).toBe(rgb.pink);
    // Select without size keeps the md padding on the trigger, search input and, below, options.
    const padding = locator => locator.evaluate(node => getComputedStyle(node).padding);
    expect(await padding(select), `${theme} trigger padding`).toBe('0px 12px');
    // The popup and label sit outside the trigger and keep the global values.
    const field = select.locator('xpath=ancestor::div[contains(@class,"idsSelect-field")]');
    expect(await paint(field.locator('.idsSelect-popup')), `${theme} popup`).toMatchObject({radius:'4px', background:tokens['surface-raised']});
    expect((await paint(trigger(page, 'global', '팀'))).radius, `${theme} other Select`).toBe('4px');

    const error = trigger(page, 'individual', '담당 오류');
    expect((await paint(error)).border, `${theme} error border`).toBe(tokens['border-danger']);
    await keyboardFocus(page, error);
    expect(ringColor((await paint(error)).shadow), `${theme} error ring wins over the trigger focus`).toBe(tokens['border-danger']);

    expect(await paint(trigger(page, 'individual', '담당 비활성')), `${theme} disabled trigger`).toMatchObject({radius:'13px', background:tokens['surface-disabled'], border:tokens['border-disabled']});

    const fill = trigger(page, 'individual', '담당 채움');
    expect(await paint(fill), `${theme} fill rest`).toMatchObject({background:rgb.pinkFill, border:rgb.transparent});
    await center(page, fill);
    expect((await paint(fill)).border, `${theme} fill hover`).toBe(tokens['_field-border-hover']);
    await keyboardFocus(page, fill);
    const fillFocused = await paint(fill);
    expect([fillFocused.background, ringColor(fillFocused.shadow)], `${theme} fill focus`).toEqual([rgb.pinkBg, rgb.pink]);

    // SearchSelect puts the trigger class on its search group.
    const search = searchGroup(page, '담당 검색');
    expect(await search.evaluate(node => getComputedStyle(node.querySelector('input')).paddingInlineStart), `${theme} search padding`).toBe('12px');
    expect(await paint(search), `${theme} search group`).toMatchObject({radius:'13px', background:rgb.pinkBg, border:rgb.pink});
    await keyboardFocus(page, scope(page, 'individual').getByRole('combobox', {name:'담당 검색', exact:true}));
    expect(ringColor((await paint(search)).afterShadow), `${theme} search focus`).toBe(rgb.pink);
    await page.keyboard.press('Escape');
  }

  // Options exist only while the list is open, which needs a running component.
  await mountPackage(page, `export default () =>
    <ui.Select label="담당" options={[{value:'design', label:'디자인'}]} classNames={{trigger:'customTrigger'}} />`);
  await addAppCSS(page);
  await page.getByRole('combobox').click();
  for (const theme of ['light', 'dark']) {
    await setTheme(page, theme);
    await expect(page.locator('.idsSelect-option'), `${theme} option padding`).toHaveCSS('padding', '8px 12px');
  }
});

test('forced colors replace every control focus ring with the system Highlight outline', async ({page}) => {
  await mount(page);
  await addAppCSS(page);
  await page.emulateMedia({forcedColors:'active'});
  for (const theme of ['light', 'dark']) {
    await setTheme(page, theme);
    const highlight = await page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.forcedColorAdjust = 'none';
      probe.style.color = 'Highlight';
      document.body.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    });
    const global = scope(page, 'global');
    // Search and tag inputs draw their ring on the box around the focused control.
    const cases = [
      ['Button', button(page, 'global', '저장'), false],
      ['TextField', input(page, 'global', '이름'), false],
      ['Select', trigger(page, 'global', '팀'), false],
      ['SearchSelect', global.getByRole('combobox', {name:'팀 검색', exact:true}), true],
      ['inline MultiSelect', trigger(page, 'global', '태그'), true],
      ['Select with classNames.trigger', trigger(page, 'individual', '담당'), false],
    ];
    for (const [name, control, onParent] of cases) {
      await keyboardFocus(page, control);
      const outline = await control.evaluate((node, onParent) => {
        const style = getComputedStyle(onParent ? node.parentElement : node);
        return [style.outlineStyle, style.outlineWidth, style.outlineColor];
      }, onParent);
      expect(outline, `${theme} ${name} forced-colors focus`).toEqual(['solid', '2px', highlight]);
      if (name !== 'SearchSelect') await page.keyboard.press('Escape');
    }
  }
});
