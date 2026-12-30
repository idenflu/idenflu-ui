const { test, expect } = require('@playwright/test');
const { packageStyleLinks } = require('./package-styles.cjs');
const { C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');

const storageKey = 'idenflu-ui-preferences-v1';
const palette = [
  ['Primary', '--ids-primary', '#6b42a1'],
  ['Text Primary', '--ids-text', '#242b36'],
  ['Text Secondary', '--ids-text-secondary', '#596578'],
  ['Surface', '--ids-surface', '#edf2f7'],
  ['Border', '--ids-border', '#8895a7'],
  ['Control Primary', '--ids-primary-control', '#7041a5'],
  ['Canvas', '--ids-canvas', '#fffdf5'],
  ['Danger', '--ids-danger', '#a72948'],
  ['Success', '--ids-success', '#237346'],
  ['Warning', '--ids-warning', '#936211'],
  ['Info', '--ids-info', '#137d8d'],
];
const rgb = (hex) => `rgb(${[1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16)).join(', ')})`;
const hexField = (page, label) => page.getByRole('textbox', { name: `${label} HEX`, exact: true });
const tokenValue = (page, token) => page.evaluate(name => getComputedStyle(document.documentElement).getPropertyValue(name).trim().toLowerCase(), token);

async function openSettings(page) {
  await page.getByRole('button', { name: '화면 조정', exact: true }).click();
  await expect(page.locator('#site-settings-dialog')).toBeVisible();
}

async function selectTheme(page, label) {
  const button = page.getByRole('button', { name: label, exact: true });
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
}

async function changeHex(page, label, value) {
  const field = hexField(page, label);
  await field.fill(value);
  await field.press('Enter');
}

// Each case selects its own themes; only viewport-sensitive cases need a mobile repeat.
test.beforeEach(async ({ page }) => {
  await page.goto('/index.html#/foundations/colors');
  await expect(page.locator('[data-route="foundations/colors"]')).toBeVisible();
  await openSettings(page);
  await selectTheme(page, '라이트');
});

test('all base and semantic colors update the palette and rendered components without overflow', {tag:'@mobile'}, async ({ page }) => {
  for (const [label, token, value] of palette) {
    const field = hexField(page, label);
    await expect(field).toHaveAccessibleName(`${label} HEX`);
    if (label === 'Info') {
      // Native color pickers are OS surfaces; dispatch the selection through their input.
      await page.getByLabel(`${label} 색상 선택`, { exact: true }).evaluate((input, color) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, color);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }, value);
    } else {
      await changeHex(page, label, value);
    }
    await expect.poll(() => tokenValue(page, token)).toBe(value);
    await expect(field).toHaveValue(value);
    await field.scrollIntoViewIfNeeded();
    const bounds = await field.boundingBox();
    expect(bounds.x, label).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width, label).toBeLessThanOrEqual(page.viewportSize().width);
    await expect(page.locator(`[data-color-token="${token}"] .token-value`)).toHaveText(value.toUpperCase());
    await expect(page.locator(`[data-color-token="${token}"] .site-swatch`)).toHaveCSS('background-color', rgb(value));
  }
  await page.locator('#site-preferences-close').click();
  await expect(page.getByRole('button', { name: '저장하기', exact: true })).toHaveCSS('background-color', rgb('#7041a5'));
  await expect(page.locator('.site-color-link')).toHaveCSS('color', rgb('#6b42a1'));
  await expect(page.locator('.site-color-surface')).toHaveCSS('background-color', rgb('#edf2f7'));
  // #115: the status examples are read-only Chips, which read the Success token directly.
  await expect(page.locator('span.idsChip-success').first()).toHaveCSS('color', rgb('#237346'));
  const sizes = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
  expect(sizes.scroll).toBeLessThanOrEqual(sizes.width);
});

