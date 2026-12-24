const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #204: a group draws one border and one divider per button, so an outline button in it must not
// keep its own edge. Buttons outside the group and inside popups keep theirs.
const orders = [['default', 'outline', 'ghost', 'soft'], ['outline', 'soft', 'default', 'ghost'], ['ghost', 'default', 'soft', 'outline']];
const source = `
  import { CopyIcon } from './dist/icons/index.js';
  const orders = ${JSON.stringify(orders)};
  export default function () {
    return <div style={{ display: 'grid', gap: 16, justifyItems: 'start', paddingBottom: 160 }}>
      {orders.map((variants, index) => <ui.ButtonGroup key={index} aria-label={'순서 ' + index}>
        {variants.map(variant => <ui.Button key={variant} variant={variant}>{variant}</ui.Button>)}
        <ui.Button variant="outline" color="danger" disabled>비활성</ui.Button>
        <ui.Button variant="outline" loading>처리 중</ui.Button>
        <ui.IconButton variant="outline" label="복사" tooltip><CopyIcon /></ui.IconButton>
        <ui.ButtonLink variant="outline" href="#next">이동</ui.ButtonLink>
        <ui.Popover label="필터" trigger={<ui.Button variant="outline">필터</ui.Button>}><ui.Button variant="outline">적용</ui.Button></ui.Popover>
      </ui.ButtonGroup>)}
      <ui.Button variant="outline">바깥</ui.Button>
      <ui.Button variant="outline" disabled>바깥 비활성</ui.Button>
    </div>;
  }
`;
const paint = locator => locator.evaluate(element => {
  const { backgroundColor, boxShadow } = getComputedStyle(element);
  return { background: backgroundColor, shadow: boxShadow };
});
const token = (page, name) => page.evaluate(name => {
  const probe = document.body.appendChild(document.createElement('i'));
  probe.style.color = `var(${name})`;
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}, name);

test('mixed variants in a group share one border in every state', { tag: ['@theme'] }, async ({ page }, testInfo) => {
  expect(await mountPackage(page, source, { css: '* { transition: none !important; }' })).toEqual([]);
  await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, testInfo.project.use.colorScheme ?? 'light');
  const [accent, disabledBorder, focus] = await Promise.all(['--ids-border-accent', '--ids-border-disabled', '--ids-focus'].map(name => token(page, name)));
  for (const [index, variants] of orders.entries()) {
    const group = page.getByRole('group', { name: `순서 ${index}`, exact: true });
    const items = [...variants.map(name => group.getByRole('button', { name, exact: true })),
      ...['비활성', '처리 중', '복사', '필터'].map(name => group.getByRole('button', { name, exact: true })), group.getByRole('link', { name: '이동' })];
    const looks = { rest: [], hover: [], pressed: [] };
    for (const item of items) {
      await page.mouse.move(0, 0);
      looks.rest.push(await paint(item));
      await item.hover({ force: true });
      looks.hover.push(await paint(item));
      await page.mouse.down();
      looks.pressed.push(await paint(item));
      // Released away from the button, so nothing opens or navigates.
      await page.mouse.move(0, 0);
      await page.mouse.up();
    }
    for (const [state, list] of Object.entries(looks)) for (const [at, look] of list.entries()) expect(look.shadow, `${index} ${state} ${at}`).toBe('none');
    expect(new Set(looks.rest.map(look => look.background)).size, 'one background at rest').toBe(1);

    await page.keyboard.press('Shift');
    await items[0].focus();
    for (const name of variants) {
      const item = group.getByRole('button', { name, exact: true });
      await expect(item).toBeFocused();
      expect((await paint(item)).shadow, `${index} ${name} focus`).toBe(`${focus} 0px 0px 0px 2px inset`);
      await page.keyboard.press('Tab');
    }
  }

  const line = color => `${color} 0px 0px 0px 1px inset`;
  const outside = page.getByRole('button', { name: '바깥', exact: true });
  expect((await paint(outside)).shadow).toBe(line(accent));
  expect((await paint(page.getByRole('button', { name: '바깥 비활성' }))).shadow).toBe(line(disabledBorder));
  await page.getByRole('group', { name: '순서 0' }).getByRole('button', { name: '필터' }).click();
  const apply = page.getByRole('dialog').getByRole('button', { name: '적용' });
  await page.mouse.move(0, 0);
  expect((await paint(apply)).shadow).toBe(line(accent));
});
