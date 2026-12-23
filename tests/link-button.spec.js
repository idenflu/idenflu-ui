const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

/** Passes everything on to its anchor and handles plain clicks itself, like router links do. */
const router = `
  const Link = React.forwardRef(function Link({ to, onClick, target, ...props }, ref) {
    return <a {...props} ref={ref} target={target} href={'/tests/fixtures/blank.html?page=' + to} onClick={event => {
      onClick?.(event);
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || (target && target !== '_self')) return;
      event.preventDefault();
      history.pushState(null, '', event.currentTarget.href);
      window.routes = [...(window.routes ?? []), to];
    }} />;
  });
`;
const link = (page, name) => page.getByRole('link', { name, exact: true });
const item = (page, name) => page.getByRole('menuitem', { name, exact: true });
const newTab = process.platform === 'darwin' ? 'Meta' : 'Control';
/** App rules for every link of the page, which a link button must not take over. */
const appLinks = 'a { color: rgb(1, 2, 3); } a:hover { color: rgb(255, 0, 0); text-decoration: underline; } a:visited { color: rgb(0, 255, 0); }';
const styles = ['color', 'backgroundColor', 'boxShadow', 'borderRadius', 'paddingLeft', 'minHeight', 'fontSize', 'fontWeight', 'fontFamily', 'lineHeight', 'letterSpacing', 'textAlign', 'textDecorationLine', 'justifyContent', 'gap', 'cursor', 'outlineStyle'];
const look = (locator, names = styles) => locator.evaluate((element, list) => {
  const { width, height } = element.getBoundingClientRect(), style = getComputedStyle(element);
  return { width: Math.round(width), height, ...Object.fromEntries(list.map(name => [name, style[name]])) };
}, names);

test('a link button has the size, color, hover, press and focus of a button', async ({ page }) => {
  await mountPackage(page, `
    const kinds = ['default', 'soft', 'outline', 'ghost'].flatMap(variant => ['primary', 'secondary', 'danger'].map(color => ({ variant, color })));
    export default function () {
      return <>
        {kinds.map(kind => <p key={kind.variant + kind.color}><ui.Button {...kind}>저장</ui.Button> <ui.ButtonLink {...kind} href="#a">저장</ui.ButtonLink></p>)}
        {['sm', 'lg'].map(size => <p key={size}><ui.Button size={size}>저장</ui.Button> <ui.ButtonLink size={size} href="#a">저장</ui.ButtonLink></p>)}
        <p><ui.Button iconOnly aria-label="저장">+</ui.Button> <ui.ButtonLink iconOnly aria-label="저장" href="#a">+</ui.ButtonLink></p>
        <div style={{ width: 90 }}><ui.Button fullWidth>아주 긴 이름을 줄바꿈</ui.Button><ui.ButtonLink fullWidth href="#a">아주 긴 이름을 줄바꿈</ui.ButtonLink></div>
      </>;
    }`);
  await page.addStyleTag({ content: appLinks + ' * { transition: none !important; }' });
  await page.evaluate(() => document.fonts.ready);
  const buttons = page.locator('button'), links = page.locator('a');
  const count = await buttons.count();
  expect(count).toBe(16);
  for (let index = 0; index < count; index++) {
    for (const state of ['rest', 'hover', 'press', 'focus']) {
      const results = [];
      for (const locator of [buttons.nth(index), links.nth(index)]) {
        await page.mouse.move(0, 0);
        if (state === 'focus') {
          await page.keyboard.press('Shift');
          await locator.focus();
        } else if (state !== 'rest') await locator.hover();
        if (state === 'press') await page.mouse.down();
        results.push(await look(locator));
        if (state === 'press') {
          await page.mouse.move(0, 0);
          await page.mouse.up();
        }
      }
      expect(results[1], `${index} ${state}`).toEqual(results[0]);
    }
  }
});

