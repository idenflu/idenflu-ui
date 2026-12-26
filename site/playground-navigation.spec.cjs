const {test, expect} = require('@playwright/test');

// Moving through the Playground: which editor an address shows, and what focus and values do on
// the way. playground.spec.cjs covers choosing, the shared link and the theme of the preview.
const address = (section, props) => `/index.html#/playground${section ? `?section=${section}-title` : ''}${props ? `&props=${encodeURIComponent(props)}` : ''}`;
function playground(page) {
  const picker = page.getByRole('navigation', {name: '컴포넌트 선택', exact: true});
  return {
    toggle: picker.getByRole('button', {name: /^컴포넌트 선택 · /}),
    search: picker.getByRole('searchbox', {name: '컴포넌트 검색', exact: true}),
    link: name => picker.getByRole('link', {name, exact: true}),
    title: page.locator('.playground-editor h2.idenflu-ui-section-title'),
    code: name => page.getByRole('region', {name: `${name} 조합 코드`, exact: true}),
    option: (prop, value) => page.locator('.site-playground').getByRole('group', {name: prop, exact: true}).getByRole('button', {name: value, exact: true}),
    /** The list is behind a button on narrow screens. */
    async choose(name) {
      if (await this.toggle.isVisible()) await this.toggle.click();
      await this.link(name).press('Enter');
    },
  };
}
const open = (page, target) => page.evaluate(hash => { location.hash = hash; }, target.slice(target.indexOf('#')));

