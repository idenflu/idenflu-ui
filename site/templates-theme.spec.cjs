const {test, expect} = require('@playwright/test');
const {readFile} = require('node:fs/promises');
const {auditAxe} = require('../tests/axe.cjs');

// The edited theme on every template: in the document, side by side with the default theme,
// in another tab and in the download. The generated files are covered by tests/template-themes.test.mjs.
const titles = require('./template-titles.cjs');
const settings = {brand: {name: 'spring-app', common: {'--ids-control-radius': '6px'}, light: {'--ids-primary': '#176545', '--ids-chart-series-1': '#7a1fa2'}, dark: {'--ids-primary': '#88e6bd', '--ids-chart-series-1': '#ffb000'}}, density: 'comfortable'};
const green = {light: '#176545', dark: '#88e6bd'}, blue = {light: '#1062d3'};
const both = {tag: ['@mobile']};
const all = {tag: ['@mobile', '@theme']};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const option = (scope, group, name) => scope.getByRole('group', {name: group, exact: true}).getByRole('button', {name, exact: true}).click();
const noOverflow = scope => expect.poll(() => scope.evaluate(node => node.ownerDocument.documentElement.scrollWidth - node.ownerDocument.defaultView.innerWidth)).toBeLessThanOrEqual(0);
const token = (frame, name) => frame.locator('html').evaluate((root, key) => getComputedStyle(root).getPropertyValue(key).trim().toLowerCase(), name);
const themed = page => page.addInitScript(value => {
  if (sessionStorage.getItem('idenflu-ui-theme-editor')) return;
  sessionStorage.setItem('idenflu-ui-theme-editor', value);
  sessionStorage.setItem('idenflu-ui-template-theme', 'edited');
}, JSON.stringify(settings));
// Each template has a document of its own, opened from the list on the overview. The click also waits
// for the overview to be on screen, so the document that follows moves focus to its title.
const openDocument = async (page, id) => {
  await page.locator(`#templates-list a[href="#/templates/${id}"]`).click();
  await expect(page.locator('#doc-title')).toHaveText(titles[id]);
  await expect(page.locator('#doc-title')).toBeFocused();
  return page.locator(`#${id}-example`);
};
const openPreview = async (page, id) => {
  const title = titles[id], section = await openDocument(page, id);
  // The document opens its preview by itself.
  await expect(button(section, `${title} 미리보기 닫기`)).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('main iframe')).toHaveCount(1);
  const frame = page.frameLocator(`iframe[title="${title} 미리보기"]`);
  await expect(frame.getByRole('heading', {level: 1})).toBeVisible();
  return {title, section, frame};
};
const compare = async (page, {title, section}) => {
  await section.getByRole('switch', {name: '두 테마 나란히 비교'}).check();
  const frames = {base: page.frameLocator(`iframe[title="${title} 기본 테마 미리보기"]`), edited: page.frameLocator(`iframe[title="${title} 편집한 테마 미리보기"]`)};
  for (const frame of Object.values(frames)) await expect(frame.getByRole('heading', {level: 1})).toBeVisible();
  return frames;
};
const situation = async (frame, name) => {
  await button(frame, '예제 상황').click();
  await frame.getByRole('menuitem', {name}).click();
};
/** Names in the stored-only ZIP, from its central directory, with their text. */
function unzip(buffer) {
  const end = buffer.length - 22, files = {};
  let entry = buffer.readUInt32LE(end + 16);
  for (let index = 0; index < buffer.readUInt16LE(end + 10); index += 1) {
    const size = buffer.readUInt32LE(entry + 24), length = buffer.readUInt16LE(entry + 28), local = buffer.readUInt32LE(entry + 42);
    files[buffer.toString('utf8', entry + 46, entry + 46 + length)] = buffer.toString('utf8', local + 30 + length, local + 30 + length + size);
    entry += 46 + length;
  }
  return files;
}
const downloadFrom = async (page, control) => {
  const [download] = await Promise.all([page.waitForEvent('download'), control.click()]);
  return {name: download.suggestedFilename(), files: unzip(await readFile(await download.path()))};
};