test('visited and forced-color links keep one color and an edge', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'uses the DevTools protocol');
  await mountPackage(page, `export default function () { return <>
    <ui.ButtonLink href="#a">저장</ui.ButtonLink><ui.ButtonLink variant="outline" href="#a">저장</ui.ButtonLink>
    <ui.DropdownMenu defaultOpen label="메뉴" trigger={<ui.Button>메뉴</ui.Button>}><ui.DropdownMenuLink href="#a">이력</ui.DropdownMenuLink></ui.DropdownMenu>
  </>; }`);
  await page.addStyleTag({ content: appLinks });
  const session = await page.context().newCDPSession(page);
  await session.send('DOM.enable');
  await session.send('CSS.enable');
  const { root } = await session.send('DOM.getDocument');
  const { nodeIds } = await session.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: 'a' });
  expect(nodeIds).toHaveLength(3);
  for (const forcedColors of ['none', 'active']) {
    await page.emulateMedia({ forcedColors });
    for (const [index, nodeId] of nodeIds.entries()) {
      const shot = visited => session.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: visited ? ['visited'] : [] })
        .then(() => page.locator('a').nth(index).screenshot());
      const [plain, visited] = [await shot(false), await shot(true)];
      expect(plain.equals(visited), `${forcedColors} ${index}`).toBe(true);
    }
  }
  const button = page.locator('a.idsButton-root').first();
  const edge = await look(button, ['color', 'outlineStyle', 'outlineColor', 'backgroundColor']);
  expect(edge.outlineStyle).toBe('solid');
  expect(edge.outlineColor).toBe(edge.color);
  expect(edge.color).not.toBe(edge.backgroundColor);
});

test('a link button navigates like a link, in place, in a new tab and through the router', async ({ page, context, browserName }) => {
  const errors = await mountPackage(page, `${router}
    export default function () {
      const ref = React.useRef(null), inner = React.useRef(null);
      React.useEffect(() => { window.refs = () => [ref.current, inner.current]; });
      return <>
        <ui.ButtonLink href="/tests/fixtures/blank.html?page=plain">일반</ui.ButtonLink>
        <ui.ButtonLink ref={ref} variant="outline" className="mine" data-testid="router" onClick={() => { window.clicks = (window.clicks ?? 0) + 1; }}
          render={<Link ref={inner} to="router" className="theirs" onClick={() => { window.inner = true; }} />}>라우터</ui.ButtonLink>
      </>;
    }`, { strict: true });
  const routed = link(page, '라우터');
  await expect(routed).toHaveClass(/^idsControl idsButton-root idsButton-outline idsButton-primary idsButton-link mine theirs$/);
  await expect(routed).toHaveAttribute('data-testid', 'router');
  await expect(routed).not.toHaveAttribute('role');
  expect(await page.evaluate(() => window.refs().every(element => element?.tagName === 'A'))).toBe(true);
  await page.evaluate(() => { window.kept = true; });
  await routed.click();
  await routed.press('Enter');
  expect(await page.evaluate(() => [window.kept, window.routes, window.clicks, window.inner])).toEqual([true, ['router', 'router'], 2, true]);
  await expect(page).toHaveURL(/page=router$/);

  for (const name of ['라우터', '일반']) {
    const [modified] = await Promise.all([context.waitForEvent('page'), link(page, name).click({ modifiers: [newTab] })]);
    await modified.close();
    // Playwright's WebKit does not open a tab for a middle click.
    if (browserName === 'webkit') continue;
    const [middle] = await Promise.all([context.waitForEvent('page'), link(page, name).click({ button: 'middle' })]);
    await middle.close();
  }
  expect(await page.evaluate(() => window.routes.length)).toBe(2);
  expect(errors).toEqual([]);
  await link(page, '일반').press('Enter');
  await expect(page).toHaveURL(/page=plain$/);
  expect(await page.evaluate(() => window.kept)).toBeUndefined();
});

