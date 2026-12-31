const { test, expect } = require('@playwright/test');
const { addPackageStyles } = require('./package-styles.cjs');
const { measureControls } = require('./fixtures/control-heights.cjs');
const { React, C, h, renderToStaticMarkup, renderCases } = require('./fixtures/package-style-cases.cjs');
const { CheckCircleIcon, CheckIcon, InfoIcon, ListIcon, SettingsIcon, WarningIcon, XCircleIcon, XIcon } = require('../packages/react/dist/icons/index.cjs');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

const addPublicStyles = page => page.addStyleTag({url:'/packages/react/dist/styles.css'});

test('single-line controls align across themes, densities and sizes', {tag: '@smoke'}, async ({page}) => {
  await page.setViewportSize({width: 1600, height: 900});
  const base = {compact: 32, default: 36, comfortable: 40};
  const offset = {sm: -4, md: 0, lg: 4};
  for (const theme of ['light', 'dark']) {
    await page.emulateMedia({colorScheme: theme, reducedMotion: 'reduce'});
    const rows = await measureControls(page, theme);
    for (const row of rows) {
      const expected = base[row.density] + offset[row.size];
      expect.soft(row, [theme, row.density, row.size].join(' / ')).toMatchObject({
        button: expected, field: expected, select: expected, full: expected,
        short: expected, readOnly: expected, delta: 0,
      });
    }
  }
});