test('a theme edited in the editor reaches the templates, a reload and the download', both, async ({page}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {value: {writeText: async text => { window.copied = text; }}});
  });
  await page.goto('/index.html#/theme-editor');
  await page.getByRole('textbox', {name: '테마 이름', exact: true}).fill('spring-app');
  await page.getByRole('textbox', {name: '라이트 브랜드 색', exact: true}).fill('#176545');
  await page.getByRole('slider', {name: '모서리', exact: true}).fill('6');
  await option(page, '화면 밀도', '여유');
  await page.getByRole('radio', {name: '그림자형'}).check();
  await option(page, '그림자 강도', '강하게');
  await page.getByRole('link', {name: '업무 템플릿에 적용하기', exact: true}).click();
  await expect(page).toHaveURL(/#\/templates\?section=templates-theme$/);
  const choice = page.locator('#templates-theme'), edited = button(choice, '편집한 테마');
  await expect(edited).toHaveAttribute('aria-pressed', 'true');
  await expect(choice).toContainText('라이트 #176545');
  await expect(choice).toContainText('모서리 6px');
  await expect(choice).toContainText('표면 그림자형 · 강하게');
  await page.reload();
  await expect(edited).toHaveAttribute('aria-pressed', 'true');
  await expect(choice).toContainText('라이트 #176545');
  const {section, frame} = await openPreview(page, 'orders');
  expect(await token(frame, '--ids-primary')).toBe('#176545');
  await expect(button(frame, '예제 상황')).toHaveCSS('border-top-left-radius', '6px');

  await button(section, '주문·재고 관리 소스 보기').click();
  await section.getByRole('combobox', {name: '주문·재고 관리 파일'}).click();
  await page.getByRole('option', {name: 'src/theme/theme.css'}).click();
  const source = section.getByRole('region', {name: '주문·재고 관리 src/theme/theme.css'});
  await expect(source).toContainText('--ids-primary: #176545');
  await button(section, '코드 복사').press('Enter');
  expect(await page.evaluate(() => window.copied)).toBe(await source.locator('code').textContent());
  const project = await downloadFrom(page, button(section, '주문·재고 관리 테마 넣어 내려받기'));
  expect(project.name).toBe('idenflu-template-orders-spring-app.zip');
  const file = path => project.files[`idenflu-template-orders-spring-app/${path}`];
  expect(file('src/theme/theme.css')).toContain('--ids-primary: #176545');
  expect(JSON.parse(file('src/theme/theme.json'))).toMatchObject({
    density: 'comfortable', surfaceStyle: 'shadow', shadowStrength: 'strong',
  });
  expect(file('index.html')).toContain('data-surface-style="shadow" data-shadow-strength="strong"');
  expect(file('index.html')).toContain('data-brand="spring-app" data-screen-density="comfortable"');
  await expect(section.getByRole('status').filter({hasText: 'idenflu-template-orders-spring-app.zip'})).toBeVisible();

  // The default stays one link and one press away, with the project and the address it always had.
  await page.locator('.route-view').getByRole('link', {name: '적용할 테마', exact: true}).click();
  await expect(page).toHaveURL(/#\/templates\?section=templates-theme$/);
  await button(choice, '기본 테마').click();
  await openDocument(page, 'orders');
  await expect(section.getByRole('link', {name: '주문·재고 관리 새 탭에서 열기'})).toHaveAttribute('href', '?template=orders');
  await button(section, '주문·재고 관리 소스 보기').click();
  await section.getByRole('combobox', {name: '주문·재고 관리 파일'}).click();
  await expect(page.getByRole('option', {name: 'src/theme/theme.css'})).toHaveCount(0);
  await page.getByRole('option', {name: 'src/main.tsx'}).click();
  await expect(section.getByRole('region', {name: '주문·재고 관리 src/main.tsx'})).not.toContainText('theme.css');
  const plain = await downloadFrom(page, button(section, '주문·재고 관리 소스 내려받기'));
  expect(plain.name).toBe('idenflu-template-orders.zip');
  expect(Object.keys(plain.files).filter(path => path.includes('/theme/'))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

for (const [id, title] of Object.entries(titles)) {
  // Jobs keep moving, so only the headings and counts are the same in both screens.
  const compared = id === 'jobs' ? 'h1, h2' : null;
  test(`${id}: both themes show the same screen, situation and width`, all, async ({page}) => {
    // Both previews seed their data from the time they open, sometimes a minute or a day apart.
    await page.clock.setFixedTime(new Date(2026, 11, 16, 12));
    await themed(page);
    await page.goto('/index.html#/templates');
    const mode = await page.evaluate(() => document.documentElement.dataset.theme);
    const preview = await openPreview(page, id);
    expect(await token(preview.frame, '--ids-primary')).toBe(green[mode]);
    expect(await token(preview.frame, '--ids-chart-series-1')).toBe({light: '#7a1fa2', dark: '#ffb000'}[mode]);
    // The screen already open stays as it is; only the other one loads.
    await preview.frame.locator('html').evaluate(root => { root.dataset.kept = ''; });
    const {base, edited} = await compare(page, preview);
    await expect(edited.locator('html')).toHaveAttribute('data-kept', '');
    await expect(base.locator('html')).not.toHaveAttribute('data-brand');
    await expect(edited.locator('html')).toHaveAttribute('data-brand', 'spring-app');
    expect(await token(base, '--ids-primary')).not.toBe(await token(edited, '--ids-primary'));
    expect(await token(base, '--ids-control-radius')).toBe('0');
    expect(await token(edited, '--ids-control-radius')).toBe('6px');

    const navigation = frame => frame.getByRole('navigation', {name: '주요 메뉴'}).getByRole('button');
    const last = await navigation(edited).count() - 1;
    await navigation(edited).nth(last).press('Enter');
    await expect(navigation(base).nth(last)).toHaveAttribute('aria-current', 'page');
    // The keyboard stays on the button the reader pressed, and nothing changes how focus works.
    await expect(navigation(edited).nth(last)).toBeFocused();
    await navigation(base).first().press('Enter');
    await expect(navigation(edited).first()).toHaveAttribute('aria-current', 'page');
    await expect(edited.locator('.idsSkeleton-root')).toHaveCount(0);
    expect(await base.locator('html').evaluate(() => document.hasFocus())).toBe(true);
    await expect(navigation(base).first()).toBeFocused();
    expect(await edited.locator('html').evaluate(() => /\[native code\]/.test(HTMLElement.prototype.focus.toString()))).toBe(true);
    const text = async frame => compared
      ? (await frame.getByRole('main').locator(compared).allInnerTexts()).join('\n') : frame.getByRole('main').evaluate(main => {
        // The spacing of a theme decides whether the pages are buttons or "1 / 4". Both are read as the current and the last page.
        let content = main.innerText;
        for (const pages of main.querySelectorAll('nav.idsPagination-root')) {
          const shown = pages.innerText.trim(), numbers = shown.match(/\d+/g);
          if (!numbers) continue;
          const current = pages.querySelector('[aria-current="page"]')?.textContent.match(/\d+/)[0] ?? numbers[0];
          content = content.replace(shown, `${current} / ${numbers.at(-1)}`);
        }
        return content;
      });
    const same = async () => {
      for (const frame of [base, edited]) await expect(frame.locator('.idsSkeleton-root')).toHaveCount(0);
      await expect.poll(async () => await text(base) === await text(edited)).toBe(true);
    };
    await same();
    const filled = await text(base);
    await situation(base, '데이터 없이 시작');
    await expect.poll(() => text(edited)).not.toBe(filled);
    await same();
    await situation(edited, '처음 데이터로 되돌리기');
    await expect.poll(() => text(base)).toBe(filled);
    await same();

    const frames = preview.section.locator('iframe');
    for (const [label, width] of [['320px', 320], ['1280px', 1280]]) {
      await option(preview.section, `${title} 미리보기 너비`, label);
      const sizes = () => frames.evaluateAll(list => list.map(frame => frame.contentWindow.innerWidth));
      const available = await preview.section.locator('.template-frame-view').first().evaluate(node => node.clientWidth);
      const expected = label === '320px' ? Math.min(width, available) : width;
      await expect.poll(sizes).toEqual([expected, expected]);
      for (const frame of [base, edited]) await noOverflow(frame.locator('html'));
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
    // The document and each screen are audited on their own; axe does not enter the frames.
    for (const [scope, options] of [[page, {exclude: ['iframe']}], ...page.frames().slice(1).map(frame => [frame, {}])]) {
      const {unexpected, incomplete} = await auditAxe(scope, options);
      expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
    }
  });
}

test('resetting either preview clears a scheduled failure in both themes', all, async ({page}) => {
  await themed(page);
  await page.goto('/index.html#/templates');
  const {base, edited} = await compare(page, await openPreview(page, 'contracts'));
  await situation(base, '다음 저장 실패');
  await expect(edited.getByText('다음에 저장하거나 처리하는 요청이 한 번 실패합니다.')).toBeVisible();
  await situation(edited, '데이터 없이 시작');
  for (const [index, frame] of [base, edited].entries()) {
    await expect(frame.getByRole('heading', {name: '등록한 계약 0건'})).toBeVisible();
    await button(frame, '새 계약').click();
    await frame.getByRole('textbox', {name: /계약 이름/}).fill(`첫 계약 ${index + 1}`);
    await button(frame, '초안 저장').click();
    await expect(frame.getByText(/· 저장됨/)).toBeVisible();
    await expect(frame.getByRole('alert')).toHaveCount(0);
  }
});

test('changing the theme, its mode or the comparison keeps what was typed', both, async ({page}) => {
  await themed(page);
  await page.goto('/index.html#/templates');
  const preview = await openPreview(page, 'contracts');
  const {title, section} = preview;
  // A successful autosave would leave no unsaved input to protect from the second preview.
  await situation(preview.frame, '다음 저장 실패');
  // Dismiss this notice so only a new signal from the other preview can satisfy the later check.
  await button(preview.frame, '알림 닫기').press('Enter');
  await expect(preview.frame.getByText('다음에 저장하거나 처리하는 요청이 한 번 실패합니다.')).toHaveCount(0);
  await button(preview.frame, '새 계약').click();
  await preview.frame.getByRole('textbox', {name: /계약 이름/}).fill('회의실 의자 구매');
  await expect(preview.frame.getByRole('alert')).toContainText('초안을 저장하지 못했습니다');
  const name = frame => expect(frame.getByRole('textbox', {name: /계약 이름/})).toHaveValue('회의실 의자 구매');
  await option(section, `${title} 미리보기 테마`, '기본 테마');
  await expect.poll(() => token(preview.frame, '--ids-primary')).toBe(blue.light);
  await expect(preview.frame.locator('html')).not.toHaveAttribute('data-screen-density');
  await name(preview.frame);
  await option(section, `${title} 라이트·다크`, '다크');
  await expect(preview.frame.locator('html')).toHaveAttribute('data-theme', 'dark');
  await option(section, `${title} 미리보기 테마`, '편집한 테마');
  await expect.poll(() => token(preview.frame, '--ids-primary')).toBe(green.dark);
  const {base, edited} = await compare(page, preview);
  await expect(base.locator('html')).toHaveAttribute('data-theme', 'dark');
  await name(edited);
  // A screen with unsaved input does not follow: it neither asks about the input nor takes the keyboard.
  const drafts = base.getByRole('navigation', {name: '주요 메뉴'}).getByRole('button', {name: '작성 중'});
  await drafts.click();
  await expect(drafts).toHaveAttribute('aria-current', 'page');
  await situation(base, '데이터 없이 시작');
  await expect(base.getByRole('heading', {level: 1, name: '작성 중인 계약'})).toBeVisible();
  // Failing the next save loses nothing, so both screens can show it.
  await situation(base, '다음 저장 실패');
  await expect(edited.getByText('다음에 저장하거나 처리하는 요청이 한 번 실패합니다.')).toBeVisible();
  await expect(edited.getByRole('dialog')).toHaveCount(0);
  expect(await base.locator('html').evaluate(() => document.hasFocus())).toBe(true);
  await name(edited);
  await section.getByRole('switch', {name: '두 테마 나란히 비교'}).uncheck();
  await expect(section.locator('iframe')).toHaveCount(1);
  await name(preview.frame);
  // The theme button inside a template and the document agree too.
  await button(preview.frame, '라이트 테마로 바꾸기').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('edits show at once in the business screen of the editor and in a tab opened from it', async ({page, context}) => {
  await page.goto('/index.html#/theme-editor');
  const light = page.getByRole('textbox', {name: '라이트 브랜드 색', exact: true});
  await expect(page.locator('.theme-editor-templates iframe')).toHaveCount(0);
  await page.getByRole('combobox', {name: '확인할 화면'}).click();
  await page.getByRole('option', {name: '회원·조직 관리'}).click();
  const frame = page.frameLocator('iframe[title="회원·조직 관리 미리보기"]');
  await button(frame, '구성원 초대').click();
  const typed = scope => scope.getByRole('dialog', {name: '구성원 초대'}).getByRole('textbox', {name: /이름/});
  await typed(frame).fill('홍길동');
  await light.fill('#176545');
  await expect.poll(() => token(frame, '--ids-primary')).toBe('#176545');
  // A value that is not a color never leaves the field.
  await light.fill('#12');
  expect(await token(frame, '--ids-primary')).toBe('#176545');
  await expect(typed(frame)).toHaveValue('홍길동');

  await page.goto('/index.html#/templates');
  await button(page.locator('#templates-theme'), '테마 설정').click();
  await button(page.locator('#templates-theme'), '편집한 테마').click();
  const members = await openDocument(page, 'members');
  const [tab] = await Promise.all([context.waitForEvent('page'), members.getByRole('link', {name: '회원·조직 관리 새 탭에서 열기'}).click()]);
  await expect(tab).toHaveTitle('회원·조직 관리 · my-brand 테마 — Idenflu UI 템플릿');
  expect(await token(tab, '--ids-primary')).toBe('#176545');
  await button(tab, '구성원 초대').click();
  await typed(tab).fill('김하늘');
  await page.goto('/index.html#/theme-editor');
  await light.fill('#6b2f8f');
  await option(page, '화면 밀도', '조밀');
  await expect.poll(() => token(tab, '--ids-primary')).toBe('#6b2f8f');
  await expect(tab.locator('html')).toHaveAttribute('data-screen-density', 'compact');
  await expect(typed(tab)).toHaveValue('김하늘');
  await tab.reload();
  await expect(tab.getByRole('heading', {level: 1})).toBeVisible();
  expect(await token(tab, '--ids-primary')).toBe('#6b2f8f');
  // Another editor tab has its own theme and leaves this screen alone.
  const other = await context.newPage();
  await other.goto('/index.html#/theme-editor');
  await other.getByRole('textbox', {name: '라이트 브랜드 색', exact: true}).fill('#003e82');
  await expect(other.getByRole('region', {name: '테마 CSS'})).toContainText('#003e82');
  expect(await token(tab, '--ids-primary')).toBe('#6b2f8f');
});

for (const [state, breakChannel] of [
  ['is missing', () => { delete window.BroadcastChannel; }],
  ['is refused', () => { window.BroadcastChannel = class { constructor() { throw new DOMException('The operation is insecure.', 'SecurityError'); } }; }],
]) test(`when BroadcastChannel ${state}, editing, comparing, the download and a new tab still work`, both, async ({page, context}) => {
  const errors = [];
  context.on('weberror', error => errors.push(error.error().message));
  await context.addInitScript(breakChannel);
  await page.goto('/index.html#/theme-editor');
  await page.getByRole('textbox', {name: '테마 이름', exact: true}).fill('spring-app');
  const light = page.getByRole('textbox', {name: '라이트 브랜드 색', exact: true});
  await light.fill('#176545');
  await expect(page.getByRole('region', {name: '테마 CSS'})).toContainText('data-brand="spring-app"');
  await page.getByRole('link', {name: '업무 템플릿에 적용하기', exact: true}).click();
  const preview = await openPreview(page, 'orders'), {section} = preview;
  const {base, edited} = await compare(page, preview);
  expect(await token(base, '--ids-primary')).toBe(blue.light);
  expect(await token(edited, '--ids-primary')).toBe('#176545');
  const {files} = await downloadFrom(page, button(section, '주문·재고 관리 테마 넣어 내려받기'));
  expect(files['idenflu-template-orders-spring-app/src/theme/theme.css']).toContain('--ids-primary: #176545');
  const [tab] = await Promise.all([context.waitForEvent('page'), section.getByRole('link', {name: '주문·재고 관리 새 탭에서 열기'}).click()]);
  await expect(tab.getByRole('heading', {level: 1, name: '주문 관리'})).toBeVisible();
  expect(await token(tab, '--ids-primary')).toBe('#176545');
  // The open tab keeps the theme of its address, also after a reload.
  await page.goto('/index.html#/theme-editor');
  await light.fill('#6b2f8f');
  await expect(page.getByRole('region', {name: '테마 CSS'})).toContainText('#6b2f8f');
  await tab.reload();
  await expect(tab.getByRole('heading', {level: 1, name: '주문 관리'})).toBeVisible();
  expect(await token(tab, '--ids-primary')).toBe('#176545');
  expect(errors).toEqual([]);
});

test('a template never shows the document settings a download lacks', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('idenflu-ui-preferences-v1', JSON.stringify({fontSize: 18, radius: 12, colors: {light: {'--ids-primary': '#b00020'}, dark: {'--ids-primary': '#ffb4ab'}}, defaultsVersion: 3})));
  await page.goto('/index.html?template=dashboard');
  await expect(page.getByRole('heading', {level: 1, name: '매장 운영 현황'})).toBeVisible();
  const values = () => page.evaluate(() => ['--ids-primary', '--ids-control-radius', '--ids-font-size-base'].map(name => getComputedStyle(document.documentElement).getPropertyValue(name).trim()));
  await expect.poll(values).toEqual(['#1062d3', '0', '0.875rem']);
  await button(page, '다크 테마로 바꾸기').click();
  await expect.poll(async () => (await values())[0].toLowerCase()).not.toBe('#ffb4ab');
  // The reader's own settings are still there for the document.
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('idenflu-ui-preferences-v1')).radius)).toBe(12);
});

test('an address with settings that cannot be read says why and offers the default theme', both, async ({page}) => {
  await page.goto(`/index.html?template=orders&theme=${encodeURIComponent('{"brand":{"name":"a","light":{"--ids-primary":"red"}}}')}`);
  await expect(page.getByRole('heading', {level: 1, name: '테마를 적용하지 못했습니다'})).toBeVisible();
  await expect(page.getByText('brand.light.--ids-primary에는 #RGB 또는 #RRGGBB 색을 지정해야 합니다.')).toBeVisible();
  await page.getByRole('link', {name: '기본 테마로 열기'}).click();
  await expect(page.getByRole('heading', {level: 1, name: '주문 관리'})).toBeVisible();
});

test('the comparison opens over the document by keyboard and keeps its state', async ({page}) => {
  await themed(page);
  await page.goto('/index.html#/templates');
  const preview = await openPreview(page, 'permissions');
  await compare(page, preview);
  const frames = preview.section.locator('iframe');
  await frames.evaluateAll(list => list.forEach(frame => { frame.contentDocument.documentElement.dataset.kept = ''; }));
  const wide = button(preview.section, '역할과 권한 설정 미리보기 넓게 보기');
  await wide.press('Enter');
  const [left, right] = await frames.evaluateAll(list => list.map(frame => frame.getBoundingClientRect().toJSON()));
  expect(left.top).toBe(right.top);
  expect(left.width).toBe(right.width);
  await page.keyboard.press('Escape');
  await expect(wide).toBeFocused();
  expect(await frames.evaluateAll(list => list.map(frame => frame.contentDocument.documentElement.dataset.kept))).toEqual(['', '']);
});