test('a link button works in a ButtonGroup and as a tooltip trigger', async ({ page }) => {
  const errors = await mountPackage(page, `export default function () { return <>
    <ui.ButtonGroup aria-label="이동" size="sm"><ui.Button>이전</ui.Button><ui.ButtonLink href="#next">이전</ui.ButtonLink><ui.Button>이전</ui.Button></ui.ButtonGroup>
    <ui.ButtonGroup aria-label="보기" size="sm"><ui.Button variant="outline" color="secondary">이전</ui.Button><ui.ButtonLink variant="outline" color="secondary" href="#next">이전</ui.ButtonLink><ui.Button variant="outline" color="secondary">이전</ui.Button></ui.ButtonGroup>
    <ui.Tooltip content="설정으로 이동" enterDelay={0}><ui.ButtonLink iconOnly variant="ghost" aria-label="설정" href="#settings">+</ui.ButtonLink></ui.Tooltip>
  </>; }`, { strict: true });
  for (const group of await page.getByRole('group').all()) {
    const [first, , last] = await group.locator('.idsButton-root').all();
    const middle = group.getByRole('link');
    const names = styles.filter(name => name !== 'textDecorationLine');
    // Every item after the first draws the divider before it.
    expect(await look(middle, names)).toEqual(await look(last, names));
    const [a, b, c] = [await first.boundingBox(), await middle.boundingBox(), await last.boundingBox()];
    // Neighbors touch, apart from fractional text widths.
    expect(Math.abs(a.x + a.width - b.x)).toBeLessThan(0.2);
    expect(Math.abs(b.x + b.width - c.x)).toBeLessThan(0.2);
    expect(b.y).toBe(a.y);
  }
  const settings = link(page, '설정');
  await settings.hover();
  await expect(page.getByRole('tooltip')).toHaveText('설정으로 이동');
  await expect(settings).toHaveAttribute('aria-describedby', await page.getByRole('tooltip').getAttribute('id'));
  await settings.press('Enter');
  await expect(page).toHaveURL(/#settings$/);
  expect(errors).toEqual([]);
});

const menu = `${router}
  export default function () {
    return <ui.DropdownMenu label="더 보기" onSelect={value => { window.selected = value; }} trigger={<ui.Button>더 보기</ui.Button>}>
      <ui.DropdownMenuItem value="copy">복사</ui.DropdownMenuItem>
      <ui.DropdownMenuLink href="#history" icon={<span>i</span>}>변경 이력</ui.DropdownMenuLink>
      <ui.DropdownMenuLink render={<Link to="detail" />} onClick={() => { window.clicks = (window.clicks ?? 0) + 1; }}>상세</ui.DropdownMenuLink>
      <ui.DropdownMenuLink href="/tests/fixtures/blank.html?page=tab" target="_blank">새 탭에서 열기</ui.DropdownMenuLink>
    </ui.DropdownMenu>;
  }`;

test('menu links follow the arrow keys and typeahead, open with Enter or Space and close the menu', async ({ page, context }) => {
  const errors = await mountPackage(page, menu, { strict: true });
  const trigger = page.getByRole('button', { name: '더 보기' }), popup = page.getByRole('menu');
  await trigger.press('Enter');
  await expect(item(page, '복사')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(item(page, '변경 이력')).toBeFocused();
  await page.keyboard.press('End');
  await expect(item(page, '새 탭에서 열기')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(item(page, '복사')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#history$/);
  await expect(popup).toBeHidden();
  await expect(trigger).toBeFocused();

  // Typeahead skips the icon. Space follows the router link once, without scrolling the page.
  await page.evaluate(() => { document.body.style.height = '3000px'; window.kept = true; });
  await trigger.press('Enter');
  await expect(item(page, '복사')).toBeFocused();
  await item(page, '복사').evaluate(element => element.dispatchEvent(new KeyboardEvent('keydown', { key: '상', bubbles: true })));
  await expect(item(page, '상세')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(popup).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => [window.kept, window.routes, window.clicks, window.scrollY])).toEqual([true, ['detail'], 1, 0]);

  // New tabs open from the keyboard, and the menu closes behind them.
  await trigger.press('ArrowUp');
  await expect(item(page, '새 탭에서 열기')).toBeFocused();
  const [opened] = await Promise.all([context.waitForEvent('page'), page.keyboard.press('Space')]);
  await opened.close();
  await expect(popup).toBeHidden();
  expect(await page.evaluate(() => window.selected)).toBeUndefined();
  expect(errors).toEqual([]);
});

test('menu links open in a new tab with a modified or middle click, and look like items', async ({ page, context, browserName }) => {
  await mountPackage(page, menu);
  await page.addStyleTag({ content: appLinks });
  const trigger = page.getByRole('button', { name: '더 보기' }), popup = page.getByRole('menu');
  await trigger.click();
  const names = ['color', 'backgroundColor', 'paddingLeft', 'minHeight', 'fontSize', 'lineHeight', 'textDecorationLine', 'textAlign'];
  const plain = await look(item(page, '복사'), names);
  expect(await look(item(page, '상세'), names)).toEqual(plain);
  await item(page, '복사').hover();
  const hovered = await look(item(page, '복사'), names);
  await item(page, '상세').hover();
  expect(await look(item(page, '상세'), names)).toEqual(hovered);
  const [modified] = await Promise.all([context.waitForEvent('page'), item(page, '상세').click({ modifiers: [newTab] })]);
  await expect(modified).toHaveURL(/page=detail$/);
  await modified.close();
  await expect(popup).toBeHidden();
  expect(await page.evaluate(() => window.routes)).toBeUndefined();
  if (browserName === 'webkit') return;
  await trigger.click();
  const [middle] = await Promise.all([context.waitForEvent('page'), item(page, '상세').click({ button: 'middle' })]);
  await middle.close();
});
