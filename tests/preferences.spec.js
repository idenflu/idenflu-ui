const { test, expect } = require('@playwright/test');
const documents = require('../site/routes.json');
const { C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');

const storageKey = 'idenflu-ui-preferences-v1';
const defaults = { fontSize: 14, lineHeight: 22, spacing: 100, controlHeight: 36, radius: 0, fontFamily: 'pretendard', codeHighlight: 'default' };
const custom = { fontSize: 16, lineHeight: 26, spacing: 125, controlHeight: 44, radius: 6, fontFamily: 'pretendard', codeHighlight: 'default' };
const ranges = {
  fontSize: '#react-pref-fontSize',
  lineHeight: '#react-pref-lineHeight',
  spacing: '#react-pref-spacing',
  controlHeight: '#react-pref-controlHeight',
  radius: '#react-pref-radius',
};

async function openApp(page, route = 'components/text-fields', prefix = '') {
  await page.goto(`${prefix}/index.html#/${route}`);
  await page.waitForFunction(() => Boolean(window.IdenfluPreferences));
  await expect(page.locator(`[data-route="${route}"]`)).toBeVisible();
}

async function openSettings(page) {
  const opener = page.getByRole('button', {name:'화면 조정',exact:true});
  await opener.click();
  const dialog = page.locator('#site-settings-dialog');
  await expect(dialog).toBeVisible();
  // Sizes are read once the panel has slid in and the page has made room for it.
  await page.evaluate(() => Promise.all(['#site-settings-dialog', 'body']
    .flatMap(selector => document.querySelector(selector).getAnimations()).map(animation => animation.finished)));
  return opener;
}

async function preferences(page) {
  return page.evaluate(() => window.IdenfluPreferences.get());
}

async function expectRanges(page, values) {
  for (const [key, selector] of Object.entries(ranges)) {
    await expect(page.locator(selector), key).toHaveValue(String(values[key]));
  }
}

async function metrics(page) {
  return page.evaluate(() => {
    const body = getComputedStyle(document.body);
    // The submit Button and the standalone "기본 상태" TextField carry the package control size and radius.
    const button = document.querySelector('.route-text-fields button[type=submit]');
    const label = [...document.querySelectorAll('.route-text-fields label')].find(element => element.textContent.trim() === '기본 상태');
    const input = document.getElementById(label.htmlFor);
    const buttonStyle = getComputedStyle(button);
    const inputStyle = getComputedStyle(input);
    return {
      bodyFont: parseFloat(body.fontSize),
      bodyLine: parseFloat(body.lineHeight),
      buttonFont: parseFloat(buttonStyle.fontSize),
      buttonHeight: button.getBoundingClientRect().height,
      buttonPadding: parseFloat(buttonStyle.paddingInlineStart),
      buttonRadius: parseFloat(buttonStyle.borderTopLeftRadius),
      inputFont: parseFloat(inputStyle.fontSize),
      inputHeight: input.getBoundingClientRect().height,
      inputRadius: parseFloat(inputStyle.borderTopLeftRadius),
    };
  });
}

test('preferences defaults preserve actual typography and control geometry', async ({ page }) => {
  await openApp(page);
  expect(await preferences(page)).toEqual(defaults);
  await openSettings(page);
  await expectRanges(page, defaults);
  const rendered = await metrics(page);
  expect(rendered.bodyFont).toBe(14);
  expect(rendered.bodyLine).toBe(22);
  expect(rendered.buttonFont).toBe(14);
  expect(rendered.inputFont).toBe(14);
  expect(rendered.buttonHeight).toBeCloseTo(36, 1);
  expect(rendered.inputHeight).toBeCloseTo(36, 1);
  expect(rendered.buttonRadius).toBe(0);
  expect(rendered.inputRadius).toBe(0);
});

test('previous defaults migrate to 36px while an explicit new 38px preference survives reload', async ({page}) => {
  await page.addInitScript(key => { if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({fontSize:14,lineHeight:22,spacing:100,controlHeight:38,radius:0})); },storageKey);
  await openApp(page);
  expect(await preferences(page)).toEqual(defaults);
  expect((await metrics(page)).buttonHeight).toBe(36);
  await page.evaluate(() => window.IdenfluPreferences.set({controlHeight:38}));
  await page.reload();
  await expect(page.locator('.route-text-fields')).toBeVisible();
  expect((await preferences(page)).controlHeight).toBe(38);
  expect((await metrics(page)).inputHeight).toBe(38);
});