const luminance = color => {
  const values = color.match(/[\d.]+/g).slice(0, 3).map(value => {
    const channel = Number(value) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
};
function textContrast(text, background) {
  const [low, high] = [luminance(text), luminance(background)].sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
}

async function mount(page, testInfo, content, applyStyles = addPackageStyles) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><style>
    body { font:18px/1.6 Georgia,serif; background:#fff4e5; color:#353535; }
    #cases { display:grid; gap:24px; width:min(760px, calc(100vw - 32px)); }
    [data-case] { min-width:0; }
  </style></head><body><p id="host">기존 앱 본문</p><main id="cases">${content}</main></body></html>`);
  await applyStyles(page);
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await settleFonts(page);
}

// Text metrics change when the package font replaces its fallback, so measure after the used faces load.
function settleFonts(page) {
  return page.evaluate(async () => {
    document.body.getBoundingClientRect();
    await document.fonts.ready;
  });
}

test('split styles preserve type defaults, theme tokens and forced-color overrides', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    h(C.TextField, {label:'프로젝트 이름', error:'필수 입력'}),
    h(C.Button, null, '저장'),
    ...['ring', 'dual', 'dots', 'bars'].map(variant => h(C.Spinner, {key:variant, variant, label:`${variant} 로딩`})),
  ));
  await mount(page, testInfo, markup);

  // Body and control roles derive from --ids-font-size-base 14px and --ids-line-height-base 22px,
  // the same defaults the docs site shows. Fields keep 16px on touch screens (touch-input-size.spec.js).
  const input = page.getByRole('textbox', {name:'프로젝트 이름'});
  await expect(input).toHaveCSS('font-size', testInfo.project.use.hasTouch ? '16px' : '14px');
  await expect(input).toHaveCSS('line-height', '22px');
  await expect(page.getByRole('button', {name:'저장'})).toHaveCSS('line-height', '22px');
  const canvas = () => page.locator('html').evaluate(root =>
    getComputedStyle(root).getPropertyValue('--ids-canvas').trim().toLowerCase());
  expect(await canvas()).toBe(testInfo.project.use.colorScheme === 'dark' ? '#141414' : '#ffffff');

  // Forced colors replace the theme with system colors. styles.css alone must keep
  // fields readable, focus visible and every Spinner indicator distinct from the canvas.
  await page.emulateMedia({ forcedColors: 'active' });
  const system = await page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.forcedColorAdjust = 'none';
    document.body.append(probe);
    const color = value => {
      probe.style.color = value;
      return getComputedStyle(probe).color;
    };
    const values = {canvas:color('Canvas'), text:color('CanvasText'), highlight:color('Highlight'), gray:color('GrayText')};
    probe.remove();
    return values;
  });
  expect(new Set(Object.values(system)).size).toBe(4);
  await expect(input).toHaveCSS('background-color', system.canvas);
  await expect(input).toHaveCSS('color', system.text);
  await expect(input).toHaveCSS('border-top-color', system.text);
  await expect(page.locator('.idsField-error')).toHaveCSS('color', system.text);

  // Forced colors drop the button fill and box-shadow edge; a system-color outline keeps the edge.
  const button = page.getByRole('button', {name:'저장'});
  await expect(button).toHaveCSS('outline-style', 'solid');
  await expect(button).toHaveCSS('outline-width', '1px');
  await expect(button).toHaveCSS('outline-color', system.text);

  await page.keyboard.press('Tab');
  await expect(input).toBeFocused();
  await expect(input).toHaveCSS('outline-style', 'solid');
  await expect(input).toHaveCSS('outline-color', system.highlight);
  await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS('outline-style', 'solid');
  await expect(button).toHaveCSS('outline-color', system.highlight);

  const spinners = await page.locator('.idsSpinner-root').evaluateAll(elements => elements.map(element => {
    return {
      variant:[...element.classList].find(name => /^idsSpinner-(ring|dual|dots|bars)$/.test(name)),
      strokes:[...element.querySelectorAll('circle')].map(circle => getComputedStyle(circle).stroke),
      marks:[...element.querySelectorAll('.idsSpinner-mark')].map(mark => getComputedStyle(mark).backgroundColor),
    };
  }));
  expect(spinners).toEqual([
    {variant:'idsSpinner-ring', strokes:[system.gray, system.text], marks:[]},
    {variant:'idsSpinner-dual', strokes:[system.text, system.text], marks:[]},
    ...['dots', 'bars'].map(variant => ({variant:`idsSpinner-${variant}`, strokes:[], marks:Array(3).fill(system.text)})),
  ]);
});

test('Button fits its content unless fullWidth is set', {tag:['@theme','@mobile','@smoke']}, async ({page}, testInfo) => {
  const layouts = ['grid', 'flex'].map(display => h(C.Box, {
    key:display, 'data-case':display, display, flexDirection:'column', gap:8,
  },
    h(C.Button, null, '저장하기'),
    h(C.Button, {loading:true}, '저장하기'),
    h(C.Button, {fullWidth:true}, '전체 너비'),
  ));
  const markup = renderToStaticMarkup(h(React.Fragment, null, ...layouts,
    h(C.Box, {'data-case':'narrow', display:'grid', width:120},
      h(C.Button, null, '컨테이너보다 길어서 줄바꿈이 필요한 버튼 문구를 표시합니다.')),
  ));
  await mount(page, testInfo, markup, addPublicStyles);

  const width = async locator => (await locator.boundingBox()).width;
  for (const display of ['grid', 'flex']) {
    const parent = page.locator(`[data-case="${display}"]`);
    const parentWidth = await width(parent);
    const [normal, loading, full] = await parent.getByRole('button').all();
    const normalWidth = await width(normal);
    expect(normalWidth).toBeLessThan(parentWidth);
    expect(await width(loading)).toBeCloseTo(normalWidth);
    expect(await width(full)).toBeCloseTo(parentWidth);
  }
  const narrow = page.locator('[data-case="narrow"]');
  expect(await width(narrow.getByRole('button'))).toBeLessThanOrEqual(await width(narrow));
});

test('IconButton shares Button sizing and states with the public stylesheet', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    ...['sm', 'md', 'lg'].map(size => h(C.IconButton, {
      key:size, label:size, size, className:'custom-icon-button',
    }, h(SettingsIcon))),
    h(C.IconButton, {label:'비활성', disabled:true}, h(XIcon)),
    h(C.IconButton, {label:'저장 중', loading:true}, h(CheckIcon)),
  ));
  await mount(page, testInfo, markup, addPublicStyles);

  for (const [size, dimension] of [['sm', '32px'], ['md', '36px'], ['lg', '40px']]) {
    const button = page.getByRole('button', {name:size, exact:true});
    await expect(button).toHaveClass(/\bidsIconButton-root\b/);
    await expect(button).toHaveClass(/\bcustom-icon-button\b/);
    await expect(button).toHaveCSS('width', dimension);
    await expect(button).toHaveCSS('height', dimension);
    // The content is a flex item of the inline-flex Button, so its inline-flex display computes to flex.
    const content = button.locator('.idsIconButton-content');
    await expect(content).toHaveCSS('display', 'flex');
    await expect(content).toHaveCSS('align-items', 'center');
    await expect(content).toHaveCSS('justify-content', 'center');
    const [buttonBox, iconBox] = await Promise.all([button.boundingBox(), content.locator('svg.idsIcon-root').boundingBox()]);
    expect(iconBox.x + iconBox.width / 2).toBeCloseTo(buttonBox.x + buttonBox.width / 2, 0);
    expect(iconBox.y + iconBox.height / 2).toBeCloseTo(buttonBox.y + buttonBox.height / 2, 0);
  }
  await page.keyboard.press('Tab');
  const focused = page.getByRole('button', {name:'sm', exact:true});
  await expect(focused).toBeFocused();
  await expect(focused).not.toHaveCSS('box-shadow', 'none');
  const disabled = page.getByRole('button', {name:'비활성'});
  await expect(disabled).toBeDisabled();
  await expect(disabled).toHaveCSS('cursor', 'not-allowed');
  const loading = page.getByRole('button', {name:'저장 중'});
  await expect(loading).toBeDisabled();
  await expect(loading).toHaveAttribute('aria-busy', 'true');
  await expect(loading.locator('.idsButton-loadingLabel')).toHaveCSS('opacity', '0');
});

test('Segmented uses shared control sizes and semantic states with the public stylesheet', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const options = [
    {value:'list',label:h(React.Fragment,null,h(ListIcon),'목록')},
    {value:'grid',label:'격자'},
    {value:'disabled',label:'비활성',disabled:true},
  ];
  const markup = renderToStaticMarkup(h(React.Fragment,null,
    ...['sm','md','lg'].map(size => h(C.Segmented,{key:size,label:size,size,options,name:size,className:'custom-segmented'})),
    h(C.Segmented,{label:'기본 크기',options}),
    h(C.Segmented,{label:'전체 비활성',options,disabled:true}),
  ));
  await mount(page,testInfo,markup,addPublicStyles);
  await page.locator('head').evaluate(head => {
    const viewport = head.ownerDocument.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    head.append(viewport);
  });

  const tokens = await page.evaluate(() => {
    const probe = document.createElement('span');
    document.body.append(probe);
    const color = token => {
      probe.style.color = `var(--${token.startsWith('_') ? '_ids-' + token.slice(1) : 'ids-' + token})`;
      return getComputedStyle(probe).color;
    };
    const values = {border:color('border'),surface:color('surface-raised'),selected:color('surface-selected'),accent:color('text-accent'),disabled:color('surface-disabled'),disabledText:color('text-disabled'),hover:color('control-bg-hover')};
    probe.remove();
    return values;
  });

  for (const [size,height,padding,icon] of [['sm',32,8,14],['md',36,12,16],['lg',40,16,18]]) {
    const root = page.getByRole('group',{name:size,exact:true});
    const items = root.locator('.idsSegmented-item');
    await expect(root).toContainClass('custom-segmented');
    await expect(root).toHaveAttribute('data-size', size);
    await expect(root).toHaveCSS('height',`${height}px`);
    await expect(root).toHaveCSS('background-color',tokens.surface);
    await expect(items).toHaveCount(3);
    // Options share 1px lines and fill the whole control height (#209).
    await expect(root).toHaveCSS('padding-top','1px');
    await expect(root).toHaveCSS('column-gap','1px');
    await expect(items.first()).toHaveCSS('height',`${height}px`);
    await expect(items.first()).toHaveCSS('padding-inline-start',`${padding}px`);
    await expect(items.first().locator('svg.idsIcon-root')).toHaveCSS('width',`${icon}px`);
    await expect(items.first()).toHaveAttribute('aria-pressed','true');
    await expect(items.first()).toHaveCSS('background-color',tokens.selected);
    await expect(items.first()).toHaveCSS('color',tokens.accent);
    await expect(items.nth(1)).toHaveCSS('border-inline-start-width','1px');
    await expect(items.last()).toBeDisabled();
    await expect(items.last()).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
    await expect(items.last()).toHaveCSS('color',tokens.disabledText);
    expect((await items.first().boundingBox()).width).toBeCloseTo((await items.nth(1).boundingBox()).width,0);
    expect((await root.boundingBox()).width).toBeLessThanOrEqual((await page.locator('#cases').boundingBox()).width);
  }

  await expect(page.getByRole('group',{name:'기본 크기'})).toHaveCSS('height','36px');
  const disabled = page.getByRole('group',{name:'전체 비활성'}).getByRole('button').first();
  await expect(disabled).toBeDisabled();
  await expect(disabled).toHaveCSS('background-color',tokens.selected);
  await expect(disabled).toHaveCSS('color',tokens.disabledText);

  const small = page.getByRole('group',{name:'sm',exact:true});
  if (!testInfo.project.use.hasTouch) {
    const unselected = small.getByRole('button',{name:'격자'});
    await unselected.hover();
    await expect(unselected).toHaveCSS('background-color',tokens.hover);
  }
  await page.keyboard.press('Tab');
  const selected = small.getByRole('button',{name:'목록'});
  await expect(selected).toBeFocused();
  await expect(selected).not.toHaveCSS('box-shadow','none');
});

test('Segmented slides only the selection and honors motion settings', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  await mount(page, testInfo, '<div id="app"></div>', addPublicStyles);
  const bundle = buildSync({
    stdin: {
      resolveDir: resolve(__dirname, '../packages/react'),
      contents: `
        import {createElement as h} from 'react';
        import {flushSync} from 'react-dom';
        import {createRoot} from 'react-dom/client';
        import {Segmented} from './dist/index.js';
        const root = createRoot(document.getElementById('app'));
        const options = ['목록', '격자', '캘린더'].map(value => ({value, label:value}));
        window.showView = (value, props) => flushSync(() => root.render(
          h(Segmented, {options, value, name:'view', label:'보기', ...props})
        ));
        window.showView('목록');
      `,
    },
    bundle: true, write: false,
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await settleFonts(page);
  const group = page.getByRole('group', {name:'보기'});
  const indicator = group.locator('.idsSegmented-indicator');
  await expect(indicator).toBeHidden();

  // Freeze at the midpoint so that this also checks interruption without wall-clock delays.
  const slide = await group.evaluate(root => {
    const buttons = [...root.querySelectorAll('button')];
    const positions = () => buttons.map(button => button.getBoundingClientRect().x);
    const before = positions();
    window.showView('격자');
    const bar = root.querySelector('.idsSegmented-indicator');
    const movement = bar.getAnimations().find(a => a.transitionProperty === 'transform');
    const {duration, easing} = movement.effect.getTiming();
    movement.pause();
    movement.currentTime = duration / 2;
    const mid = bar.getBoundingClientRect().x;
    const selected = root.querySelector('[aria-pressed=true]').textContent;
    const fills = buttons.map(button => getComputedStyle(button).backgroundColor);
    const movingFill = getComputedStyle(bar).backgroundColor;
    const submitted = root.querySelector('input').value;
    window.showView('캘린더', {motionDuration:240});
    const restart = bar.getBoundingClientRect().x;
    const next = bar.getAnimations().find(a => a.transitionProperty === 'transform');
    return {before, after:positions(), duration, easing, mid, selected, submitted, restart, fills, movingFill,
      nextDuration:next.effect.getTiming().duration};
  });
  expect(slide.after).toEqual(slide.before);
  expect(slide.duration).toBe(120);
  expect(slide.easing).toBe('ease-in-out');
  expect(Math.abs(slide.mid - (slide.before[0] + slide.before[1]) / 2)).toBeLessThan(1);
  expect(new Set(slide.fills)).toEqual(new Set(['rgba(0, 0, 0, 0)']));
  expect(slide.movingFill).not.toBe(slide.fills[0]);
  expect(slide.selected).toBe('격자');
  expect(slide.submitted).toBe('격자');
  expect(slide.restart).toBeCloseTo(slide.mid, 0);
  expect(slide.nextDuration).toBe(240);
  await expect(indicator).toBeHidden();
  const calendar = group.getByRole('button', {name:'캘린더'});
  await expect(calendar).not.toHaveCSS('border-color','rgba(0, 0, 0, 0)');
  await expect(calendar).toHaveCSS('background-color',slide.movingFill);

  const change = (value, props) => group.evaluate((root, {value, props}) => {
    window.showView(value, props);
    return root.getAnimations({subtree:true}).map(a => a.transitionProperty);
  }, {value, props});
  expect(await change('격자', {motion:false, motionDuration:240})).toEqual([]);
  expect(await change('목록', {motionDuration:0})).toEqual([]);
  for (const motionDuration of [-1, NaN, Infinity]) {
    await change('목록', {motionDuration});
    await expect(indicator).toHaveCSS('transition-duration','0.12s, 0.12s');
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  expect(await change('캘린더', {motionDuration:240})).toEqual([]);
  await expect(indicator).toBeHidden();
  await expect(group.getByRole('button', {name:'캘린더'})).toHaveAttribute('aria-pressed','true');
});

test('Tree styles its branches and item states with the public stylesheet', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const markup = renderToStaticMarkup(h(C.Tree, {
    label: '프로젝트 탐색',
    variant: 'category',
    className: 'project-tree',
    defaultExpanded: ['branch'],
    defaultValue: 'selected',
    items: [{value:'category', label:'업무 공간', children:[
      {value:'branch', label:'프로젝트', children:[
        {value:'selected', label:'ProjectDocumentationArchiveForDesignSystemsAndComponents'},
        {value:'disabled', label:'보관된 프로젝트', disabled:true},
      ]},
      {value:'disabled-branch', label:'준비 중', disabled:true, children:[
        {value:'child', label:'하위 항목'},
      ]},
    ]}],
  }));
  await mount(page, testInfo, markup, addPublicStyles);
  await page.locator('head').evaluate(head => {
    const viewport = head.ownerDocument.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    head.append(viewport);
  });

  const tree = page.getByRole('tree', {name:'프로젝트 탐색'});
  const branch = tree.locator('.idsTree-summary').first();
  const selected = tree.locator('.idsTree-item[aria-current="true"]');
  const disabled = tree.getByRole('treeitem', {name:'보관된 프로젝트'});
  await expect(tree).toHaveClass(/\bidsTree-root\b.*\bidsTree-category\b.*\bproject-tree\b/);
  // The category label names its group instead of being a heading inside the tree.
  await expect(tree.getByRole('group', {name:'업무 공간', exact:true})).toHaveCount(1);
  await expect(tree.locator('.idsTree-categoryLabel', {hasText:'업무 공간'})).toHaveCSS('font-size', '12px');
  await expect(branch).toHaveCSS('min-height', '36px');
  await expect(branch.locator('.idsTree-indicator')).toHaveCSS('transform', 'matrix(-1, 0, 0, -1, 0, 0)');
  await expect(selected).toHaveCSS('border-inline-start-color', await selected.evaluate(element => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--ids-primary)';
    element.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }));
  await expect(disabled).toHaveAttribute('aria-disabled', 'true');
  await expect(disabled).toHaveCSS('cursor', 'not-allowed');
  await expect(tree.locator('.idsTree-summary[aria-disabled="true"]')).toHaveCSS('cursor', 'not-allowed');
  expect(await tree.evaluate(element => element.scrollWidth)).toBeLessThanOrEqual(
    await tree.evaluate(element => element.clientWidth),
  );
  // The tree is one tab stop that enters at the current item; arrow keys move within it.
  await expect(tree.locator('[tabindex="0"]')).toHaveCount(1);
  await page.keyboard.press('Tab');
  await expect(selected).toBeFocused();
  await expect(selected).toHaveCSS('outline-style', 'solid');
  await branch.focus();
  await expect(branch).toHaveCSS('outline-style', 'solid');
  await tree.locator('.idsTree-summary[aria-disabled="true"]').focus();
  await expect(tree.locator('.idsTree-summary[aria-disabled="true"]')).toBeFocused();
});

test('Select uses shared sizes and styles its states with the public stylesheet', {tag:['@theme','@mobile','@smoke']}, async ({page},testInfo) => {
  const options = [{value:'one', label:'디자인'}];
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    h(C.Select, {options, label:'담당 팀', size:'sm', className:'team-select', error:'팀을 선택하세요', popupStrategy:'fixed'}),
    h(C.SearchSelect, {options, label:'팀 검색', size:'lg', disabled:true}),
    h(C.MultiSelect, {options, label:'참여 팀', presentation:'inline', defaultValue:['one']}),
  ));
  await mount(page, testInfo, markup, addPublicStyles);

  const trigger = page.getByRole('combobox', {name:/^담당 팀:/});
  // className is on the outer field; the size stays on the selection area inside it.
  const field = page.locator('.team-select');
  await expect(field).toHaveClass(/\bidsSelect-field\b/);
  const root = field.locator('.idsSelect-root');
  await expect(root).toHaveAttribute('data-size','sm');
  await expect(trigger).toHaveCSS('height','32px');
  await expect(root.locator('.idsSelect-popup')).toBeHidden();
  await expect(trigger).toHaveAccessibleDescription('팀을 선택하세요');
  await page.keyboard.press('Tab');
  await expect(trigger).toBeFocused();
  await expect(trigger).not.toHaveCSS('box-shadow','none');

  const search = page.getByRole('combobox', {name:'팀 검색'});
  await expect(search).toBeDisabled();
  await expect(search.locator('..')).toHaveCSS('height','40px');
  await expect(search.locator('..')).not.toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  const tags = page.getByRole('group', {name:'참여 팀 선택 항목'});
  await expect(tags.locator('.idsSelect-tag')).toHaveCSS('height','24px');
  await expect(tags.getByRole('button', {name:'디자인 제거'})).toHaveClass('idsChip-remove');
  await expect(tags.locator('.idsSelect-metrics button:enabled')).toHaveCount(0);
  expect(await tags.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
});

test('FileUpload styles its controls and states with the public stylesheet', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  await mount(page, testInfo, '<div id="upload-fixture"></div>', addPublicStyles);
  const bundle = buildSync({
    stdin: {
      contents: `
        import {createElement as h, Fragment} from 'react';
        import {createRoot} from 'react-dom/client';
        import {FileUpload} from './dist/index.js';
        createRoot(document.getElementById('upload-fixture')).render(h(Fragment, null,
          h('form', null, h(FileUpload, {id:'attachment', name:'attachment', className:'attachment-field',
            classNames:{input:'attachment-input'}, label:'첨부 파일', labelPosition:'left',
            triggerLabel:'PDF 찾기', required:true, multiple:true, accept:'.pdf',
            helperText:'PDF 파일을 선택하세요.',
            onFilesChange: files => document.getElementById('upload-fixture').dataset.fileCount = String(files.length)})),
          h(FileUpload, {id:'disabled-attachment', label:'비활성 첨부 파일', disabled:true}),
          h(FileUpload, {id:'rejected-attachment', label:'반려된 첨부 파일', hideLabel:true,
            helperText:'파일을 선택하세요.', error:'다른 파일을 첨부하세요.'}),
        ));
      `,
      resolveDir: resolve(__dirname, '../packages/react'),
    },
    bundle: true,
    write: false,
  });
  await page.locator('head').evaluate(head => {
    const viewport = head.ownerDocument.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    head.append(viewport);
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});

  const label = page.locator('label[for="attachment"]');
  const input = page.locator('#attachment');
  const root = page.locator('.attachment-field');
  const dropzone = root.locator('.idsFileUpload-dropzone');
  const trigger = root.locator('.idsFileUpload-trigger');
  await expect(root).toHaveClass(/\bidsField-horizontal\b/);
  await expect(label).toHaveClass('idsField-label');
  await expect(label.locator('.idsField-required')).toHaveText('필수');
  await expect(input).toHaveAccessibleName('첨부 파일');
  await expect(input).toHaveAccessibleDescription('PDF 파일을 선택하세요.');
  await expect(input).toHaveAttribute('required', '');
  expect(await input.evaluate(element => element.validity.valueMissing)).toBe(true);
  await expect(input).toHaveClass(/\battachment-input\b/);
  await expect(trigger).toHaveText('PDF 찾기');
  await expect(trigger).toHaveCSS('min-height', '36px');
  await page.keyboard.press('Tab');
  await expect(input).toBeFocused();
  await expect(trigger).toHaveCSS('outline-style', 'solid');
  const [keyboardChooser] = await Promise.all([page.waitForEvent('filechooser'), input.press('Enter')]);
  expect(await keyboardChooser.element().getAttribute('id')).toBe('attachment');
  const [pointerChooser] = await Promise.all([page.waitForEvent('filechooser'), trigger.click()]);
  expect(await pointerChooser.element().getAttribute('id')).toBe('attachment');
  const disabled = page.getByLabel('비활성 첨부 파일', {exact:true});
  await expect(disabled).toBeDisabled();
  await expect(disabled.locator('..')).toHaveCSS('cursor', 'not-allowed');
  const rejected = page.getByLabel('반려된 첨부 파일', {exact:true});
  await expect(page.locator('label[for="rejected-attachment"]')).toHaveCSS('width', '1px');
  await expect(rejected).toHaveAttribute('aria-invalid', 'true');
  await expect(rejected).toHaveAccessibleDescription('다른 파일을 첨부하세요.');

  const idleBackground = await dropzone.evaluate(element => getComputedStyle(element).backgroundColor);
  const longName = `${'long'.repeat(32)}.pdf`;
  const dataTransfer = await page.evaluateHandle((fileName) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['guide'], fileName, {type:'application/pdf'}));
    transfer.items.add(new File(['second'], 'second.pdf', {type:'application/pdf'}));
    return transfer;
  }, longName);
  const dragHint = page.getByText('마우스를 놓으면 파일이 업로드 됩니다.', {exact:true});
  await expect(dragHint).toHaveCount(0);
  await page.locator('.idsFileUpload-dropzone').filter({has:disabled}).dispatchEvent('dragover', {dataTransfer});
  await expect(dragHint).toHaveCount(0);
  await dropzone.dispatchEvent('dragover', {dataTransfer});
  await expect(dragHint).toBeVisible();
  await expect(trigger).toHaveCSS('opacity', '0');
  const accent = await dropzone.evaluate(element => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--ids-text-accent)';
    element.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  await expect(dragHint).toHaveCSS('color', accent);
  const hintBounds = await dragHint.boundingBox();
  const triggerBounds = await trigger.boundingBox();
  expect(hintBounds.y + hintBounds.height / 2).toBeCloseTo(triggerBounds.y + triggerBounds.height / 2, 0);
  await dropzone.dispatchEvent('dragleave', {dataTransfer});
  await expect(dragHint).toHaveCount(0);
  await expect(trigger).toHaveCSS('opacity', '1');
  await dropzone.dispatchEvent('dragover', {dataTransfer});
  await expect(dropzone).not.toHaveCSS('background-color', idleBackground);
  await dropzone.dispatchEvent('drop', {dataTransfer});
  await expect(dragHint).toHaveCount(0);
  await expect(trigger).toHaveCSS('opacity', '1');
  await expect(dropzone).toHaveCSS('background-color', idleBackground);
  const formFileNames = () => input.evaluate(element =>
    new FormData(element.form).getAll(element.name).map(file => file.name));
  await expect.poll(formFileNames).toEqual([longName, 'second.pdf']);
  const list = dropzone.getByRole('list', {name:'선택한 파일'});
  const divider = dropzone.locator('.idsDivider-root');
  await expect(list.getByRole('listitem')).toHaveCount(2);
  const dropBounds = await dropzone.boundingBox();
  const pickerBounds = await dropzone.locator('.idsFileUpload-picker').boundingBox();
  const listBounds = await list.boundingBox();
  if (testInfo.project.use.isMobile) {
    // The 320px fixture stacks the list below the picker, without a vertical divider.
    await expect(divider).toBeHidden();
    expect(listBounds.y).toBeGreaterThan(pickerBounds.y + pickerBounds.height);
    expect(listBounds.x).toBe(pickerBounds.x);
    expect(listBounds.width).toBe(pickerBounds.width);
  } else {
    await expect(divider).toBeVisible();
    expect(await divider.evaluate(element => getComputedStyle(element, '::before').borderInlineStartWidth)).toBe('1px');
    const dividerBounds = await divider.boundingBox();
    expect(dividerBounds.x).toBeGreaterThanOrEqual(pickerBounds.x + pickerBounds.width);
    expect(listBounds.x).toBeGreaterThanOrEqual(dividerBounds.x + dividerBounds.width);
    expect(listBounds.width).toBeLessThan(pickerBounds.width);
  }
  expect(listBounds.x + listBounds.width).toBeLessThan(dropBounds.x + dropBounds.width);
  expect(listBounds.y).toBeGreaterThan(dropBounds.y);
  expect(listBounds.y + listBounds.height).toBeLessThan(dropBounds.y + dropBounds.height);
  await expect(list).toHaveCSS('border-top-width', '0px');
  await expect(list).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await list.dispatchEvent('dragover', {dataTransfer});
  await expect(dragHint).toBeVisible();
  await list.dispatchEvent('drop', {dataTransfer});
  await expect(dragHint).toHaveCount(0);
  expect(await root.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  const removeFirst = list.getByRole('button', {name:`${longName} 제거`});
  await expect(removeFirst).toHaveClass(/\bidsButton-danger\b/);
  await expect(removeFirst.locator('svg')).toBeVisible();
  await removeFirst.click();
  await expect(input).toBeFocused();
  await expect.poll(formFileNames).toEqual(['second.pdf']);
  await expect(page.locator('#upload-fixture')).toHaveAttribute('data-file-count', '1');
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await list.getByRole('button', {name:'second.pdf 제거'}).click();
  await expect(input).toHaveValue('');
  await expect(list).toHaveCount(0);
  await expect(divider).toHaveCount(0);

  await input.setInputFiles({name:'notes.txt', mimeType:'text/plain', buffer:Buffer.from('unsupported')});
  await expect(input).toHaveAccessibleDescription('지원하지 않는 파일 형식입니다.');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(root.getByText('PDF 파일을 선택하세요.')).toHaveCount(0);
  const error = root.locator('.idsField-body > .idsField-error');
  await expect(error).toHaveAttribute('role', 'alert');
  await expect(error).toHaveCSS('font-size', '12px');
  const danger = await error.evaluate(element => {
    const probe = element.ownerDocument.createElement('span');
    probe.style.color = 'var(--ids-text-danger)';
    element.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  await expect(error).toHaveCSS('color', danger);
  await input.setInputFiles({name:'guide.pdf', mimeType:'application/pdf', buffer:Buffer.from('guide')});
  await expect(input).toHaveAccessibleDescription('PDF 파일을 선택하세요.');
  await expect(error).toHaveCount(0);
});

test('DropdownMenu styles and navigates items with only the public stylesheet', {tag:['@theme','@mobile','@smoke']}, async ({page},testInfo) => {
  await mount(page, testInfo, '<div id="dropdown-fixture"></div>', addPublicStyles);
  await page.locator('head').evaluate(head => {
    const viewport = head.ownerDocument.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    head.append(viewport);
  });
  const bundle = buildSync({
    stdin: {
      contents: `
        import {createElement as h, Fragment} from 'react';
        import {createRoot} from 'react-dom/client';
        import {Button, DropdownMenu, DropdownMenuDivider, DropdownMenuItem} from './dist/index.js';
        import {TrashIcon} from './dist/icons/index.js';
        const renderMenu = (name, size) => h(DropdownMenu, {
          key:name, trigger:h(Button, null, name), label:name + ' 메뉴', size, placement:'bottom-end', onSelect() {},
        },
          h(DropdownMenuItem, {value:'edit'}, '편집'),
          h(DropdownMenuItem, {value:'share', disabled:true}, '공유'),
          h(DropdownMenuDivider),
          h(DropdownMenuItem, {value:'delete', color:'danger', icon:h(TrashIcon)}, '삭제'),
        );
        createRoot(document.getElementById('dropdown-fixture')).render(h(Fragment, null,
          renderMenu('작업'), ...['sm', 'md', 'lg'].map(size => renderMenu(size, size)),
        ));
      `,
      resolveDir: resolve(__dirname, '../packages/react'),
    },
    bundle: true,
    write: false,
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});

  const trigger = page.getByRole('button', {name:'작업', exact:true});
  const menu = page.getByRole('menu', {name:'작업 메뉴', exact:true, includeHidden:true});
  await expect(menu).toBeHidden();
  await trigger.press('ArrowDown');
  await expect(menu).toBeVisible();
  await expect(menu).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(menu).not.toHaveCSS('box-shadow', 'none');
  const edit = menu.getByRole('menuitem', {name:'편집'});
  const disabled = menu.getByRole('menuitem', {name:'공유'});
  const danger = menu.getByRole('menuitem', {name:'삭제'});
  await expect(edit).toBeFocused();
  await menu.evaluate(el => el.style.setProperty('--ids-control-radius', '12px'));
  await expect(edit).toHaveCSS('border-radius', '11px 11px 0px 0px');
  await expect(disabled).toHaveCSS('border-radius', '0px');
  await expect(danger).toHaveCSS('border-radius', '0px 0px 11px 11px');
  await expect(edit).toHaveCSS('min-height', '36px');
  await expect(edit).toHaveCSS('padding-block', '8px');
  await expect(edit).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(disabled).toBeDisabled();
  await expect(menu.getByRole('separator')).toBeVisible();
  const itemColors = await menu.getByRole('menuitem').evaluateAll(items => items.map(item => getComputedStyle(item).color));
  expect(new Set(itemColors).size).toBe(3);
  await expect(danger.locator('[aria-hidden="true"]').first()).toHaveCSS('color', itemColors[2]);
  const popup = await menu.evaluate(node => getComputedStyle(node).backgroundColor);
  expect(textContrast(itemColors[2], popup), 'delete on the popup').toBeGreaterThanOrEqual(4.5);
  await page.keyboard.press('ArrowDown');
  await expect(danger).toBeFocused();
  const focused = await danger.evaluate(node => {
    const {color, backgroundColor} = getComputedStyle(node);
    return {color, backgroundColor};
  });
  expect(focused.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  expect(textContrast(focused.color, focused.backgroundColor), 'focused delete').toBeGreaterThanOrEqual(4.5);

  const width = await page.evaluate(() => window.innerWidth);
  if (testInfo.project.use.isMobile) expect(width).toBe(320);
  const bounds = await menu.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();

  for (const [density, minHeight, padding] of [['sm', '32px', '4px'], ['md', '36px', '8px'], ['lg', '40px', '12px']]) {
    const densityTrigger = page.getByRole('button', {name:density, exact:true});
    expect((await densityTrigger.boundingBox()).height).toBe((await trigger.boundingBox()).height);
    await densityTrigger.press('ArrowDown');
    const densityMenu = page.getByRole('menu', {name:`${density} 메뉴`, exact:true});
    const itemStyles = await densityMenu.getByRole('menuitem').evaluateAll(items => items.map(item => {
      const style = getComputedStyle(item);
      return {minHeight:style.minHeight, padding:style.paddingBlock};
    }));
    expect(itemStyles).toEqual(Array.from({length:3}, () => ({minHeight, padding})));
    await page.keyboard.press('Escape');
    await expect(densityTrigger).toBeFocused();
  }
});

test('Select and DropdownMenu rows reach the popup border while search keeps its inset', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  await mount(page, testInfo, '<div id="popup-inset-fixture" style="display:grid;gap:16px"></div>', addPublicStyles);
  await page.locator('head').evaluate(head => {
    const viewport = head.ownerDocument.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    head.append(viewport);
  });
  const bundle = buildSync({
    stdin: {
      contents: `
        import {createElement as h, Fragment} from 'react';
        import {createRoot} from 'react-dom/client';
        import {Button, DataGrid, DropdownMenu, DropdownMenuDivider, DropdownMenuItem, MultiSelect, SearchSelect, Select} from './dist/index.js';
        const options = [{value:'design', label:'디자인'}, {value:'development', label:'개발'}, {value:'planning', label:'서비스 기획'}];
        createRoot(document.getElementById('popup-inset-fixture')).render(h(Fragment, null,
          h(Select, {label:'담당 팀', options, defaultValue:'design'}),
          h('div', {style:{width:'240.5px'}}, h(Select, {label:'소수 폭 팀', options, defaultValue:'design'})),
          h(SearchSelect, {label:'검색 팀', options, defaultValue:'development'}),
          h(MultiSelect, {label:'체크 팀', options, searchable:true, defaultValue:['design']}),
          h(MultiSelect, {label:'태그 팀', options, searchable:true, presentation:'inline', defaultValue:['design']}),
          ...['sm', 'md', 'lg'].map(size => h(DropdownMenu, {
            key:size, trigger:h(Button, null, size + ' 작업'), label:size + ' 메뉴', size, onSelect() {},
          },
            h(DropdownMenuItem, {value:'edit'}, '편집'),
            h(DropdownMenuDivider),
            h(DropdownMenuItem, {value:'delete', color:'danger'}, '삭제'),
          )),
          h(DataGrid, {
            label:'팝업 그리드', rows:[{id:'one', name:'프로젝트', team:'a'}], getRowId:row => row.id,
            columns:[
              {id:'name', header:'이름', accessor:row => row.name, width:140},
              {id:'team', header:'팀', accessor:row => row.team, filter:'select', width:120,
                filterOptions:[{value:'a', label:'프로덕트 디자인'}, {value:'b', label:'플랫폼 개발'}]},
            ],
          }),
        ));
      `,
      resolveDir: resolve(__dirname, '../packages/react'),
    },
    bundle: true,
    write: false,
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});

  const measure = (popup, rowSelector) => popup.evaluate((element, rowSelector) => {
    const rect = node => {
      const {top, right, bottom, left} = node.getBoundingClientRect();
      return {top, right, bottom, left};
    };
    // client* values are rounded to integers, so derive the padding box from the fractional border box.
    const bounds = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const inner = {
      top:bounds.top + parseFloat(style.borderTopWidth),
      left:bounds.left + parseFloat(style.borderLeftWidth),
      right:bounds.right - parseFloat(style.borderRightWidth),
      bottom:bounds.bottom - parseFloat(style.borderBottomWidth),
    };
    const search = element.querySelector('.idsSelect-popupSearch');
    const list = element.querySelector('.idsSelect-options');
    return {
      padding:style.padding,
      width:bounds.width,
      inner,
      rows:[...element.querySelectorAll(rowSelector)].map(rect),
      separator:element.querySelector('[role="separator"]') && rect(element.querySelector('[role="separator"]')),
      search:search && rect(search),
      horizontalOverflow:element.scrollWidth > element.clientWidth || (!!list && list.scrollWidth > list.clientWidth),
    };
  }, rowSelector);
  const expectRowsFill = ({inner, rows}, {top = true} = {}) => {
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.left).toBeCloseTo(inner.left, 0);
      expect(row.right).toBeCloseTo(inner.right, 0);
    }
    if (top) expect(rows[0].top).toBeCloseTo(inner.top, 0);
    expect(rows.at(-1).bottom).toBeCloseTo(inner.bottom, 0);
  };

  const single = page.getByRole('combobox', {name:/^담당 팀:/});
  await single.focus();
  await single.press('ArrowDown');
  const singlePopup = page.locator('.idsSelect-popup').filter({has:page.getByRole('listbox', {name:'담당 팀'})});
  await expect(singlePopup).toBeVisible();
  const singleGeometry = await measure(singlePopup, '.idsSelect-option');
  expect(singleGeometry.padding).toBe('0px');
  expectRowsFill(singleGeometry);
  expect(singleGeometry.horizontalOverflow).toBe(false);
  const singleTrigger = await single.boundingBox();
  const singleBox = await singlePopup.boundingBox();
  expect(singleBox.y - (singleTrigger.y + singleTrigger.height)).toBeCloseTo(6, 0);
  const option = singlePopup.getByRole('option').first();
  await expect(option).toHaveCSS('min-height', '36px');
  await expect(option).toHaveCSS('padding-block', '8px');
  await expect(option).toHaveCSS('padding-inline', '12px');
  await expect(singlePopup.locator('.idsSelect-option[data-active]')).toHaveCount(1);
  await expect(singlePopup.locator('.idsSelect-option[data-active]')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await page.keyboard.press('Escape');
  await expect(singlePopup).toBeHidden();

  // A half-pixel anchor width gives the popup a fractional width on every platform.
  await page.getByRole('combobox', {name:/^소수 폭 팀:/}).click();
  const fractionalPopup = page.locator('.idsSelect-popup').filter({has:page.getByRole('listbox', {name:'소수 폭 팀', exact:true})});
  await expect(fractionalPopup).toBeVisible();
  const fractionalGeometry = await measure(fractionalPopup, '.idsSelect-option');
  expect(fractionalGeometry.width % 1).toBeCloseTo(0.5, 2);
  expect(fractionalGeometry.padding).toBe('0px');
  expectRowsFill(fractionalGeometry);
  expect(fractionalGeometry.horizontalOverflow).toBe(false);
  await page.keyboard.press('Escape');
  await expect(fractionalPopup).toBeHidden();

  const searchSelect = page.getByRole('combobox', {name:'검색 팀', exact:true});
  await searchSelect.click();
  const searchSelectPopup = page.locator('.idsSelect-popup').filter({has:page.getByRole('listbox', {name:'검색 팀', exact:true})});
  await expect(searchSelectPopup).toBeVisible();
  const searchSelectGeometry = await measure(searchSelectPopup, '.idsSelect-option');
  expect(searchSelectGeometry.padding).toBe('0px');
  expect(searchSelectGeometry.search).toBeNull();
  expectRowsFill(searchSelectGeometry);
  expect(searchSelectGeometry.horizontalOverflow).toBe(false);
  const searchControl = await searchSelect.locator('..').boundingBox();
  const searchSelectBox = await searchSelectPopup.boundingBox();
  expect(searchSelectBox.y - (searchControl.y + searchControl.height)).toBeCloseTo(6, 0);
  const searchActive = searchSelectPopup.locator('.idsSelect-option[data-active]');
  await expect(searchActive).toHaveCount(1);
  await expect(searchActive).toHaveCSS('min-height', '36px');
  await expect(searchActive).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await page.keyboard.press('Escape');
  await expect(searchSelectPopup).toBeHidden();

  for (const name of ['체크 팀', '태그 팀']) {
    await page.getByRole('combobox', {name:new RegExp(`^${name}:`)}).click();
    const popup = page.locator('.idsSelect-popup').filter({has:page.getByRole('listbox', {name})});
    await expect(popup).toBeVisible();
    await expect(popup.getByRole('combobox', {name:`${name} 검색`})).toBeVisible();
    const geometry = await measure(popup, '.idsSelect-option');
    expect(geometry.padding).toBe('0px');
    expectRowsFill(geometry, {top:false});
    expect(geometry.search.top - geometry.inner.top).toBeCloseTo(8, 0);
    expect(geometry.search.left - geometry.inner.left).toBeCloseTo(8, 0);
    expect(geometry.inner.right - geometry.search.right).toBeCloseTo(8, 0);
    expect(geometry.rows[0].top - geometry.search.bottom).toBeCloseTo(8, 0);
    expect(geometry.horizontalOverflow).toBe(false);
    await page.keyboard.press('Escape');
    await expect(popup).toBeHidden();
  }

  for (const [density, minHeight] of [['sm', '32px'], ['md', '36px'], ['lg', '40px']]) {
    const trigger = page.getByRole('button', {name:`${density} 작업`, exact:true});
    await trigger.press('ArrowDown');
    const menu = page.getByRole('menu', {name:`${density} 메뉴`, exact:true});
    await expect(menu.getByRole('menuitem', {name:'편집'})).toBeFocused();
    const geometry = await measure(menu, '[role="menuitem"]');
    expect(geometry.padding).toBe('0px');
    expectRowsFill(geometry);
    expect(geometry.separator.left).toBeCloseTo(geometry.inner.left, 0);
    expect(geometry.separator.right).toBeCloseTo(geometry.inner.right, 0);
    expect(geometry.separator.top - geometry.rows[0].bottom).toBeCloseTo(4, 0);
    expect(geometry.rows[1].top - geometry.separator.bottom).toBeCloseTo(4, 0);
    await expect(menu.getByRole('menuitem', {name:'편집'})).toHaveCSS('min-height', minHeight);
    await expect(menu.getByRole('menuitem', {name:'편집'})).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  }

  const grid = page.getByRole('group', {name:'팝업 그리드', exact:true});
  for (const name of ['팀 필터', '페이지당 행 수']) {
    await grid.getByRole('combobox', {name:new RegExp(`^${name}:`)}).click();
    const popup = page.locator('.idsSelect-popup').filter({has:page.getByRole('listbox', {name})});
    await expect(popup).toBeVisible();
    const geometry = await measure(popup, '.idsSelect-option');
    expectRowsFill(geometry);
    expect(geometry.horizontalOverflow).toBe(false);
    const clipped = await popup.locator('.idsSelect-optionLabel').evaluateAll(labels =>
      labels.some(label => label.scrollWidth > label.clientWidth || label.getBoundingClientRect().right > label.closest('.idsSelect-popup').getBoundingClientRect().right));
    expect(clipped).toBe(false);
    await page.keyboard.press('Escape');
    await expect(popup).toBeHidden();
  }
});

test('Select variants draw invalid borders and focus rings from aria-invalid', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const options = [{value:'one', label:'디자인'}];
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    h(C.Select, {options, label:'기본 선택'}),
    h(C.SearchSelect, {options, label:'검색 선택'}),
    h(C.MultiSelect, {options, label:'태그 선택', presentation:'inline'}),
  ));
  await mount(page, testInfo, markup, addPublicStyles);
  const danger = await page.locator('#cases').evaluate(element => {
    element.style.color = 'var(--ids-border-danger)';
    return getComputedStyle(element).color;
  });

  for (const [name, grouped] of [['기본 선택', false], ['검색 선택', true], ['태그 선택', true]]) {
    const control = page.getByRole('combobox', {name:new RegExp(`^${name}(?::|$)`)});
    const frame = grouped ? control.locator('..') : control;
    await expect(frame).not.toHaveCSS('border-color', danger);
    await control.evaluate(element => element.setAttribute('aria-invalid','true'));
    await expect(frame).toHaveCSS('border-color', danger);
    await control.focus();
    const ring = await frame.evaluate((element, group) =>
      getComputedStyle(element, group ? '::after' : null).boxShadow, grouped);
    expect(ring).toContain(danger);
    await control.blur();
    await control.evaluate(element => element.setAttribute('aria-invalid','false'));
    await expect(frame).not.toHaveCSS('border-color', danger);
  }
});

test('public component families own their typography and geometry without document CSS', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const fixture = renderCases();
  await mount(page,testInfo,fixture.markup);
  const font = await page.evaluate(() => {
    const probe=document.createElement('span');probe.style.fontFamily='var(--ids-font-family-body)';document.body.append(probe);
    const font=getComputedStyle(probe).fontFamily;probe.remove();return font;
  });
  // An undefined package font would make the probe inherit the host font and hide the check below.
  expect(font).not.toBe('Georgia, serif');
  expect(font).toMatch(/, sans-serif$/);
  // The variable face covers its weight axis, so medium and bold text are not synthesized.
  const variableWeights = await page.evaluate(() => [...document.fonts]
    .filter(face => face.family.replace(/"/g, '') === 'Pretendard Variable').map(face => face.weight));
  expect(variableWeights).toEqual(['45 930']);
  const broken = await page.evaluate(({cases,font}) => cases.flatMap(({name,selector}) => {
    const element = document.querySelector(`[data-case="${name}"] ${selector}`);
    if (!element) return [`${name}: missing root`];
    const style = getComputedStyle(element), bounds = element.getBoundingClientRect();
    const errors = [];
    if (style.fontFamily !== font) errors.push(`${name}: inherits host font ${style.fontFamily}`);
    if (style.boxSizing !== 'border-box') errors.push(`${name}: missing component box sizing`);
    if (bounds.width <= 0 || bounds.height <= 0) errors.push(`${name}: empty geometry`);
    return errors;
  }), {cases:fixture.cases,font});
  expect(broken).toEqual([]);
  await expect(page.locator('#host')).toHaveCSS('font-family','Georgia, serif');
  await expect(page.locator('#host')).toHaveCSS('font-size','18px');
});

test('surfaces and handles follow changes to the shared corner radius', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const extra = renderToStaticMarkup(h(React.Fragment,null,
    h(C.Splitter,{label:'목록 너비',start:'목록',end:'상세'}),
    h(C.CodeBlock,{language:'js',code:'const value = 1;'}),
  ));
  await mount(page,testInfo,renderCases().markup + extra,addPublicStyles);
  const surfaces = [
    '.idsFileUpload-dropzone', '.idsTooltip-content',
    '.idsAlert-root', '.idsToast-root', '.idsSlides-root', '.idsCodeBlock-root',
    '.idsStepper-counter', '.idsSegmentedProgress-segment',
  ];
  for (const radius of [0, 6, 12, 0]) {
    await page.evaluate(value => document.documentElement.style.setProperty('--ids-control-radius', value+'px'), radius);
    for (const selector of surfaces) {
      await expect(page.locator(selector).first()).toHaveCSS('border-radius', radius+'px');
    }
    const inner = Math.max(0, radius - 1) + 'px';
    await expect(page.locator('.idsCodeBlock-header')).toHaveCSS('border-top-left-radius', inner);
    await expect(page.locator('.idsCodeBlock-body')).toHaveCSS('border-bottom-right-radius', inner);
    await expect(page.locator('.idsSplitter-handle')).toHaveCSS('width', '24px');
  }
});

test('the Splitter handle draws its line and bar and hides a collapsed panel with the public stylesheet', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const markup = ['ltr','rtl'].map(dir => renderToStaticMarkup(h('div',{dir,style:{width:240}},
    h(C.Splitter,{label:dir,start:'목록',end:'상세'}),
    h(C.Splitter,{label:dir+' 접힘',defaultCollapsed:'start',start:'목록',end:'상세'}),
  ))).join('');
  await mount(page,testInfo,markup,addPublicStyles);
  // An app reset that sets display on every div must not show the collapsed panel.
  await page.addStyleTag({content:'div { display: block; }'});
  const measured = await page.locator('[role="separator"]').evaluateAll(handles => handles.map(handle => {
    const style = getComputedStyle(handle), bar = getComputedStyle(handle,'::before');
    const box = handle.getBoundingClientRect(), root = handle.parentElement.getBoundingClientRect();
    return {
      line:[style.borderLeftWidth, style.borderRightWidth, style.borderInlineStartStyle],
      box:[box.width, box.height >= 32], bar:[bar.width, bar.height, bar.borderRadius],
      offset:Math.round((style.direction === 'rtl' ? root.right - box.right : box.left - root.left)),
      panels:[handle.previousElementSibling, handle.nextElementSibling].map(panel => panel.getBoundingClientRect().width),
    };
  }));
  const shape = {box:[24, true], bar:['4px','32px','2px']};
  const line = dir => dir === 'ltr' ? ['1px','0px','dashed'] : ['0px','1px','dashed'];
  expect(measured).toEqual(['ltr','rtl'].flatMap(dir => [
    {...shape, line:line(dir), offset:108, panels:[108,108]},
    {...shape, line:line(dir), offset:0, panels:[0,216]},
  ]));
});

test('field actions round only the corners along the outer edge', {tag:['@theme','@mobile']}, async ({page,isMobile},testInfo) => {
  const extra = renderToStaticMarkup(h(React.Fragment,null,
    h(C.TextField,{label:'검색',defaultValue:'작업',clearable:true}),
    h(C.SearchSelect,{label:'팀',options:[{value:'one',label:'개발'}],defaultValue:'one',clearable:true}),
  ));
  await mount(page,testInfo,renderCases().markup + extra,addPublicStyles);
  await page.locator('main').evaluate(el => el.style.setProperty('--ids-control-radius', '12px'));
  const actions = page.locator('.idsField-group > .idsField-action:last-child, .idsSelect-inlineTrigger');
  const steps = page.locator('.idsNumberField-step');
  for (const dir of ['ltr','rtl']) {
    await page.locator('main').evaluate((el,dir) => el.dir = dir, dir);
    const end = dir === 'ltr' ? 'right' : 'left';
    const start = dir === 'ltr' ? 'left' : 'right';
    for (const action of await actions.all()) {
      await expect(action).toHaveCSS('border-top-'+end+'-radius', '11px');
      await expect(action).toHaveCSS('border-bottom-'+end+'-radius', '11px');
      await expect(action).toHaveCSS('border-top-'+start+'-radius', '0px');
    }
    await expect(steps.first()).toHaveCSS('border-top-'+end+'-radius', '11px');
    await expect(steps.first()).toHaveCSS('border-bottom-'+end+'-radius', isMobile ? '11px' : '0px');
    await expect(steps.last()).toHaveCSS('border-bottom-'+end+'-radius', isMobile ? '0px' : '11px');
  }
});

test('Pagination styles page controls with only the public stylesheet', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    ...[1, 50, 100].map(current => h(C.Pagination, {
      key:current, page:current, pageCount:100, onPageChange:() => {},
      'aria-label':`목록 ${current}`, className:'custom-pagination',
    })),
  ));
  await mount(page, testInfo, markup, addPublicStyles);

  const first = page.getByRole('navigation', {name:'목록 1', exact:true});
  if (testInfo.project.use.isMobile) {
    await page.evaluate(() => {
      const viewport = document.createElement('meta');
      viewport.name = 'viewport';
      viewport.content = 'width=device-width, initial-scale=1';
      document.head.append(viewport);
    });
    await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(320);
  }
  await expect(first).toHaveClass('idsPagination-root custom-pagination');
  await expect(first.getByRole('button', {name:'이전'})).toBeDisabled();
  const current = first.getByRole('button', {name:'1페이지'});
  await expect(current).toHaveAttribute('aria-current', 'page');
  await expect(current).toHaveCSS('height', '36px');
  await expect(current).toHaveCSS('font-weight', '600');
  await expect(current).not.toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
  await page.keyboard.press('Tab');
  await expect(current).toBeFocused();
  await expect(current).not.toHaveCSS('box-shadow', 'none');
  if (!testInfo.project.use.isMobile) {
    const next = first.getByRole('button', {name:'다음'});
    const background = await next.evaluate(element => getComputedStyle(element).backgroundColor);
    await next.hover();
    await expect(next).not.toHaveCSS('background-color', background);
  }

  const middle = page.getByRole('navigation', {name:'목록 50', exact:true});
  const fits = await middle.evaluate(element => element.scrollWidth <= element.clientWidth);
  expect(fits).toBe(true);
  const last = page.getByRole('navigation', {name:'목록 100', exact:true});
  await expect(last.getByRole('button', {name:'다음'})).toBeDisabled();
});

test('Stepper styles its stages and connectors with only the public stylesheet', {tag:['@theme','@mobile']}, async ({page, isMobile},testInfo) => {
  const markup = renderToStaticMarkup(h(C.Stepper, {
    'aria-label':'프로젝트 생성 단계',
    className:'project-steps',
    steps:['기본 정보','팀원 초대','검토'],
    currentStep:1,
  }));
  await mount(page, testInfo, markup, addPublicStyles);

  const stepper = page.getByRole('list', {name:'프로젝트 생성 단계'});
  await expect(stepper).toHaveClass(/\bproject-steps\b/);
  await expect(stepper).toHaveCSS('flex-direction', isMobile ? 'column' : 'row');
  await expect(stepper).toHaveCSS('margin-top', '0px');
  const items = stepper.getByRole('listitem');
  const current = items.filter({hasText:'팀원 초대'});
  const completeCounter = items.nth(0).locator('.idsStepper-counter');
  const currentCounter = current.locator('.idsStepper-counter');
  const pendingCounter = items.nth(2).locator('.idsStepper-counter');
  await expect(current).toHaveAttribute('aria-current', 'step');
  await expect(stepper.locator('[aria-current="step"]')).toHaveCount(1);
  await expect(currentCounter).toHaveAttribute('aria-hidden', 'true');
  await expect(currentCounter).toHaveText('2');
  await expect(currentCounter).toHaveCSS('width', '32px');
  await expect(completeCounter).toHaveAttribute('aria-hidden', 'true');
  await expect(completeCounter.locator('svg')).toBeVisible();
  await expect(pendingCounter).toHaveText('3');
  await expect(current).toHaveCSS('gap', '8px');

  const accent = await current.evaluate(element => getComputedStyle(element).color);
  await expect(currentCounter).toHaveCSS('background-color', accent);
  await expect(currentCounter).not.toHaveCSS('color', accent);
  await expect(completeCounter).toHaveCSS('background-color', accent);
  await expect(pendingCounter).not.toHaveCSS('border-color', accent);

  const connector = await items.first().evaluate(element => {
    const style = getComputedStyle(element, '::after');
    return {display:style.display, background:style.backgroundColor};
  });
  if (isMobile) {
    expect(connector.display).toBe('none');
  } else {
    expect(connector.display).not.toBe('none');
    expect(connector.background).not.toBe('rgba(0, 0, 0, 0)');
  }
});

test('Divider draws its lines with only the public stylesheet', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    h(C.Divider, {'aria-label':'기본 구분선'}),
    h(C.Divider, {variant:'dashed', align:'start', className:'custom-divider', label:'추가 정보'}),
    h('div', {style:{display:'flex'}},
      '디자인 팀', h(C.Divider, {orientation:'vertical', variant:'dashed', 'aria-label':'팀 구분'}), '개발 팀'),
  ));
  await mount(page, testInfo, markup);

  const solid = page.getByRole('separator', {name:'기본 구분선'});
  const labeled = page.getByRole('separator', {name:'추가 정보'});
  const vertical = page.getByRole('separator', {name:'팀 구분'});
  const pseudoStyle = (divider, pseudo, property) => divider.evaluate(
    (element, [selector, name]) => getComputedStyle(element, selector).getPropertyValue(name),
    [pseudo, property],
  );

  expect(await pseudoStyle(solid, '::before', 'border-top-width')).toBe('1px');
  expect(await pseudoStyle(solid, '::before', 'border-top-style')).toBe('solid');
  expect(await pseudoStyle(solid, '::after', 'display')).toBe('none');
  await expect(labeled).toHaveClass(/\bcustom-divider\b/);
  await expect(labeled).toHaveCSS('gap', '16px');
  await expect(labeled.locator('.idsDivider-label')).toHaveText('추가 정보');
  expect(await pseudoStyle(labeled, '::before', 'flex-basis')).toBe('24px');
  expect(await pseudoStyle(labeled, '::after', 'border-top-style')).toBe('dashed');
  expect(await pseudoStyle(vertical, '::before', 'border-inline-start-width')).toBe('1px');
  expect(await pseudoStyle(vertical, '::before', 'border-inline-start-style')).toBe('dashed');
  expect(await pseudoStyle(vertical, '::before', 'border-top-width')).toBe('0px');
});

test('Progress colors and segments render with the public stylesheet', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  // #32: an omitted color draws the Info fill, and primary is an explicit brand opt-in.
  const bars = [
    ['normal', undefined, 'info', '8px'],
    ['normal', 'primary', 'primary', '8px'],
    ['thin', 'success', 'success', '4px'],
    ['thick', 'warning', 'warning', '12px'],
    ['normal', 'danger', 'danger', '8px'],
  ];
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    bars.map(([thickness, color, name]) => h(C.Progress, {
      key: name, thickness, color, value: 60, max: 100, 'aria-label': name,
    })),
    h(C.CircleProgress, {value: 30, max: 50, color: 'success', label: '원형 진행률'}),
    h(C.CircleProgress, {value: 30, max: 50, label: '원형 기본'}),
    h(C.SegmentedProgress, {value: 2, total: 4, label: '분할 진행률'}),
    h(C.SegmentedProgress, {value: 2, total: 4, color: 'primary', label: '분할 브랜드'}),
  ));
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html data-theme="${testInfo.project.use.colorScheme}"><head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
  </head><body></body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.locator('body').evaluate((body, html) => { body.innerHTML = html; }, markup);

  const token = name => page.locator('html').evaluate((root, property) => {
    const probe = root.ownerDocument.createElement('span');
    probe.style.color = `var(--${property.startsWith('_') ? '_ids-' + property.slice(1) : 'ids-' + property})`;
    root.ownerDocument.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, name);
  // #33: the track is a progress-only neutral step, so --ids-control-border keeps its slider meaning.
  const trackColor = testInfo.project.use.colorScheme === 'dark' ? await token('color-neutral-700') : 'rgb(239, 239, 239)';
  expect(trackColor).not.toBe(await token('control-border'));
  for (const [, , name, height] of bars) {
    const bar = page.getByRole('progressbar', {name, exact: true});
    await expect(bar).toHaveCSS('height', height);
    await expect(bar).toHaveJSProperty('position', 0.6);
    const fill = await bar.evaluate(element =>
      getComputedStyle(element).getPropertyValue('--_ids-progress-fill').trim(),
    );
    expect(fill, name).toBe(await page.locator('html').evaluate((root, property) =>
      getComputedStyle(root).getPropertyValue(`--ids-${property}`).trim(),
      ['success', 'warning', 'danger'].includes(name) ? name + '-graphic' : name));
  }

  const circle = page.getByRole('progressbar', {name: '원형 진행률'});
  await expect(circle).toHaveCSS('width', '72px');
  await expect(circle).toHaveText('60%');
  await expect(circle.locator('.idsCircleProgress-track')).toHaveCSS('stroke', trackColor);
  await expect(circle.locator('.idsCircleProgress-value')).toHaveCSS('stroke', await token('success-graphic'));
  const plainCircle = page.getByRole('progressbar', {name: '원형 기본'});
  await expect(plainCircle.locator('.idsCircleProgress-value')).toHaveCSS('stroke', await token('info'));

  const segmented = page.getByRole('progressbar', {name: '분할 진행률'});
  const segments = segmented.locator('.idsSegmentedProgress-segment');
  await expect(segmented).toHaveCSS('column-gap', '4px');
  await expect(segments).toHaveCount(4);
  const paintedSegments = locator => locator.locator('.idsSegmentedProgress-segment').evaluateAll(elements =>
    elements.map(element => getComputedStyle(element).backgroundColor));
  const info = await token('info');
  expect(await paintedSegments(segmented)).toEqual([info, info, trackColor, trackColor]);
  const primary = await token('primary');
  expect(await paintedSegments(page.getByRole('progressbar', {name: '분할 브랜드'}))).toEqual([primary, primary, trackColor, trackColor]);
});

// Mounts the three progress types through React so the linear bar paints its determinate gradient.
async function mountProgressStates(page, theme, appCSS = '') {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${theme}"><head></head><body>
    <div id="progress-canvas" style="padding:16px;background:var(--ids-canvas)"></div>
    <div id="progress-card" style="padding:16px;background:var(--ids-surface-raised)"></div>
  </body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  if (appCSS) await page.addStyleTag({content: appCSS});
  // Segments change color with a transition; the measured colors are the settled ones.
  await page.emulateMedia({reducedMotion:'reduce'});
  const bundle = buildSync({
    stdin: {
      contents: `
        import {createElement as h, Fragment} from 'react';
        import {flushSync} from 'react-dom';
        import {createRoot} from 'react-dom/client';
        import {Progress, CircleProgress, SegmentedProgress} from './dist/index.js';
        const roots = ['progress-canvas', 'progress-card'].map(id => [id, createRoot(document.getElementById(id))]);
        window.renderProgressStates = (percent, color) => flushSync(() => roots.forEach(([id, root]) => root.render(h(Fragment, null,
          h(Progress, {value: percent, max: 100, color, 'aria-label': id + ' linear'}),
          h(CircleProgress, {value: percent, color, label: id + ' circle'}),
          h(SegmentedProgress, {value: Math.round(percent / 20), total: 5, color, label: id + ' segmented'}),
        ))));
        window.renderProgressStates(60);
      `,
      resolveDir: resolve(__dirname, '../packages/react'),
    },
    bundle: true,
    write: false,
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await expect(page.getByRole('progressbar', {name: 'progress-card segmented'})).toBeVisible();
}

// Reads the colors the browser paints for the completed and remaining parts and the background behind them.
function paintedProgress(page, container) {
  return page.evaluate(id => {
    const area = document.getElementById(id);
    const style = element => getComputedStyle(element);
    const linear = area.querySelector('.idsProgress-root');
    const segments = [...area.querySelectorAll('.idsSegmentedProgress-segment')];
    return {
      background: style(area).backgroundColor,
      linear: {fill: style(linear).backgroundImage.match(/rgba?\([^)]*\)/)?.[0], track: style(linear).backgroundColor, size: style(linear).backgroundSize},
      circle: {fill: style(area.querySelector('.idsCircleProgress-value')).stroke, track: style(area.querySelector('.idsCircleProgress-track')).stroke, offset: area.querySelector('.idsCircleProgress-value').getAttribute('stroke-dashoffset')},
      segmented: {
        fill: segments.find(segment => segment.hasAttribute('data-complete')) && style(segments.find(segment => segment.hasAttribute('data-complete'))).backgroundColor,
        track: segments.find(segment => !segment.hasAttribute('data-complete')) && style(segments.find(segment => !segment.hasAttribute('data-complete'))).backgroundColor,
        complete: segments.filter(segment => segment.hasAttribute('data-complete')).length,
      },
    };
  }, container);
}

test('status progress uses graphic colors with a 3:1 track, independently of primary', {tag:'@theme'}, async ({page}, info) => {
  const theme = info.project.use.colorScheme;
  await mountProgressStates(page, theme);
  for (const role of ['info','success','warning','danger']) {
    await page.evaluate(role => window.renderProgressStates(64, role), role);
    const {linear} = await paintedProgress(page, 'progress-card');
    expect(textContrast(linear.fill, linear.track), role).toBeGreaterThanOrEqual(3);
  }
  await page.locator('html').evaluate(root => root.style.setProperty('--ids-info', '#8956bd'));
  for (const value of [64, 82]) {
    await page.evaluate(value => window.renderProgressStates(value), value);
    const result = await paintedProgress(page, 'progress-canvas');
    for (const type of ['linear','circle','segmented']) expect(result[type].fill).toBe('rgb(137, 86, 189)');
    await page.evaluate(value => window.renderProgressStates(value, 'primary'), value);
    expect((await paintedProgress(page, 'progress-canvas')).linear.fill).toBe(
      theme === 'dark' ? 'rgb(118, 175, 255)' : 'rgb(16, 98, 211)');
  }
});

// #33: the default fill and its track stay 3:1 apart in every progress type, and the completed part keeps
// 3:1 against the canvas and card around it. Measured on painted colors, so a token rename cannot pass it,
// and the same check holds whatever role (#32) the default fill reads.
test('default progress keeps 3:1 between completed and remaining parts and against its background', {tag:'@theme'}, async ({page}, testInfo) => {
  const theme = testInfo.project.use.colorScheme;
  await mountProgressStates(page, theme);
  const results = [];
  for (const container of ['progress-canvas', 'progress-card']) {
    const painted = await paintedProgress(page, container);
    const remaining = page.locator('#' + container + ' .idsSegmentedProgress-segment:not([data-complete])').first();
    await expect(remaining).toHaveCSS('outline-style', 'solid');
    const edge = await remaining.evaluate(e => getComputedStyle(e).outlineColor);
    expect(textContrast(edge, painted.background), `segmented ${theme} ${container} edge ${edge} / ${painted.background}`).toBeGreaterThanOrEqual(3);
    for (const type of ['linear', 'circle', 'segmented']) {
      const {fill, track} = painted[type];
      expect(fill, `${type} ${theme} fill is painted`).toMatch(/^rgb\(/);
      expect(track, `${type} ${theme} track is painted`).toMatch(/^rgb\(/);
      for (const [pair, first, second] of [['fill/track', fill, track], ['fill/background', fill, painted.background]]) {
        const ratio = textContrast(first, second);
        results.push(`${type} ${theme} ${container} ${pair}: ${first} / ${second} = ${ratio.toFixed(2)}:1`);
        // The target is 3:1 before rounding.
        expect(ratio, `${type} ${theme} ${container} ${pair}: ${first} / ${second} = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);
      }
      // Recorded only: the remaining track sits lighter (light) or darker (dark) than the fill by design.
      const trackRatio = textContrast(track, painted.background);
      results.push(`${type} ${theme} ${container} track/background: ${track} / ${painted.background} = ${trackRatio.toFixed(2)}:1`);
    }
  }
  await testInfo.attach(`progress-contrast-${theme}.txt`, {body: results.join('\n'), contentType: 'text/plain'});

  // 0% shows only the track and 100% only the fill, in all three types.
  for (const [percent, size, offset, complete] of [[0, '0% 100%', '100', 0], [100, '100% 100%', '0', 5]]) {
    await page.evaluate(value => window.renderProgressStates(value), percent);
    const painted = await paintedProgress(page, 'progress-canvas');
    expect(painted.linear.size, `${percent}% linear`).toBe(size);
    expect(painted.circle.offset, `${percent}% circle`).toBe(offset);
    expect(painted.segmented.complete, `${percent}% segmented`).toBe(complete);
  }
});

