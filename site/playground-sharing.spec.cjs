const {test, expect} = require('@playwright/test');

// The parts every props editor shares: change marks, the preview width and the link that opens
// a combination. props-playground.spec.cjs covers the values, code and behavior of each editor.
const pages = {
  Button: '/index.html#/components/buttons?section=button-playground-title',
  Chip: '/index.html#/components/chips?section=chip-playground-title',
};
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const withProps = (name, settings) => `${pages[name]}&props=${encodeURIComponent(settings)}`;

function editor(page, name) {
  const root = page.getByRole('group', {name: `${name} 조합 편집기`, exact: true});
  const variant = root.getByRole('combobox', {name: /^variant:/});
  const group = prop => root.getByRole('group', {name: prop, exact: true});
  return {
    root,
    group,
    variant,
    preview: root.getByRole('region', {name: `${name} 미리보기`, exact: true}),
    code: root.getByRole('region', {name: `${name} 조합 코드`, exact: true}),
    handle: root.getByRole('separator', {name: `${name} 미리보기 너비`, exact: true}),
    marks: root.getByText(/^변경됨 · 기본값 /),
    option: (prop, value) => group(prop).getByRole('button', {name: value, exact: true}),
    toggle: prop => root.getByRole('switch', {name: prop, exact: true}),
    button: label => root.getByRole('button', {name: label, exact: true}),
    async choose(prop, value) {
      if (name === 'Button' && prop === 'variant') {
        await variant.press('Enter');
        await page.getByRole('option', {name: value, exact: true}).click();
      } else {
        await this.option(prop, value).press('Enter');
      }
      await this.expectChoice(prop, value);
    },
    async expectChoice(prop, value) {
      if (name === 'Button' && prop === 'variant') {
        await expect(variant).toHaveAccessibleName(`variant: ${value}`);
        return;
      }
      await expect(this.option(prop, value)).toHaveAttribute('aria-pressed', 'true');
    },
    async copyLink() {
      await this.button('링크 복사').press('Enter');
      await expect(root.getByText('링크를 복사했습니다.', {exact: true})).toBeVisible();
      await expect(this.button('링크 복사')).toBeFocused();
      return page.evaluate(() => navigator.clipboard.readText());
    },
  };
}
/** The settings of a copied link, by control name. */
function linkSettings(link) {
  const query = new URLSearchParams(new URL(link).hash.split('?')[1]);
  expect([...query.keys()]).toEqual(['section', 'props']);
  return {section: query.get('section'), props: Object.fromEntries(new URLSearchParams(query.get('props')))};
}

test.beforeEach(async ({context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
});

test('only props that differ from the defaults are marked, in words and in the control description', {tag: ['@mobile', '@theme']}, async ({page}) => {
  await page.goto(pages.Button);
  const button = editor(page, 'Button');
  const initialCode = await button.code.textContent();
  await expect(button.marks).toHaveCount(0);
  await button.choose('variant', 'outline');
  await button.toggle('disabled').press('Space');
  await expect(button.marks).toHaveText(['변경됨 · 기본값 default', '변경됨 · 기본값 꺼짐']);
  await expect(button.variant).toHaveAccessibleDescription('변경됨 · 기본값 default');
  await expect(button.toggle('disabled')).toHaveAccessibleDescription('변경됨 · 기본값 꺼짐');
  await expect(button.group('size')).toHaveAccessibleDescription('');
  await button.choose('variant', 'default');
  await expect(button.marks).toHaveText(['변경됨 · 기본값 꺼짐']);
  await expect(button.variant).toHaveAccessibleDescription('');
  expect(await noOverflow(page)).toBe(true);

  await button.button('기본값으로 되돌리기').press('Enter');
  await expect(button.button('기본값으로 되돌리기')).toBeFocused();
  await expect(button.marks).toHaveCount(0);
  expect(await button.code.textContent()).toBe(initialCode);

  // A Select and a control with its own label name the default the way the options do.
  await page.goto(pages.Chip);
  const chip = editor(page, 'Chip');
  await chip.choose('동작', '선택');
  const color = chip.root.getByRole('combobox', {name: /^color/});
  await color.click();
  await page.getByRole('option', {name: 'success', exact: true}).click();
  await expect(chip.marks).toHaveText(['변경됨 · 기본값 표시', '변경됨 · 기본값 neutral']);
  await expect(color).toHaveAccessibleDescription('변경됨 · 기본값 neutral');
  await chip.choose('동작', '표시');
  await expect(chip.marks).toHaveText(['변경됨 · 기본값 neutral']);
  expect(await noOverflow(page)).toBe(true);
});

test('resizing a preview without a Grid shows its width and keeps the values and state', {tag: ['@mobile', '@theme']}, async ({page, isMobile}) => {
  await page.goto(pages.Button);
  const button = editor(page, 'Button');
  const {handle, preview, root} = button;
  const save = preview.getByRole('button', {name: '저장', exact: true});
  const width = () => preview.evaluate(element => Math.round(element.getBoundingClientRect().width));
  await button.choose('color', 'danger');
  await save.click();
  await expect(preview.getByRole('status')).toHaveText('1번 눌렀습니다.');

  // Without a Grid there is no range, no reading and no message about looking for one.
  await expect(root.getByRole('list', {name: 'Grid 구간', exact: true})).toHaveCount(0);
  await expect(root.locator('.preview-width')).not.toContainText('Grid');
  await expect(root.locator('.preview-width')).not.toHaveAttribute('data-preview-breakpoint');
  const natural = await width();
  await expect(handle).toHaveAttribute('aria-valuenow', String(natural));
  await expect(handle).toHaveAttribute('aria-valuetext', /^영역 [\d.]+px$/);

  await handle.press('Home');
  await expect(handle).toHaveAttribute('aria-valuenow', '160');
  expect(await width()).toBe(160);
  await handle.press('Shift+ArrowRight');
  await expect(handle).toHaveAttribute('aria-valuenow', '170');
  await expect(root.locator('.preview-width')).toContainText('영역 170px');
  if (!isMobile) {
    await handle.scrollIntoViewIfNeeded();
    const box = await handle.boundingBox();
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 60, y, {steps: 4});
    await page.mouse.up();
    await expect.poll(width).toBe(230);
  }
  expect(await noOverflow(page)).toBe(true);

  // Neither the width nor restoring it touches the props or the preview's own state.
  await expect(preview.getByRole('status')).toHaveText('1번 눌렀습니다.');
  await button.button('원래 너비로').press('Enter');
  await expect(button.button('원래 너비로')).toBeFocused();
  await expect.poll(width).toBe(natural);
  await button.expectChoice('color', 'danger');
  await expect(save).toHaveClass(/\bidsButton-danger\b/);
  await expect(preview.getByRole('status')).toHaveText('1번 눌렀습니다.');
});

