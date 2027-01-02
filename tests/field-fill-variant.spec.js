const { test, expect } = require('@playwright/test');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { React, C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');
const { ListIcon, SearchIcon } = require('../packages/react/dist/icons/index.cjs');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// Issue #22: variant="fill" for TextField, TextArea, NumberField and Select.
// Issue #28: the same contract for SearchSelect and MultiSelect, including inline tags.
// Only the public styles.css is loaded so the contract does not depend on docs site CSS.
const options = [{value:'one',label:'디자인'}, {value:'two',label:'개발'}];
const variants = [['default', '기본'], ['fill', '채움']];
const kinds = [
  {name:'단독 텍스트', role:'textbox', surface:'self', placeholder:true, render:props => h(C.TextField, props)},
  {name:'그룹 텍스트', role:'textbox', surface:'group', placeholder:true, render:props => h(C.TextField, {...props, prefix:h(SearchIcon), prefixDecorative:true, suffix:'.app'})},
  {name:'여러 줄', role:'textbox', surface:'self', placeholder:true, render:props => h(C.TextArea, {...props, rows:3})},
  {name:'숫자', role:'spinbutton', surface:'group', render:({placeholder, defaultValue, ...props}) => h(C.NumberField, {...props, defaultValue:defaultValue && '12', unit:'개'})},
  {name:'선택', role:'combobox', surface:'self', render:({placeholder, defaultValue, ...props}) => h(C.Select, {...props, options, placeholder, defaultValue:defaultValue && 'one', prefixIcon:h(ListIcon)})},
  // SearchSelect fills the group around its icon and input; the input itself is named by the label.
  {name:'검색 선택', role:'combobox', exact:true, surface:'group', placeholder:true, render:({defaultValue, ...props}) => h(C.SearchSelect, {...props, options, defaultValue:defaultValue && 'one', prefixIcon:h(SearchIcon)})},
  {name:'복수 선택', role:'combobox', surface:'self', popupSearch:true, render:({defaultValue, ...props}) => h(C.MultiSelect, {...props, options, searchable:true, defaultValue:defaultValue && ['one'], prefixIcon:h(ListIcon)})},
  // Inline tags, buttons and the trigger share one filled area that draws the focus ring.
  {name:'태그 선택', role:'combobox', surface:'group', popupSearch:true, render:({defaultValue, ...props}) => h(C.MultiSelect, {...props, options, presentation:'inline', searchable:true, defaultValue:defaultValue && ['one'], prefixIcon:h(ListIcon)})},
];
const selects = kinds.filter(kind => kind.role === 'combobox');
const states = {
  '기본': {placeholder:'입력 전'},
  '값': {defaultValue:'입력값'},
  '오류': {defaultValue:'잘못된 값', error:'입력값을 확인해주세요.'},
  '비활성': {disabled:true, placeholder:'입력 불가'},
  '읽기 전용': {readOnly:true, defaultValue:'IDN-1024'},
};
const label = (kind, state, variant) => `${kind.name} ${state} ${variants.find(([value]) => value === variant)[1]}`;

async function mount(page, testInfo) {
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    ...kinds.flatMap(kind => Object.entries(states).flatMap(([state, props]) => variants.map(([variant]) =>
      h('div', {key:label(kind, state, variant), 'data-case':''}, kind.render({...props, label:label(kind, state, variant), variant})))),
    ),
    h('div', {'data-case':''}, h(C.NumberField, {label:'최댓값 채움', variant:'fill', defaultValue:'5', min:'0', max:'5'})),
  ));
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><style>
    body { margin:0; padding:16px; font:18px/1.6 Georgia,serif; background:var(--ids-canvas); }
    #cases { display:grid; grid-template-columns:repeat(2, 320px); gap:16px; }
  </style></head><body><main id="cases">${markup}</main></body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  // Assert the settled state of each interaction rather than a 120ms border transition.
  await page.addStyleTag({content:'*, *::before, *::after { transition: none !important; }'});
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.evaluate(() => document.fonts.ready);
}

function control(page, kind, state, variant) {
  const name = label(kind, state, variant);
  // Trigger buttons append the selected value to the label.
  return kind.role === 'combobox' && !kind.exact
    ? page.getByRole('combobox', {name:new RegExp(`^${name}:`)})
    : page.getByRole(kind.role, {name, exact:true});
}
const surface = (field, kind) => kind.surface === 'group' ? field.locator('xpath=..') : field;