test('HEX edits validate before applying and individual reset preserves other preferences', async ({ page }) => {
  const originalPrimary = await tokenValue(page, '--ids-primary');
  const primary = hexField(page, 'Primary');
  // HEX fields use the package field, so they fill the 32px settings row and draw the danger ring while invalid.
  await expect(primary).toHaveCSS('height', '32px');
  const danger = await primary.evaluate(element => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--ids-border-danger)';
    element.after(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  await primary.fill('#zzzzzz');
  await expect(primary).toHaveAttribute('aria-invalid', 'true');
  await expect(primary).toHaveCSS('box-shadow', `${danger} 0px 0px 0px 2px inset`);
  await primary.press('Enter');
  expect(await tokenValue(page, '--ids-primary')).toBe(originalPrimary);
  await primary.press('Tab');
  await expect(primary).toHaveValue(originalPrimary);
  await expect(primary).toHaveAttribute('aria-invalid', 'false');
  await changeHex(page, 'Primary', '#aBc');
  await expect.poll(() => tokenValue(page, '--ids-primary')).toBe('#aabbcc');
  await expect(primary).toHaveValue('#aabbcc');
  await changeHex(page, 'Success', '#247b48');
  await page.locator('#react-pref-fontSize').fill('16');
  await page.getByRole('button', { name: 'Primary 색상 초기화', exact: true }).click();
  await expect.poll(() => tokenValue(page, '--ids-primary')).toBe(originalPrimary);
  await expect(page.getByRole('button', { name: 'Primary 색상 초기화', exact: true })).toBeDisabled();
  expect(await tokenValue(page, '--ids-success')).toBe('#247b48');
  expect(await page.evaluate(() => window.IdenfluPreferences.get().fontSize)).toBe(16);
});

test('theme palettes persist separately, export together and reset to theme defaults', async ({ page }) => {
  const lightPrimary = await tokenValue(page, '--ids-primary');
  await changeHex(page, 'Primary', '#673ab7');
  await selectTheme(page, '다크');
  const darkPrimary = await tokenValue(page, '--ids-primary');
  const darkDanger = await tokenValue(page, '--ids-danger');
  expect(darkPrimary).toBe('#76afff');
  const dialog = page.locator('#site-settings-dialog');
  for (const [role, value] of Object.entries({
    'surface':'#1c1c1c', 'surface-raised':'#262626', 'text-secondary':'#ababab', 'text-muted':'#9f9f9f',
  })) {
    expect(await tokenValue(page, '--ids-' + role)).toBe(value);
    await expect(dialog).toHaveCSS('--ids-' + role, value);
  }
  const fill = hexField(page, 'Control Primary');
  const save = page.getByRole('button', { name: '저장하기', exact: true });
  await expect(fill).toHaveValue('#1f6feb');
  await expect(save).toHaveCSS('background-color', rgb('#1f6feb'));
  await expect(save).toHaveCSS('color', rgb('#ffffff'));
  await changeHex(page, 'Primary', '#c4a7ff');
  await expect(fill).toHaveValue('#c4a7ff');
  await changeHex(page, 'Danger', '#ff99aa');
  await selectTheme(page, '라이트');
  await expect(hexField(page, 'Primary')).toHaveValue('#673ab7');
  await selectTheme(page, '다크');
  await expect(hexField(page, 'Primary')).toHaveValue('#c4a7ff');
  await page.locator('#site-preferences-close').click();
  await page.reload();
  await expect(page.locator('[data-route="foundations/colors"]')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect.poll(() => tokenValue(page, '--ids-primary')).toBe('#c4a7ff');
  expect(await tokenValue(page, '--ids-danger')).toBe('#ff99aa');
  await openSettings(page);
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => { window.copiedColorCss = text; } } });
  });
  await page.getByRole('button', { name: 'CSS 복사', exact: true }).click();
  const exported = await page.evaluate(() => window.copiedColorCss);
  expect(exported).not.toMatch(/\.ids|--(?!ids-)/);
  expect(exported).toContain(':root[data-theme="light"]');
  expect(exported).toContain('--ids-primary: #673ab7;');
  expect(exported).toContain(':root[data-theme="dark"]');
  expect(exported).toContain('--ids-primary: #c4a7ff;');
  expect(exported).toContain('--ids-danger: #ff99aa;');
  await page.getByRole('button', { name: '초기화', exact: true }).click();
  await expect.poll(() => tokenValue(page, '--ids-primary')).toBe(darkPrimary);
  await expect(fill).toHaveValue('#1f6feb');
  await expect(save).toHaveCSS('background-color', rgb('#1f6feb'));
  expect(await tokenValue(page, '--ids-danger')).toBe(darkDanger);
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBeNull();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await selectTheme(page, '라이트');
  await expect.poll(() => tokenValue(page, '--ids-primary')).toBe(lightPrimary);
  expect(await page.evaluate(() => window.IdenfluPreferences.get().colors)).toBeUndefined();
});

