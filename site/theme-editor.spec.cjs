const {test, expect} = require('@playwright/test');
const {readFile} = require('node:fs/promises');

const url = '/index.html#/theme-editor';
const preferencesKey = 'idenflu-ui-preferences-v1';
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
function themeEditor(page) {
  const field = name => page.getByRole('textbox', {name, exact: true});
  return {
    name: field('테마 이름'),
    light: field('라이트 브랜드 색'),
    dark: field('다크 브랜드 색'),
    picker: mode => page.getByLabel(`${mode} 브랜드 색 고르기`, {exact: true}),
    radius: page.getByRole('slider', {name: '모서리', exact: true}),
    density: name => page.getByRole('group', {name: '화면 밀도', exact: true}).getByRole('button', {name, exact: true}),
    contrast: page.getByRole('status', {name: '대비 확인', exact: true}),
    preview: mode => page.getByRole('region', {name: `${mode} 미리보기`, exact: true}),
    save: mode => page.getByRole('region', {name: `${mode} 미리보기`, exact: true}).getByRole('button', {name: '저장', exact: true}),
    css: page.getByRole('region', {name: '테마 CSS', exact: true}),
    json: page.getByRole('region', {name: '테마 JSON', exact: true}),
    tab: name => page.getByRole('tab', {name, exact: true}),
    button: name => page.getByRole('button', {name, exact: true}),
    dialog: page.getByRole('dialog', {name: '테마 설정 불러오기', exact: true}),
  };
}