test('a copied link opens the same combination in a new tab and after a reload', {tag: ['@mobile', '@theme']}, async ({page, context}) => {
  for (const [name, change, settings] of [
    ['Button', async item => { await item.choose('variant', 'outline'); await item.toggle('disabled').press('Space'); },
      {variant: 'outline', color: 'primary', size: 'md', disabled: 'true', loading: 'false'}],
    ['Chip', async item => { await item.choose('동작', '삭제'); await item.choose('shape', 'pill'); },
      {mode: 'remove', variant: 'auto', color: 'neutral', size: 'md', shape: 'pill', disabled: 'false'}],
  ]) {
    await page.goto(pages[name]);
    const source = editor(page, name);
    await change(source);
    const link = await source.copyLink();
    expect(linkSettings(link)).toEqual({section: `${name.toLowerCase()}-playground-title`, props: settings});
    // Copying neither moves the reader nor changes the page's address.
    expect(new URL(page.url()).hash).toBe(new URL(pages[name], page.url()).hash);
    const code = await source.code.textContent();
    const marks = await source.marks.allTextContents();
    const shown = await source.preview.locator('[class*="-root"]').first().getAttribute('class');

    const tab = await context.newPage();
    await tab.goto(link);
    for (const reload of [false, true]) {
      if (reload) await tab.reload();
      const opened = editor(tab, name);
      await expect(tab.locator(`#${name.toLowerCase()}-playground-title`)).toBeFocused();
      await expect(opened.code).toHaveText(code);
      expect(await opened.code.textContent()).toBe(code);
      await expect(opened.marks).toHaveText(marks);
      await expect(opened.preview.locator('[class*="-root"]').first()).toHaveAttribute('class', shown);
      expect(tab.url()).toBe(link);
      expect(await noOverflow(tab)).toBe(true);
    }
    await tab.close();
  }
});

test('unknown names and unsupported values are ignored, and other links open as before', async ({page}) => {
  await page.goto(withProps('Button', 'size=lg&variant=gradient&disabled=yes&loading=true&tone=loud&__proto__=x'));
  const button = editor(page, 'Button');
  await button.expectChoice('size', 'lg');
  await button.expectChoice('variant', 'default');
  await expect(button.toggle('disabled')).not.toBeChecked();
  await expect(button.toggle('loading')).toBeChecked();
  await expect(button.code).toContainText('<Button size="lg" loading onClick=');
  expect(linkSettings(await button.copyLink()).props).toEqual({variant: 'default', color: 'primary', size: 'lg', disabled: 'false', loading: 'true'});

  // Settings that name nothing usable, or that are not settings at all, leave the defaults.
  for (const settings of ['tone=loud', '%', 'size']) {
    await page.goto('about:blank');
    await page.goto(withProps('Button', settings));
    await expect(page.locator('#button-playground-title')).toBeFocused();
    await expect(button.root.getByText('기본값입니다.', {exact: true})).toBeVisible();
  }
  for (const section of ['button-playground', 'button-usage-title']) {
    await page.goto('about:blank');
    await page.goto(`/index.html#/components/buttons?section=${section}`);
    await expect(page.locator(`#${section.replace(/-title$/, '')}-title`)).toBeFocused();
    await expect(button.root.getByText('기본값입니다.', {exact: true})).toBeVisible();
  }
});