test('high contrast uses system colors and restores saved colors when disabled', async ({ page }) => {
  await changeHex(page, 'Primary', '#7844aa');
  await changeHex(page, 'Danger', '#ab2849');
  const saved = await page.evaluate(key => localStorage.getItem(key), storageKey);
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(page.getByText('고대비 모드에서는 시스템 색상을 사용합니다.', { exact: false })).toBeVisible();
  await expect(hexField(page, 'Primary')).toHaveCount(0);
  await expect(page.locator('#site-settings-dialog input[type="color"]')).toHaveCount(0);
  await expect.poll(() => tokenValue(page, '--ids-primary')).not.toBe('#7844aa');
  expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--ids-primary'))).toBe('');
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBe(saved);
  await page.emulateMedia({ forcedColors: 'none' });
  await expect(hexField(page, 'Primary')).toHaveValue('#7844aa');
  await expect(hexField(page, 'Danger')).toHaveValue('#ab2849');
  await expect.poll(() => tokenValue(page, '--ids-primary')).toBe('#7844aa');
  expect(await tokenValue(page, '--ids-danger')).toBe('#ab2849');
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBe(saved);
});

test('exported colors apply to consumers without a theme attribute', async ({ page }) => {
  await changeHex(page, 'Primary', '#7844aa');
  await selectTheme(page, '다크');
  await changeHex(page, 'Primary', '#ccabff');
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => { window.copiedConsumerCss = text; } } });
  });
  await page.getByRole('button', { name: 'CSS 복사', exact: true }).click();
  const consumer = await page.evaluate(async (packageStyleLinks) => {
    const frame = document.createElement('iframe');
    const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
    frame.srcdoc = `${packageStyleLinks}<style>${window.copiedConsumerCss}</style><a id="consumer-link" href="#" style="color:var(--ids-primary)">자세히 보기</a>`;
    document.body.append(frame);
    await loaded;
    const root = frame.contentDocument.documentElement;
    const read = () => ({ primary: frame.contentWindow.getComputedStyle(root).getPropertyValue('--ids-primary').trim(), linkColor: frame.contentWindow.getComputedStyle(frame.contentDocument.querySelector('#consumer-link')).color });
    const noTheme = { theme: root.getAttribute('data-theme'), ...read() };
    root.dataset.theme = 'light';
    const light = read();
    root.dataset.theme = 'dark';
    const dark = read();
    frame.remove();
    return { noTheme, light, dark };
  }, packageStyleLinks);
  expect(consumer.noTheme).toEqual({ theme: null, primary: '#7844aa', linkColor: rgb('#7844aa') });
  expect(consumer.light).toEqual({ primary: '#7844aa', linkColor: rgb('#7844aa') });
  expect(consumer.dark).toEqual({ primary: '#ccabff', linkColor: rgb('#ccabff') });
});

const measuredRgbContrast = (first, second) => {
  const luminance = color => {
    const channels = color.match(/[\d.]+/g).slice(0, 3).map(Number);
    const values = channels.map(channel => color.startsWith('color(srgb ') ? channel : channel / 255).map(value => value < 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4));
    return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
  };
  const low = Math.min(luminance(first), luminance(second));
  const high = Math.max(luminance(first), luminance(second));
  return (high + 0.05) / (low + 0.05);
};