test('forced colors keep completed and remaining progress apart with system colors', async ({page}) => {
  await mountProgressStates(page, 'light');
  await page.emulateMedia({forcedColors: 'active', reducedMotion: 'reduce'});
  // Chromium doesn't expose the native progress value through getComputedStyle.
  // Sample the actual completed and remaining pixels on either side of 60%.
  const png = await page.locator('#progress-canvas .idsProgress-root').screenshot();
  const painted = await page.evaluate(async base64 => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + base64;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const sample = x => 'rgb(' + context.getImageData(x * canvas.width, canvas.height / 2, 1, 1).data.slice(0, 3).join(', ') + ')';
    const area = document.getElementById('progress-canvas');
    const style = element => getComputedStyle(element);
    const linear = area.querySelector('.idsProgress-root');
    const segments = [...area.querySelectorAll('.idsSegmentedProgress-segment')];
    return {
      linear: {fill: sample(0.3), track: sample(0.8), edge: style(linear).borderTopColor, edgeWidth: style(linear).borderTopWidth},
      circle: {fill: style(area.querySelector('.idsCircleProgress-value')).stroke, track: style(area.querySelector('.idsCircleProgress-track')).stroke},
      segmented: {fill: style(segments[0]).backgroundColor, track: style(segments[4]).backgroundColor, edge: style(segments[4]).borderTopColor},
    };
  }, png.toString('base64'));
  for (const [type, {fill, track}] of Object.entries(painted)) expect(fill, `${type} forced colors`).not.toBe(track);
  // The remaining part keeps a drawn edge, so its extent stays visible on the system canvas.
  expect(painted.linear.edgeWidth).toBe('1px');
  expect(painted.linear.edge).not.toBe(painted.linear.track);
  expect(painted.segmented.edge).not.toBe(painted.segmented.track);
});