test.beforeEach(async ({context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
});

test('color, radius and density change both previews and the exported CSS at once', {tag: ['@mobile', '@theme']}, async ({page}) => {
  await page.goto(url);
  const view = themeEditor(page);
  await expect(view.contrast).toHaveText('두 테마에서 검사한 색 조합은 권장 대비를 충족합니다.');
  await view.light.fill('#8a2be2');
  await view.picker('다크').fill('#c9a0ff');
  await expect(view.dark).toHaveValue('#c9a0ff');
  await view.radius.focus();
  for (let step = 0; step < 6; step++) await page.keyboard.press('ArrowRight');
  await view.density('여유').press('Enter');
  await expect(view.save('라이트')).toHaveCSS('background-color', 'rgb(138, 43, 226)');
  await expect(view.save('다크')).toHaveCSS('background-color', 'rgb(201, 160, 255)');
  for (const mode of ['라이트', '다크']) {
    await expect(view.save(mode)).toHaveCSS('border-top-left-radius', '6px');
    await expect(view.preview(mode).getByRole('combobox', {name: '진행 상태'})).toBeVisible();
    expect(await view.save(mode).evaluate(node => node.getBoundingClientRect().height)).toBe(40);
  }
  for (const text of ['--ids-primary: #8a2be2', '--ids-primary: #c9a0ff', '--ids-control-radius: 6px', 'data-screen-density="comfortable"'])
    await expect(view.css).toContainText(text);
  expect(await noOverflow(page)).toBe(true);
  await view.button('초기화').click();
  await expect(page.getByText('기본값으로 되돌렸습니다.', {exact: true})).toBeVisible();
  await expect(view.light).toHaveValue('#1062d3');
  await expect(view.radius).toHaveValue('0');
  await expect(view.density('기본')).toHaveAttribute('aria-pressed', 'true');
});

test('unfinished and invalid input is explained and never reaches the preview or the export', {tag: ['@mobile']}, async ({page}) => {
  await page.goto(url);
  const view = themeEditor(page);
  await view.light.fill('#12');
  await expect(view.light).not.toHaveAttribute('aria-invalid', 'true');
  await view.light.blur();
  await expect(view.light).toHaveAttribute('aria-invalid', 'true');
  await expect(view.light).toHaveAccessibleDescription(/#RGB나 #RRGGBB로 입력해주세요\. 지금은 #1062d3 색을 사용합니다\./);
  await view.light.fill('red;}*{display:none');
  await expect(view.light).toHaveAttribute('aria-invalid', 'true');
  await expect(view.save('라이트')).toHaveCSS('background-color', 'rgb(16, 98, 211)');
  await expect(view.css).not.toContainText('display:none');
  await view.name.fill('9 brand');
  await expect(view.name).toHaveAccessibleDescription(/지금은 my-brand\(으\)로 내보냅니다\./);
  await expect(view.css).toContainText('data-brand="my-brand"');
  await view.name.fill('spring-app');
  await expect(view.name).not.toHaveAttribute('aria-invalid', 'true');
  await expect(view.css).toContainText('data-brand="spring-app"');
  await view.light.fill('abc');
  await view.light.blur();
  await expect(view.light).toHaveValue('#aabbcc');
});

test('low contrast is named per theme and one press fixes it', {tag: ['@theme']}, async ({page}) => {
  await page.goto(url);
  const view = themeEditor(page);
  await view.light.fill('#ffcc00');
  await expect(view.contrast).toContainText('라이트: 선택한 탭과 필수 표시 글자 대비 1.51:1');
  await expect(view.contrast).toContainText('라이트: 포커스 테두리와 배경 대비 1.51:1');
  await expect(view.contrast).not.toContainText('다크:');
  await expect(view.button('권장 대비로 조정')).toHaveCount(1);
  await view.button('권장 대비로 조정').press('Enter');
  await expect(view.contrast).toHaveText('두 테마에서 검사한 색 조합은 권장 대비를 충족합니다.');
  await expect(view.light).not.toHaveValue('#ffcc00');
  await view.button('라이트 색에서 만들기').click();
  await expect(view.dark).not.toHaveValue('#8fbdff');
  await expect(view.contrast).toHaveText('두 테마에서 검사한 색 조합은 권장 대비를 충족합니다.');
});

test('the preview matches an app that loads the exported CSS, whatever the reader set for the document', async ({page, context}) => {
  // The document itself is enlarged and rounded; an app does not have these values.
  await page.addInitScript(key => localStorage.setItem(key, JSON.stringify({fontSize: 18, lineHeight: 30, spacing: 150, controlHeight: 48, radius: 12})), preferencesKey);
  await page.goto(url);
  const view = themeEditor(page);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ids-control-base-height').trim())).toBe('48px');
  const root = () => page.evaluate(() => document.documentElement.getAttribute('style'));
  const style = await root();
  const saved = await page.evaluate(() => JSON.stringify(localStorage));
  await view.light.fill('#8a2be2');
  await view.dark.fill('#c9a0ff');
  await view.radius.focus();
  for (let step = 0; step < 4; step++) await page.keyboard.press('ArrowRight');
  // The app follows Installation: normalize.css is optional and color-scheme matches the theme.
  // The styles that a brand and a density decide, for every package element of the sample.
  const read = selector => {
    const properties = ['color', 'background-color', 'border-top-color', 'border-top-left-radius', 'min-height', 'padding-top', 'padding-left',
      'font-size', 'line-height', 'font-weight', 'row-gap', 'column-gap', 'box-shadow', 'outline-color'];
    return [...document.querySelector(selector).querySelectorAll('[class*="ids"]')].map(node => {
      const style = getComputedStyle(node);
      return `${node.getAttribute('class')} ${properties.map(name => `${name}:${style.getPropertyValue(name).replace(/^auto$/, '0px')}`).join(';')}`;
    });
  };
  const app = await context.newPage();
  for (const [density, value] of [['조밀', 'compact'], ['기본', 'default'], ['여유', 'comfortable']]) {
    await view.density(density).click();
    const css = await view.css.textContent();
    expect(css).toContain('data-screen-density');
    for (const [name, theme] of [['라이트', 'light'], ['다크', 'dark']]) {
      await page.mouse.move(0, 0);
      const sample = await view.preview(name).evaluate(node => {
        // The copied markup keeps the choices, which live in properties.
        for (const input of node.querySelectorAll('input[type="checkbox"], input[type="radio"]')) {
          input.toggleAttribute('checked', input.checked);
          input.toggleAttribute('data-indeterminate', input.indeterminate);
        }
        return {html: node.innerHTML, width: node.clientWidth};
      });
      await app.goto('/package.json');
      await app.setContent(`<!doctype html><html lang="ko" data-theme="${theme}" data-brand="my-brand" data-screen-density="${value}" style="color-scheme:${theme}"><head>
        <link rel="stylesheet" href="/packages/react/dist/normalize.css"><link rel="stylesheet" href="/packages/react/dist/styles.css"><style>${css}</style></head>
        <body><div id="sample" style="display:grid;width:${sample.width}px;color:var(--ids-text);font:var(--ids-font-size-body)/var(--ids-line-height-body) var(--ids-font-family-body)">${sample.html}</div></body></html>`);
      await app.locator('[data-indeterminate]').evaluateAll(inputs => { for (const input of inputs) input.indeterminate = true; });
      const expected = await app.evaluate(read, '#sample');
      expect(expected.length).toBeGreaterThan(80);
      const shown = await page.evaluate(read, `[aria-label="${name} 미리보기"]`);
      expect(shown.length).toBe(expected.length);
      expect(shown.filter((line, index) => line !== expected[index]).map(line => [line, expected[shown.indexOf(line)]]), `${density} ${name}`).toEqual([]);
    }
  }
  expect(await root()).toBe(style);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(saved);
});

test('CSS and settings are copied and downloaded, and the settings come back from the file', {tag: ['@mobile']}, async ({page}) => {
  await page.goto(url);
  const view = themeEditor(page);
  await view.name.fill('spring-app');
  await view.light.fill('#8a2be2');
  await view.density('조밀').click();
  await view.button('내보내기로 이동').click();
  const heading = page.getByRole('heading', {name: '내보내기', exact: true});
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
  // The sticky settings end with the preview and never cover the export.
  expect(await page.evaluate(() => {
    const bottom = document.querySelector('.theme-editor-controls').getBoundingClientRect().bottom;
    return bottom <= document.querySelector('.theme-editor-export').getBoundingClientRect().top;
  })).toBe(true);
  const download = async label => {
    const [file] = await Promise.all([page.waitForEvent('download'), view.button(`${label} 내려받기`).click()]);
    return {name: file.suggestedFilename(), text: await readFile(await file.path(), 'utf8')};
  };
  const copied = async panel => {
    await panel.getByRole('button', {name: /복사/}).click();
    return page.evaluate(() => navigator.clipboard.readText());
  };
  const css = await download('CSS');
  expect(css.name).toBe('spring-app.css');
  expect(css.text).toContain('[data-brand="spring-app"]');
  expect((await copied(page.getByRole('tabpanel', {name: 'CSS', exact: true}))).trim()).toBe(css.text.trim());
  await view.tab('설정 JSON').click();
  const json = await download('JSON');
  expect(json.name).toBe('spring-app.json');
  expect((await copied(page.getByRole('tabpanel', {name: '설정 JSON', exact: true}))).trim()).toBe(json.text.trim());
  await view.tab('적용 방법').click();
  await expect(page.getByRole('region', {name: '테마 적용 코드', exact: true})).toContainText('data-brand="spring-app" data-screen-density="compact"');

  await view.button('초기화').click();
  await view.button('설정 불러오기').click();
  await view.dialog.locator('input[type="file"]').setInputFiles({name: json.name, mimeType: 'application/json', buffer: Buffer.from(json.text)});
  await expect(view.dialog.getByRole('textbox', {name: '테마 설정 JSON', exact: true})).toHaveValue(json.text);
  await view.dialog.getByRole('button', {name: '적용', exact: true}).click();
  await expect(view.dialog).toBeHidden();
  await expect(page.getByText('spring-app 설정을 불러왔습니다.', {exact: true})).toBeVisible();
  await expect(view.name).toHaveValue('spring-app');
  await expect(view.light).toHaveValue('#8a2be2');
  await expect(view.density('조밀')).toHaveAttribute('aria-pressed', 'true');
});

test('a rejected import says why, keeps the theme and runs nothing', {tag: ['@mobile']}, async ({page}) => {
  await page.goto(url);
  const view = themeEditor(page);
  await view.light.fill('#8a2be2');
  await view.button('설정 불러오기').click();
  const field = view.dialog.getByRole('textbox', {name: '테마 설정 JSON', exact: true});
  const submit = view.dialog.getByRole('button', {name: '적용', exact: true});
  for (const [text, reason] of [
    ['', /입력해주세요/],
    ['{', /JSON 형식이 아닙니다/],
    ['{"brand":{"name":"a","light":{"--ids-primary":"red;}</style><script>window.hit=1</script>"}}}', /brand\.light\.--ids-primary/],
    ['{"brand":{"name":"a"},"css":"*{display:none}"}', /설정\.css/],
  ]) {
    await field.fill(text);
    await submit.click();
    await expect(field).toHaveAccessibleDescription(reason);
    await expect(field).toBeFocused();
  }
  expect(await noOverflow(page)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(view.dialog).toBeHidden();
  await expect(view.button('설정 불러오기')).toBeFocused();
  await expect(view.light).toHaveValue('#8a2be2');
  expect(await page.evaluate(() => window.hit)).toBeUndefined();
});

test('the playground opens in the theme shown here, or in the document theme side by side', {tag: ['@mobile', '@theme']}, async ({page}) => {
  await page.goto(url);
  const views = page.getByRole('group', {name: '미리보기 보기 방식', exact: true});
  const themes = page.getByRole('group', {name: '미리보기 테마', exact: true});
  const site = await page.evaluate(() => document.documentElement.dataset.theme) === 'dark' ? '다크' : '라이트';
  for (const [shown, theme] of [['다크', '다크'], ['라이트', '라이트'], ['나란히', site]]) {
    await views.getByRole('button', {name: shown, exact: true}).click();
    await page.getByRole('link', {name: '플레이그라운드에서 보기', exact: true}).click();
    await expect(themes.getByRole('button', {name: `내 테마 ${theme}`, exact: true})).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.playground-editor .site-theme-scope')).toHaveAttribute('data-theme', theme === '다크' ? 'dark' : 'light');
    await page.getByRole('link', {name: '테마 편집기 열기', exact: true}).click();
  }
});

test('the edited theme lasts for the tab only and saves nothing for the document', async ({page, context}) => {
  await page.goto(url);
  const view = themeEditor(page);
  const saved = await page.evaluate(() => JSON.stringify(localStorage));
  await view.light.fill('#8a2be2');
  await page.reload();
  await expect(view.light).toHaveValue('#8a2be2');
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(saved);
  const other = await context.newPage();
  await other.goto(url);
  await expect(themeEditor(other).light).toHaveValue('#1062d3');
  // A stored value someone changed by hand is checked like an import.
  await page.evaluate(() => sessionStorage.setItem('idenflu-ui-theme-editor', '{"brand":{"name":"a\\"]{}"}}'));
  await page.reload();
  await expect(view.light).toHaveValue('#1062d3');
  await expect(view.name).toHaveValue('my-brand');
});