// Applies the copied CSS after only the public stylesheet and samples real pointer states of package Buttons.
async function exportedButtonColors(page) {
  const buttons = ['primary', 'danger'].map(color => renderToStaticMarkup(h(C.Button, {id:color, color}, color))).join(' ');
  await page.evaluate(async ({packageStyleLinks, buttons}) => {
    document.getElementById('exported-buttons')?.remove();
    const frame = document.createElement('iframe');
    frame.id = 'exported-buttons';
    frame.style.cssText = 'position:fixed; top:0; left:0; z-index:2147483647; width:480px; height:160px; border:0; background:#fff';
    const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
    const theme = document.documentElement.dataset.theme;
    frame.srcdoc = `<html data-theme="${theme}"><head>${packageStyleLinks}<style>${window.IdenfluPreferences.cssText()} button { transition: none !important; }</style></head><body style="margin:16px">${buttons}</body></html>`;
    document.body.append(frame);
    await loaded;
  }, {packageStyleLinks, buttons});
  const frame = page.frameLocator('#exported-buttons');
  const samples = [];
  for (const name of ['primary', 'danger']) {
    const button = frame.locator(`#${name}`);
    const sample = async state => samples.push({ name, state, ...await button.evaluate(element => {
      const styles = getComputedStyle(element);
      return { text: styles.color, background: styles.backgroundColor };
    }) });
    await page.mouse.move(470, 150);
    await sample('normal');
    await button.hover();
    await sample('hover');
    await page.mouse.down();
    await sample('pressed');
    await page.mouse.up();
  }
  await page.evaluate(() => document.getElementById('exported-buttons').remove());
  return samples;
}

