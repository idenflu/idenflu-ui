const {test, expect} = require('@playwright/test');
const {openDocumentSearch} = require('./document-search.helper.cjs');

// The Playground document: every props editor in one place. props-playground.spec.cjs and
// playground-sharing.spec.cjs cover the editors themselves; here they are switched and themed.
const address = (section, props) => `/index.html#/playground${section ? `?section=${section}-title` : ''}${props ? `&props=${encodeURIComponent(props)}` : ''}`;
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
function playground(page) {
  const picker = page.getByRole('navigation', {name: '컴포넌트 선택', exact: true});
  return {
    picker,
    toggle: picker.getByRole('button', {name: /^컴포넌트 선택 · /}),
    search: picker.getByRole('searchbox', {name: '컴포넌트 검색', exact: true}),
    link: name => picker.getByRole('link', {name, exact: true}),
    title: page.locator('.playground-editor h2.idenflu-ui-section-title'),
    themes: page.getByRole('group', {name: '미리보기 테마', exact: true}),
    editor: name => page.getByRole('group', {name: `${name} 조합 편집기`, exact: true}),
    preview: name => page.getByRole('region', {name: `${name} 미리보기`, exact: true}),
    code: name => page.getByRole('region', {name: `${name} 조합 코드`, exact: true}),
    /** The list is behind a button on narrow screens. */
    async showList() {
      if (await this.toggle.isVisible() && await this.toggle.getAttribute('aria-expanded') === 'false') await this.toggle.click();
    },
  };
}
const option = (editor, prop, value) => editor.getByRole('group', {name: prop, exact: true}).getByRole('button', {name: value, exact: true});