// #32: a brand change moves explicit primary badges and progress, while info badges and the
// default progress keep the Info color. Removing the brand returns primary to the default steps.
test('brand steps move explicit primary badges and progress while info and default progress stay', {tag:'@theme'}, async ({page}, testInfo) => {
  const theme = testInfo.project.use.colorScheme;
  // The purple brand from the consumer guide.
  const brandCSS = `:root {
    --ids-color-brand-100: #f3edff; --ids-color-brand-200: #d9c8fb; --ids-color-brand-300: #b79cf2;
    --ids-color-brand-400: #9370e4; --ids-color-brand-500: #6d28d9; --ids-color-brand-600: #5b21b6;
    --ids-color-brand-700: #4c1d95; --ids-color-brand-800: #3b1773; --ids-color-brand-900: #261050;
  }`;
  const badges = renderToStaticMarkup(h(React.Fragment, null,
    ['info', 'primary'].map(color => h('div', {key: color, 'data-badges': color},
      h(C.Badge, {color}, '진행 중'),
      h(C.Badge, {color, variant: 'fill'}, '진행 중'),
      h(C.Badge, {color, dot: true, 'aria-label': '진행 중'}),
    )),
  ));
  await mountProgressStates(page, theme);
  await page.locator('#progress-canvas').evaluate((area, html) => area.insertAdjacentHTML('afterend', `<div id="badge-area" style="background:var(--ids-canvas)">${html}</div>`), badges);
  const sample = async () => page.evaluate(() => {
    const style = element => getComputedStyle(element);
    const badge = color => {
      const [plain, fill, dot] = document.querySelectorAll(`[data-badges="${color}"] .idsBadge-root`);
      return {text: style(plain).color, background: style(plain).backgroundColor, fillText: style(fill).color, fill: style(fill).backgroundColor, dot: style(dot).backgroundColor};
    };
    const progress = () => {
      const area = document.getElementById('progress-canvas');
      return {
        linear: style(area.querySelector('.idsProgress-root')).backgroundImage.match(/rgba?\([^)]*\)/)?.[0],
        circle: style(area.querySelector('.idsCircleProgress-value')).stroke,
        segmented: style(area.querySelector('.idsSegmentedProgress-segment[data-complete]')).backgroundColor,
      };
    };
    const probe = document.createElement('span');
    document.body.append(probe);
    const token = name => { probe.style.color = `var(${name})`; return style(probe).color; };
    const tokens = {info: token('--ids-info'), primary: token('--ids-primary')};
    probe.remove();
    const defaults = progress();
    window.renderProgressStates(60, 'primary');
    const primary = progress();
    window.renderProgressStates(60);
    return {tokens, info: badge('info'), primaryBadge: badge('primary'), defaults, primary};
  });

  const base = await sample();
  // Dark Info uses cyan to distinguish status from the blue brand accent.
  expect(base.tokens).toEqual(theme === 'dark'
    ? {primary: 'rgb(118, 175, 255)', info: 'rgb(118, 175, 255)'}
    : {primary: 'rgb(16, 98, 211)', info: 'rgb(16, 98, 211)'});
  const brandTag = await page.addStyleTag({content: brandCSS});
  const branded = await sample();
  expect(branded.tokens.primary, 'the brand changed').not.toBe(base.tokens.primary);
  expect(branded.tokens.info, 'Info keeps the blue steps').toBe(base.tokens.info);
  expect(branded.info, 'info badges keep the Info color').toEqual(base.info);
  expect(branded.defaults, 'progress without color keeps the Info fill').toEqual(base.defaults);
  for (const type of ['linear', 'circle', 'segmented']) expect(branded.primary[type], `${type} primary follows the brand`).toBe(branded.tokens.primary);
  expect(branded.primaryBadge.text, 'default primary badge text').toBe(branded.tokens.primary);
  expect(branded.primaryBadge.fill, 'fill primary badge').toBe(branded.tokens.primary);
  expect(branded.primaryBadge.dot, 'primary dot').toBe(branded.tokens.primary);
  expect(branded.primaryBadge.background, 'default primary badge tint follows the brand').not.toBe(base.primaryBadge.background);
  for (const [name, state] of [['default', base], ['brand', branded]]) {
    for (const [color, badge] of [['info', state.info], ['primary', state.primaryBadge]]) {
      expect(textContrast(badge.text, badge.background), `${theme} ${name} ${color} badge text ${badge.text} / ${badge.background}`).toBeGreaterThanOrEqual(4.5);
      expect(textContrast(badge.fillText, badge.fill), `${theme} ${name} ${color} fill badge text ${badge.fillText} / ${badge.fill}`).toBeGreaterThanOrEqual(4.5);
    }
  }
  // The explicit primary fill of this brand also keeps 3:1 against the progress track.
  const brandedTrack = await paintedProgress(page, 'progress-canvas');
  await page.evaluate(() => window.renderProgressStates(60, 'primary'));
  const brandedPrimary = await paintedProgress(page, 'progress-canvas');
  for (const type of ['linear', 'circle', 'segmented']) {
    const ratio = textContrast(brandedPrimary[type].fill, brandedTrack[type].track);
    expect(ratio, `${type} ${theme} brand primary ${brandedPrimary[type].fill} / ${brandedTrack[type].track} = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);
  }
  await page.evaluate(() => window.renderProgressStates(60));

  await brandTag.evaluate(element => element.remove());
  expect(await sample(), 'removing the brand restores the defaults').toEqual(base);
});

test('Tooltip uses the public stylesheet for focus, spacing and inverse colors', {tag:['@theme','@mobile']}, async ({page}, testInfo) => {
  await mount(page, testInfo, '<div id="tooltip-fixture"></div>', addPublicStyles);
  await page.evaluate(() => {
    const viewport = document.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    document.head.append(viewport);
  });
  if (testInfo.project.use.isMobile) {
    await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(320);
  }
  const bundle = buildSync({
    stdin: {
      contents: `
        import {createElement as h} from 'react';
        import {createRoot} from 'react-dom/client';
        import {Button, Tooltip} from './dist/index.js';
        createRoot(document.getElementById('tooltip-fixture')).render(
          h(Tooltip, {content:'프로젝트 이름을 화면에 표시합니다.', placement:'bottom'}, h(Button, null, '도움말'))
        );
      `,
      resolveDir: resolve(__dirname, '../packages/react'),
    },
    bundle: true,
    write: false,
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});

  const button = page.getByRole('button', {name:'도움말'});
  const tooltip = page.getByRole('tooltip', {includeHidden:true});
  await expect(button).toBeVisible();
  await settleFonts(page);
  await expect(button).toHaveAccessibleDescription('프로젝트 이름을 화면에 표시합니다.');
  await expect(tooltip).toBeHidden();
  await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toHaveCSS('padding-top', '4px');
  // The tooltip surface uses one dark value in both themes and keeps its text readable on it.
  await expect(tooltip).toHaveCSS('background-color', 'rgb(53, 53, 53)');
  await expect(tooltip).toHaveCSS('color', 'rgb(255, 255, 255)');
  const { gap, fits } = await tooltip.evaluate(element => {
    const bounds = element.getBoundingClientRect();
    return {
      gap: bounds.top - element.previousElementSibling.getBoundingClientRect().bottom,
      fits: bounds.left >= 0 && bounds.right <= window.innerWidth && bounds.bottom <= window.innerHeight,
    };
  });
  expect(gap).toBeCloseTo(4);
  expect(fits).toBe(true);
  await page.keyboard.press('Escape');
  await expect(tooltip).toBeHidden();
  await expect(button).toBeFocused();
});

for (const nativePopover of [true, false]) {
  test(`Tooltip centers and avoids viewport edges (${nativePopover ? 'native' : 'fallback'})`, {tag:'@mobile'}, async ({page}, testInfo) => {
    await mount(page, testInfo, '<div id="tooltip-fixture"></div>', addPublicStyles);
    await page.evaluate(useNativePopover => {
      const viewport = document.createElement('meta');
      viewport.name = 'viewport';
      viewport.content = 'width=device-width, initial-scale=1';
      document.head.append(viewport);
      if (!useNativePopover) delete HTMLElement.prototype.showPopover;
    }, nativePopover);
    if (testInfo.project.use.isMobile) {
      await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(320);
    }
    const bundle = buildSync({
      stdin: {
        contents: `
          import {createElement as h} from 'react';
          import {createRoot} from 'react-dom/client';
          import {Button, Tooltip} from './dist/index.js';
          createRoot(document.getElementById('tooltip-fixture')).render(
            ['top', 'bottom', 'left', 'right'].map(placement =>
              h('div', {key:placement, style:{position:'fixed', left:'calc(50% - 30px)', top:'calc(50% - 18px)'}},
                h(Tooltip, {content:'위치 도움말 안내', placement}, h(Button, {iconOnly:placement === 'top', style:{width:60}}, placement))
              )
            )
          );
        `,
        resolveDir: resolve(__dirname, '../packages/react'),
      },
      bundle: true,
      write: false,
    });
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    // Tooltips measure themselves when shown, so load the package font the triggers render with first.
    await expect(page.getByRole('button')).toHaveCount(4);
    await settleFonts(page);

    for (const [placement, opposite] of [['top','bottom'], ['bottom','top'], ['left','right'], ['right','left']]) {
      const button = page.getByRole('button', {name:placement, exact:true});
      const tooltip = button.locator('..').getByRole('tooltip', {includeHidden:true});
      await button.focus();
      await expect(tooltip).toHaveAttribute('data-side', placement);

      const measure = () => tooltip.evaluate(element => {
        const popup = element.getBoundingClientRect();
        const trigger = element.previousElementSibling.getBoundingClientRect();
        return {
          fits: popup.left >= 11 && popup.right <= window.innerWidth - 11 && popup.top >= 11 && popup.bottom <= window.innerHeight - 11,
          gaps: {top:trigger.top - popup.bottom, bottom:popup.top - trigger.bottom, left:trigger.left - popup.right, right:popup.left - trigger.right},
          horizontalCenter: popup.left + popup.width / 2 - (trigger.left + trigger.width / 2),
          verticalCenter: popup.top + popup.height / 2 - (trigger.top + trigger.height / 2),
        };
      });
      const centered = await measure();
      const edge = placement === 'top' || placement === 'bottom';
      // The trigger gap follows the tooltip's block padding (--ids-space-01).
      expect(centered.gaps[placement]).toBeCloseTo(4, 0);
      expect(edge ? centered.horizontalCenter : centered.verticalCenter).toBeCloseTo(0, 0);

      await button.evaluate((element, side) => {
        const fixture = element.parentElement.parentElement;
        fixture.style.inset = 'auto';
        fixture.style[side] = '0';
        fixture.style[side === 'top' || side === 'bottom' ? 'left' : 'top'] = '0';
        window.dispatchEvent(new Event('resize'));
      }, placement);
      await expect(tooltip).toHaveAttribute('data-side', opposite);
      const flipped = await measure();
      expect(flipped.fits).toBe(true);
      expect(flipped.gaps[opposite]).toBeCloseTo(4, 0);
      await page.keyboard.press('Escape');
      await expect(tooltip).toBeHidden();
    }
  });
}

test('Progress transitions follow value changes and respect reduced motion', async ({page}) => {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent('<div id="progress-fixture"></div>');
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  const bundle = buildSync({
    stdin: {
      contents: `
        import {createElement as h, Fragment} from 'react';
        import {flushSync} from 'react-dom';
        import {createRoot} from 'react-dom/client';
        import {Progress, CircleProgress, SegmentedProgress} from './dist/index.js';
        const root = createRoot(document.getElementById('progress-fixture'));
        window.renderProgress = step => flushSync(() => root.render(h(Fragment, null,
          h(Progress, {value: step, max: 5, 'aria-label': '선형'}),
          h(CircleProgress, {value: step, max: 5, label: '원형'}),
          h(SegmentedProgress, {value: step, total: 5, label: '분할'}),
          h(Progress, {'aria-label': '값 미지정'}),
        )));
        window.renderProgress(1);
      `,
      resolveDir: resolve(__dirname, '../packages/react'),
    },
    bundle: true,
    write: false,
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});

  const bar = page.getByRole('progressbar', {name:'선형'});
  const circle = page.getByRole('progressbar', {name:'원형'});
  const pending = page.getByRole('progressbar', {name:'값 미지정'});
  await expect(bar).toHaveCSS('background-size', '20% 100%');
  await expect(pending).toHaveJSProperty('position', -1);
  const changedProperties = step => page.evaluate(async value => {
    window.renderProgress(value);
    await new Promise(requestAnimationFrame);
    return document.getElementById('progress-fixture').getAnimations({subtree:true})
      .map(animation => animation.transitionProperty);
  }, step);

  expect(await changedProperties(4)).toEqual(expect.arrayContaining([
    'background-size', 'stroke-dashoffset', 'background-color',
  ]));
  await expect(bar).toHaveJSProperty('value', 4);
  await expect(circle).toHaveAttribute('aria-valuenow', '4');
  await expect(circle).toHaveText('80%');
  expect(await changedProperties(2)).toContain('background-size');
  await expect(bar).toHaveCSS('background-size', '40% 100%');

  await page.emulateMedia({reducedMotion:'reduce'});
  expect(await changedProperties(5)).toEqual([]);
  await expect(bar).toHaveCSS('background-size', '100% 100%');
  await expect(circle.locator('.idsCircleProgress-value')).toHaveCSS('stroke-dashoffset', '0px');
  await expect(page.locator('.idsSegmentedProgress-segment[data-complete]')).toHaveCount(5);
});

const severityIcons = [
  ['info', InfoIcon], ['success', CheckCircleIcon], ['warning', WarningIcon], ['danger', XCircleIcon],
];

async function checkIndicators(container, expected, count) {
  const icons = container.locator(':is(.idsAlert-icon, .idsToast-icon)[aria-hidden="true"] > svg[aria-hidden="true"]');
  await expect(icons).toHaveCount(count);
  const drawings = await icons.evaluateAll(nodes => nodes.map(svg => svg.innerHTML));
  const drawing = renderToStaticMarkup(h(expected)).replace(/^<svg[^>]*>|<\/svg>$/g, '');
  expect(drawings, expected.displayName).toEqual(Array(count).fill(drawing));
  for (const icon of await icons.all()) {
    await expect(icon).toBeVisible();
    await expect(icon).toHaveCSS('width', '18px');
    await expect(icon).toHaveCSS('height', '18px');
  }
}

test('status icons and text use separate colors in a light area inside a dark theme', {tag:'@theme'}, async ({page}, info) => {
  const palette = [
    ['#1062d3', '#1062d3', '#edf4ff'],
    ['#009968', '#087a55', '#e9f8f0'],
    ['#d36c00', '#995600', '#fff3de'],
    ['#ec3e44', '#c53030', '#fff0ef'],
  ];
  const bands = ['여유', '주의', '과부하'].map((label, index) => ({
    label, from: [0, 70, 90][index], to: [70, 90, 100][index], tone: severityIcons[index + 1][0],
  }));
  const cases = severityIcons.map(([severity, Icon]) => h('div', {key:severity},
    h(C.Alert, {severity}, h(C.AlertTitle, null, severity), h(C.AlertDescription, null, '설명')),
    h(C.Chip, {color:severity}, h(Icon), severity),
    h(C.Chip, {color:severity, variant:'fill'}, h(Icon), severity)));
  const charts = [58, 82, 96].map(value => h(C.GaugeChart, {key:value, value, label:'부하', bands, target:85, motion:false}));
  await mount(page, info, renderToStaticMarkup(h('div', {'data-theme':'dark'},
    h('div', {'data-theme':'light'}, ...cases, ...charts))), addPublicStyles);
  const rgb = hex => 'rgb(' + hex.slice(1).match(/../g).map(v => parseInt(v, 16)).join(', ') + ')';
  for (const [i, [severity]] of severityIcons.entries()) {
    const [mark, ink, bg] = palette[i].map(rgb);
    const alert = page.locator('.idsAlert-' + severity), chip = page.locator('.idsChip-' + severity + '.idsChip-soft');
    await expect(alert.locator('.idsAlert-title')).toHaveCSS('color', ink);
    await expect(chip).toHaveCSS('color', ink);
    for (const part of [alert, chip]) {
      await expect(part).toHaveCSS('background-color', bg);
      await expect(part.locator('svg')).toHaveCSS('color', mark);
    }
    expect(textContrast(mark, bg)).toBeGreaterThanOrEqual(3);
    expect(textContrast(ink, bg)).toBeGreaterThanOrEqual(4.5);
    const solid = page.locator('.idsChip-' + severity + '.idsChip-fill');
    const [icon, fill] = await solid.evaluate(node => [getComputedStyle(node.querySelector('svg')).color, getComputedStyle(node).backgroundColor]);
    expect(textContrast(icon, fill)).toBeGreaterThanOrEqual(4.5);
  }
  for (const [i, band] of bands.entries()) {
    const meter = page.getByRole('meter').nth(i);
    await expect(meter).toHaveAttribute('aria-valuetext', new RegExp(band.label));
    await expect(meter.locator('.idsGaugeChart-zone').nth(i)).toHaveCSS('stroke', rgb(palette[i + 1][0]));
  }
});

test('Alert severity, icons, outlines and actions work with the public stylesheet', {tag:['@theme','@mobile']}, async ({page, isMobile},testInfo) => {
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    h(C.Alert, {id:'plain', className:'custom-alert'}, '안내 문구'),
    severityIcons.map(([severity]) => h('section', {key:severity, 'data-severity':severity},
      h(C.Alert, {severity}, h(C.AlertDescription, null, '기본 알림')),
      h(C.Alert, {severity, variant:'outline'}, h(C.AlertDescription, null, '테두리 알림')),
    )),
    h(C.Alert, {id:'override', severity:'warning', icon:h('svg', {role:'img', 'aria-label':'사용자 아이콘'})}, '아이콘 교체'),
    h(C.Alert, {id:'hidden-icon', icon:null}, '아이콘 숨김'),
    h(C.Alert, {id:'with-action', severity:'danger', variant:'outline', action:h(React.Fragment, null,
      h(C.Button, {type:'button', style:{width:180}}, '다시 시도'),
      h(C.Button, {type:'button', style:{width:180}}, '상세 보기'),
    )},
    h(C.AlertTitle, {as:'h2'}, '저장 실패'),
    h(C.AlertDescription, null, '연결을 확인한 뒤 다시 시도해 주세요. '.repeat(4))),
  ));
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html data-theme="${testInfo.project.use.colorScheme}"><head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
  </head><body style="color: var(--ids-text)">${markup}</body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});

  const backgrounds = [];
  for (const [severity, icon] of severityIcons) {
    const alerts = page.locator(`[data-severity="${severity}"] > .idsAlert-root`);
    await expect(alerts.nth(0)).toHaveClass(`idsAlert-root idsAlert-${severity}`);
    await expect(alerts.nth(1)).toHaveClass(`idsAlert-root idsAlert-outline idsAlert-${severity}`);
    await checkIndicators(alerts, icon, 2);
    const [defaultStyle, outlineStyle] = await alerts.evaluateAll(elements => elements.map(element => {
      const style = getComputedStyle(element);
      return {
        background:style.backgroundColor,
        borderWidths:[style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth],
      };
    }));
    expect(defaultStyle.borderWidths).toEqual(Array(4).fill('0px'));
    expect(outlineStyle.borderWidths).toEqual(Array(4).fill('1px'));
    expect(outlineStyle.background).toBe('rgba(0, 0, 0, 0)');
    backgrounds.push(defaultStyle.background);
  }
  expect(new Set(backgrounds).size).toBe(severityIcons.length);

  const plain = page.locator('#plain');
  await expect(plain).toHaveText('안내 문구');
  await expect(plain).toHaveCSS('background-color', backgrounds[0]);
  await expect(plain).toHaveClass('idsAlert-root idsAlert-info custom-alert');
  await checkIndicators(plain, InfoIcon, 1);
  await expect(plain.locator('.idsAlert-action')).toHaveCount(0);
  const override = page.locator('#override');
  await expect(override.locator('.idsAlert-icon svg')).toHaveAttribute('aria-label', '사용자 아이콘');
  await expect(override.locator('.idsAlert-icon svg')).toBeVisible();
  await expect(override.getByRole('img')).toHaveCount(0);
  const hidden = page.locator('#hidden-icon');
  await expect(hidden.locator('.idsAlert-icon')).toHaveCount(0);
  const contentOffset = root => root.locator('.idsAlert-body').evaluate(body =>
    body.getBoundingClientRect().left - body.parentElement.getBoundingClientRect().left);
  expect(await contentOffset(hidden)).toBeLessThan(await contentOffset(plain));
  const alert = page.locator('#with-action');
  const title = alert.getByRole('heading', {name:'저장 실패', level:2});
  await expect(title).toBeVisible();
  // Titles take the severity's dark tone instead of the surrounding text color.
  const titleColor = await alert.evaluate(element => {
    const probe = element.ownerDocument.createElement('span');
    probe.style.color = 'var(--ids-danger-dark)';
    element.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  await expect(title).toHaveCSS('color', titleColor);
  await expect(title).not.toHaveCSS('color', await page.locator('body').evaluate(body => getComputedStyle(body).color));
  const retry = alert.getByRole('button', {name:'다시 시도'});
  const details = alert.getByRole('button', {name:'상세 보기'});
  await page.keyboard.press('Tab');
  await expect(retry).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(details).toBeFocused();
  const retryBounds = await retry.boundingBox();
  const detailsBounds = await details.boundingBox();
  expect(retryBounds.x).toBe((await title.boundingBox()).x);
  if (isMobile) {
    expect(detailsBounds.y).toBeGreaterThan(retryBounds.y);
    expect(detailsBounds.x).toBe(retryBounds.x);
    expect(await alert.evaluate(element => element.scrollWidth)).toBeLessThanOrEqual(
      await alert.evaluate(element => element.clientWidth),
    );
  } else {
    expect(detailsBounds.y).toBe(retryBounds.y);
    expect(detailsBounds.x).toBeGreaterThan(retryBounds.x);
  }
});

test('Toast adapts the action layout and keeps fill actions readable with only the public stylesheet', {tag:['@theme','@mobile']}, async ({page, isMobile},testInfo) => {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html data-theme="${testInfo.project.use.colorScheme}"><head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
  </head><body></body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});

  const renderToast = props => page.locator('body').evaluate((body, html) => {
    body.innerHTML = html;
  }, renderToStaticMarkup(h(C.Toast, {
    action: h(C.Button, {variant:'ghost'}, '다시 시도'),
    onClose() {},
    ...props,
  }, '변경사항을 저장하지 못했습니다. 연결을 확인한 뒤 다시 시도해 주세요.')));
  const toast = page.locator('.idsToast-root');
  const message = toast.locator('.idsToast-message');
  const action = toast.getByRole('button', {name:'다시 시도'});
  const dismiss = toast.getByRole('button', {name:'알림 닫기'});

  await renderToast({icon:null, onClose:undefined, className:'custom-toast'});
  await expect(toast.locator('svg')).toHaveCount(0);
  await expect(toast).toHaveClass('idsToast-root idsToast-info custom-toast');
  await expect(toast).toHaveCSS('position', 'fixed');
  if (isMobile) await expect(message).toHaveCSS('grid-column', '1 / 4');

  const expectActionLayout = async () => {
    const messageBounds = await message.boundingBox();
    const actionBounds = await action.boundingBox();
    if (isMobile) {
      expect(actionBounds.y).toBeGreaterThanOrEqual(messageBounds.y + messageBounds.height);
    } else {
      expect(actionBounds.x).toBeGreaterThanOrEqual(messageBounds.x + messageBounds.width);
      expect(actionBounds.y + actionBounds.height / 2).toBeCloseTo(messageBounds.y + messageBounds.height / 2, 0);
    }
  };
  await expectActionLayout();

  for (const [severity, icon] of severityIcons) {
    await renderToast({severity, variant:'fill'});
    await checkIndicators(toast, icon, 1);
    const colors = await toast.evaluate(element => {
      const {backgroundColor, color} = getComputedStyle(element);
      return {backgroundColor, color};
    });
    expect(textContrast(colors.color, colors.backgroundColor)).toBeGreaterThanOrEqual(4.5);
    await expect(action).toHaveCSS('color', colors.color);
    await expect(dismiss).toHaveCSS('color', colors.color);
    await expect(toast.locator('.idsToast-icon svg')).toHaveCSS('stroke', colors.color);
    const bounds = await toast.boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(page.viewportSize().width);
    await expectActionLayout();
  }

  await page.emulateMedia({forcedColors:'active'});
  await page.keyboard.press('Tab');
  await expect(action).toBeFocused();
  await expect(action).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Tab');
  await expect(dismiss).toBeFocused();
  await expect(dismiss).toHaveCSS('outline-style', 'solid');
});

test('NumberField metadata need no docs site typography or reset', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  await mount(page,testInfo,renderCases().markup);
  const number = page.locator('[data-case="number-field"]');
  // NumberField renders its metadata and control with the shared Field slots.
  const helper = number.locator('.idsField-helper:not(.idsField-error)');
  await expect(helper).toHaveText('원 단위로 입력하세요.');
  await expect(helper).toHaveCSS('font-size','12px');
  await expect(helper).toHaveCSS('margin-bottom','0px');
  const error = number.locator('.idsField-error');
  await expect(error).toBeVisible();
  const expected = await page.evaluate(() => {
    const probe=document.createElement('span'); probe.style.color='var(--ids-text-danger)'; document.body.append(probe);
    probe.style.borderColor='var(--ids-border-danger)';
    const style=getComputedStyle(probe);
    const colors={text:style.color, border:style.borderTopColor};
    probe.remove();
    return colors;
  });
  await expect(error).toHaveCSS('color',expected.text);
  await expect(error).toHaveCSS('font-size','12px');
  const control = number.locator('.idsField-group');
  await expect(control).toHaveCSS('border-top-color', expected.border);
  await number.getByRole('spinbutton').focus();
  await expect.poll(() => control.evaluate(element => getComputedStyle(element, '::after').boxShadow)).toContain(expected.border);
  await expect(page.locator('.idsDataState-root')).toHaveCSS('display','grid');
  await expect(page.locator('.idsDataState-root')).toHaveCSS('row-gap','16px');
  await expect(page.locator('.data-state')).toHaveCount(0);
});

test('TextField and NumberField share input alignment and grouped control styles', {tag:['@theme','@mobile','@smoke']}, async ({page},testInfo) => {
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    h(C.NumberField, {label:'기본값', defaultValue:'12'}),
    h(C.NumberField, {label:'시작 정렬', defaultValue:'12', alignment:'start', size:'sm', prefix:'약', suffix:'이상', unit:'명'}),
    h(C.NumberField, {label:'가운데 정렬', defaultValue:'12', alignment:'center', className:'center-field'}),
    h(C.NumberField, {label:'끝 정렬', defaultValue:'12', alignment:'end', size:'lg', disabled:true}),
    h(C.TextField, {label:'단독 텍스트', alignment:'center'}),
    h(C.TextField, {label:'그룹 텍스트', alignment:'end', size:'sm', prefix:'약'}),
  ));
  await mount(page, testInfo, markup, addPublicStyles);

  for (const [name, alignment] of [['기본값', 'end'], ['시작 정렬', 'start'], ['가운데 정렬', 'center'], ['끝 정렬', 'end']]) {
    await expect(page.getByRole('spinbutton', {name})).toHaveCSS('text-align', alignment);
  }
  const input = page.getByRole('spinbutton', {name:'시작 정렬'});
  await expect(input).toHaveCSS('font-size', testInfo.project.use.hasTouch ? '16px' : '14px');
  const standalone = page.getByRole('textbox', {name:'단독 텍스트', exact:true});
  await expect(standalone).toHaveCSS('text-align', 'center');
  await expect(standalone).toHaveCSS('height', '36px');
  const grouped = page.getByRole('textbox', {name:'그룹 텍스트', exact:true});
  await expect(grouped).toHaveCSS('text-align', 'end');
  const textGroup = page.locator('.idsField-group').filter({has:grouped});
  await expect(textGroup).toHaveCSS('height', '32px');
  await grouped.focus();
  expect(await textGroup.evaluate(element => getComputedStyle(element, '::after').boxShadow)).not.toBe('none');
  const controls = page.locator('.idsField-group').filter({has:page.getByRole('spinbutton')});
  await expect(controls).toHaveCount(4);
  for (const [index, height] of ['36px', '32px', '36px', '40px'].entries()) {
    await expect(controls.nth(index)).toHaveCSS('height', height);
  }
  await expect(page.locator('.idsField-root.center-field').getByRole('spinbutton')).toHaveAccessibleName('가운데 정렬');
  await expect(page.getByRole('spinbutton', {name:'끝 정렬'})).toBeDisabled();
  await expect(input).toHaveAccessibleDescription('이상 명');
  expect(await input.evaluate(element => element.parentElement.scrollWidth)).toBeLessThanOrEqual(
    await input.evaluate(element => element.parentElement.clientWidth),
  );
});

test('TextField and NumberField share responsive labels and keep messages under the input', {tag:['@theme','@mobile']}, async ({page, isMobile},testInfo) => {
  const messages = {helperText:'입력 안내', error:'입력값을 확인하세요.'};
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    h(C.NumberField, {label:'기본 라벨', defaultValue:'12'}),
    h(C.TextField, {label:'텍스트 라벨', labelPosition:'left', size:'sm', ...messages}),
    h(C.NumberField, {label:'숫자 라벨', defaultValue:'12', labelPosition:'left', size:'lg', ...messages}),
  ));
  await mount(page, testInfo, markup);

  await page.locator('head').evaluate(head => {
    const viewport = document.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    head.append(viewport);
  });

  const defaultField = page.locator('.idsField-root').filter({has:page.getByRole('spinbutton', {name:'기본 라벨', exact:true})});
  await expect(defaultField).toHaveCSS('display', 'block');

  for (const [name, role] of [['텍스트 라벨', 'textbox'], ['숫자 라벨', 'spinbutton']]) {
    const input = page.getByRole(role, {name, exact:true});
    const field = page.locator('.idsField-horizontal').filter({has:input});
    const body = field.locator(':scope > .idsField-body');
    const label = field.locator(':scope > .idsField-label');
    await expect(field).toHaveCSS('display', isMobile ? 'block' : 'grid');
    await expect(body.getByRole(role, {name, exact:true})).toBeVisible();
    const bounds = await field.evaluate(root => {
      const label = root.querySelector('.idsField-label');
      const body = root.querySelector('.idsField-body');
      const rect = element => element.getBoundingClientRect().toJSON();
      const labelStyle = getComputedStyle(label);
      return {
        label:rect(label), control:rect(body.firstElementChild),
        helper:rect(body.querySelector('.idsField-helper')), error:rect(body.querySelector('.idsField-error')),
        labelCenter:label.getBoundingClientRect().top + parseFloat(labelStyle.paddingBlockStart) + parseFloat(labelStyle.lineHeight) / 2,
      };
    });
    if (isMobile) {
      expect(bounds.label.bottom).toBeLessThanOrEqual(bounds.control.top);
      expect(bounds.label.left).toBe(bounds.control.left);
    } else {
      expect(bounds.label.right).toBeLessThan(bounds.control.left);
      expect(bounds.labelCenter).toBeCloseTo(bounds.control.top + bounds.control.height / 2, 1);
    }
    expect(bounds.helper.left).toBe(bounds.control.left);
    expect(bounds.helper.top).toBeGreaterThan(bounds.control.bottom);
    expect(bounds.error.left).toBe(bounds.control.left);
    expect(bounds.error.top).toBeGreaterThan(bounds.helper.bottom);
    await label.click();
    await expect(input).toBeFocused();
  }
});

test('default Drawer fills the remaining height and scrolls only its content', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const markup=renderToStaticMarkup(h(C.Drawer,{open:false,onOpenChange(){},'aria-labelledby':'drawer-title',className:'details'},
    h(C.DrawerTitle,{id:'drawer-title',as:'h3',className:'details-title'},'프로젝트 상세'),
    h(C.DrawerContent,null,h('p',null,'프로젝트의 공유 범위를 확인합니다.')),
    h(C.DrawerActions,null,h(C.Button,{variant:'outline'},'취소'),h(C.Button,null,'확인')),
  ));
  await mount(page,testInfo,markup,addPublicStyles);
  await page.locator('head').evaluate(head => {
    const viewport = head.ownerDocument.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    head.append(viewport);
  });
  await page.locator('dialog.idsDrawer-root.details').evaluate(element=>element.showModal());
  const drawer = page.getByRole('dialog', {name:'프로젝트 상세'});
  // Measure the resting layout; the enter animation briefly translates the panel past the viewport edge.
  await drawer.evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)));
  const title = drawer.getByRole('heading', {name:'프로젝트 상세',level:3});
  await expect(title).toHaveClass(/\bidsDrawer-title details-title\b/);
  await expect(drawer.locator('.idsDrawer-actions')).toHaveCSS('display','flex');
  await expect(drawer.locator('.idsDrawer-actions')).toHaveCSS('justify-content','flex-end');
  const layout=await drawer.evaluate((element, viewport)=>{
    const header=element.querySelector('.idsDrawer-title').getBoundingClientRect();
    const content=element.querySelector('.idsDrawer-content');
    const body=content.getBoundingClientRect();
    const footer=element.querySelector('.idsDrawer-actions').getBoundingClientRect();
    const bounds=element.getBoundingClientRect();
    const paddingBottom=parseFloat(getComputedStyle(element).paddingBottom);
    return {
      headerGap:body.top-header.bottom,
      footerGap:footer.top-body.bottom,
      bottomGap:bounds.top+element.clientTop+element.clientHeight-paddingBottom-footer.bottom,
      contentOverflows:content.scrollHeight>content.clientHeight,
      drawerOverflows:element.scrollWidth>element.clientWidth || bounds.left<0 || bounds.right>viewport.width || bounds.top<0 || bounds.bottom>viewport.height,
    };
  }, page.viewportSize());
  expect(layout.headerGap).toBeGreaterThanOrEqual(0);
  expect(layout.footerGap).toBeCloseTo(0, 0);
  expect(layout.bottomGap).toBeCloseTo(0, 0);
  expect(layout.contentOverflows).toBe(false);
  expect(layout.drawerOverflows).toBe(false);

  const scroll = await drawer.evaluate(element => {
    const content = element.querySelector('.idsDrawer-content');
    content.firstElementChild.style.minHeight = '200dvh';
    content.scrollTop = content.scrollHeight;
    element.scrollTop = element.scrollHeight;
    return {content:content.scrollTop, drawer:element.scrollTop};
  });
  expect(scroll.content).toBeGreaterThan(0);
  expect(scroll.drawer).toBe(0);
});

// A backdrop that appears at full strength flashes the page, and a translucent Drawer over it dims the panel area until the entrance ends.
test('Dialog and Drawer appear with their backdrop, and Drawer stays opaque, with only the public stylesheet', async ({page},testInfo) => {
  const markup=renderToStaticMarkup(h(React.Fragment,null,
    h(C.Dialog,{open:false,onOpenChange(){},'aria-label':'다이얼로그'},h(C.DialogContent,null,'본문')),
    h(C.Drawer,{open:false,onOpenChange(){},'aria-label':'드로어'},h(C.DrawerContent,null,'본문')),
  ));
  await mount(page,testInfo,markup,addPublicStyles);
  const entrance=name=>page.getByRole('dialog',{name,exact:true,includeHidden:true}).evaluate(element=>{
    element.showModal();
    const backdrop=()=>getComputedStyle(element,'::backdrop');
    const running=()=>element.ownerDocument.getAnimations().filter(animation=>animation.effect?.target===element);
    const transitions=running();
    transitions.forEach(transition=>{ transition.pause(); transition.currentTime=0; });
    const result={
      timing:Object.fromEntries(transitions.map(transition=>[`${transition.effect.pseudoElement ?? ''}${transition.transitionProperty}`,[transition.effect.getTiming().duration,transition.effect.getTiming().easing]])),
      start:{backdrop:backdrop().opacity, panel:getComputedStyle(element).opacity},
    };
    transitions.forEach(transition=>transition.finish());
    result.end={backdrop:backdrop().opacity, panel:getComputedStyle(element).opacity, translate:getComputedStyle(element).translate, color:backdrop().backgroundColor};
    element.close();
    running().forEach(transition=>transition.finish());
    result.closed=getComputedStyle(element).display;
    return result;
  });
  const overlay=await page.evaluate(()=>{
    const probe=document.createElement('span');
    probe.style.color='var(--ids-overlay-backdrop)';
    document.body.append(probe);
    const color=getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  const end={backdrop:'1', panel:'1', translate:'none', color:overlay};

  await page.emulateMedia({reducedMotion:'no-preference'});
  for (const name of ['다이얼로그','드로어']) {
    // Each showModal creates a new backdrop, so the second opening must fade in again.
    for (const round of [1,2]) {
      const result=await entrance(name);
      // The panel and the backdrop come to rest together.
      expect(result.timing,`${name} ${round}`).toEqual({translate:[240,'ease-out'], '::backdropopacity':[240,'ease-out'], ...(name === '다이얼로그' ? {opacity:[120,'ease-out']} : {})});
      expect(result.start,`${name} ${round}`).toEqual({backdrop:'0', panel:name === '드로어' ? '1' : '0'});
      expect(result.end,`${name} ${round}`).toEqual(end);
      expect(result.closed,`${name} ${round}`).toBe('none');
    }
  }

  await page.emulateMedia({reducedMotion:'reduce'});
  for (const name of ['다이얼로그','드로어']) {
    const result=await entrance(name);
    expect(result.timing,name).toEqual({});
    expect(result.start,name).toEqual({backdrop:'1', panel:'1'});
    expect(result.end,name).toEqual(end);
    expect(result.closed,name).toBe('none');
  }
});

test('Dialog and Drawer direct headers align copy and the close button with only the public stylesheet', {tag:['@theme','@mobile','@smoke']}, async ({page},testInfo) => {
  await mount(page, testInfo, '<div id="dialog-header-fixture"></div>', addPublicStyles);
  await page.locator('head').evaluate(head => {
    const viewport = head.ownerDocument.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    head.append(viewport);
  });
  const bundle = buildSync({
    stdin: {
      contents: `
        import {createElement as h, Fragment, useState} from 'react';
        import {createRoot} from 'react-dom/client';
        import {Button, Dialog, DialogActions, DialogContent, DialogTitle, Drawer, DrawerActions, DrawerContent, DrawerTitle, IconButton} from './dist/index.js';
        import {XIcon} from './dist/icons/index.js';
        const paragraphs = Array.from({length:30}, (_, index) => h('p', {key:index}, (index + 1) + '번째 운영 안내 문단입니다.'));
        function Example({name, drawer, header = true}) {
          const [open, setOpen] = useState(false);
          const Root = drawer ? Drawer : Dialog, Title = drawer ? DrawerTitle : DialogTitle;
          const Content = drawer ? DrawerContent : DialogContent, Actions = drawer ? DrawerActions : DialogActions;
          const title = h(Title, {id:name + '-title'}, name + ' 제목에 공유 범위와 담당 팀, 알림 대상을 함께 표시합니다');
          return h(Fragment, null,
            h(Button, {variant:'outline', onClick:() => setOpen(true)}, name + ' 열기'),
            h(Root, {
              variant:'divided', size:drawer ? 'md' : 'sm', open, onOpenChange:setOpen,
              'aria-labelledby':name + '-title', 'aria-describedby':header ? name + '-description' : undefined,
            },
              header ? h('header', null,
                h('div', null, title, h('p', {id:name + '-description'}, '긴 설명은 닫기 버튼과 겹치지 않도록 줄바꿈되고 본문만 스크롤됩니다.')),
                h(IconButton, {label:name + ' 닫기', onClick:() => setOpen(false)}, h(XIcon)),
              ) : title,
              h(Content, null, paragraphs),
              h(Actions, null, h(Button, {onClick:() => setOpen(false)}, '확인')),
            ),
          );
        }
        createRoot(document.getElementById('dialog-header-fixture')).render(h(Fragment, null,
          h(Example, {name:'다이얼로그'}), h(Example, {name:'드로어', drawer:true}), h(Example, {name:'제목형', header:false}),
        ));
      `,
      resolveDir: resolve(__dirname, '../packages/react'),
    },
    bundle: true,
    write: false,
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});

  for (const name of ['다이얼로그', '드로어']) {
    const opener = page.getByRole('button', {name:`${name} 열기`, exact:true});
    await opener.click();
    const dialog = page.getByRole('dialog', {name:new RegExp(`^${name} 제목`)});
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAccessibleDescription('긴 설명은 닫기 버튼과 겹치지 않도록 줄바꿈되고 본문만 스크롤됩니다.');
    await dialog.evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)));
    const header = dialog.locator(':scope > header');
    await expect(header).toHaveCSS('display', 'flex');
    await expect(header).toHaveCSS('border-bottom-width', '1px');
    await expect(header.getByRole('heading', {level:2})).toHaveCSS('border-bottom-width', '0px');
    // The app sets no color-scheme, so the browser's dialog color stays black; the title must follow --ids-text.
    const text = await dialog.evaluate(element => {
      const probe = element.ownerDocument.createElement('span');
      probe.style.color = 'var(--ids-text)';
      element.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    });
    await expect(header.getByRole('heading', {level:2})).toHaveCSS('color', text);
    const layout = await header.evaluate(element => {
      const rect = node => {
        const {top, right, bottom, left, width, height} = node.getBoundingClientRect();
        return {top, right, bottom, left, width, height};
      };
      const style = getComputedStyle(element);
      const title = element.querySelector('.idsDialog-title');
      const description = element.querySelector('.idsDialog-title + p');
      return {
        header:rect(element),
        padding:{top:parseFloat(style.paddingTop), right:parseFloat(style.paddingRight), left:parseFloat(style.paddingLeft)},
        title:rect(title),
        titleLines:Math.round(title.getBoundingClientRect().height / parseFloat(getComputedStyle(title).lineHeight)),
        titleMargin:getComputedStyle(title).margin,
        titlePadding:getComputedStyle(title).padding,
        description:rect(description),
        descriptionMarginBottom:getComputedStyle(description).marginBottom,
        close:rect(element.querySelector('.idsIconButton-root')),
        overflows:element.scrollWidth > element.clientWidth || element.closest('dialog').scrollWidth > element.closest('dialog').clientWidth,
      };
    });
    expect(layout.padding.top).toBe(16);
    expect(layout.titleMargin).toBe('0px');
    expect(layout.titlePadding).toBe('0px');
    expect(layout.descriptionMarginBottom).toBe('0px');
    expect(layout.title.left).toBeCloseTo(layout.header.left + layout.padding.left, 0);
    expect(layout.title.top).toBeCloseTo(layout.header.top + layout.padding.top, 0);
    expect(layout.description.left).toBeCloseTo(layout.title.left, 0);
    expect(layout.description.top - layout.title.bottom).toBeCloseTo(4, 0);
    expect(layout.close.top).toBeCloseTo(layout.title.top, 0);
    expect(layout.close.right).toBeCloseTo(layout.header.right - layout.padding.right, 0);
    expect(layout.close.width).toBeCloseTo(layout.close.height, 0);
    expect(layout.title.right).toBeLessThanOrEqual(layout.close.left);
    expect(layout.description.right).toBeLessThanOrEqual(layout.close.left);
    expect(layout.titleLines).toBeGreaterThan(1);
    expect(layout.overflows).toBe(false);

    const content = dialog.locator(':scope > .idsDialog-content');
    const headerTop = (await header.boundingBox()).y;
    const scroll = await dialog.evaluate(element => {
      const body = element.querySelector(':scope > .idsDialog-content');
      body.scrollTop = body.scrollHeight;
      element.scrollTop = element.scrollHeight;
      return {content:body.scrollTop, dialog:element.scrollTop};
    });
    expect(scroll.content).toBeGreaterThan(0);
    expect(scroll.dialog).toBe(0);
    expect((await header.boundingBox()).y).toBeCloseTo(headerTop, 0);
    await expect(content).toBeVisible();

    await header.getByRole('button', {name:`${name} 닫기`, exact:true}).click();
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
    await opener.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  }

  await page.getByRole('button', {name:'제목형 열기', exact:true}).click();
  const titleOnly = page.getByRole('dialog', {name:/^제목형 제목/});
  const title = titleOnly.getByRole('heading', {level:2});
  await expect(title).toHaveCSS('border-bottom-width', '1px');
  await expect(title).toHaveCSS('padding-top', '16px');
  await expect(title).toHaveCSS('padding-left', '16px');
  await page.keyboard.press('Escape');
  await expect(titleOnly).toBeHidden();
});

test('text areas share Field styles with the public stylesheet', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const markup=renderToStaticMarkup(h(React.Fragment,null,
    h('p',{id:'external-help'},'공통 안내'),
    h(C.TextArea,{label:'설명',id:'description',required:true,rows:3,helperText:'입력 안내',alignment:'start',className:'custom-container',classNames:{input:'custom-input'},'aria-describedby':'external-help'}),
    h(C.TextArea,{label:'오류 설명',error:'설명을 확인해주세요.',helperText:'오류 입력 안내',alignment:'center'}),
    h(C.TextArea,{label:'읽기 전용 설명',readOnly:true,defaultValue:'수정 불가',alignment:'end'}),
    h(C.TextArea,{label:'비활성 설명',disabled:true,defaultValue:'입력 불가'}),
    h(C.TextArea,{label:'긴 설명',rows:8}),
  ));
  await mount(page,testInfo,markup,addPublicStyles);
  await page.locator('head').evaluate(head => {
    const viewport = document.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    head.append(viewport);
  });
  const tokens=await page.evaluate(()=>{
    const probe=document.createElement('div'); document.body.append(probe);
    const color=token=>{probe.style.color=`var(--${token.startsWith('_') ? '_ids-' + token.slice(1) : 'ids-' + token})`;return getComputedStyle(probe).color;};
    const values={
      border:color('_field-border'), hover:color('_field-border-hover'), focus:color('focus'),
      danger:color('border-danger'), errorText:color('text-danger'), disabled:color('text-disabled'), readOnly:color('text-readonly'),
      disabledBorder:color('border-disabled'), disabledSurface:color('surface-disabled'), surface:color('surface-raised'),
      readOnlySurface:color('surface-readonly'), readOnlyBorder:color('border'),
    };
    probe.remove();return values;
  });

  const input=page.getByRole('textbox',{name:'설명',exact:true});
  const root=page.locator('.custom-container');
  await expect(root).toHaveClass(/\bidsTextArea-root\b/);
  await expect(root).toHaveClass(/\bidsField-alignStart\b/);
  await expect(input).toHaveClass(/\bidsField-input idsTextArea-input custom-input\b/);
  await expect(root.locator('.idsField-label')).toHaveAttribute('for','description');
  await expect(root.locator('.idsField-required')).toBeVisible();
  await expect(input).toHaveAccessibleDescription('공통 안내 입력 안내');
  await expect(input).toHaveCSS('border-top-color',tokens.border);
  await expect(input).toHaveCSS('background-color',tokens.surface);
  await expect(input).toHaveCSS('min-height','104px');
  await expect(input).toHaveCSS('padding-inline-start','12px');
  await expect(input).toHaveCSS('resize','vertical');
  await expect(input).toHaveCSS('text-align','start');
  expect((await input.boundingBox()).width).toBeCloseTo((await root.boundingBox()).width,0);
  expect((await page.getByLabel('긴 설명',{exact:true}).boundingBox()).height).toBeGreaterThan((await input.boundingBox()).height);
  if (!testInfo.project.use.hasTouch) {
    await input.hover();
    await expect(input).toHaveCSS('border-top-color',tokens.hover);
  }
  await page.keyboard.press('Tab');
  await expect(input).toBeFocused();
  await expect(input).not.toHaveCSS('box-shadow','none');

  const invalid=page.getByLabel('오류 설명',{exact:true});
  await expect(invalid).toHaveAttribute('aria-invalid','true');
  await expect(invalid).toHaveAccessibleDescription('오류 입력 안내 설명을 확인해주세요.');
  await expect(invalid).toHaveCSS('text-align','center');
  await expect(invalid).toHaveCSS('border-top-color',tokens.danger);
  await expect(page.locator('.idsTextArea-root .idsField-error')).toHaveCSS('color',tokens.errorText);
  await invalid.focus();
  await expect(invalid).not.toHaveCSS('box-shadow','none');
  await invalid.blur();

  const readOnly=page.getByLabel('읽기 전용 설명',{exact:true});
  await expect(readOnly).toHaveAttribute('readonly','');
  await expect(readOnly).toHaveCSS('text-align','end');
  // Read-only values use their own readable color, not the disabled one, on their own surface.
  expect(tokens.readOnly).not.toBe(tokens.disabled);
  await expect(readOnly).toHaveCSS('color',tokens.readOnly);
  await expect(readOnly).toHaveCSS('background-color',tokens.readOnlySurface);
  await expect(readOnly).toHaveCSS('border-top-color',tokens.readOnlyBorder);

  const disabled=page.getByLabel('비활성 설명',{exact:true});
  await expect(disabled).toBeDisabled();
  await expect(disabled).toHaveCSS('color',tokens.disabled);
  await expect(disabled).toHaveCSS('background-color',tokens.disabledSurface);
  await expect(disabled).toHaveCSS('border-top-color',tokens.disabledBorder);
  await expect(disabled).toHaveCSS('cursor','not-allowed');
});

test('temporal pickers use public Field styles for sizes, feedback and focus', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const pickers = [
    ['date', C.DatePicker, '2026-11-12'],
    ['time', C.TimePicker, '09:00'],
    ['datetime', C.DateTimePicker, '2026-11-12T09:00'],
    ['date-range', C.DateRangePicker, ['2026-11-12','2026-11-13']],
    ['datetime-range', C.DateTimeRangePicker, ['2026-11-12T09:00','2026-11-13T09:00']],
  ];
  const cases = [
    ['small', {size:'sm', helperText:'입력 형식을 확인하세요.'}],
    ['invalid', {error:'값을 확인하세요.'}],
    ['large', {size:'lg', readOnly:true}],
    ['disabled', {disabled:true}],
  ];
  const markup = pickers.map(([name, Picker, defaultValue]) => renderToStaticMarkup(h('section', {id:name},
    cases.map(([key, props]) => h(Picker, {key, className:key, label:`${name} ${key}`, defaultValue, ...props})),
  ))).join('');
  await page.route(url => url.pathname === '/', route => route.fulfill({
    contentType:'text/html',
    body:'<!doctype html>',
  }));
  await mount(page, testInfo, markup, addPublicStyles);
  await page.locator('head').evaluate(head => {
    const viewport = document.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    head.append(viewport);
  });

  const tokens = await page.evaluate(() => {
    const probe = document.createElement('span');
    document.body.append(probe);
    const color = token => {
      probe.style.color = `var(--${token.startsWith('_') ? '_ids-' + token.slice(1) : 'ids-' + token})`;
      return getComputedStyle(probe).color;
    };
    const values = {
      border: color('_field-border'),
      danger: color('border-danger'),
      disabled: color('text-disabled'),
      readOnly: color('text-readonly'),
      readOnlySurface: color('surface-readonly'),
      disabledSurface: color('surface-disabled'),
    };
    probe.remove();
    return values;
  });
  for (const [name] of pickers) {
    const picker = page.locator(`#${name}`);
    const stacked = name === 'datetime-range' && page.viewportSize().width <= 600;
    const group = state => picker.locator(`.${state} .idsField-group`);
    const input = state => group(state).getByRole('textbox').last();
    const action = state => group(state).getByRole('button');

    await expect(group('small')).toHaveCSS('height', stacked ? '64px' : '32px');
    await expect(group('large')).toHaveCSS('height', stacked ? '80px' : '40px');
    await expect(action('small')).toHaveCSS('width', '30px');
    await expect(input('small')).toHaveAccessibleDescription('입력 형식을 확인하세요.');
    await expect(group('small')).toHaveCSS('border-top-color', tokens.border);
    await expect(group('large')).toHaveCSS('background-color', tokens.readOnlySurface);
    await expect(input('large')).toHaveAttribute('readonly', '');
    await expect(input('large')).toHaveCSS('color', tokens.readOnly);
    // #75: the read-only open button stays disabled and is not drawn, so the role query no longer finds it.
    const readOnlyAction = group('large').locator('.idsField-action');
    await expect(readOnlyAction).toBeDisabled();
    await expect(readOnlyAction).toBeHidden();
    await expect(action('large')).toHaveCount(0);
    await expect(group('disabled')).toHaveCSS('background-color', tokens.disabledSurface);
    await expect(input('disabled')).toBeDisabled();
    await expect(input('disabled')).toHaveCSS('color', tokens.disabled);
    await expect(action('disabled')).toBeDisabled();

    await expect(group('invalid')).toHaveCSS('border-top-color', tokens.danger);
    await expect(input('invalid')).toHaveAccessibleDescription('값을 확인하세요.');
    await input('invalid').focus();
    expect(await group('invalid').evaluate(element => getComputedStyle(element, '::after').boxShadow)).toContain(tokens.danger);
    await input('invalid').press('Tab');
    await expect(action('invalid')).toBeFocused();
    await expect(action('invalid')).not.toHaveCSS('box-shadow', 'none');
  }
  const start = await page.locator('#datetime-range .small').getByLabel('시작 일시', {exact:true}).boundingBox();
  const end = await page.locator('#datetime-range .small').getByLabel('종료 일시', {exact:true}).boundingBox();
  if (page.viewportSize().width <= 600) {
    expect(end.x).toBe(start.x);
    expect(end.y).toBeGreaterThan(start.y);
  } else {
    expect(end.x).toBeGreaterThan(start.x);
    expect(end.y).toBe(start.y);
  }
});

