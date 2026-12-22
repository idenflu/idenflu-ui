const {expect} = require('@playwright/test');

const views = {tag: ['@mobile', '@theme']};
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

function editor(page, name) {
  const root = page.getByRole('group', {name: `${name} 조합 편집기`, exact: true});
  const code = root.getByRole('region', {name: `${name} 조합 코드`, exact: true});
  const press = async (label, key = 'Enter') => {
    const button = root.getByRole('button', {name: label, exact: true});
    await button.focus();
    await button.press(key);
  };
  return {
    root,
    code,
    preview: root.getByRole('region', {name: `${name} 미리보기`, exact: true}),
    option: (prop, value) => root.getByRole('group', {name: prop, exact: true}).getByRole('button', {name: value, exact: true}),
    async choose(prop, value) {
      const option = this.option(prop, value);
      await option.focus();
      await option.press('Enter');
      await expect(option).toHaveAttribute('aria-pressed', 'true');
    },
    async toggle(prop, checked = true) {
      const control = root.getByRole('switch', {name: prop, exact: true});
      await control.focus();
      await control.press('Space');
      await expect(control).toBeChecked({checked});
    },
    /** Home gives the narrowest example, End the widest. */
    async resize(key) {
      const handle = root.getByRole('separator', {name: `${name} 미리보기 너비`, exact: true});
      await handle.focus();
      await handle.press(key);
      const limit = await handle.getAttribute(key === 'Home' ? 'aria-valuemin' : 'aria-valuemax');
      await expect(handle).toHaveAttribute('aria-valuenow', limit);
    },
    async copy() {
      await press('코드 복사', 'Space');
      await expect(root.getByText('코드를 복사했습니다.', {exact: true})).toBeVisible();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await code.textContent());
    },
    async link() {
      await press('링크 복사');
      await expect(root.getByText('링크를 복사했습니다.', {exact: true})).toBeVisible();
      return page.evaluate(() => navigator.clipboard.readText());
    },
    async reset() {
      await press('기본값으로 되돌리기');
      await expect(root.getByText('기본값입니다.', {exact: true})).toBeVisible();
      await expect(root.getByRole('button', {name: '기본값으로 되돌리기', exact: true})).toBeFocused();
    },
  };
}

async function open(page, context, route, name) {
  const id = name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase() + '-playground';
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(`/index.html#/components/${route}?section=${id}-title`);
  await expect(page.locator(`#${id}-title`)).toBeFocused();
  return editor(page, name);
}

module.exports = {editor, open, noOverflow, views};