test('an address without an editor returns to the one it showed, also after another document', {tag: ['@mobile']}, async ({page}) => {
  await page.goto(address());
  const view = playground(page);
  await expect(view.title).toHaveText('Button');
  await view.choose('Badge');
  await expect(view.title).toHaveText('Badge');
  await page.getByRole('link', {name: 'Badge 문서 보기', exact: true}).click();
  await expect(page).toHaveURL(/#\/components\/badge$/);
  await page.goBack();
  await expect(view.title).toHaveText('Badge');
  await page.goBack();
  await expect(page).toHaveURL(/#\/playground$/);
  await expect(view.title).toHaveText('Button');
  await page.goForward();
  await expect(view.title).toHaveText('Badge');
  // A new visit without an editor opens the last one, and a reload keeps it.
  await open(page, address());
  await expect(page).toHaveURL(/#\/playground$/);
  await expect(page.getByRole('heading', {level: 1})).toBeFocused();
  await expect(view.title).toHaveText('Badge');
  await page.reload();
  await expect(view.title).toHaveText('Badge');
});

test('choosing the open editor again keeps its values, focus and place', {tag: ['@mobile']}, async ({page}) => {
  await page.goto(address());
  const view = playground(page);
  await expect(view.title).toHaveText('Button');
  const narrow = await view.toggle.isVisible();
  const expectKept = async () => {
    // The shell would move focus in the next frame.
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    await expect(narrow ? view.toggle : view.link('Button')).toBeFocused();
    if (narrow) await expect(view.toggle).toHaveAttribute('aria-expanded', 'false');
  };
  await view.choose('Button');
  await expectKept();
  await open(page, address('button-playground', 'variant=outline'));
  await expect(view.code('Button')).toContainText('variant="outline"');
  await view.option('size', 'lg').press('Enter');
  await view.choose('Button');
  await expectKept();
  await expect(view.code('Button')).toContainText('variant="outline" size="lg"');
});

test('shared links of one component follow each other, Back and Forward', async ({page}) => {
  await page.goto(address('button-playground'));
  const view = playground(page);
  const initial = await view.code('Button').textContent();
  await open(page, address('button-playground', 'variant=outline'));
  await expect(view.code('Button')).toContainText('<Button variant="outline" onClick');
  await open(page, address('button-playground', 'color=danger'));
  await expect(view.code('Button')).toContainText('<Button color="danger" onClick');
  await page.goBack();
  await expect(view.code('Button')).toContainText('<Button variant="outline" onClick');
  await page.goBack();
  await expect(view.code('Button')).toHaveText(initial);
  await page.goForward();
  await expect(view.code('Button')).toContainText('<Button variant="outline" onClick');
});

test('a Korean word for one editor of a shared document opens that editor with Enter', async ({page}) => {
  await page.goto(address());
  const view = playground(page);
  for (const [word, name] of [['라디오', 'Radio'], ['스위치', 'Switch'], ['파이', 'PieChart'], ['체크', 'Checkbox'], ['버튼', 'Button']]) {
    await view.search.fill(word);
    await view.search.press('Enter');
    await expect(view.title).toHaveText(name);
    await expect(view.search).toBeFocused();
  }
});

test('Back and Forward return to the values each visit ended with, changed or reset', {tag: ['@mobile']}, async ({page}) => {
  const link = address('button-playground', 'variant=outline');
  await page.goto(link);
  const view = playground(page);
  await expect(view.code('Button')).toContainText('<Button variant="outline" onClick');
  await view.option('size', 'lg').press('Enter');
  // Another component, then another document.
  await view.choose('Badge');
  await expect(view.title).toHaveText('Badge');
  await page.goBack();
  await expect(view.code('Button')).toContainText('<Button variant="outline" size="lg" onClick');
  await page.getByRole('link', {name: '테마 편집기 열기', exact: true}).click();
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Theme editor');
  await page.goBack();
  await expect(view.code('Button')).toContainText('<Button variant="outline" size="lg" onClick');
  // The address keeps only what was shared.
  expect(new URL(page.url()).hash).toBe(new URL(link, page.url()).hash.replace('=outline', '%3Doutline'));
  await page.getByRole('button', {name: '기본값으로 되돌리기', exact: true}).click();
  await expect(view.code('Button')).toContainText('<Button onClick');
  await view.choose('Badge');
  await expect(view.title).toHaveText('Badge');
  await page.goBack();
  await expect(view.title).toHaveText('Button');
  await expect(view.code('Button')).toContainText('<Button onClick');
  // Opening the link again is a new visit and follows the link, not the values kept for Button.
  await view.choose('Badge');
  await expect(view.title).toHaveText('Badge');
  await open(page, link);
  await expect(view.code('Button')).toContainText('<Button variant="outline" onClick');
  await page.goBack();
  await expect(view.title).toHaveText('Badge');
  await page.goBack();
  await expect(view.code('Button')).toContainText('<Button onClick');
});

test('a shared link leaves the values of the address before it alone', async ({page}) => {
  await page.goto(address());
  const view = playground(page);
  const initial = await view.code('Button').textContent();
  await open(page, address('button-playground', 'variant=outline'));
  await expect(view.code('Button')).toContainText('<Button variant="outline" onClick');
  await page.goBack();
  await expect(page).toHaveURL(/#\/playground$/);
  await expect(view.code('Button')).toHaveText(initial);
  await view.option('color', 'danger').press('Enter');
  await open(page, address('button-playground', 'variant=ghost'));
  await expect(view.code('Button')).toContainText('<Button variant="ghost" onClick');
  await view.option('size', 'sm').press('Enter');
  await open(page, address('button-playground', 'variant=soft'));
  await expect(view.code('Button')).toContainText('<Button variant="soft" onClick');
  await page.goBack();
  await expect(view.code('Button')).toContainText('<Button variant="ghost" size="sm" onClick');
  await page.goBack();
  await expect(view.code('Button')).toContainText('<Button color="danger" onClick');
  // Two steps at once pass over an entry without showing it.
  await page.evaluate(() => history.go(2));
  await expect(view.code('Button')).toContainText('<Button variant="soft" onClick');
});

test('keeping values on a visit preserves other history data and the scroll position', async ({page}) => {
  await page.goto(address('button-playground', 'variant=outline'));
  const view = playground(page);
  await expect(view.code('Button')).toContainText('variant="outline"');
  await page.evaluate(() => { history.replaceState({...history.state, other: 'kept'}, ''); window.scrollTo(0, 200); });
  const scroll = await page.evaluate(() => scrollY);
  expect(scroll).toBeGreaterThan(0);
  await view.option('size', 'lg').evaluate(node => node.click());
  await expect(view.code('Button')).toContainText('size="lg"');
  expect(await page.evaluate(() => ({other: history.state.other, scroll: scrollY, length: history.length}))).toMatchObject({other: 'kept', scroll});
  const length = await page.evaluate(() => history.length);
  await view.option('size', 'sm').evaluate(node => node.click());
  expect(await page.evaluate(() => history.length)).toBe(length);
  // A damaged record is ignored like an unusable link.
  await page.evaluate(() => { history.replaceState({...history.state, playgroundEntry: {id: 'x', editor: 'button-playground', settings: 'variant=<b>&size=lg'}}, ''); });
  await page.reload();
  await expect(view.code('Button')).toContainText('<Button size="lg" onClick');
});