test('address changes and history on one page restore the combination each address names', async ({page}) => {
  await page.goto(pages.Button);
  const button = editor(page, 'Button');
  const go = settings => page.evaluate(hash => { location.hash = hash; }, new URL(withProps('Button', settings), page.url()).hash);
  await expect(button.root.getByText('기본값입니다.', {exact: true})).toBeVisible();
  await go('variant=outline&size=sm');
  await button.expectChoice('variant', 'outline');
  await button.expectChoice('size', 'sm');
  await go('variant=ghost');
  await button.expectChoice('variant', 'ghost');
  // The second address does not name size, so the first one's value is not left behind.
  await button.expectChoice('size', 'md');
  await page.goBack();
  await button.expectChoice('variant', 'outline');
  await button.expectChoice('size', 'sm');
  await page.goBack();
  await expect(button.root.getByText('기본값입니다.', {exact: true})).toBeVisible();
  await page.goForward();
  await button.expectChoice('variant', 'outline');

  // Moving to another section by a plain link keeps what the reader chose.
  await button.choose('color', 'danger');
  await page.evaluate(() => { location.hash = '#/components/buttons?section=button-usage-title'; });
  await expect(page.locator('#button-usage-title')).toBeFocused();
  await button.expectChoice('color', 'danger');
  await page.evaluate(() => { location.hash = '#/components/buttons?section=button-playground-title'; });
  await expect(page.locator('#button-playground-title')).toBeFocused();
  await button.expectChoice('color', 'danger');
});

test('settings stay with the editor their section names', async ({page}) => {
  // Button and Chip share variant, color, size and disabled, but not one address.
  await page.goto(withProps('Button', 'variant=outline&size=lg&disabled=true'));
  await editor(page, 'Button').expectChoice('variant', 'outline');
  await page.goto(pages.Chip);
  const chip = editor(page, 'Chip');
  await expect(page.locator('#chip-playground-title')).toBeFocused();
  await expect(chip.root.getByText('기본값입니다.', {exact: true})).toBeVisible();
  await expect(chip.marks).toHaveCount(0);
  await page.goBack();
  const button = editor(page, 'Button');
  await button.expectChoice('size', 'lg');
  await expect(button.toggle('disabled')).toBeChecked();
  // Settings on a section that is not an editor reach no editor of the page.
  await page.goto('about:blank');
  await page.goto('/index.html#/components/buttons?section=button-usage-title&props=variant%3Doutline');
  await expect(page.locator('#button-usage-title')).toBeFocused();
  await expect(button.root.getByText('기본값입니다.', {exact: true})).toBeVisible();
});

test('a link copied after a reset opens the defaults, even over a changed editor', async ({page}) => {
  await page.goto(withProps('Button', 'variant=ghost&color=secondary'));
  const button = editor(page, 'Button');
  await button.expectChoice('variant', 'ghost');
  await button.button('기본값으로 되돌리기').press('Enter');
  const link = await button.copyLink();
  expect(linkSettings(link).props).toEqual({variant: 'default', color: 'primary', size: 'md', disabled: 'false', loading: 'false'});
  await button.choose('size', 'sm');
  await page.evaluate(hash => { location.hash = hash; }, new URL(link).hash);
  await expect(button.root.getByText('기본값입니다.', {exact: true})).toBeVisible();
  await button.expectChoice('size', 'md');
});

test('link and code copying are separate keyboard actions, each with its own result', async ({page}) => {
  await page.goto(pages.Button);
  const button = editor(page, 'Button');
  await button.button('기본값으로 되돌리기').focus();
  await page.keyboard.press('Tab');
  await expect(button.button('링크 복사')).toBeFocused();
  const link = await button.copyLink();
  expect(link).toContain('#/components/buttons?section=button-playground-title&props=');
  await page.keyboard.press('Tab');
  await expect(button.button('코드 직접 수정')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button.button('코드 복사')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(button.root.getByText('코드를 복사했습니다.', {exact: true})).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await button.code.textContent());

  // The result belongs to the values that were copied; a new choice clears it.
  await button.choose('size', 'lg');
  await expect(button.root.getByText('링크를 복사했습니다.', {exact: true})).toHaveCount(0);
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('blocked')); });
  await button.button('링크 복사').press('Enter');
  await expect(button.root.getByText('링크를 복사하지 못했습니다.', {exact: true})).toBeVisible();
});