test.beforeEach(async ({context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
});

test('the menu and a Korean search open the playground on a usable editor', {tag: ['@mobile']}, async ({page, isMobile}) => {
  await page.goto('/index.html#/overview');
  if (isMobile) await page.getByRole('button', {name: '메뉴', exact: true}).click();
  await page.locator('#site-nav').getByRole('treeitem', {name: 'Playground', exact: true}).click();
  await expect(page).toHaveURL(/#\/playground$/);
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Playground');
  await expect(playground(page).preview('Button')).toBeVisible();
  await page.goto('/index.html#/overview');
  const search = await openDocumentSearch(page);
  await search.input.fill('플레이그라운드');
  await expect(search.documents.first()).toContainText('Playground');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/playground$/);
});

test('search and Enter switch the editor, keep focus in reach and answer an empty result', {tag: ['@mobile']}, async ({page}) => {
  await page.goto(address());
  const view = playground(page);
  await expect(view.title).toHaveText('Button');
  const narrow = await view.toggle.isVisible();
  await view.showList();
  await view.search.fill('select');
  await expect(view.picker.getByRole('link')).toHaveText(['Select', 'MultiSelect']);
  await expect(view.picker.getByRole('status')).toHaveText('2개를 찾았습니다.');
  await view.search.press('Enter');
  await expect(view.title).toHaveText('Select');
  await expect(page).toHaveURL(/#\/playground\?section=select-playground-title$/);
  await expect(view.code('Select')).toContainText('SelectExample');
  await expect(view.editor('Button')).toHaveCount(0);
  await expect(narrow ? view.toggle : view.search).toBeFocused();
  if (narrow) {
    await expect(view.toggle).toHaveAccessibleName('컴포넌트 선택 · Select');
    await expect(view.toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(view.search).toBeHidden();
  }
  await view.showList();
  await expect(view.link('Select')).toHaveAttribute('aria-current', 'true');
  await view.search.fill('없는 이름');
  await expect(view.picker.getByRole('link')).toHaveCount(0);
  await expect(view.picker.getByRole('status')).toContainText('문서 검색에서 찾아보세요');
  await view.search.press('Enter');
  await expect(view.title).toHaveText('Select');
  await page.goBack();
  await expect(view.title).toHaveText('Button');
});

test('changes stay while other components are viewed, and the defaults come back on request', {tag: ['@mobile']}, async ({page}) => {
  await page.goto(address('button-playground'));
  const view = playground(page);
  const button = view.editor('Button');
  const initial = await view.code('Button').textContent();
  await option(button, 'variant', 'outline').press('Enter');
  await expect(view.code('Button')).toContainText('variant="outline"');
  await view.showList();
  await view.link('Badge').click();
  await expect(view.title).toHaveText('Badge');
  await view.showList();
  await view.link('Button').click();
  await expect(option(button, 'variant', 'outline')).toHaveAttribute('aria-pressed', 'true');
  await expect(view.code('Button')).toContainText('variant="outline"');
  await button.getByRole('button', {name: '코드 복사', exact: true}).click();
  await expect(button.getByText('코드를 복사했습니다.', {exact: true})).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await view.code('Button').textContent());
  await button.getByRole('button', {name: '기본값으로 되돌리기', exact: true}).click();
  await expect(view.code('Button')).toHaveText(initial);
  // The component's document is one step away and has its own editor, without the kept values.
  await option(button, 'variant', 'ghost').press('Enter');
  await page.getByRole('link', {name: 'Button 문서 보기', exact: true}).click();
  await expect(page).toHaveURL(/#\/components\/buttons$/);
  await expect(view.code('Button')).toHaveText(initial);
  await page.goBack();
  await expect(view.code('Button')).toContainText('variant="ghost"');
});

test('a copied link opens the same combination here and in the component document', async ({page, context}) => {
  await page.goto(address('text-field-playground'));
  const view = playground(page);
  const field = view.editor('TextField');
  await field.getByRole('switch', {name: 'required', exact: true}).press('Space');
  const code = await view.code('TextField').textContent();
  expect(code).toContain('required');
  await field.getByRole('button', {name: '링크 복사', exact: true}).click();
  await expect(field.getByText('링크를 복사했습니다.', {exact: true})).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toContain('#/playground?section=text-field-playground-title&props=');
  for (const target of [link, link.replace('#/playground?', '#/components/text-fields?')]) {
    const other = await context.newPage();
    await other.goto(target);
    await expect(playground(other).code('TextField')).toHaveText(code);
    await expect(other.locator('#text-field-playground-title')).toBeFocused();
    await other.close();
  }
  // Unknown names and values in an address are ignored.
  await page.goto(address('button-playground', 'variant=<script>&size=lg&onClick=alert(1)'));
  await expect(view.code('Button')).toContainText('size="lg"');
  await expect(view.code('Button')).not.toContainText('alert');
  await page.goto(address('unknown-playground'));
  await expect(view.title).toHaveText('Button');
});

test('every component opens with a live preview and code, without errors or overflow', {tag: ['@mobile', '@theme']}, async ({page}) => {
  test.setTimeout(180000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto(address());
  const view = playground(page);
  // The page loads on demand, so the list is read only once its first editor is shown.
  await expect(view.title).toHaveText('Button');
  await view.showList();
  await expect(view.link('Button')).toBeVisible();
  const names = await view.picker.getByRole('link').allTextContents();
  expect(names.length).toBeGreaterThan(25);
  for (const name of names) {
    await view.showList();
    await view.link(name).click();
    await expect(view.title).toHaveText(name);
    await expect(view.preview(name)).toBeVisible();
    await expect(view.code(name)).toContainText(`export function ${name}Example`);
    expect(await noOverflow(page), name).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('the edited theme reaches the preview and its popup, not the document or the copied code', {tag: ['@theme']}, async ({page}) => {
  await page.goto('/index.html#/theme-editor');
  await page.getByRole('textbox', {name: '다크 브랜드 색', exact: true}).fill('#ffb454');
  await page.getByRole('group', {name: '화면 밀도', exact: true}).getByRole('button', {name: '조밀', exact: true}).click();
  const root = () => page.evaluate(() => ({
    attributes: Object.fromEntries([...document.documentElement.attributes].map(({name, value}) => [name, value])),
    primary: getComputedStyle(document.documentElement).getPropertyValue('--ids-primary'),
  }));
  const before = await root();
  await page.getByRole('link', {name: '플레이그라운드에서 보기', exact: true}).click();
  const view = playground(page);
  await view.themes.getByRole('button', {name: '내 테마 다크', exact: true}).click();
  const button = view.preview('Button').getByRole('button').first();
  await expect(button).toHaveCSS('background-color', 'rgb(255, 180, 84)');
  await expect(button).toHaveCSS('min-height', '32px');
  await expect(view.code('Button')).not.toContainText(/data-brand|ffb454/);
  await view.link('Select').click();
  await view.preview('Select').getByRole('combobox').click();
  const popup = page.getByRole('listbox');
  await expect(popup).toBeVisible();
  expect(await popup.evaluate(node => getComputedStyle(node).getPropertyValue('--ids-primary').trim())).toBe('#ffb454');
  await page.keyboard.press('Escape');
  expect(await root()).toEqual(before);
  await view.themes.getByRole('button', {name: '문서 화면', exact: true}).click();
  await expect(page.locator('.site-theme-scope')).toHaveCount(0);
  await page.getByRole('link', {name: '테마 편집기 열기', exact: true}).click();
  await expect(page.getByRole('textbox', {name: '다크 브랜드 색', exact: true})).toHaveValue('#ffb454');
});