test('inline Select sizes its chips and badges without changing the control height', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const options = [{value:'one', label:'디자인'}, {value:'two', label:'개발'}];
  const sizes = [
    {size:'sm', tagHeight:20, controlHeight:32},
    {size:'md', tagHeight:24, controlHeight:36},
    {size:'lg', tagHeight:28, controlHeight:40},
  ];
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    ...sizes.flatMap(({size}) => [false, true].map(readOnly =>
      h(C.MultiSelect, {
        key:`${size}-${readOnly}`, label:`${size} ${readOnly ? '읽기 전용' : '편집 가능'}`,
        size, options, readOnly, presentation:'inline', defaultValue:['one','two'], maxVisibleTags:1,
      }))),
  ));
  await mount(page, testInfo, markup, addPublicStyles);
  await page.locator('head').evaluate(head => {
    const viewport = document.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    head.append(viewport);
  });

  for (const {size, tagHeight, controlHeight} of sizes) {
    for (const readOnly of [false, true]) {
      const name = `${size} ${readOnly ? '읽기 전용' : '편집 가능'}`;
      const control = page.getByRole('combobox', {name:`${name}: 디자인, 개발`}).locator('..');
      await expect(control).toHaveCSS('height', `${controlHeight}px`);
      // #115: read-only values are read-only Chips (span), editable ones closable Chips.
      const tagClass = readOnly ? '.idsChip-root:not(.idsChip-closable)' : '.idsChip-closable';
      const tag = control.locator(`.idsSelect-tag${tagClass}`);
      await expect(tag.getByRole('button')).toHaveCount(readOnly ? 0 : 1);
      await expect(tag).toHaveAttribute('data-size', size);
      await expect(tag).toHaveCSS('height', `${tagHeight}px`);
      const metric = control.locator(`.idsSelect-tagMetric${tagClass}`).first();
      await expect(metric).toHaveAttribute('data-size', size);
      expect((await tag.boundingBox()).width).toBeCloseTo((await metric.boundingBox()).width);
      const more = control.locator('.idsSelect-more');
      await expect(more).toHaveText('+1개');
      if (readOnly) {
        await expect(more).toHaveAttribute('data-size', size);
        await expect(more).toHaveCSS('height', `${tagHeight}px`);
        await expect(control.locator('[data-more-metric]')).toHaveAttribute('data-size', size);
      }
    }
  }

  await page.locator('#cases .idsSelect-root').evaluateAll(elements => {
    for (const element of elements) element.style.setProperty('--ids-control-base-height', '48px');
  });
  for (const {size, controlHeight} of sizes) {
    const controls = page.locator(`.idsSelect-root[data-size="${size}"] > .idsSelect-inlineControl`);
    for (const control of await controls.all()) {
      await expect(control).toHaveCSS('height', `${controlHeight + 12}px`);
    }
  }
});