test('size tokens render matching button, input and select heights at 32, 36 and 40px', async ({page}) => {
  await openApp(page,'foundations/sizes');
  const sizes = await page.locator('.route-sizes .site-size-grid > section').evaluateAll(cards => cards.map(card => ['button','input:not([type="hidden"])','[role="combobox"]'].map(selector => card.querySelector(selector).getBoundingClientRect().height)));
  expect(sizes).toEqual([[32,32,32],[36,36,36],[40,40,40]]);
});

test('live adjustments change rendered controls, persist on reload and copy current CSS', async ({ page }) => {
  await openApp(page);
  await openSettings(page);
  const before = await metrics(page);
  for (const [key, selector] of Object.entries(ranges)) {
    await page.locator(selector).fill(String(custom[key]));
  }
  expect(await preferences(page)).toEqual(custom);
  const rendered = await metrics(page);
  expect(rendered.bodyFont).toBe(16);
  expect(rendered.bodyLine).toBe(26);
  expect(rendered.buttonFont).toBe(16);
  expect(rendered.inputFont).toBe(16);
  expect(rendered.buttonHeight).toBeCloseTo(44, 1);
  expect(rendered.inputHeight).toBeCloseTo(44, 1);
  expect(rendered.buttonPadding).toBeGreaterThan(before.buttonPadding);
  expect(rendered.buttonRadius).toBe(6);
  expect(rendered.inputRadius).toBe(6);
  await page.locator('#site-preferences-close').click();
  await page.evaluate(() => { location.hash = '#/components/text-fields'; });
  await expect(page.locator('.route-text-fields')).toBeVisible();
  expect(await preferences(page)).toEqual(custom);
  await page.reload();
  await page.waitForFunction(() => Boolean(window.IdenfluPreferences));
  expect(await preferences(page)).toEqual(custom);
  await openSettings(page);
  await expectRanges(page, custom);
  expect(await metrics(page)).toEqual(rendered);
  await page.evaluate(() => {
    window.copiedPreferenceCss = '';
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text) => { window.copiedPreferenceCss = text; } },
    });
  });
  const expectedCss = await page.evaluate(() => window.IdenfluPreferences.cssText());
  await page.getByRole('button', {name:'CSS 복사',exact:true}).click();
  await expect.poll(() => page.evaluate(() => window.copiedPreferenceCss)).toBe(expectedCss);
  expect(expectedCss).toContain('--ids-font-size-base: 16px');
  expect(expectedCss).toContain('--ids-space-unit: 5px');
  expect(expectedCss).toContain('--ids-control-base-height: 44px');
});

test('corrupt stored preferences recover to rendered defaults', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript((key) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, '{invalid JSON');
  }, storageKey);
  await openApp(page);
  expect(await preferences(page)).toEqual(defaults);
  const rendered = await metrics(page);
  expect(rendered.bodyFont).toBe(14);
  expect(rendered.buttonHeight).toBe(36);
  await openSettings(page);
  await expectRanges(page, defaults);
  expect(errors).toEqual([]);
});

test('storage failures retain in-memory adjustments and report an unsaved preference event', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript((key) => {
    for (const method of ['getItem', 'setItem', 'removeItem']) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function (name, ...args) {
        if (name === key) throw new DOMException('Storage unavailable in this test', 'SecurityError');
        return original.call(this, name, ...args);
      };
    }
  }, storageKey);
  await openApp(page);
  expect(await preferences(page)).toEqual(defaults);
  const result = await page.evaluate((value) => {
    let lastEvent;
    document.addEventListener('preferenceschange', (event) => { lastEvent = event.detail; }, { once: true });
    const applied = window.IdenfluPreferences.set(value);
    return { applied, event: lastEvent };
  }, custom);
  expect(result.applied).toEqual(custom);
  expect(result.event.values).toEqual(custom);
  expect(result.event.saved).toBe(false);
  await openSettings(page);
  await expectRanges(page, custom);
  expect((await metrics(page)).bodyFont).toBe(16);
  await page.locator('#site-settings-dialog').getByRole('button', {name:'초기화',exact:true}).click();
  expect(await preferences(page)).toEqual(defaults);
  expect(errors).toEqual([]);
});