// Resolves package tokens to computed colors in the current theme.
function tokens(page) {
  return page.evaluate(() => {
    const probe = document.createElement('span');
    document.body.append(probe);
    const color = value => { probe.style.color = value; return getComputedStyle(probe).color; };
    const result = Object.fromEntries(['canvas', 'surface', 'surface-raised', 'surface-disabled', '_field-border', '_field-border-on-surface', '_field-border-hover', 'focus', 'border-danger', 'border', 'surface-readonly', 'text', 'text-secondary', 'text-muted', 'text-disabled', 'text-readonly']
      .map(name => [name, color(`var(--${name.startsWith('_') ? '_ids-' + name.slice(1) : 'ids-' + name})`)]));
    result.fill = document.documentElement.dataset.theme === 'dark' ? result['surface-raised'] : result.surface;
    probe.remove();
    return result;
  });
}

function paint(element) {
  return element.evaluate(node => {
    const style = getComputedStyle(node), after = getComputedStyle(node, '::after');
    const box = node.getBoundingClientRect();
    return {
      background:style.backgroundColor, border:style.borderTopColor, borderWidth:style.borderTopWidth,
      sides:style.borderRightColor === style.borderTopColor && style.borderLeftColor === style.borderTopColor, line:style.borderBottomColor,
      shadow:style.boxShadow, afterShadow:after.content === 'none' ? 'none' : after.boxShadow,
      width:box.width, height:box.height,
    };
  });
}