test('disabled Select variants match TextField appearance', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const options = [{value:'one', label:'디자인'}];
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    h(C.TextField, {label:'텍스트 입력', defaultValue:'디자인', disabled:true}),
    h(C.Select, {label:'기본 선택', options, defaultValue:'one', disabled:true}),
    h(C.SearchSelect, {label:'검색 선택', options, defaultValue:'one', disabled:true}),
    h(C.MultiSelect, {label:'복수 선택', options, defaultValue:['one'], disabled:true}),
    h(C.MultiSelect, {label:'태그 선택', options, defaultValue:['one'], disabled:true, readOnly:true, presentation:'inline'}),
    h(C.MultiSelect, {label:'읽기 전용 태그', options:[...options, {value:'two', label:'개발'}], defaultValue:['one','two'], readOnly:true, presentation:'inline', maxVisibleTags:1}),
  ));
  await mount(page, testInfo, markup, addPublicStyles);
  // Fields transition border colors from the UA defaults after the stylesheet loads; compare settled values.
  const reference = await page.getByRole('textbox', {name:'텍스트 입력'}).evaluate(async element => {
    await Promise.all(element.getAnimations().map(animation => animation.finished));
    const {backgroundColor, borderTopColor, color, cursor} = getComputedStyle(element);
    return {backgroundColor, borderTopColor, color, cursor};
  });

  for (const [name, grouped] of [['기본 선택', false], ['검색 선택', true], ['복수 선택', false], ['태그 선택', true]]) {
    const control = page.getByRole('combobox', {name:new RegExp(`^${name}(?::|$)`)});
    const frame = grouped ? control.locator('..') : control;
    await expect(control).toBeDisabled();
    await expect(frame).toHaveCSS('background-color', reference.backgroundColor);
    await expect(frame).toHaveCSS('border-top-color', reference.borderTopColor);
    await expect(frame).toHaveCSS('cursor', reference.cursor);
    await expect(control).toHaveCSS('color', reference.color);
  }
  const tag = page.getByRole('group', {name:'태그 선택 선택 항목'}).getByText('디자인', {exact:true});
  await expect(tag.filter({visible:true})).toHaveCSS('color', reference.color);
  // #115: read-only tags are read-only Chips outside the tab order, and the hidden count is a disclosure that lists every value.
  const readOnlyColor = await page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--ids-text-readonly)';
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  const readOnlyTags = page.getByRole('group', {name:'읽기 전용 태그 선택 항목'});
  await expect(readOnlyTags.locator('span.idsSelect-tag.idsChip-root.idsChip-soft')).toHaveText('디자인');
  await expect(readOnlyTags.locator('.idsSelect-tag')).toHaveCSS('color', readOnlyColor);
  await expect(readOnlyTags.getByRole('button')).toHaveCount(1);
  const readOnlyMore = readOnlyTags.getByRole('button', {name:'읽기 전용 태그 선택 항목 1개 더 보기', exact:true});
  await expect(readOnlyMore).toHaveText('+1개');
  await expect(readOnlyMore).toHaveAttribute('aria-expanded', 'false');
  await expect(readOnlyMore).toBeEnabled();
  await expect(readOnlyMore).toHaveCSS('color', readOnlyColor);
  expect(readOnlyColor).not.toBe(reference.color);
  const moreBox = await readOnlyMore.boundingBox();
  const visibleBadge = await readOnlyTags.locator('.idsSelect-tag').boundingBox();
  expect(moreBox.height, 'the read-only count keeps the tag height').toBeCloseTo(visibleBadge.height, 0);
  const measuredBadge = await readOnlyTags.locator('[data-tag-metric]').first().boundingBox();
  expect(visibleBadge.width).toBeCloseTo(measuredBadge.width);
});

