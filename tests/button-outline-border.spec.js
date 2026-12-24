const { test, expect } = require('@playwright/test');
const { React, C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');

// #149: a secondary outline Button shares the default field boundary, so a reset button and the
// inputs beside it draw the same line. Only the public stylesheet is loaded, and each theme is
// checked inside the test.
const options = [{value:'design', label:'디자인'}, {value:'dev', label:'개발'}];
const boundary = {light:'rgb(147, 147, 147)', dark:'rgb(121, 121, 121)'}; // Neutral 450, Neutral 550
const onSurface = {light:'rgb(136, 136, 136)', dark:'rgb(121, 121, 121)'}; // Neutral 500, Neutral 550
const former = {light:'rgb(183, 183, 183)', dark:'rgb(107, 107, 107)'}; // --ids-control-border
const transparent = 'rgba(0, 0, 0, 0)';
const line = color => `${color} 0px 0px 0px 1px inset`;

const form = (id, Container = 'section', props = {}) => h(Container, {id, ...props},
  h(C.TextField, {label:'검색어'}),
  h(C.Select, {label:'팀', options}),
  h(C.Button, {variant:'outline', color:'secondary'}, '초기화'));

const markup = renderToStaticMarkup(h('main', null,
  form('plain'),
  form('card', C.Card),
  form('fill', C.Card, {variant:'fill'}),
  h('section', {id:'others'},
    h(C.Button, {variant:'outline', color:'secondary', disabled:true}, '비활성'),
    h(C.Button, {variant:'outline'}, '저장'),
    h(C.Button, {variant:'outline', color:'danger'}, '삭제'),
    h(C.Button, {color:'secondary'}, '보조'),
    h(C.Button, {variant:'ghost', color:'secondary'}, '더 보기'),
    h(C.ButtonGroup, {'aria-label':'파일 작업'}, h(C.Button, {color:'secondary'}, '복사'), h(C.Button, {color:'secondary'}, '이동')),
    h(C.Slider, {'aria-label':'진행률', defaultValue:50})),
  form('button-override', 'section', {className:'quietButtons'}),
  form('field-override', 'section', {className:'brandFields'}),
  h('section', {id:'former'}, h(C.Button, {variant:'outline', color:'secondary', className:'formerBorder'}, '이전 테두리')),
));

async function mount(page) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><style>
    body { margin:0; padding:16px; background:var(--ids-canvas); }
    section, .idsCard-root { display:grid; justify-items:start; gap:12px; width:320px; margin-bottom:16px; }
  </style></head><body>${markup}</body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.addStyleTag({content:`
    *, *::before, *::after { transition:none !important; }
    .quietButtons { --ids-button-border:#8b5cf6; }
    .brandFields { --ids-field-border:#db2777; }
    .formerBorder { --ids-button-border:var(--ids-control-border); }
  `});
}
async function setTheme(page, theme) {
  await page.mouse.move(0, 0);
  await page.evaluate(value => {
    document.activeElement?.blur();
    document.documentElement.dataset.theme = value;
  }, theme);
}
const area = (page, id) => page.locator(`#${id}`);
const button = (page, id, name = '초기화') => area(page, id).getByRole('button', {name, exact:true});
const paint = locator => locator.evaluate(node => {
  const style = getComputedStyle(node), {width, height} = node.getBoundingClientRect();
  return {shadow:style.boxShadow, background:style.backgroundColor, border:style.borderTopColor, borderWidth:style.borderTopWidth, width, height};
});
async function fieldBorders(page, id) {
  const input = await paint(area(page, id).getByRole('textbox', {name:'검색어', exact:true}));
  const trigger = await paint(area(page, id).getByRole('combobox'));
  return [input.border, trigger.border];
}
function resolve(page, names) {
  return page.evaluate(names => {
    const probe = document.createElement('span');
    document.body.append(probe);
    const result = Object.fromEntries(names.map(name => { probe.style.color = `var(--ids-${name})`; return [name, getComputedStyle(probe).color]; }));
    probe.remove();
    return result;
  }, names);
}