test('reset restores defaults without losing theme, form edits or validation state', async ({ page }) => {
  await page.goto('/index.html#/patterns/form/profile');
  const save = page.getByRole('button', {name:'변경사항 저장', exact:true});
  const profile = page.locator('form').filter({has:save});
  await expect(profile).toBeVisible();
  await page.locator('.theme-toggle').click();
  const theme = await page.evaluate(() => ({ current: document.documentElement.dataset.theme, saved: localStorage.getItem('idenflu-ui-theme') }));
  const name = profile.getByRole('textbox', {name:'이름',exact:true});
  const email = profile.getByRole('textbox', {name:'이메일',exact:true});
  await name.fill('편집 중인 사용자');
  await email.fill('invalid-email');
  await save.click();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await page.evaluate((value) => window.IdenfluPreferences.set(value), custom);
  await openSettings(page);
  await page.locator('#site-settings-dialog').getByRole('button', {name:'초기화',exact:true}).click();
  expect(await preferences(page)).toEqual(defaults);
  await expectRanges(page, defaults);
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ids-font-size-base').trim())).toBe('0.875rem');
  expect(await page.evaluate((key) => localStorage.getItem(key), storageKey)).toBeNull();
  expect(await page.evaluate(() => ({ current: document.documentElement.dataset.theme, saved: localStorage.getItem('idenflu-ui-theme') }))).toEqual(theme);
  await expect(name).toHaveValue('편집 중인 사용자');
  await expect(email).toHaveValue('invalid-email');
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await page.locator('#site-preferences-close').click();
  await page.reload();
  await page.waitForFunction(() => Boolean(window.IdenfluPreferences));
  expect(await preferences(page)).toEqual(defaults);
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(theme.current);
});

test('settings support keyboard adjustment, nonmodal focus and Escape return', {tag:'@mobile'}, async ({ page }) => {
  await openApp(page);
  const opener = page.getByRole('button', {name:'화면 조정',exact:true});
  await opener.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#site-settings-dialog')).toBeVisible();
  const font = page.locator('#react-pref-fontSize');
  await expect(page.getByRole('combobox',{name:/^글꼴:/})).toBeFocused();
  await font.focus();
  await font.press('ArrowRight');
  await expect(font).toHaveValue('15');
  expect((await preferences(page)).fontSize).toBe(15);
  await font.press('Home');
  await expect(font).toHaveValue('12');
  await font.press('End');
  await expect(font).toHaveValue('18');
  await expect(page.locator('#site-settings-dialog')).toHaveAttribute('aria-modal','false');
  await page.locator('#site-settings-dialog').getByRole('button',{name:'닫기',exact:true}).focus();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.querySelector('#site-settings-dialog').contains(document.activeElement))).toBe(false);
  await font.focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('#site-settings-dialog')).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.click();
  await page.setViewportSize({ width: page.viewportSize().width > 900 ? 320 : 1440, height: 900 });
  await page.locator('#site-preferences-close').click();
  await expect(page.getByRole('button', {name:'화면 조정',exact:true})).toBeFocused();
});

test('largest preferences remain usable across every route and settings controls at 320px', {tag:['@mobile','@mobile-only']}, async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await openApp(page);
  await page.evaluate(() => window.IdenfluPreferences.set({ fontSize: 18, lineHeight: 32, spacing: 150, controlHeight: 48, radius: 12 }));
  const routes = documents.map(item => item.route);
  for (const route of routes) {
    await page.evaluate((value) => { location.hash = `#/${value}`; }, route);
    await expect(page.locator(`[data-route="${route}"]`)).toBeVisible();
    await expect(page.locator('h1:visible')).toHaveCount(1);
    const dimensions = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
    expect(dimensions.scroll, route).toBeLessThanOrEqual(dimensions.width);
  }
  await openSettings(page);
  const dialog = await page.locator('#site-settings-dialog').boundingBox();
  expect(dialog.x).toBeGreaterThanOrEqual(0);
  expect(dialog.x + dialog.width).toBeLessThanOrEqual(320);
  for (const selector of Object.values(ranges)) {
    await page.locator(selector).focus();
    const box = await page.locator(selector).boundingBox();
    expect(box.x, selector).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, selector).toBeLessThanOrEqual(320);
    expect(box.y, selector).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height, selector).toBeLessThanOrEqual(740);
  }
  await expect(page.locator('#site-preferences-close')).toBeVisible();
  await testInfo.attach('preferences-largest-mobile.png', { body: await page.screenshot(), contentType: 'image/png' });
  await page.locator('#site-preferences-close').click();
  await expect(page.locator('#site-settings-dialog')).toBeHidden();
});