test('edited primary and default dark Danger colors export readable real button styles in every state', async ({ page }) => {
  await selectTheme(page, '다크');
  // Saving the visible default danger swatch previously made danger buttons unreadable.
  const defaultDanger = await tokenValue(page, '--ids-danger');
  expect(defaultDanger).toMatch(/^#[0-9a-f]{6}$/);
  await changeHex(page, 'Danger', defaultDanger);
  for (const primary of ['#ffeb3b', '#ffffff', '#000000', '#777777']) {
    await changeHex(page, 'Control Primary', primary);
    const samples = await exportedButtonColors(page);
    expect(samples.find(sample => sample.name === 'primary' && sample.state === 'normal').background).toBe(rgb(primary));
    for (const sample of samples) {
      expect(measuredRgbContrast(sample.text, sample.background), `${primary} ${sample.name} ${sample.state}`).toBeGreaterThanOrEqual(4.5);
    }
  }
  const dangerButton = await tokenValue(page, '--ids-danger-control');
  expect(dangerButton).not.toBe(defaultDanger);
  expect(await tokenValue(page, '--ids-danger')).toBe(defaultDanger);
  await page.locator('#site-preferences-close').click();
  await page.reload();
  await expect(page.locator('[data-route="foundations/colors"]')).toBeVisible();
  for (const sample of await exportedButtonColors(page)) {
    expect(measuredRgbContrast(sample.text, sample.background), `reload ${sample.name} ${sample.state}`).toBeGreaterThanOrEqual(4.5);
  }
});

test('low text contrast is announced and clears when the edited foreground is reset', async ({ page }) => {
  const status = page.locator('#site-color-contrast');
  await changeHex(page, 'Text Primary', '#ffffff');
  await expect(status).toHaveAttribute('role', 'status');
  await expect(status).toHaveAttribute('aria-live', 'polite');
  await expect(status).toContainText('일부 글자색의 대비가 권장 기준 4.5:1보다 낮습니다.');
  await expect(status).toContainText('본문 / 배경: 1.00:1');
  await expect(hexField(page, 'Text Primary')).toHaveAttribute('aria-describedby', /site-color-contrast/);
  await page.getByRole('button', {name:'Text Primary 색상 초기화',exact:true}).click();
  await expect(status).not.toContainText('본문 / 배경');
  await expect(hexField(page, 'Text Primary')).not.toHaveValue('#ffffff');
});


test('danger text consumers and inverse spinners retain contrast after a bright primary edit', async ({ page }) => {
  const spinners = ['ring','dual','dots','bars'].map(variant =>
    renderToStaticMarkup(h(C.Spinner, {variant, size:'sm', color:'inverse', 'data-kind':variant}))).join('');
  for (const theme of ['라이트', '다크']) {
    await selectTheme(page, theme);
    await changeHex(page, 'Control Primary', '#ffeb3b');
    await changeHex(page, 'Danger', '#f2a3a7');
    const samples = await page.evaluate(async ({packageStyleLinks, spinners}) => {
      const frame = document.createElement('iframe');
      const loaded = new Promise(resolve => frame.addEventListener('load', resolve, {once:true}));
      const theme = document.documentElement.dataset.theme;
      frame.srcdoc = `<html data-theme="${theme}"><head>${packageStyleLinks}<style>${window.IdenfluPreferences.cssText()} * { animation:none !important; transition:none !important; }</style></head><body>
        <div id="canvas" style="background:var(--ids-canvas)"><span id="badge" class="idsBadge-root idsBadge-danger idsBadge-default">오류</span><span id="fill" class="idsBadge-root idsBadge-danger idsBadge-fill">오류</span><p id="field" class="idsField-helper idsField-error">필수 항목</p></div>
        <div id="inverse" style="background:var(--ids-surface-inverse)">${spinners}</div>
        <button id="button" type="button" class="idsControl idsButton-root idsButton-default idsButton-primary" data-size="md">처리 중 ${spinners}</button>
      </body></html>`;
      document.body.append(frame);
      await loaded;
      const doc = frame.contentDocument;
      const style = element => frame.contentWindow.getComputedStyle(element);
      const canvas = style(doc.getElementById('canvas')).backgroundColor;
      const result = ['badge','fill','field'].map(name => {
        const element = doc.getElementById(name), appearance = style(element);
        return {name, kind:'text', foreground:appearance.color, background:name === 'field' ? canvas : appearance.backgroundColor};
      });
      for (const container of ['inverse','button']) {
        const stage = doc.getElementById(container), background = style(stage).backgroundColor;
        for (const spinner of stage.querySelectorAll('[data-kind]')) {
          const kind = spinner.dataset.kind;
          const arc = spinner.querySelector('.idsSpinner-arc');
          const foreground = arc ? style(arc).stroke : style(spinner.firstElementChild).backgroundColor;
          result.push({name:`${container} ${kind}`,kind:'spinner',foreground,background});
        }
      }
      frame.remove();
      return result;
    }, {packageStyleLinks, spinners});
    expect(samples.find(sample => sample.name === 'button ring').background).toBe(rgb('#ffeb3b'));
    // The chosen status color stays exact while its text consumers use the corrected --ids-danger-tint-text.
    expect(await tokenValue(page, '--ids-danger')).toBe('#f2a3a7');
    expect(samples.find(sample => sample.name === 'badge').foreground).toBe(rgb(await tokenValue(page, '--ids-danger-tint-text')));
    // The filled Badge keeps the chosen Danger as its fill, so only its on-color may move.
    expect(samples.find(sample => sample.name === 'fill').background).toBe(rgb('#f2a3a7'));
    for (const sample of samples) {
      expect(measuredRgbContrast(sample.foreground,sample.background), `${theme} ${sample.name}`).toBeGreaterThanOrEqual(sample.kind === 'text' ? 4.5 : 3);
    }
  }
});

test('neutral themes keep readable text, field boundaries at 3:1 and blue focus at every viewport', {tag:'@mobile'}, async ({page}) => {
  for (const theme of ['light','dark']) {
    await selectTheme(page, theme === 'light' ? '라이트' : '다크');
    await page.getByRole('button',{name:'화면 조정 닫기',exact:true}).click();
    const sample = await page.evaluate(() => {
      const probe=document.createElement('span'); document.body.append(probe);
      const resolve=name=>{probe.style.color=`var(${name})`; return getComputedStyle(probe).color;};
      // Package fields draw their boundary from the private field defaults unless --ids-field-border(-hover) is set,
      // and their focus ring from --ids-focus. Slider keeps --ids-control-border, and Progress draws its own track.
      const tokens=Object.fromEntries(['--ids-canvas','--ids-surface','--ids-surface-raised','--ids-surface-hover','--ids-surface-pressed','--ids-text','--ids-text-secondary','--ids-text-muted','--ids-text-disabled','--ids-border','--ids-border-strong','--ids-border-hover','--ids-border-subtle','--ids-control-border','--ids-control-border-hover','--_ids-field-border','--_ids-field-border-on-surface','--_ids-field-border-hover','--ids-color-neutral-500','--ids-surface-disabled','--ids-focus'].map(name=>[name,resolve(name)]));
      const input=document.querySelector('.site-color-surface .idsField-input');
      const area=input.closest('.site-color-surface');
      const result={tokens,card:getComputedStyle(area).borderTopColor,area:getComputedStyle(area).backgroundColor,field:getComputedStyle(input).backgroundColor};
      probe.remove();return result;
    });
    for (const [name,color] of Object.entries(sample.tokens)) {
      if(name==='--ids-focus') continue;
      const channels=color.match(/[\d.]+/g).slice(0,3).map(Number);
      expect(new Set(channels).size,`${theme} ${name} stays neutral`).toBe(1);
    }
    for(const background of ['--ids-canvas','--ids-surface','--ids-surface-raised']) {
      for(const foreground of ['--ids-text','--ids-text-secondary','--ids-text-muted']) expect(measuredRgbContrast(sample.tokens[foreground],sample.tokens[background]),`${theme} ${foreground}/${background}`).toBeGreaterThanOrEqual(4.5);
      expect(measuredRgbContrast(sample.tokens['--_ids-field-border-hover'],sample.tokens[background]),`${theme} hovered field boundary on ${background}`).toBeGreaterThan(measuredRgbContrast(sample.tokens['--_ids-field-border'],sample.tokens[background]));
    }
    // The default boundary reaches 3:1 on the canvas, cards and popups, and the on-surface step on the gray surface.
    for(const background of ['--ids-canvas','--ids-surface-raised']) expect(measuredRgbContrast(sample.tokens['--_ids-field-border'],sample.tokens[background]),`${theme} field boundary on ${background}`).toBeGreaterThanOrEqual(3);
    expect(measuredRgbContrast(sample.tokens['--_ids-field-border-on-surface'],sample.tokens['--ids-surface']),`${theme} field boundary on --ids-surface`).toBeGreaterThanOrEqual(3);
    expect(sample.card).toBe(sample.tokens['--ids-border']);
    expect(sample.area).toBe(sample.tokens['--ids-surface']);
    expect(measuredRgbContrast(sample.tokens['--_ids-field-border'],sample.tokens['--ids-surface-raised'])).toBeGreaterThan(measuredRgbContrast(sample.card,sample.tokens['--ids-surface-raised']));
    // The example sits on --ids-surface, so it applies the documented app override for gray areas.
    const input=page.locator('.site-color-surface .idsField-input');
    await expect(input).toHaveCSS('border-top-color',sample.tokens['--ids-color-neutral-500']);
    for(const background of [sample.area,sample.field]) expect(measuredRgbContrast(sample.tokens['--ids-color-neutral-500'],background),`${theme} example field boundary`).toBeGreaterThanOrEqual(3);
    if(!test.info().project.use.isMobile) {
      await input.hover();
      await expect(input).toHaveCSS('border-top-color',sample.tokens['--_ids-field-border-hover']);
    }
    await input.focus();
    // The ring transitions in from transparent, so wait for the settled 2px --ids-focus ring.
    await expect(input).toHaveCSS('box-shadow',`${sample.tokens['--ids-focus']} 0px 0px 0px 2px inset`);
    // The dark ring previously sank into the dark input at 2.57:1, so measure the painted ring against the input itself.
    const painted=await input.evaluate(element=>({ring:getComputedStyle(element).boxShadow.match(/^rgba?\([^)]*\)/)[0],background:getComputedStyle(element).backgroundColor}));
    expect(painted.background,`${theme} input background is opaque`).toMatch(/^rgb\(/);
    expect(measuredRgbContrast(painted.ring,painted.background),`${theme} focus ring on the input`).toBeGreaterThanOrEqual(3);
    if(theme==='light') await openSettings(page);
  }
});

// #37: fields fill with the Canvas, so a custom Canvas can sink the default boundary under 3:1. The site moves
// the boundary along the Neutral steps only then, through --ids-border-field and --ids-border-field-hover, so the default
// canvas, an app --ids-field-border(-hover), the DataGrid filter row and the cell editor keep their boundaries.
test('a custom Canvas keeps rendered field boundaries at 3:1 and resets with the Canvas', async ({ page }) => {
  await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.id = 'field-boundary-probe';
    probe.style.cssText = 'position:fixed; right:0; bottom:0; width:240px; padding:8px; background:var(--ids-canvas)';
    probe.innerHTML = `
      <div class="idsField-group" id="probe-field" style="transition:none"><input class="idsField-input" aria-label="경계 확인"></div>
      <div style="--ids-field-border:#c0c0c0; --ids-field-border-hover:#a0a0a0"><div class="idsField-group" id="probe-app" style="transition:none"><input class="idsField-input" aria-label="앱 테두리"></div></div>
      <div class="idsDataGrid-root"><table><tbody><tr class="idsDataGrid-filterRow"><td id="probe-filter"></td></tr></tbody></table></div>
      <div class="idsDataGrid-editor" id="probe-editor"></div>`;
    document.body.append(probe);
  });
  const sample = () => page.evaluate(() => {
    const style = id => getComputedStyle(document.getElementById(id));
    return {
      background: style('field-boundary-probe').backgroundColor,
      field: style('probe-field').backgroundColor,
      border: style('probe-field').borderTopColor,
      app: style('probe-app').borderTopColor,
      filter: style('probe-filter').getPropertyValue('--_ids-boundary-context').trim(),
      editor: style('probe-editor').getPropertyValue('--_ids-boundary-context').trim(),
    };
  });
  const expectBoundary = (state, label) => {
    for (const background of [state.background, state.field]) {
      const ratio = measuredRgbContrast(state.border, background);
      expect(ratio, `${label}: ${state.border} / ${background} = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);
    }
  };
  const status = page.locator('#site-color-contrast');

  // The default white canvas keeps the package Neutral 450.
  const base = await sample();
  expect(base.border).toBe(rgb('#939393'));
  expectBoundary(base, 'light default');
  expect(base.filter).toBe('#888888');
  expect(base.editor).toBe('#797979');

  // Neutral 450 is 2.82:1 on #F5F5F5, so the boundary moves to Neutral 500 and hover keeps its distance.
  await changeHex(page, 'Canvas', '#f5f5f5');
  await expect.poll(() => tokenValue(page, '--ids-canvas')).toBe('#f5f5f5');
  const light = await sample();
  expect(light.background).toBe(rgb('#f5f5f5'));
  expect(light.field).toBe(rgb('#f5f5f5'));
  expect(light.border).toBe(rgb('#888888'));
  expectBoundary(light, 'light #f5f5f5');
  expect(await tokenValue(page, '--ids-border-field-hover')).toBe('#5d5d5d');
  expect(light.app, 'an app --ids-field-border still wins').toBe(rgb('#c0c0c0'));
  expect(light.filter, 'the filter row keeps its on-surface step').toBe(base.filter);
  expect(light.editor, 'the cell editor keeps its step').toBe(base.editor);
  await expect(status).not.toContainText('입력 테두리');

  // The copied CSS paints the same boundary with only the package stylesheet.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => { window.copiedFieldCss = text; } } });
  });
  await page.getByRole('button', { name: 'CSS 복사', exact: true }).click();
  const exported = await page.evaluate(async (packageStyleLinks) => {
    const frame = document.createElement('iframe');
    const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
    frame.srcdoc = `<html data-theme="light"><head>${packageStyleLinks}<style>${window.copiedFieldCss}</style></head><body style="margin:0">
      <div id="area" style="padding:8px; background:var(--ids-canvas)"><div id="field" class="idsField-group" style="transition:none"><input class="idsField-input" aria-label="복사한 경계"></div></div></body></html>`;
    document.body.append(frame);
    await loaded;
    const style = id => frame.contentWindow.getComputedStyle(frame.contentDocument.getElementById(id));
    const result = { background: style('area').backgroundColor, field: style('field').backgroundColor, border: style('field').borderTopColor };
    frame.remove();
    return result;
  }, packageStyleLinks);
  expect(exported.background).toBe(rgb('#f5f5f5'));
  expect(exported.border).toBe(rgb('#888888'));
  expectBoundary(exported, 'copied CSS light #f5f5f5');

  // The correction is theme-scoped: the dark page keeps Neutral 550 until its own Canvas fails.
  await selectTheme(page, '다크');
  const darkBase = await sample();
  expect(darkBase.border).toBe(rgb('#797979'));
  expectBoundary(darkBase, 'dark default');
  await changeHex(page, 'Canvas', '#3a3a3a');
  await expect.poll(() => tokenValue(page, '--ids-canvas')).toBe('#3a3a3a');
  const dark = await sample();
  expect(dark.border, 'Neutral 550 is 2.61:1 on #3a3a3a, so it moves one step lighter').toBe(rgb('#888888'));
  expectBoundary(dark, 'dark #3a3a3a');
  expect(dark.filter).toBe(darkBase.filter);
  expect(dark.editor).toBe(darkBase.editor);

  // Resetting the dark Canvas restores its boundary and leaves the light correction.
  await page.getByRole('button', { name: 'Canvas 색상 초기화', exact: true }).click();
  await expect.poll(async () => (await sample()).border).toBe(rgb('#797979'));
  await selectTheme(page, '라이트');
  await expect.poll(async () => (await sample()).border).toBe(rgb('#888888'));
  await page.getByRole('button', { name: '초기화', exact: true }).click();
  await expect.poll(async () => (await sample()).border).toBe(rgb('#939393'));
  expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--ids-border-field'))).toBe('');
});

test('Control Primary starts valid, follows Primary and with radius reaches rendered Buttons until reset', async ({ page }) => {
  const control = hexField(page, 'Control Primary');
  const save = page.getByRole('button', { name: '저장하기', exact: true });
  const close = page.locator('#site-settings-dialog').getByRole('button', { name: '닫기', exact: true });
  const primary = await tokenValue(page, '--ids-primary');
  expect(primary).toMatch(/^#[0-9a-f]{6}$/);
  await expect(control).toHaveValue(primary);
  await expect(control).toHaveAttribute('aria-invalid', 'false');
  await expect(page.getByLabel('Control Primary 색상 선택', { exact: true })).toHaveValue(primary);
  await expect(save).toHaveCSS('background-color', rgb(primary));

  // A bright Primary moves the Button fill and its automatically corrected label together.
  await changeHex(page, 'Primary', '#ffffff');
  await expect(control).toHaveValue('#ffffff');
  await expect(control).toHaveAttribute('aria-invalid', 'false');
  await expect(save).toHaveCSS('background-color', rgb('#ffffff'));
  await expect(save).toHaveCSS('color', rgb('#000000'));
  await changeHex(page, 'Control Primary', '#c00098');
  await expect(save).toHaveCSS('background-color', rgb('#c00098'));
  const label = await save.evaluate(element => getComputedStyle(element).color);
  expect(measuredRgbContrast(label, rgb('#c00098'))).toBeGreaterThanOrEqual(4.5);
  await expect(close).toHaveCSS('background-color', rgb(primary));

  await page.locator('#react-pref-radius').fill('12');
  await expect(save).toHaveCSS('border-top-left-radius', '12px');
  await expect(close).toHaveCSS('border-top-left-radius', '0px');
  await page.reload();
  await expect(page.locator('[data-route="foundations/colors"]')).toBeVisible();
  await expect(save).toHaveCSS('border-top-left-radius', '12px');
  await expect(save).toHaveCSS('background-color', rgb('#c00098'));
  await openSettings(page);
  await expect(control).toHaveValue('#c00098');
  await page.getByRole('button', { name: '초기화', exact: true }).click();
  await expect(save).toHaveCSS('border-top-left-radius', '0px');
  await expect(save).toHaveCSS('background-color', rgb(primary));
  await expect(control).toHaveValue(primary);
});