test('all Spinner shapes fit their size from sm through xl', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const kinds=['ring','dual','dots','bars'];
  const markup=renderToStaticMarkup(h(React.Fragment,null,...kinds.flatMap(kind=>['sm','md','lg','xl'].map(size=>
    h('div',{'data-kind':kind,'data-spinner-size':size,key:`${kind}-${size}`},h(C.Spinner,{variant:kind,size}))
  ))));
  await mount(page,testInfo,markup);
  for(const kind of kinds) {
    const sizes=await page.locator(`[data-kind="${kind}"] > span`).evaluateAll(elements=>elements.map(element=>({width:element.getBoundingClientRect().width,height:element.getBoundingClientRect().height,overflow:element.scrollWidth>element.clientWidth})));
    const extra = ['dots','bars'].includes(kind) ? 8 : 0;
    expect(sizes,kind).toEqual([16,24,32,48].map(height=>({height,width:height+extra,overflow:false})));
  }
});

test('spinner durations and staggered animations follow speed in milliseconds', async ({page},testInfo) => {
  const kinds=['ring','dual','dots','bars'];
  const values=[undefined,900,0];
  const markup=renderToStaticMarkup(h(React.Fragment,null,...kinds.flatMap(kind=>values.map((speed,index)=>
    h('div',{'data-kind':kind,'data-speed':index,key:`${kind}-${index}`},
      h(C.Spinner,{variant:kind,speed}))
  ))));
  await mount(page,testInfo,markup);
  for (const kind of kinds) {
    for (const [index,duration] of [[0,'1s'],[1,'0.9s'],[2,'1s']]) {
      const root=page.locator(`[data-kind="${kind}"][data-speed="${index}"] > span`);
      const animated=root.locator('.idsSpinner-wheel, .idsSpinner-mark');
      for (const element of await animated.all()) await expect(element).toHaveCSS('animation-duration',duration);
      await expect(root).not.toHaveAttribute('speed',/./);
    }
  }
  // Negative offsets start the wave immediately, with all three marks at different phases.
  for (const kind of ['dots','bars']) {
    const marks = page.locator(`[data-kind="${kind}"][data-speed="1"] .idsSpinner-mark`);
    expect(await marks.evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).animationDelay))).toEqual(['-0.45s','-0.315s','-0.18s']);
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  for (const kind of kinds) {
    const root=page.locator(`[data-kind="${kind}"][data-speed="1"] > span`);
    const animated=root.locator('.idsSpinner-wheel, .idsSpinner-arc, .idsSpinner-mark');
    for (const element of await animated.all()) await expect(element).toHaveCSS('animation-name','none');
  }
});

test('Spinner delay reserves space and inherit follows the surrounding text', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const markup=renderToStaticMarkup(h('div',{style:{color:'#284b70'}},
    h(C.Spinner,{color:'inherit',delay:2000,thickness:3,track:false}),
    h(C.Spinner,{variant:'dots',color:'inherit'}),
    h(C.Spinner,{variant:'dual',track:true,style:{'--ids-spinner-track':'#b6b6b6'}}),
  ));
  await page.emulateMedia({reducedMotion:'reduce'});
  await mount(page,testInfo,markup,addPublicStyles);
  const root=page.locator('.idsSpinner-ring');
  const before=await root.evaluate(node=>{
    const animation=node.getAnimations()[0];
    animation.pause();
    animation.currentTime=1999;
    return {visibility:getComputedStyle(node).visibility, width:node.offsetWidth,height:node.offsetHeight};
  });
  expect(before).toEqual({visibility:'hidden',width:24,height:24});
  await expect(page.getByRole('status')).toHaveCount(2);
  await root.evaluate(node=>node.getAnimations()[0].finish());
  await expect(root).toBeVisible();
  await expect(page.getByRole('status')).toHaveCount(3);
  await expect(root).toHaveCSS('width','24px');
  await expect(root.locator('.idsSpinner-track')).toHaveCount(0);
  await expect(root.locator('.idsSpinner-arc')).toHaveCSS('stroke','rgb(40, 75, 112)');
  await expect(root.locator('.idsSpinner-arc')).toHaveCSS('stroke-width','3px');
  await expect(page.locator('.idsSpinner-mark').first()).toHaveCSS('background-color','rgb(40, 75, 112)');
  await expect(page.locator('.idsSpinner-dual .idsSpinner-track')).toHaveCSS('stroke','rgb(182, 182, 182)');
});

test('Skeleton shapes and motion work with only the public stylesheet', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const markup = renderToStaticMarkup(h('div', {
    role:'status',
    'aria-label':'콘텐츠를 불러오는 중',
    style:{display:'grid', gridTemplateColumns:'44px 200px', gap:16},
  },
    h(C.Skeleton, {className:'profile-placeholder', shape:'circle', width:44, height:44}),
    h('div', null,
      h(C.Skeleton, {'data-part':'title', width:'42%', height:14}),
      h(C.Skeleton, {'data-part':'line', width:'100%', height:10}),
      h(C.Skeleton, {'data-part':'line', width:'72%', height:10}),
    ),
    h('span', {id:'skeleton-color', style:{backgroundColor:'var(--ids-surface-pressed)'}}),
  ));
  await mount(page, testInfo, markup, addPublicStyles);
  await page.emulateMedia({reducedMotion:'no-preference'});

  const status = page.getByRole('status', {name:'콘텐츠를 불러오는 중', exact:true});
  const shapes = status.locator('.idsSkeleton-root');
  const avatar = status.locator('.profile-placeholder');
  const title = status.locator('[data-part="title"]');
  const lines = status.locator('[data-part="line"]');
  const color = await page.locator('#skeleton-color').evaluate(element => getComputedStyle(element).backgroundColor);
  await expect(shapes).toHaveCount(4);
  await expect(avatar).toHaveCSS('width', '44px');
  await expect(avatar).toHaveCSS('height', '44px');
  await expect(title).toHaveCSS('width', '84px');
  await expect(title).toHaveCSS('height', '14px');
  await expect(lines.first()).toHaveCSS('width', '200px');
  await expect(lines.last()).toHaveCSS('width', '144px');
  await expect(lines.last()).toHaveCSS('height', '10px');
  await expect(status).toHaveJSProperty('scrollWidth', await status.evaluate(element => element.clientWidth));

  for (const shape of await shapes.all()) {
    await expect(shape).toHaveAttribute('aria-hidden', 'true');
    await expect(shape).toHaveCSS('background-color', color);
    await expect(shape).toHaveCSS('animation-name', 'ids-motion-skeleton-pulse');
    await expect(shape).toHaveCSS('animation-duration', '1.6s');
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  for (const shape of await shapes.all()) {
    await expect(shape).toHaveCSS('animation-name', 'none');
    await expect(shape).toHaveCSS('opacity', '1');
  }
});

test('Skeleton props configure shape, dimensions and animation', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const markup = renderToStaticMarkup(h('div', {style:{width:200}},
    h(C.Skeleton, {id:'skeleton-default', width:'50%', height:24}),
    h(C.Skeleton, {id:'skeleton-circle', shape:'circle', width:44, height:44, animation:false}),
    h(C.Skeleton, {
      id:'skeleton-wave',
      shape:'rounded',
      width:80,
      height:'18px',
      animation:'wave',
      style:{width:120},
    }),
  ));
  await mount(page, testInfo, markup, addPublicStyles);
  await page.emulateMedia({reducedMotion:'no-preference'});

  const rectangle = page.locator('#skeleton-default');
  const circle = page.locator('#skeleton-circle');
  const wave = page.locator('#skeleton-wave');
  const waveAnimation = () => wave.evaluate(element => getComputedStyle(element, '::after').animationName);

  await expect(rectangle).toHaveCSS('width', '100px');
  await expect(rectangle).toHaveCSS('height', '24px');
  await expect(rectangle).toHaveCSS('border-top-left-radius', '0px');
  await expect(rectangle).toHaveCSS('animation-name', 'ids-motion-skeleton-pulse');
  await expect(circle).toHaveCSS('width', '44px');
  await expect(circle).toHaveCSS('height', '44px');
  await expect(circle).toHaveCSS('border-top-left-radius', '50%');
  await expect(circle).toHaveCSS('animation-name', 'none');
  await expect(wave).toHaveCSS('width', '120px');
  await expect(wave).toHaveCSS('height', '18px');
  await expect(wave).toHaveCSS('border-top-left-radius', '4px');
  await expect(wave).toHaveCSS('animation-name', 'none');
  await expect.poll(waveAnimation).toBe('ids-motion-skeleton-wave');
  for (const prop of ['variant', 'width', 'height', 'animation']) {
    expect(await wave.getAttribute(prop)).toBeNull();
  }

  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(rectangle).toHaveCSS('animation-name', 'none');
  await expect.poll(waveAnimation).toBe('none');
});

test('ring and dual spinners rotate continuously as the arc length varies', async ({page},testInfo) => {
  const markup=renderToStaticMarkup(h(React.Fragment,null,...['ring','dual'].map(kind=>
    h('div',{'data-kind':kind,key:kind},h(C.Spinner,{variant:kind,speed:900}))
  )));
  await mount(page,testInfo,markup);
  for (const kind of ['ring','dual']) {
    const root=page.locator(`[data-kind="${kind}"] > span`);
    await expect(root.locator('.idsSpinner-wheel')).toHaveCSS('animation-timing-function','linear');
    await expect(root.locator('.idsSpinner-wheel')).toHaveCSS('animation-duration','0.9s');
    const arc = root.locator('.idsSpinner-arc').last();
    await expect(arc).toHaveCSS('animation-duration','0.9s');
    const lengths = await arc.evaluate(node => {
      const motion = node.getAnimations()[0];
      motion.pause();
      return [0,450,900].map(time => {
        motion.currentTime = time;
        return getComputedStyle(node).strokeDasharray;
      });
    });
    expect(lengths[0]).not.toBe(lengths[1]);
    expect(lengths[0]).toBe(lengths[2]);
  }
});

test('list styles cover native items, keyboard focus and selection states', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    h(C.List, {className:'custom-list', maxHeight:96},
      h(C.ListItem, {className:'custom-item'}, '디자인 시스템'),
      h('li', null, '브랜드 가이드'),
      h(C.ListItem, null, '웹사이트 개선')),
    h(C.SelectableList, {className:'custom-group', 'aria-label':'프로젝트'},
      h(C.SelectableListItem, {className:'custom-option', 'aria-current':true}, '선택된 프로젝트'),
      h(C.SelectableListItem, {disabled:true}, '보관된 프로젝트'),
      h('button', {type:'button'}, '새 프로젝트')),
  ));
  await mount(page, testInfo, markup);
  await page.evaluate(() => {
    const viewport = document.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    document.head.append(viewport);
  });

  const list = page.locator('.idsList-root');
  const items = list.getByRole('listitem');
  await expect(list).toContainClass('idsList-root custom-list');
  await expect(items.first()).toHaveClass('idsList-item custom-item');
  await expect(items.nth(1)).toHaveCSS('display', 'flex');
  await expect(items.first()).toHaveCSS('padding-inline-start', '12px');
  await expect(items.first()).toHaveCSS('border-bottom-width', '1px');
  await page.keyboard.press('Tab');
  await expect(list).toBeFocused();
  await expect(list).not.toHaveCSS('box-shadow', 'none');
  await page.keyboard.press('End');
  await expect.poll(() => list.evaluate(node => node.scrollTop)).toBeGreaterThan(0);

  const group = page.getByRole('group', {name:'프로젝트'});
  const active = group.getByRole('button', {name:'선택된 프로젝트'});
  const disabled = group.getByRole('button', {name:'보관된 프로젝트'});
  const native = group.getByRole('button', {name:'새 프로젝트'});
  await expect(group).toHaveClass('idsSelectableList-root custom-group');
  await expect(active).toHaveClass('idsSelectableList-item custom-option');
  await expect(disabled).toBeDisabled();
  await expect(native).toHaveCSS('display', 'flex');
  const color = (element, property) => element.evaluate(
    (node, name) => getComputedStyle(node)[name], property,
  );
  const selectedBackground = await color(active, 'backgroundColor');
  expect(selectedBackground).not.toBe('rgba(0, 0, 0, 0)');
  expect(selectedBackground).not.toBe(await color(native, 'backgroundColor'));
  expect(await color(disabled, 'color')).not.toBe(await color(native, 'color'));
  await page.keyboard.press('Tab');
  await expect(active).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(native).toBeFocused();
  expect(await group.evaluate(node => node.scrollWidth)).toBe(await group.evaluate(node => node.clientWidth));
});

test('current list items ignore pointer input while pressed items remain interactive', {tag:['@theme','@mobile']}, async ({page,isMobile},testInfo) => {
  const markup = renderToStaticMarkup(h(C.SelectableList, {'aria-label':'프로젝트'},
    h(C.SelectableListItem, {'aria-current':true}, '현재 프로젝트'),
    h(C.SelectableListItem, {'aria-pressed':true}, '고정된 프로젝트'),
    h(C.SelectableListItem, {'aria-pressed':false}, '다른 프로젝트'),
  ));
  await mount(page, testInfo, markup);

  const current = page.getByRole('button', {name:'현재 프로젝트'});
  const pressed = page.getByRole('button', {name:'고정된 프로젝트'});
  const currentColor = await current.evaluate(button => getComputedStyle(button).backgroundColor);
  expect(currentColor).not.toBe('rgba(0, 0, 0, 0)');
  // Both are selected and look the same (#218). Only the pressed item can be released again.
  await expect(pressed).toHaveCSS('background-color', currentColor);
  await expect(page.getByRole('button', {name:'다른 프로젝트'})).not.toHaveCSS('background-color', currentColor);
  await expect(current).toHaveCSS('pointer-events', 'none');
  await expect(pressed).toHaveCSS('pointer-events', 'auto');
  await page.locator('.idsSelectableList-item').evaluateAll(buttons => {
    for (const button of buttons) {
      for (const event of ['pointerover', 'pointerdown', 'click']) {
        button.addEventListener(event, () => button.setAttribute(`data-received-${event}`, 'true'));
      }
    }
  });

  const bounds = await current.boundingBox();
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  await page.mouse.click(x, y);
  if (isMobile) await page.touchscreen.tap(x, y);
  for (const event of ['pointerover', 'pointerdown', 'click']) {
    await expect(current).not.toHaveAttribute(`data-received-${event}`, 'true');
  }
  await expect(current).toHaveCSS('background-color', currentColor);
  await page.keyboard.press('Tab');
  await expect(current).toBeFocused();
  await pressed.click();
  await expect(pressed).toHaveAttribute('data-received-click', 'true');
});

test('lists and tables size to their rows, cap overflow, or fill their flex parent', {tag:'@mobile'}, async ({page},testInfo) => {
  const rows = Array.from({length:20}, (_, index) => `프로젝트 ${index + 1}`);
  const tableRow = (Component, text) => h(C.TableRow, {key:text}, h(Component, null, text));
  const components = [
    ['list', (items, props) => h(C.List, props, items.map(item => h(C.ListItem, {key:item}, item)))],
    ['selectable', (items, props) => h(C.SelectableList, props, items.map(item => h(C.SelectableListItem, {key:item}, item)))],
    ['table', (items, props) => h(C.Table, props,
      h(C.TableHeader, null, tableRow(C.TableHeaderCell, '프로젝트')),
      h(C.TableBody, null, items.map(item => tableRow(C.TableCell, item))),
      h(C.TableFooter, null, tableRow(C.TableCell, '합계')))],
  ];
  await mount(page, testInfo, components.map(([name, render]) => renderToStaticMarkup(h('section', {id:name},
    h('div', {className:'natural'}, render(rows.slice(0, 1), {})),
    h('div', {className:'short'}, render(rows.slice(0, 1), {maxHeight:160})),
    h('div', {className:'long', style:{width:280}}, render(rows, {maxHeight:'160px'})),
    h('div', {className:'fill', style:{display:'flex', flexDirection:'column', height:320}},
      h('div', null, '상위 영역'), render(rows.slice(0, 1), {fillHeight:true})),
  ))).join(''));

  for (const [name] of components) {
    const short = page.locator(`#${name} .short > *`);
    const natural = page.locator(`#${name} .natural > *`);
    const long = page.locator(`#${name} .long > *`);
    const fill = page.locator(`#${name} .fill > :last-child`);
    const height = element => element.getBoundingClientRect().height;
    expect(await short.evaluate(height)).toBeLessThan(160);
    expect(Math.abs(await short.evaluate(height) - await natural.evaluate(height))).toBeLessThanOrEqual(1);
    await expect(long).toHaveCSS('height', '160px');
    const longViewport = name === 'table' ? long.locator('.idsTable-scroll') : long;
    const fillViewport = name === 'table' ? fill.locator('.idsTable-scroll') : fill;
    expect(await longViewport.evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true);
    expect(await fill.evaluate(height)).toBeGreaterThan(210);
    expect(await fillViewport.evaluate(element => element.scrollHeight)).toBe(await fillViewport.evaluate(element => element.clientHeight));
  }

  const cappedTable = page.locator('#table .long .idsTable-scroll');
  const pinned = await cappedTable.evaluate(element => {
    const header = element.querySelector('thead');
    const footer = element.querySelector('tfoot');
    const top = header.getBoundingClientRect().top;
    const bottom = footer.getBoundingClientRect().bottom;
    element.scrollTop = 240;
    element.scrollLeft = 80;
    return {x:element.scrollLeft, y:element.scrollTop, top:header.getBoundingClientRect().top - top, bottom:footer.getBoundingClientRect().bottom - bottom};
  });
  expect(pinned.x).toBeGreaterThan(0);
  expect(pinned.y).toBeGreaterThan(0);
  expect(pinned.top).toBeCloseTo(0, 0);
  expect(pinned.bottom).toBeCloseTo(0, 0);

  const list = page.locator('#list .long > *');
  await list.press('End');
  await expect.poll(() => list.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
});

test('Table uses shared spacing and row colors with the public stylesheet', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const renderTable = size => h(C.Table, {size, interactive: true, scrollLabel: size},
    h(C.TableHeader, null, h(C.TableRow, null, h(C.TableHeaderCell, null, '프로젝트'))),
    h(C.TableBody, null,
      h(C.TableRow, {'data-selected':true}, h(C.TableCell, null, '디자인')),
      h(C.TableRow, {'data-selected':false}, h(C.TableCell, null, '개발'))),
    h(C.TableFooter, null, h(C.TableRow, null, h(C.TableCell, null, '합계'))),
  );
  await mount(page, testInfo,
    renderToStaticMarkup(h(React.Fragment, null, renderTable('md'), renderTable('sm'), renderTable('lg'),
      h('span', {id:'table-hover', style:{backgroundColor:'var(--ids-surface-hover)'}}))),
    addPublicStyles);

  for (const [density, padding] of [['sm', '4px'], ['md', '8px'], ['lg', '12px']]) {
    const table = page.getByRole('region', {name:density});
    for (const cell of [table.getByRole('columnheader'), table.getByRole('cell', {name:'디자인'}), table.getByRole('cell', {name:'합계'})]) {
      await expect(cell).toHaveCSS('padding-block-start', padding);
      await expect(cell).toHaveCSS('padding-block-end', padding);
      await expect(cell).toHaveCSS('padding-inline-start', '16px');
    }
  }

  const normal = page.getByRole('region', {name:'md'});
  const normalHeader = normal.getByRole('columnheader');
  const normalCell = normal.getByRole('cell', {name:'디자인'});
  await expect(normalCell).toHaveCSS('border-bottom-width', '1px');
  const sectionColor = await normalHeader.evaluate(cell => getComputedStyle(cell).borderBottomColor);
  await expect(normalCell).not.toHaveCSS('border-bottom-color', sectionColor);
  await expect(normal.getByRole('row', {name:'디자인'})).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const unselected = normal.getByRole('row', {name:'개발'});
  await expect(unselected).toHaveAttribute('data-selected', 'false');
  await expect(unselected).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  if (!testInfo.project.use.hasTouch) {
    const hoverColor = await page.locator('#table-hover').evaluate(node => getComputedStyle(node).backgroundColor);
    await unselected.hover();
    await expect(unselected).toHaveCSS('background-color', hoverColor);
  }
  await page.keyboard.press('Tab');
  await expect(normal).toBeFocused();
  await expect(normal).not.toHaveCSS('box-shadow', 'none');
});