test('built React documentation loads preferences early and consumer styles retain their own defaults', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openApp(page, 'components/text-fields', '/dist');
  const response = await page.request.get('/dist/manifest.json');
  expect(response.ok()).toBe(true);
  const { files } = await response.json();
  expect(typeof files.preferences).toBe('string');
  expect((await page.request.get(`/dist/${files.preferences}`)).ok()).toBe(true);
  const early = await page.evaluate((name) => {
    const script = [...document.scripts].find((element) => element.src.endsWith(`/${name}`));
    const sheet = document.querySelector('link[rel="stylesheet"]');
    return Boolean(script && !script.defer && !script.async && (script.compareDocumentPosition(sheet) & Node.DOCUMENT_POSITION_FOLLOWING));
  }, files.preferences);
  expect(early).toBe(true);
  await page.evaluate((value) => window.IdenfluPreferences.set(value), custom);
  await openSettings(page);
  await expectRanges(page, custom);
  expect((await metrics(page)).buttonFont).toBe(16);
  // A consumer page with only the built component stylesheet renders the public Button at package defaults.
  const markup = renderToStaticMarkup(h(C.Button, {id:'consumer-button'}, '저장'));
  const consumer = await page.evaluate(async ({files, markup}) => {
    const frame = document.createElement('iframe');
    const loaded = new Promise((resolve) => frame.addEventListener('load', resolve, { once: true }));
    frame.srcdoc = `<link rel="stylesheet" href="/dist/${files.docsComponents}">${markup}`;
    document.body.append(frame);
    await loaded;
    const button = frame.contentDocument.querySelector('#consumer-button');
    const style = frame.contentWindow.getComputedStyle(button);
    const value = { font: parseFloat(style.fontSize), height: button.getBoundingClientRect().height, runtime: Boolean(frame.contentWindow.IdenfluMono), dialog: Boolean(frame.contentDocument.querySelector('#site-settings-dialog')) };
    frame.remove();
    return value;
  }, {files, markup});
  expect(consumer).toEqual({ font: 14, height: 36, runtime: false, dialog: false });
  expect(errors).toEqual([]);
});

test('copied CSS alone reproduces the live controls, selected rows and status colors', async ({page}) => {
  const markup = renderToStaticMarkup(h('main', null,
    h(C.Button, {id:'action'}, '저장'),
    h(C.TextField, {id:'field', label:'이름', defaultValue:'프로젝트'}),
    h(C.Table, {interactive:true}, h(C.TableBody, null,
      h(C.TableRow, {id:'row', 'data-selected':'true'}, h(C.TableCell, null, '선택한 행')))),
    h(C.Badge, {id:'badge', color:'info'}, '안내'),
    h(C.Badge, {id:'fill', color:'danger', variant:'fill'}, '오류'),
    h(C.Chip, {id:'chip', color:'primary', 'aria-pressed':false}, '미선택'),
    h(C.Chip, {id:'selected', color:'primary', 'aria-pressed':true}, '선택'),
  ));
  const mount = async () => {
    await page.goto('/tests/fixtures/blank.html');
    await page.setContent(`<!doctype html><html lang="ko"><body>${markup}</body></html>`);
    await page.addStyleTag({url:'/packages/react/dist/styles.css'});
    await page.addStyleTag({content:'* { transition: none !important; }'});
  };
  const measure = async () => {
    const samples = {};
    for (const theme of ['light', 'dark']) {
      await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
      await page.mouse.move(0, 0);
      for (const id of ['action','field','row','badge','fill','chip','selected']) {
        const element = page.locator('#' + id);
        const read = () => element.evaluate(node => {
          const {color, backgroundColor, borderTopColor, boxShadow} = getComputedStyle(node);
          return {color, backgroundColor, borderTopColor, boxShadow};
        });
        samples[theme + id] = await read();
        await element.hover();
        samples[theme + id + 'Hover'] = await read();
        await page.mouse.move(0, 0);
      }
    }
    return samples;
  };
  await mount();
  await page.addScriptTag({path:'site/preferences.js'});
  const css = await page.evaluate(() => {
    window.IdenfluPreferences.set({colors:{
      light:{'--ids-primary':'#6d28d9','--ids-info':'#176e92','--ids-danger':'#ffaaaa','--ids-canvas':'#f5f5f5'},
      dark:{'--ids-primary':'#ffeb3b','--ids-info':'#79dcfa','--ids-danger':'#a52020','--ids-canvas':'#3a3a3a'},
    }});
    return window.IdenfluPreferences.cssText();
  });
  expect(css).not.toMatch(/\.ids|--(?!ids-)/);
  const live = await measure();
  expect(live.lightaction.backgroundColor).toBe('rgb(109, 40, 217)');
  expect(live.darkselected.backgroundColor).toBe('rgb(255, 235, 59)');
  expect(live.lightrow.backgroundColor).not.toBe(live.lightrowHover.backgroundColor);
  await mount();
  await page.addStyleTag({content:css});
  expect(await measure()).toEqual(live);
});
