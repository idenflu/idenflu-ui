const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #175: Tooltip, DropdownMenu and Popover wrap their trigger, so a button group must draw its
// dividers, height and states around the wrapper and keep the open popup out of the group style.
const source = `
  import { CopyIcon, DownloadIcon, MenuIcon, SettingsIcon, TrashIcon } from './dist/icons/index.js';
  const Menu = ({ trigger, size }) => <ui.DropdownMenu trigger={trigger} label="작업 메뉴" size={size} onSelect={() => {}}>
    <ui.DropdownMenuItem value="edit" icon={<SettingsIcon />}>수정</ui.DropdownMenuItem>
    <ui.DropdownMenuItem value="delete" color="danger">삭제</ui.DropdownMenuItem>
  </ui.DropdownMenu>;
  const Filter = ({ trigger }) => <ui.Popover trigger={trigger} label="필터">
    <ui.Button variant="outline">적용</ui.Button>
    <ui.ButtonGroup aria-label="안쪽 묶음"><ui.Button>이전</ui.Button><ui.Button>다음</ui.Button></ui.ButtonGroup>
  </ui.Popover>;
  const Mixed = ({ label, size }) => <ui.ButtonGroup aria-label={label} size={size}>
    <ui.IconButton label="복사" tooltip="복사"><CopyIcon /></ui.IconButton>
    <ui.Button>내보내기</ui.Button>
    <Menu trigger={<ui.Button color="danger">삭제</ui.Button>} />
    <Menu trigger={<ui.IconButton label="더보기" tooltip="더보기" color="primary"><MenuIcon /></ui.IconButton>} />
    <ui.Tooltip content="기록"><ui.Button color="danger">기록</ui.Button></ui.Tooltip>
    <Filter trigger={<ui.Button color="secondary">필터</ui.Button>} />
  </ui.ButtonGroup>;
  export default function () {
    return <div style={{display: 'grid', gap: 16, paddingBottom: 200}}>
      <ui.ButtonGroup aria-label="기준"><ui.IconButton label="복사"><CopyIcon /></ui.IconButton><ui.Button>내보내기</ui.Button><ui.Button color="danger">삭제</ui.Button></ui.ButtonGroup>
      <ui.ButtonGroup aria-label="툴팁">{[['copy', CopyIcon], ['download', DownloadIcon], ['trash', TrashIcon]].map(([name, Glyph]) => <ui.IconButton key={name} label={name} tooltip={name}><Glyph /></ui.IconButton>)}</ui.ButtonGroup>
      <Mixed label="섞은 작업" />
      <Mixed label="sm" size="sm" />
      <Mixed label="md" size="md" />
      <Mixed label="lg" size="lg" />
      <div data-outside style={{display: 'flex', gap: 8}}><Menu trigger={<ui.Button>바깥 메뉴</ui.Button>} /><Filter trigger={<ui.Button>바깥 필터</ui.Button>} /></div>
    </div>;
  }
`;

const mount = async (page, testInfo) => {
  expect(await mountPackage(page, source, { width: '800px' })).toEqual([]);
  await page.evaluate(theme => {
    document.documentElement.dataset.theme = theme;
    document.body.style.background = 'var(--ids-canvas)';
  }, testInfo.project.use.colorScheme ?? 'light');
};
const token = (page, name) => page.evaluate(name => {
  const probe = document.body.appendChild(document.createElement('i'));
  probe.style.color = `var(${name})`;
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}, name);
/** Buttons of a group in order, without the ones inside popups. */
const cells = group => group.evaluate(element => {
  const box = element.getBoundingClientRect();
  return [...element.children].map(child => {
    const button = child.matches('.idsButton-root') ? child : child.querySelector('.idsButton-root');
    const rect = child.getBoundingClientRect();
    const inner = button.getBoundingClientRect();
    const style = getComputedStyle(child);
    const shape = getComputedStyle(button);
    const icon = button.querySelector('svg.idsIcon-root')?.getBoundingClientRect().width;
    return {
      divider: [style.borderInlineStartWidth, style.borderInlineStartColor, style.borderInlineEndWidth],
      // The fill reaches the group border on every side.
      gaps: [inner.top - box.top, box.bottom - inner.bottom, rect.right - inner.right]
        .map((gap, index) => gap - (index === 0 ? 1 - parseFloat(shape.borderTopWidth) : index === 1 ? 1 : 0)),
      start: rect.left - box.left,
      end: box.right - rect.right,
      corners: [shape.borderStartStartRadius, shape.borderEndStartRadius, shape.borderStartEndRadius, shape.borderEndEndRadius],
      icon,
    };
  });
});
const look = locator => locator.evaluate(async element => {
  await Promise.all(element.getAnimations({ subtree: true }).filter(animation => animation instanceof CSSTransition).map(animation => animation.finished));
  const { backgroundColor, color, boxShadow, minHeight, padding, borderRadius, borderWidth, fontSize } = getComputedStyle(element);
  const { width, height } = element.getBoundingClientRect();
  return { backgroundColor, color, boxShadow, minHeight, padding, borderRadius, borderWidth, fontSize, width, height };
});