test('a secondary outline Button draws the same boundary as fields on the same background', async ({page}) => {
  await mount(page);
  for (const theme of ['light', 'dark']) {
    await setTheme(page, theme);
    for (const [id, color] of [['plain', boundary[theme]], ['card', boundary[theme]], ['fill', onSurface[theme]]]) {
      expect(await fieldBorders(page, id), `${theme} ${id} fields`).toEqual([color, color]);
      expect(await paint(button(page, id)), `${theme} ${id} button`).toMatchObject({shadow:line(color), background:transparent, borderWidth:'0px', height:36});
    }
  }
});

test('hover and press keep the boundary while focus and disabled keep their own marks', async ({page}) => {
  await mount(page);
  for (const theme of ['light', 'dark']) {
    await setTheme(page, theme);
    const token = await resolve(page, ['control-bg-hover', 'control-bg-pressed', 'focus', 'canvas', 'border-disabled']);
    const reset = button(page, 'plain');
    const rest = await paint(reset);
    await reset.hover();
    expect(await paint(reset), `${theme} hover`).toEqual({...rest, background:token['control-bg-hover']});
    await page.mouse.down();
    // A pressed pointer moves focus without the keyboard ring.
    expect(await paint(reset), `${theme} pressed`).toEqual({...rest, background:token['control-bg-pressed']});
    await page.mouse.up();
    await setTheme(page, theme);
    expect(await paint(reset), `${theme} after the pointer leaves`).toEqual(rest);

    await area(page, 'plain').getByRole('combobox').focus();
    await page.keyboard.press('Tab');
    await expect(reset).toBeFocused();
    expect((await paint(reset)).shadow, `${theme} keyboard focus`).toBe(`${token.focus} 0px 0px 0px 2px inset, ${token.canvas} 0px 0px 0px 3px inset`);

    const disabled = button(page, 'others', '비활성');
    await disabled.hover({force:true});
    expect(await paint(disabled), `${theme} disabled`).toMatchObject({shadow:line(token['border-disabled']), background:transparent});
  }
});

test('other Buttons, ButtonGroup and Slider keep their colors', async ({page}) => {
  await mount(page);
  for (const theme of ['light', 'dark']) {
    await setTheme(page, theme);
    const token = await resolve(page, ['border-accent', 'border-danger', 'border', 'secondary', 'control-border']);
    expect(token['control-border'], `${theme} --ids-control-border`).toBe(former[theme]);
    expect((await paint(button(page, 'others', '저장'))).shadow, `${theme} primary`).toBe(line(token['border-accent']));
    expect((await paint(button(page, 'others', '삭제'))).shadow, `${theme} danger`).toBe(line(token['border-danger']));
    expect(await paint(button(page, 'others', '보조')), `${theme} filled`).toMatchObject({shadow:'none', background:token.secondary});
    expect(await paint(button(page, 'others', '더 보기')), `${theme} ghost`).toMatchObject({shadow:'none', background:transparent});
    const group = area(page, 'others').getByRole('group', {name:'파일 작업', exact:true});
    await expect(group).toHaveCSS('border-top-color', token.border);
    await expect(group.getByRole('button', {name:'복사', exact:true})).toHaveCSS('border-inline-end-color', token.border);
    const track = await area(page, 'others').getByRole('slider').evaluate(node => {
      const probe = document.createElement('span');
      probe.style.color = getComputedStyle(node).getPropertyValue('--_ids-slider-track-color');
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
    expect(track, `${theme} slider track`).toBe(former[theme]);
  }
});

test('--ids-button-border and --ids-field-border override only their own component', async ({page}) => {
  await mount(page);
  for (const theme of ['light', 'dark']) {
    await setTheme(page, theme);
    expect((await paint(button(page, 'button-override'))).shadow, `${theme} button override`).toBe(line('rgb(139, 92, 246)'));
    expect(await fieldBorders(page, 'button-override'), `${theme} fields beside it`).toEqual([boundary[theme], boundary[theme]]);
    expect(await fieldBorders(page, 'field-override'), `${theme} field override`).toEqual(['rgb(219, 39, 119)', 'rgb(219, 39, 119)']);
    expect((await paint(button(page, 'field-override'))).shadow, `${theme} button beside it`).toBe(line(boundary[theme]));
    // The documented way back to the former boundary.
    expect((await paint(button(page, 'former', '이전 테두리'))).shadow, `${theme} former boundary`).toBe(line(former[theme]));
  }
});