test('bounded tables keep the vertical scrollbar between the header and footer', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  await mount(page,testInfo,'<div id="table-example" style="width:280px"></div>',addPublicStyles);
  const bundle = buildSync({
    stdin:{contents:`import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {Table, TableHeader, TableBody, TableFooter, TableRow, TableCell, TableHeaderCell} from '@idenflu/idf-ui-react';
      function Example() {
        const [expanded, setExpanded] = useState(false);
        return h('div', {style:{display:'flex', flexDirection:'column', height:280}},
          h('button', {onClick:() => setExpanded(!expanded)}, '행 수 변경'),
          h(Table, {fillHeight:true, maxHeight:200, scrollLabel:'프로젝트 목록'},
            h(TableHeader, null, h(TableRow, null, h(TableHeaderCell, {scope:'col'}, '프로젝트'))),
            h(TableBody, null, Array.from({length:expanded ? 20 : 1}, (_, index) =>
              h(TableRow, {key:index}, h(TableCell,null,'프로젝트 ' + (index + 1))))),
            h(TableFooter, null, h(TableRow, null, h(TableCell, null, '합계')))));
      }
      createRoot(document.getElementById('table-example')).render(h(Example));`,resolveDir:resolve(__dirname,'..'),loader:'js'},
    bundle:true,write:false,platform:'browser',format:'iife',logLevel:'silent',
    alias:{
      '@idenflu/idf-ui-react':resolve(__dirname,'../packages/react/dist/index.js'),
      react:resolve(__dirname,'../node_modules/react'),
      'react-dom':resolve(__dirname,'../node_modules/react-dom'),
    },
    nodePaths:[resolve(__dirname,'../packages/react/node_modules')],
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  const viewport = page.getByRole('region', {name:'프로젝트 목록',exact:true});
  const vertical = page.getByRole('scrollbar').and(page.locator('[aria-orientation="vertical"]'));
  const horizontal = page.getByRole('scrollbar').and(page.locator('[aria-orientation="horizontal"]'));
  const toggle = page.getByRole('button', {name:'행 수 변경'});
  const firstCell = viewport.getByRole('cell', {name:'프로젝트 1',exact:true});
  const lastCell = viewport.getByRole('cell', {name:'프로젝트 20',exact:true});
  const footer = viewport.locator('tfoot');
  const footerCell = footer.getByRole('cell', {name:'합계'});
  await expect(firstCell).toBeVisible();
  await expect(vertical).toHaveCount(0);
  await expect(horizontal).toBeVisible();
  const sectionColor = await footerCell.evaluate(cell => getComputedStyle(cell).borderTopColor);
  await expect(firstCell).toHaveCSS('border-bottom-color', sectionColor);
  await toggle.click();
  await expect(vertical).toBeVisible();
  await expect(horizontal).toBeVisible();
  await expect(lastCell).toHaveCSS('border-bottom-color', 'rgba(0, 0, 0, 0)');
  await expect(lastCell).toHaveCSS('border-bottom-width', '1px');
  await expect(firstCell).not.toHaveCSS('border-bottom-color', 'rgba(0, 0, 0, 0)');
  await expect(footerCell).toHaveCSS('border-top-color', sectionColor);
  const header = viewport.locator('thead');
  const initial = await vertical.boundingBox();
  const headerBounds = await header.boundingBox();
  const footerBounds = await footer.boundingBox();
  expect(Math.abs(initial.y - (headerBounds.y + headerBounds.height))).toBeLessThanOrEqual(1);
  expect(Math.abs(initial.y + initial.height - footerBounds.y)).toBeLessThanOrEqual(1);

  await vertical.press('End');
  await expect.poll(() => viewport.evaluate(element => element.scrollHeight - element.clientHeight - element.scrollTop)).toBeLessThanOrEqual(1);
  expect((await header.boundingBox()).y).toBeCloseTo(headerBounds.y, 0);
  expect((await footer.boundingBox()).y).toBeCloseTo(footerBounds.y, 0);
  const lastRow = await viewport.getByRole('row', {name:'프로젝트 20',exact:true}).boundingBox();
  expect(lastRow.y + lastRow.height).toBeLessThanOrEqual(footerBounds.y + 1);
  await viewport.evaluate(element => { element.scrollTop = 0; });
  await expect(vertical).toHaveAttribute('aria-valuenow', '0');

  await horizontal.press('End');
  await expect.poll(() => viewport.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  expect((await header.boundingBox()).x).toBeCloseTo((await viewport.locator('tbody').boundingBox()).x, 0);
  await toggle.click();
  await expect(vertical).toHaveCount(0);
  await expect(firstCell).toHaveCSS('border-bottom-color', sectionColor);
});

test('DataGrid uses independent control sizes and semantic slots with only public styles', {tag:['@theme','@mobile','@smoke']}, async ({page},testInfo) => {
  const columns = [
    {id:'name',header:'이름',accessor:row=>row.name,pinned:'start',filter:'text',editable:true,width:160},
    {id:'amount',header:'수량',accessor:row=>row.amount,filter:'number',width:180},
    {id:'team',header:'팀',accessor:row=>row.team,filter:'select',filterOptions:[{value:'a',label:'A'}],width:150},
  ];
  const markup = renderToStaticMarkup(h(C.DataGrid,{
    label:'스타일 그리드',rows:[{id:'one',name:'프로젝트',amount:10,team:'a'}],columns,getRowId:row=>row.id,
    selectable:true,defaultSelectedRowIds:['one'],defaultDensity:'compact',toolbarSize:'lg',className:'custom-grid',
    toolbarActions:h(React.Fragment,null,h(C.Button,null,'기본 도구'),h(C.Button,{size:'md'},'고정 크기')),onCellEdit:()=>{},
  }));
  await mount(page,testInfo,markup,addPublicStyles);
  await page.locator('head').evaluate(head => {
    const viewport = head.ownerDocument.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    head.append(viewport);
  });
  const root = page.getByRole('group',{name:'스타일 그리드',exact:true});
  await expect(root).toHaveClass(/\bidsDataGrid-root idsDataGrid-compact custom-grid\b/);
  const toolbar = root.locator('.idsDataGrid-tools');
  await expect(toolbar).toHaveAttribute('data-size','lg');
  await expect(toolbar.getByRole('button',{name:'기본 도구'})).toHaveCSS('min-height','40px');
  await expect(toolbar.getByRole('button',{name:'고정 크기'})).toHaveCSS('min-height','36px');
  await expect(toolbar.locator('.idsField-group')).toHaveCSS('height','40px');
  const filterRow = root.locator('.idsDataGrid-filterRow');
  await expect(filterRow).toHaveAttribute('data-size','lg');
  const filters = filterRow.locator('input.idsField-input:not([role=spinbutton]), .idsDataGrid-numberFilter .idsField-group, button[role=combobox]');
  await expect(filters).toHaveCount(4);
  for (const item of await filters.all()) {
    await expect(item).toHaveCSS('height','40px');
  }
  const bounds = filterRow.getByRole('spinbutton');
  await expect(bounds).toHaveCount(2);
  for (const input of await bounds.all()) await expect(input).toHaveCSS('height','38px');
  await expect(root.locator('.idsDataGrid-pageSize .idsSelect-trigger')).toHaveCSS('height','36px');
  await expect(root.locator('thead th').first()).toHaveCSS('height','40px');
  const selected = root.locator('tbody tr[data-selected="true"] > td').first();
  const selectedColor = await root.evaluate(element=>{
    const probe = document.createElement('span');
    probe.style.color = 'var(--ids-surface-selected)';
    element.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  await expect(selected).toHaveCSS('background-color',selectedColor);
  await expect(root.locator('.idsDataGrid-visuallyHidden').first()).toHaveCSS('width','1px');
  expect((await root.boundingBox()).width).toBeLessThanOrEqual((await page.locator('#cases').boundingBox()).width);
  const sort = root.locator('.idsDataGrid-sort').first();
  await sort.focus();
  await expect(sort).not.toHaveCSS('box-shadow','none');
});

test('virtualized DataGrid fills a tall flex parent and can scroll to the final row', {tag:'@mobile'}, async ({page},testInfo) => {
  await mount(page,testInfo,'<div id="grid-layout" style="display:flex;flex-direction:column;height:700px"><div>상위 영역</div><div id="mount-grid" style="display:contents"></div></div>');
  const bundle = buildSync({
    stdin:{contents:`import {createElement as h} from 'react';
      import {createRoot} from 'react-dom/client';
      import {DataGrid} from '@idenflu/idf-ui-react';
      const rows = Array.from({length:200}, (_, id) => ({id:String(id), name:'프로젝트 ' + (id + 1)}));
      createRoot(document.getElementById('mount-grid')).render(h(DataGrid, {
        label:'가상 프로젝트 목록', rows, columns:[{id:'name', header:'이름', accessor:row=>row.name}],
        getRowId:row=>row.id, virtualized:true, fillHeight:true, searchable:false, showColumnVisibility:false
      }));`,resolveDir:resolve(__dirname,'..'),loader:'js'},
    bundle:true,write:false,platform:'browser',format:'iife',logLevel:'silent',
    alias:{
      '@idenflu/idf-ui-react':resolve(__dirname,'../packages/react/dist/index.js'),
      react:resolve(__dirname,'../node_modules/react'),
      'react-dom':resolve(__dirname,'../node_modules/react-dom'),
    },
    nodePaths:[resolve(__dirname,'../packages/react/node_modules')],
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  const grid = page.getByRole('group', {name:'가상 프로젝트 목록'});
  const viewport = grid.locator('.idsDataGrid-scroll');
  await expect.poll(() => viewport.evaluate(element => element.clientHeight)).toBeGreaterThan(480);
  expect(await grid.evaluate(element => Math.abs(element.getBoundingClientRect().bottom - element.closest('#grid-layout').getBoundingClientRect().bottom))).toBeLessThan(1);
  await expect.poll(async () => {
    await viewport.evaluate(element => { element.scrollTop = element.scrollHeight; });
    return viewport.getByRole('cell', {name:'프로젝트 200',exact:true}).count();
  }).toBe(1);
});

test('Popover styles and restores focus with only the public stylesheet', {tag:['@theme','@mobile','@smoke']}, async ({page},testInfo) => {
  await mount(page, testInfo, '<div id="popover-fixture"></div>', addPublicStyles);
  await page.locator('head').evaluate(head => {
    const viewport = head.ownerDocument.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    head.append(viewport);
  });
  const bundle = buildSync({
    stdin: {
      contents: `
        import {createElement as h} from 'react';
        import {createRoot} from 'react-dom/client';
        import {Button, Popover} from './dist/index.js';
        createRoot(document.getElementById('popover-fixture')).render(
          h(Popover, {trigger:h(Button, null, '표시 설정'), label:'설정 패널'},
            h('strong', null, '보기 방식'),
            h(Button, {disabled:true}, '저장'),
          ),
        );
      `,
      resolveDir: resolve(__dirname, '../packages/react'),
    },
    bundle: true,
    write: false,
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});

  const trigger = page.getByRole('button', {name:'표시 설정'});
  const panel = page.locator('.idsPopover-root > .idsPopover-content');
  await expect(panel).toBeHidden();
  await trigger.press('Enter');
  await expect(page.getByRole('dialog', {name:'설정 패널'})).toBeVisible();
  await expect(panel).toHaveCSS('background-color', testInfo.project.use.colorScheme === 'dark' ? 'rgb(38, 38, 38)' : 'rgb(255, 255, 255)');
  await expect(panel).toHaveCSS('border-top-width', '1px');
  await expect(panel).not.toHaveCSS('box-shadow', 'none');
  await expect(panel).toHaveCSS('width', testInfo.project.name === 'mobile' ? '272px' : '288px');
  // The width limit includes padding even when the host does not reset box sizing.
  if (testInfo.project.name === 'mobile') {
    await page.evaluate(() => document.documentElement.style.setProperty('--ids-space-unit', '6px'));
    await expect.poll(async () => {
      const bounds = await panel.boundingBox();
      return bounds.x >= 0 && bounds.x + bounds.width <= page.viewportSize().width;
    }).toBe(true);
  }
  await expect(panel.getByRole('button', {name:'저장'})).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('standalone calendar disabled days and controls inside Popover retain their styles', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  await mount(page,testInfo,'<div id="interactive"></div>');
  const bundle=buildSync({
    stdin:{contents:`import * as React from 'react';
      import {createRoot} from 'react-dom/client';
      import {DatePicker,Popover,TextField,Button,Grid} from '@idenflu/idf-ui-react';
      import {SearchIcon} from '@idenflu/idf-ui-react/icons';
      const h=React.createElement;
      createRoot(document.getElementById('interactive')).render(h(React.Fragment,null,
        h(DatePicker,{label:'선택 가능 일자',defaultValue:'2026-11-12',min:'2026-11-12',max:'2026-11-20'}),
        h(Popover,{trigger:h('button', {type:'button'}, '검색 설정'),label:'검색 설정',defaultOpen:true},
          h(TextField,{label:'프로젝트 검색',action:h(Button,{iconOnly:true,'aria-label':'검색 실행'},h(SearchIcon))})),
        h(Grid,{container:true,columns:2,gap:16},h('div',null,'첫 열'),h('div',null,'둘째 열'))
      ));`,resolveDir:resolve(__dirname,'..'),loader:'js'},
    bundle:true,write:false,platform:'browser',format:'iife',logLevel:'silent',
    // Resolve one React copy even when the repository root also installs React.
    alias:{
      '@idenflu/idf-ui-react/icons':resolve(__dirname,'../packages/react/dist/icons/index.js'),
      '@idenflu/idf-ui-react':resolve(__dirname,'../packages/react/dist/index.js'),
      react:resolve(__dirname,'../packages/react/node_modules/react'),
      'react-dom':resolve(__dirname,'../packages/react/node_modules/react-dom'),
    },
    nodePaths:[resolve(__dirname,'../packages/react/node_modules')],
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  const search=page.getByRole('button',{name:'검색 실행',exact:true});
  await expect(search).toBeVisible();
  await expect(search).toHaveCSS('margin-top','0px');
  const grid=page.locator('.idsGrid-root');
  await expect(grid).toHaveCSS('display','grid');
  const columns=await grid.evaluate(element=>getComputedStyle(element).gridTemplateColumns.split(' '));
  expect(columns).toHaveLength(2);
  await page.getByRole('button',{name:'달력 열기',exact:true}).click();
  const blocked=page.getByRole('button',{name:'2026년 11월 11일',exact:true});
  const allowed=page.getByRole('button',{name:'2026년 11월 13일',exact:true});
  await expect(blocked).toBeDisabled();
  const disabledColor=await page.evaluate(()=>{
    const probe=document.createElement('span');probe.style.color='var(--ids-text-disabled)';document.body.append(probe);
    const color=getComputedStyle(probe).color;probe.remove();return color;
  });
  await expect(blocked).toHaveCSS('color',disabledColor);
  await blocked.hover({force:true});
  await expect(blocked).toHaveCSS('color',disabledColor);
  await allowed.click();
  await expect(page.getByLabel('선택 가능 일자',{exact:true})).toHaveValue('2026-11-13');
});

test('Button, TextField, Select and NumberField share a row across type and control height settings', {tag:'@theme'}, async ({page},testInfo) => {
  const rows = [
    {key:'ko', button:'변경 저장', text:'프로젝트 일정', option:'디자인 시스템', unit:'원'},
    {key:'en', button:'Save changes', text:'Project plan', option:'Design system', unit:'USD'},
  ];
  const cell = child => h('div', {style:{flex:'1 1 0', minWidth:0}}, child);
  await mount(page, testInfo, renderToStaticMarkup(h(React.Fragment, null, rows.map(row => h('div', {key:row.key, 'data-row':row.key, style:{display:'flex', gap:8, alignItems:'center'}},
    h(C.Button, null, row.button),
    cell(h(C.TextField, {label:`${row.key} 텍스트`, hideLabel:true, defaultValue:row.text})),
    cell(h(C.Select, {label:`${row.key} 선택`, hideLabel:true, options:[{value:'a', label:row.option}], defaultValue:'a'})),
    cell(h(C.NumberField, {label:`${row.key} 금액`, hideLabel:true, defaultValue:'1234567', grouping:true, unit:row.unit})),
  )))), addPublicStyles);

  // Each docs screen setting changes one root token; the others keep their defaults.
  const settings = [[], ['--ids-font-size-base','18px'], ['--ids-font-size-base','12px'], ['--ids-line-height-base','32px'], ['--ids-line-height-base','18px'], ['--ids-control-base-height','48px'], ['--ids-control-base-height','32px']];
  for (const [name, value] of settings) {
    const setting = name ? `${name}: ${value}` : '기본값';
    await page.locator('html').evaluate((root, [property, size]) => {
      root.style.removeProperty('--ids-font-size-base'); root.style.removeProperty('--ids-line-height-base'); root.style.removeProperty('--ids-control-base-height');
      if (property) root.style.setProperty(property, size);
    }, [name, value]);
    await settleFonts(page);
    const result = await page.evaluate(() => [...document.querySelectorAll('[data-row]')].map(row => {
      const glyphs = node => { const range = document.createRange(); range.selectNodeContents(node); return range.getBoundingClientRect(); };
      const middle = rect => rect.top + rect.height / 2;
      // Inputs center their text in the content box.
      const contentMiddle = element => {
        const rect = element.getBoundingClientRect(), style = getComputedStyle(element);
        return (rect.top + parseFloat(style.borderTopWidth) + parseFloat(style.paddingTop) + rect.bottom - parseFloat(style.borderBottomWidth) - parseFloat(style.paddingBottom)) / 2;
      };
      const button = row.querySelector('.idsButton-root');
      const input = row.querySelector('.idsField-root:not(:has(.idsField-group)) .idsField-input');
      const trigger = row.querySelector('.idsSelect-trigger'), value = trigger.querySelector('.idsSelect-valueText');
      const group = row.querySelector('.idsField-group'), amount = group.querySelector('input'), unit = group.querySelector('.idsNumberField-unit');
      const boxes = {button:button.getBoundingClientRect(), text:input.getBoundingClientRect(), select:trigger.getBoundingClientRect(), number:group.getBoundingClientRect()};
      const text = {button:middle(glyphs(button)), text:contentMiddle(input), select:middle(glyphs(value)), number:contentMiddle(amount), unit:middle(glyphs(unit))};
      const offsets = Object.entries(text).map(([key, center]) => Math.abs(center - middle(boxes[key === 'unit' ? 'number' : key])));
      return {
        row:row.dataset.row,
        heights:[...new Set(Object.values(boxes).map(rect => Math.round(rect.height * 2) / 2))],
        tops:[...new Set(Object.values(boxes).map(rect => Math.round(rect.top * 2) / 2))],
        offset:Math.max(...offsets),
        spread:Math.max(...Object.values(text)) - Math.min(...Object.values(text)),
        clipped:[[button, button], [input, input], [value, value], [amount, amount]].filter(([element]) => element.scrollWidth > element.clientWidth).map(([element]) => element.className),
        control:parseFloat(getComputedStyle(button).height),
      };
    }));
    for (const row of result) {
      const message = `${setting} · ${row.row}`;
      expect(row.heights, `${message} 높이`).toEqual([row.control]);
      expect(row.tops, `${message} 위치`).toHaveLength(1);
      // Half-pixel rounding of the glyph box is the only allowed difference.
      expect(row.offset, `${message} 글자 중심`).toBeLessThanOrEqual(1);
      expect(row.spread, `${message} 기준선`).toBeLessThanOrEqual(1);
      expect(row.clipped, `${message} 잘림`).toEqual([]);
    }
  }

  // Keyboard focus draws the shared focus color on every control once transitions end.
  await page.locator('html').evaluate(root => root.removeAttribute('style'));
  const focusColor = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('span'));
    probe.style.color = 'var(--ids-focus)';
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  await page.locator('#host').click();
  const names = [];
  for (let step = 0; step < 6; step++) {
    await page.keyboard.press('Tab');
    const focus = await page.evaluate(async () => {
      const element = document.activeElement;
      const candidates = [element, element.closest('.idsField-group'), element.closest('.idsControl')].filter(Boolean);
      await Promise.all(candidates.flatMap(node => node.getAnimations()).map(animation => animation.finished));
      // Grouped fields draw the ring on ::after above the prefix, suffix and stepper.
      const shadows = candidates.flatMap(node => [getComputedStyle(node).boxShadow, getComputedStyle(node, '::after').boxShadow]);
      const label = element.id && document.querySelector(`label[for="${element.id}"]`)?.textContent;
      return {name:label || element.getAttribute('aria-label') || element.textContent.trim(), shadows};
    });
    names.push(focus.name);
    expect(focus.shadows.some(shadow => shadow.includes(focusColor)), `${focus.name} 포커스 표시`).toBe(true);
  }
  expect(names).toEqual(['변경 저장', 'ko 텍스트', 'ko 선택', 'ko 금액', 'ko 금액 증가', 'ko 금액 감소']);
});

test('range fields fit their own panel at either viewport width, including larger text', {tag:['@theme','@mobile']}, async ({page}, testInfo) => {
  const markup = [C.DateRangePicker,C.DateTimeRangePicker].flatMap((Picker,i) =>
    ['default','fill'].flatMap(variant => [false,true].map(readOnly =>
      renderToStaticMarkup(h(Picker, {
        variant,readOnly,label: (i ? '일시' : '날짜') + variant + readOnly,
        defaultValue: i ? ['2026-11-02T09:30','2026-11-06T18:30'] : ['2026-11-02','2026-11-06'],
      }))))).join('');
  await mount(page,testInfo,markup,addPublicStyles);
  const panel=page.locator('#cases');
  for(const [width,enlarged] of [[272,false],[272,true],[640,true],[640,false]]) {
    await panel.evaluate((root,{width,enlarged})=>{
      root.style.width=width+'px';
      Object.assign(root.style,{maxWidth:'none'});
      for(const [name,value] of Object.entries({'--ids-font-size-body':'18px','--ids-space-unit':'6px','--ids-control-base-height':'48px','--ids-line-height-body':'32px'}))
        root.style.setProperty(name,enlarged?value:'');
    }, {width,enlarged});
    const groups = panel.locator('.idsField-pickerRangeGroup');
    await expect(groups).toHaveCount(8);
    await page.evaluate(()=>document.fonts.ready);
    const boxes=await groups.evaluateAll(nodes=>nodes.map(group=>{
      const fields=[...group.querySelectorAll('input:not([type=hidden])')];
      return {whole:fields.every(input=>input.value && input.clientWidth>=input.scrollWidth),
        stacked:fields[0].offsetTop!==fields[1].offsetTop,
        action:group.querySelector('button').offsetWidth>0};
    }));
    for (const [i,box] of boxes.entries()) {
      // Touch screens show field text at 16px, so two dates already stack at 272px.
      const stacked = width===272 && (enlarged || i>=4 || Boolean(testInfo.project.use.hasTouch));
      expect(box, JSON.stringify({width,enlarged,i})).toEqual({whole:true, stacked, action:true});
    }
  }
});