async function hover(page, element) {
  await element.scrollIntoViewIfNeeded();
  const box = await element.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
}
const transparent = 'rgba(0, 0, 0, 0)';
const ring = (state, kind) => kind.surface === 'group' ? state.afterShadow : state.shadow;
const luminance = rgb => {
  const [r, g, b] = rgb.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => {
    const channel = rgb.startsWith('color(srgb ') ? value : value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const ratio = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

test('fill keeps the default geometry and leaves the default variant on its bordered surface', {tag:['@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const color = await tokens(page);
  for (const kind of kinds) {
    for (const state of Object.keys(states)) {
      const defaultField = control(page, kind, state, 'default'), fillField = control(page, kind, state, 'fill');
      const before = await paint(surface(defaultField, kind)), after = await paint(surface(fillField, kind));
      expect([after.width, after.height, after.borderWidth], `${kind.name} ${state}`).toEqual([before.width, before.height, before.borderWidth]);
      // The text starts at the same offset inside the field.
      const offset = field => field.evaluate(node => {
        const own = node.getBoundingClientRect(), root = node.closest('[data-case]').getBoundingClientRect();
        const style = getComputedStyle(node);
        return [own.left - root.left, own.top - root.top, style.paddingLeft, style.paddingTop];
      });
      expect(await offset(fillField), `${kind.name} ${state} text position`).toEqual(await offset(defaultField));
    }
    const base = await paint(surface(control(page, kind, '기본', 'default'), kind));
    expect(base.border, `${kind.name} default border`).toBe(color['_field-border']);
    expect(base.background, `${kind.name} default background`).toBe(color['surface-raised']);
  }
});

test('fill surfaces follow the hover, focus and error contract without overlapping rings', {tag:['@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const color = await tokens(page);
  for (const kind of kinds) {
    for (const state of ['기본', '값']) {
      const field = control(page, kind, state, 'fill'), box = surface(field, kind);
      const resting = await paint(box);
      expect([resting.background, resting.border, resting.borderWidth], `${kind.name} ${state} resting`).toEqual([color.fill, transparent, '1px']);
      // Only the bottom edge is drawn, and it keeps 3:1 against the fill and the page.
      expect([resting.sides, resting.line], `${kind.name} ${state} bottom line`).toEqual([true, color['_field-border-on-surface']]);
      for (const behind of [color.fill, color.canvas]) expect(ratio(resting.line, behind), `${kind.name} ${state} bottom line contrast`).toBeGreaterThanOrEqual(3);
      await hover(page, box);
      const hovered = await paint(box);
      expect([hovered.background, hovered.border], `${kind.name} ${state} hover keeps the background`).toEqual([color.fill, color['_field-border-hover']]);
      expect(hovered.line, `${kind.name} ${state} hover draws every side`).toBe(hovered.border);
      await page.mouse.move(0, 0);
      await field.focus();
      const focused = await paint(box);
      expect(focused.background, `${kind.name} ${state} focus background`).toBe(color['surface-raised']);
      expect(focused.line, `${kind.name} ${state} focus replaces the bottom line`).toBe(transparent);
      expect(ring(focused, kind), `${kind.name} ${state} focus ring`).toMatch(/ 0px 0px 0px 2px inset$/);
      // #44: Select triggers share the field ring color --ids-focus.
      expect(ring(focused, kind), `${kind.name} ${state} focus ring color`).toBe(`${color.focus} 0px 0px 0px 2px inset`);
      expect([focused.width, focused.height]).toEqual([resting.width, resting.height]);
      // Hover must not cover the focus ring.
      await hover(page, box);
      expect(ring(await paint(box), kind)).toBe(ring(focused, kind));
      await page.mouse.move(0, 0);
      await field.blur();
    }

    const invalid = control(page, kind, '오류', 'fill'), invalidBox = surface(invalid, kind);
    await expect(invalid).toHaveAttribute('aria-invalid', 'true');
    const error = invalid.locator('xpath=ancestor::div[@data-case]').locator('.idsField-error');
    const messageColor = await error.evaluate(node => getComputedStyle(node).color);
    const [light, dark] = [luminance(messageColor), luminance(color.canvas)].sort((a, b) => b - a);
    expect((light + 0.05) / (dark + 0.05), kind.name + ' error text on canvas').toBeGreaterThanOrEqual(4.5);
    const invalidResting = await paint(invalidBox);
    expect([invalidResting.border, invalidResting.line], `${kind.name} error border`).toEqual([color['border-danger'], color['border-danger']]);
    await hover(page, invalidBox);
    expect((await paint(invalidBox)).border, `${kind.name} hover keeps the error border`).toBe(color['border-danger']);
    await page.mouse.move(0, 0);
    await invalid.focus();
    const invalidFocus = await paint(invalidBox);
    expect(ring(invalidFocus, kind), `${kind.name} error focus ring`).toBe(`${color['border-danger']} 0px 0px 0px 2px inset`);
    if (kind.surface === 'self') {
      // A standalone control hides its border so the 2px error ring is drawn once.
      expect(invalidFocus.border, `${kind.name} error focus border`).toBe(transparent);
    } else {
      // A grouped input draws no ring of its own inside the group's ring.
      expect(await invalid.evaluate(node => getComputedStyle(node).boxShadow)).toBe('none');
    }
    await invalid.blur();
  }
});

test('disabled fields follow the theme and stay distinct from read-only fields', {tag:['@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const color = await tokens(page);
  const dark = testInfo.project.use.colorScheme === 'dark';
  expect(color['surface-disabled']).toBe(dark ? 'rgb(53, 53, 53)' : 'rgb(232, 232, 232)');
  for (const kind of kinds) {
    const plain = control(page, kind, '비활성', 'default');
    const base = await paint(surface(plain, kind));
    expect(base.background, `${kind.name} disabled background`).toBe(color['surface-disabled']);
    expect(base.border, `${kind.name} disabled border`).toBe(color['surface-disabled']);
    const disabled = control(page, kind, '비활성', 'fill'), disabledBox = surface(disabled, kind);
    await expect(disabled).toBeDisabled();
    const resting = await paint(disabledBox);
    expect([resting.border, resting.line], `${kind.name} disabled border`).toEqual([transparent, transparent]);
    expect(resting.background, `${kind.name} disabled differs from the fill background`).not.toBe(color.fill);
    expect(resting.background).toBe(color['surface-disabled']);
    if (dark) expect(luminance(resting.background), `${kind.name} dark disabled background stays dark`).toBeLessThan(0.1);
    await hover(page, disabledBox);
    const hovered = await paint(disabledBox);
    expect([hovered.background, hovered.border], `${kind.name} disabled ignores hover`).toEqual([resting.background, resting.border]);
    await page.mouse.move(0, 0);
    expect(await disabled.evaluate(node => getComputedStyle(node).color), `${kind.name} disabled text`).toBe(color['text-disabled']);
    if (kind.placeholder) {
      // Both variants keep the hint readable on the disabled surface.
      for (const field of [plain, disabled])
        expect(await field.evaluate(node => getComputedStyle(node, '::placeholder').color), `${kind.name} disabled placeholder`).toBe(color['text-muted']);
    }
    if (kind.surface === 'group' || kind.role === 'combobox') {
      const icons = await disabledBox.locator('svg.idsIcon-root').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).stroke));
      expect(icons.length).toBeGreaterThan(0);
      for (const icon of icons) expect(icon, `${kind.name} disabled icon`).toBe(color['text-disabled']);
    }

    const readOnly = control(page, kind, '읽기 전용', 'fill'), readOnlyBox = surface(readOnly, kind);
    const readOnlyResting = await paint(readOnlyBox);
    expect([readOnlyResting.background, readOnlyResting.border, readOnlyResting.line], `${kind.name} read-only resting`).toEqual([color['surface-readonly'], color.border, color.border]);
    await hover(page, readOnlyBox);
    expect((await paint(readOnlyBox)).border, `${kind.name} read-only ignores hover`).toBe(color.border);
    await page.mouse.move(0, 0);
    await readOnly.focus();
    await expect(readOnly).toBeFocused();
    const readOnlyFocus = await paint(readOnlyBox);
    expect(readOnlyFocus.background, `${kind.name} read-only focus keeps the read-only background`).toBe(color['surface-readonly']);
    expect(ring(readOnlyFocus, kind), `${kind.name} read-only focus ring`).not.toBe('none');
    await readOnly.blur();
  }
});

test('NumberField fill stays active when only one step is disabled', {tag:['@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const color = await tokens(page);
  const input = page.getByRole('spinbutton', {name:'최댓값 채움', exact:true});
  const group = input.locator('xpath=..');
  await expect(page.getByRole('button', {name:'최댓값 채움 증가'})).toBeDisabled();
  await expect(page.getByRole('button', {name:'최댓값 채움 감소'})).toBeEnabled();
  await expect(input).toBeEnabled();
  const resting = await paint(group);
  expect([resting.background, resting.border, resting.line]).toEqual([color.fill, transparent, color['_field-border-on-surface']]);
  await hover(page, input);
  expect((await paint(group)).border).toBe(color['_field-border-hover']);
});

test('fill leaves popups, popup search boxes and options unchanged', {tag:['@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  await expect(page.locator('.idsSelect-fill')).toHaveCount(selects.length * Object.keys(states).length);
  // Options exist only while the list is open, so the popups are compared in running components.
  const elements = {'선택':'Select', '검색 선택':'SearchSelect', '복수 선택':'MultiSelect searchable', '태그 선택':'MultiSelect searchable presentation="inline"'};
  await mountPackage(page, `
    const options = ${JSON.stringify(options)};
    export default () => <main>${selects.flatMap(kind => variants.map(([variant]) =>
      `<ui.${elements[kind.name]} label="${label(kind, '값', variant)}" options={options} variant="${variant}" defaultValue={${kind.popupSearch ? "['one']" : "'one'"}} />`)).join('')}</main>;
  `);
  await page.addStyleTag({content:'*, *::before, *::after { transition: none !important; }'});
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  const color = await tokens(page);
  const popupStyle = async (kind, variant) => {
    const field = control(page, kind, '값', variant);
    await field.click();
    // The resting colors are compared, so focus leaves the popup search without closing the list.
    await page.evaluate(() => document.activeElement.blur());
    await page.mouse.move(0, 0);
    const result = await field.locator('xpath=ancestor::*[contains(@class,"idsSelect-root")][1]').evaluate(root => {
      const paint = node => {
        if (!node) return null;
        const style = getComputedStyle(node);
        return [style.backgroundColor, style.borderTopColor, style.borderTopWidth, style.borderRadius, style.color];
      };
      return {
        filled:root.classList.contains('idsSelect-fill'),
        popup:paint(root.querySelector(':scope > .idsSelect-popup')),
        search:paint(root.querySelector('.idsSelect-popupSearch')),
        input:paint(root.querySelector('.idsSelect-popupInput')),
        option:paint(root.querySelector('.idsSelect-option')),
        selected:paint(root.querySelector('.idsSelect-option[aria-selected="true"]')),
      };
    });
    await page.mouse.click(1, 1);
    await expect(page.locator('.idsSelect-popup:visible')).toHaveCount(0);
    return result;
  };
  for (const kind of selects) {
    const base = await popupStyle(kind, 'default'), fill = await popupStyle(kind, 'fill');
    expect([base.filled, fill.filled], `${kind.name} fill class`).toEqual([false, true]);
    const {filled:_base, ...basePaint} = base, {filled:_fill, ...fillPaint} = fill;
    expect(fillPaint, `${kind.name} popup`).toEqual(basePaint);
    expect(fill.popup, `${kind.name} popup exists`).not.toBeNull();
    expect(fill.selected, `${kind.name} selected option`).not.toBeNull();
  }
  // The MultiSelect search box keeps its bordered field inside a filled root.
  for (const kind of selects.filter(kind => kind.popupSearch)) {
    const {search} = await popupStyle(kind, 'fill');
    expect(search, `${kind.name} popup search`).not.toBeNull();
    expect(search[1], `${kind.name} popup search border`).toBe(color['_field-border']);
  }
});

// Issue #31: read-only values stay readable (4.5:1) on both variants and both themes, and do not look disabled.
// Both variants share the same read-only surface. Icons and units keep their secondary color.
test('read-only values read like body text on a surface of their own', {tag:['@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const color = await tokens(page);
  expect(color['text-readonly']).not.toBe(color['text-disabled']);
  for (const kind of kinds) {
    for (const [variant] of variants) {
      const field = control(page, kind, '읽기 전용', variant);
      const text = await field.evaluate(node => getComputedStyle(node).color);
      const {background, border} = await paint(surface(field, kind));
      const expected = [color['surface-readonly'], color.border];
      expect([background, border], `${kind.name} ${variant} read-only surface`).toEqual(expected);
      const editable = await paint(surface(control(page, kind, '값', variant), kind));
      expect([editable.background, editable.border], `${kind.name} ${variant} read-only differs from editable`).not.toEqual(expected);
      expect(text, `${kind.name} ${variant} read-only text`).toBe(color['text-readonly']);
      expect(text, `${kind.name} ${variant} read-only text matches body text`).toBe(color.text);
      const affixes = await surface(field, kind).locator('.idsField-prefix, .idsField-suffix, .idsNumberField-unit, .idsSelect-prefixIcon').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).color));
      for (const affix of affixes) expect(affix, `${kind.name} ${variant} read-only affix`).toBe(color['text-secondary']);
      expect(ratio(text, background), `${kind.name} ${variant} read-only contrast`).toBeGreaterThanOrEqual(4.5);
      const disabledText = await control(page, kind, '비활성', variant).evaluate(node => getComputedStyle(node).color);
      expect(text, `${kind.name} ${variant} read-only differs from disabled`).not.toBe(disabledText);
    }
  }
});

test('app variables and classes style the bottom line of a filled field', async ({page}) => {
  const fields = [
    ['TextField', ''], ['TextArea', ''], ['Select', 'options={options}'], ['SearchSelect', 'options={options}'],
    ['MultiSelect', 'options={options} presentation="inline"'],
  ];
  await mountPackage(page, `
    const options = ${JSON.stringify(options)};
    export default () => <main>${fields.map(([name, props]) => `
      <div className="brand" data-field="${name}"><ui.${name} label="${name}" variant="fill" ${props} /></div>`).join('')}
      <ui.TextField label="직접 지정" variant="fill" classNames={{ input: 'direct' }} />
      <ui.Select label="직접 선택" options={options} variant="fill" classNames={{ trigger: 'direct' }} />
    </main>;
  `);
  await page.addStyleTag({content:`
    *, *::before, *::after { transition: none !important; }
    .brand { --ids-field-border: rgb(200, 0, 120); --ids-field-border-hover: rgb(0, 120, 200); }
    .direct { border-color: rgb(1, 2, 3); }
  `});
  const edges = element => element.evaluate(node => [getComputedStyle(node).borderTopColor, getComputedStyle(node).borderBottomColor]);
  for (const [name] of fields) {
    const box = page.locator(`[data-field="${name}"]`).locator('.idsSelect-inlineControl, .idsSelect-searchControl, .idsSelect-trigger, .idsTextArea-input, input.idsField-input').first();
    await page.mouse.move(0, 0);
    expect(await edges(box), name).toEqual([transparent, 'rgb(200, 0, 120)']);
    await hover(page, box);
    expect(await edges(box), `${name} hover`).toEqual(['rgb(0, 120, 200)', 'rgb(0, 120, 200)']);
  }
  await page.mouse.move(0, 0);
  for (const direct of await page.locator('.direct').all())
    expect(await edges(direct)).toEqual(['rgb(1, 2, 3)', 'rgb(1, 2, 3)']);
});

test('filled fields follow the nearest theme and Card, with app colors taking priority', {tag:['@theme','@mobile']}, async ({page}, testInfo) => {
  await mountPackage(page, `
    const Fields = () => <>
      <ui.TextField label="검색" variant="fill" type="search" placeholder="검색어" clearable />
      <ui.TextField label="제목" variant="fill" defaultValue="초안" />
      <ui.TextArea label="설명" variant="fill" />
      <ui.Select label="팀" variant="fill" options={${JSON.stringify(options)}} />
      <ui.TextField label="번호" variant="fill" defaultValue="123" readOnly />
      <ui.TextField label="담당자" variant="fill" disabled />
      <ui.TextField label="이메일" variant="fill" error="형식 오류" />
    </>;
    export default () => <main>
      <section><Fields /></section>
      <ui.Card><Fields /><div data-theme="light"><ui.TextField label="밝은 영역" variant="fill" /></div></ui.Card>
    </main>;
  `, {css:'*, *::after { transition:none !important; }'});
  const themes = testInfo.project.name === 'mobile' ? ['light', 'dark'] : [testInfo.project.use.colorScheme];
  for (const theme of themes) {
    await page.locator('html').evaluate((node, theme) => {
      node.dataset.theme = theme;
      node.style.removeProperty('--ids-field-fill-bg');
    }, theme);
    const color = await tokens(page);
    const card = page.locator('.idsCard-root');
    expect((await paint(card.getByLabel('밝은 영역'))).background).toBe('rgb(245, 245, 245)');
    expect((await paint(card)).background).toBe(color['surface-raised']);
    const fields = [];
    for (const root of [page.locator('main > section'), card]) {
      const fill = root === card && theme === 'dark' ? color.canvas : color.fill;
      const title = root.getByLabel('제목');
      const search = root.getByLabel('검색', {exact:true}).locator('..');
      await expect(title).toHaveValue('초안');
      await expect(root.getByRole('searchbox')).toHaveAttribute('placeholder', '검색어');
      const controls = [title, search, root.getByLabel('설명'), root.getByRole('combobox')];
      fields.push(...controls);
      await page.mouse.move(0, 0);
      for (const field of controls) {
        const state = await paint(field);
        expect([state.background, state.line, state.borderWidth]).toEqual([fill, color['_field-border-on-surface'], '1px']);
      }
      expect((await paint(root.getByLabel('번호'))).background).toBe(color['surface-readonly']);
      expect((await paint(root.getByLabel('담당자'))).background).toBe(color['surface-disabled']);
      expect((await paint(root.getByLabel('이메일'))).border).toBe(color['border-danger']);
      if (await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)) {
        await hover(page, title);
        expect((await paint(title)).border).toBe(color['_field-border-hover']);
      }
      await title.focus();
      expect((await paint(title)).shadow).not.toBe('none');
      await title.blur();
    }
    await page.locator('html').evaluate(node => node.style.setProperty('--ids-field-fill-bg', '#abcdef'));
    for (const field of fields) expect((await paint(field)).background).toBe('rgb(171, 205, 239)');
    expect((await paint(card.getByLabel('번호'))).background).toBe(color['surface-readonly']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

// A filled field must not share its color with the surface right behind it.
test('filled fields stay distinct on filled Cards, Dialog, Drawer and Popover', {tag:['@theme']}, async ({page}) => {
  await mountPackage(page, `
    const Fields = ({name}) => <div data-area={name}>
      <ui.TextField label="입력" variant="fill" defaultValue="초안" />
      <ui.Select label="선택" variant="fill" options={${JSON.stringify(options)}} />
      <ui.TextField label="읽기" variant="fill" defaultValue="123" readOnly />
      <ui.TextField label="비활성" variant="fill" disabled />
      <ui.TextField label="오류" variant="fill" error="형식 오류" />
    </div>;
    export default () => <main>
      <Fields name="page" />
      <ui.Card variant="fill">
        <Fields name="fill" />
        <ui.Card variant="outline"><Fields name="outline-in-fill" /></ui.Card>
        <ui.Card variant="shadow"><Fields name="shadow-in-fill" /></ui.Card>
        <ui.Dialog open modal={false}><ui.DialogTitle>대화상자</ui.DialogTitle><ui.DialogContent>
          <Fields name="dialog" />
          <ui.Card variant="fill"><Fields name="fill-in-dialog" /></ui.Card>
          <div data-theme="light"><Fields name="light-in-dialog" /></div>
        </ui.DialogContent></ui.Dialog>
        <ui.Drawer open modal={false}><ui.DrawerTitle>서랍</ui.DrawerTitle><ui.DrawerContent><Fields name="drawer" /></ui.DrawerContent></ui.Drawer>
        <ui.Popover defaultOpen trigger={<ui.Button>팝오버</ui.Button>}><Fields name="popover" /></ui.Popover>
      </ui.Card>
      <div data-surface-style="flat"><ui.Card><Fields name="flat" /></ui.Card></div>
      <div data-theme="light"><ui.Card variant="fill"><Fields name="light-fill" /></ui.Card></div>
      <div data-theme="dark"><ui.Card variant="fill"><Fields name="dark-fill" /></ui.Card></div>
    </main>;
  `, {css:'*, *::before, *::after { transition:none !important; }'});

  const white = 'rgb(255, 255, 255)', gray = 'rgb(245, 245, 245)', canvas = 'rgb(20, 20, 20)', raised = 'rgb(38, 38, 38)';
  const raisedPanels = ['dialog', 'drawer', 'popover'];
  const expected = {
    light:{page:gray, fill:white, flat:white, 'outline-in-fill':gray, 'shadow-in-fill':gray, dialog:gray, drawer:gray, popover:gray,
      'fill-in-dialog':white, 'light-in-dialog':gray, 'light-fill':white, 'dark-fill':canvas},
    dark:{page:raised, fill:canvas, flat:canvas, 'outline-in-fill':canvas, 'shadow-in-fill':canvas, dialog:canvas, drawer:canvas, popover:canvas,
      'fill-in-dialog':canvas, 'light-in-dialog':gray, 'light-fill':white, 'dark-fill':canvas},
  };
  const area = name => page.locator(`[data-area="${name}"]`);
  const background = field => field.evaluate(node => getComputedStyle(node).backgroundColor);
  const editable = name => [area(name).getByLabel('입력'), area(name).getByRole('combobox')];

  // Opening the Drawer focuses its first input. Measure idle surfaces before testing focus.
  await area('drawer').getByLabel('입력').blur();
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((node, theme) => {
      node.dataset.theme = theme;
      node.style.removeProperty('--ids-field-fill-bg');
    }, theme);
    const color = await tokens(page);
    for (const [name, fill] of Object.entries(expected[theme]))
      for (const field of editable(name)) expect(await background(field), `${theme} ${name}`).toBe(fill);

    // The panel itself is the color the filled field has to differ from.
    for (const name of raisedPanels) {
      const panel = area(name).locator('xpath=ancestor::*[contains(@class,"idsDialog-root") or contains(@class,"idsPopover-content")][1]');
      expect(await background(panel), `${theme} ${name} panel`).toBe(color['surface-raised']);
    }

    for (const name of ['fill', ...raisedPanels]) {
      // Areas with their own theme are left out, so the page tokens describe these.
      const scope = area(name);
      expect(await background(scope.getByLabel('읽기')), `${theme} ${name} read-only`).toBe(color['surface-readonly']);
      expect(await background(scope.getByLabel('비활성')), `${theme} ${name} disabled`).toBe(color['surface-disabled']);
      expect((await paint(scope.getByLabel('오류'))).border, `${theme} ${name} error`).toBe(color['border-danger']);
      const input = scope.getByLabel('입력');
      await input.focus();
      expect(await background(input), `${theme} ${name} focus background`).toBe(color['surface-raised']);
      expect((await paint(input)).shadow, `${theme} ${name} focus ring`).toBe(`${color.focus} 0px 0px 0px 2px inset`);
      await input.blur();
    }

    await page.locator('html').evaluate(node => node.style.setProperty('--ids-field-fill-bg', '#abcdef'));
    for (const name of Object.keys(expected[theme])) {
      for (const field of editable(name)) expect(await background(field), `${theme} ${name} app color`).toBe('rgb(171, 205, 239)');
      expect(await background(area(name).getByLabel('읽기')), `${theme} ${name} read-only keeps its surface`).not.toBe('rgb(171, 205, 239)');
    }
  }
});

// Panels declare only their surface kind; shared.css holds the theme colors. Each panel
// must work with the shared sheets, the field sheet and its own sheet alone.
const panels = [
  {name:'card', sheet:'card', html:content => `<div class="idsCard-root">${content}</div>`, light:'surface'},
  {name:'card-fill', sheet:'card', html:content => `<div class="idsCard-root idsCard-fill">${content}</div>`, light:'raised'},
  {name:'card-flat', sheet:'card', html:content => `<div data-surface-style="flat"><div class="idsCard-root">${content}</div></div>`, light:'raised'},
  {name:'dialog', sheet:'dialog', html:content => `<dialog open class="idsDialog-root" style="position:static">${content}</dialog>`, light:'surface'},
  {name:'popover', sheet:'popover', html:content => `<div class="idsPopover-content" style="position:static">${content}</div>`, light:'surface'},
];

for (const sheet of ['card', 'dialog', 'popover']) {
  test(`${sheet}.css alone resolves the field fill by surface kind, theme and app colors`, async ({page}) => {
    const { componentStyles } = await import(pathToFileURL(resolve(__dirname, '../packages/react/scripts/styles.mjs')));
    const inputs = componentStyles.filter(path => path.startsWith('src/styles/') ||
      path.endsWith('/field/field.css') || path.endsWith(`/${sheet}/${sheet}.css`));
    const css = (await Promise.all(inputs.map(path => readFile(resolve(__dirname, '../packages/react', path), 'utf8')))).join('\n');
    const field = renderToStaticMarkup(h(C.TextField, {label:'입력', variant:'fill', defaultValue:'초안'}));
    const own = panels.filter(panel => panel.sheet === sheet);
    const area = (name, html, attributes = '') => `<section data-area="${name}" ${attributes}>${html}</section>`;
    const themed = (panel, theme) => panel.html(field).replace(/class="ids/, `data-theme="${theme}" class="ids`);
    const markup = own.map(panel => [
      area(panel.name, panel.html(field)),
      // A theme on the panel itself or on a nested area wins over the outer theme.
      area(`${panel.name}-own-light`, themed(panel, 'light')),
      area(`${panel.name}-own-dark`, themed(panel, 'dark')),
      area(`${panel.name}-nested`, `<div data-theme="dark"><div data-theme="light">${panel.html(field)}</div></div>`),
      // App colors on an area around the panel stay live.
      area(`${panel.name}-app`, panel.html(field), 'style="--ids-surface:rgb(7, 8, 9);--ids-surface-raised:rgb(1, 2, 3);--ids-canvas:rgb(4, 5, 6)"'),
      // A panel does not inherit the surface kind or theme color of an outer panel.
      area(`${panel.name}-in-panel`, panels[1].html(`<div data-theme="light">${panel.html(field)}</div>`)),
    ].join('')).join('');
    await page.goto('/tests/fixtures/blank.html');
    await page.setContent(`<!doctype html><html lang="ko"><body>${markup}</body></html>`);
    await page.addStyleTag({content:`${css}\n*, *::before, *::after { transition:none !important; }`});

    const white = 'rgb(255, 255, 255)', gray = 'rgb(245, 245, 245)', canvas = 'rgb(20, 20, 20)';
    const input = name => page.locator(`[data-area="${name}"] input`);
    for (const theme of ['light', 'dark']) {
      await page.locator('html').evaluate((node, theme) => { node.dataset.theme = theme; }, theme);
      for (const panel of own) {
        const light = panel.light === 'raised' ? white : gray;
        const expected = {
          '':theme === 'dark' ? canvas : light,
          '-own-light':light,
          '-own-dark':canvas,
          '-nested':light,
          '-app':theme === 'dark' ? 'rgb(4, 5, 6)' : panel.light === 'raised' ? 'rgb(1, 2, 3)' : 'rgb(7, 8, 9)',
          '-in-panel':light,
        };
        for (const [suffix, color] of Object.entries(expected))
          await expect(input(panel.name + suffix), `${theme} ${panel.name}${suffix}`).toHaveCSS('background-color', color);
      }
    }
  });
}