test('wrapped triggers share the dividers, height and corners of a button group', { tag: ['@theme'] }, async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const border = await token(page, '--ids-border');
  const radius = (await cells(page.getByRole('group', { name: '기준', exact: true })))[0].corners[0];
  for (const [name, height, icon] of [['기준', 36, 16], ['툴팁', 36, 16], ['섞은 작업', 36, 16], ['sm', 32, 14], ['md', 36, 16], ['lg', 40, 18]]) {
    const group = page.getByRole('group', { name, exact: true });
    expect((await group.boundingBox()).height, name).toBe(height);
    expect(await group.evaluate(element => getComputedStyle(element).borderColor), name).toBe(border);
    const items = await cells(group);
    expect(items[0].icon, name).toBe(icon);
    for (const [index, item] of items.entries()) {
      expect(item.divider, `${name} ${index}`).toEqual([index ? '1px' : '0px', border, '0px']);
      for (const gap of item.gaps) expect(Math.abs(gap), `${name} ${index}`).toBeLessThan(0.1);
      const start = index ? '0px' : radius;
      const end = index < items.length - 1 ? '0px' : radius;
      expect(item.corners, `${name} ${index}`).toEqual([start, start, end, end]);
      if (item.icon) expect(item.icon, `${name} ${index}`).toBe(icon);
    }
    expect(items[0].start).toBeCloseTo(1, 1);
    expect(items.at(-1).end).toBeCloseTo(1, 1);
  }
  // The same buttons take the same width with and without a tooltip.
  const [plain, wrapped] = await Promise.all(['기준', '툴팁'].map(name => page.getByRole('group', { name, exact: true }).getByRole('button').first().evaluate(element => element.clientWidth)));
  expect(wrapped).toBe(plain);

  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  const rtl = await cells(page.getByRole('group', { name: '섞은 작업' }));
  expect(rtl[0].end).toBeCloseTo(1, 1);
  expect(rtl.at(-1).start).toBeCloseTo(1, 1);
});

test('wrapped triggers use the group hover, pressed and focus marks', { tag: ['@theme'] }, async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const direct = page.getByRole('group', { name: '기준', exact: true });
  const mixed = page.getByRole('group', { name: '섞은 작업' });
  const pairs = [
    [direct.getByRole('button', { name: '내보내기' }), mixed.getByRole('button', { name: '더보기' })],
    [direct.getByRole('button', { name: '삭제' }), mixed.getByRole('button', { name: '삭제' })],
    [direct.getByRole('button', { name: '삭제' }), mixed.getByRole('button', { name: '기록' })],
  ];
  const colors = async locator => (({ backgroundColor, color, boxShadow }) => ({ backgroundColor, color, boxShadow }))(await look(locator));
  for (const [reference, wrapped] of pairs) {
    expect(await colors(wrapped)).toEqual(await colors(reference));
    for (const pressed of [false, true]) {
      const states = [];
      for (const button of [reference, wrapped]) {
        await button.hover();
        if (pressed) await page.mouse.down();
        states.push(await colors(button));
        // Released away from the button, so nothing opens.
        await page.mouse.move(790, 590);
        if (pressed) await page.mouse.up();
      }
      expect(states[1]).toEqual(states[0]);
    }
  }
  const focus = await token(page, '--ids-focus');
  await direct.getByRole('button', { name: '복사' }).focus();
  for (let i = 0; i < 3 + 3; i++) await page.keyboard.press('Tab');
  await expect(mixed.getByRole('button', { name: '복사' })).toBeFocused();
  for (const name of ['복사', '내보내기', '삭제', '더보기', '기록', '필터']) {
    const button = mixed.getByRole('button', { name });
    await expect(button).toBeFocused();
    expect((await look(button)).boxShadow).toBe(`${focus} 0px 0px 0px 2px inset`);
    await page.keyboard.press('Tab');
  }
});

test('open menus and popovers keep their own style inside a button group', { tag: ['@theme'] }, async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const styles = async (trigger, popup, inside) => {
    await trigger.click();
    await page.mouse.move(790, 590);
    const result = [];
    for (const locator of await inside(page.getByRole(popup))) result.push(await look(locator));
    await page.keyboard.press('Escape');
    await expect(page.getByRole(popup)).toHaveCount(0);
    return result;
  };
  const items = async menu => [menu.getByRole('menuitem', { name: '수정' }), menu.getByRole('menuitem', { name: '삭제' })];
  const buttons = async dialog => [dialog.getByRole('button', { name: '적용' }), dialog.getByRole('button', { name: '이전' }), dialog.getByRole('group')];
  const outside = page.locator('[data-outside]');
  const menu = await styles(outside.getByRole('button', { name: '바깥 메뉴' }), 'menu', items);
  const filter = await styles(outside.getByRole('button', { name: '바깥 필터' }), 'dialog', buttons);
  for (const name of ['섞은 작업', 'sm', 'lg']) {
    const group = page.getByRole('group', { name, exact: true });
    expect(await styles(group.getByRole('button', { name: '삭제' }), 'menu', items), name).toEqual(menu);
    expect(await styles(group.getByRole('button', { name: '더보기' }), 'menu', items), name).toEqual(menu);
    expect(await styles(group.getByRole('button', { name: '필터' }), 'dialog', buttons), name).toEqual(filter);
  }
});
