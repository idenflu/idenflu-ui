const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

/** App rules for every link of the page, which a text link must not take over. */
const appLinks = 'a { color: rgb(1, 2, 3); font-size: 30px; font-weight: 900; text-decoration: none; } a:hover { color: rgb(255, 0, 0); text-decoration: none; } a:visited { color: rgb(0, 255, 0); }';
const link = (page, name) => page.getByRole('link', { name, exact: true });
const style = (locator, ...names) => locator.evaluate((element, list) => list.map(name => getComputedStyle(element)[name]), names);
/** The value a color token has in the theme of the page. */
const token = (page, name) => page.evaluate(value => {
  const probe = document.body.appendChild(document.createElement('i'));
  probe.style.color = `var(${value})`;
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}, name);

test('a text link follows the text around it and keeps its color over app link rules', { tag: ['@theme'] }, async ({ page }) => {
  const errors = await mountPackage(page, `export default function () { return <>
    <ui.Heading>제목 <ui.Link href="#a">링크</ui.Link></ui.Heading>
    <ui.Text as="p">본문 <ui.Link href="#a">링크</ui.Link></ui.Text>
    <ui.Caption as="p">설명 <ui.Link href="#a">링크</ui.Link></ui.Caption>
    <ui.Table scrollLabel="표"><ui.TableBody><ui.TableRow><ui.TableCell>칸 <ui.Link href="#a">링크</ui.Link></ui.TableCell></ui.TableRow></ui.TableBody></ui.Table>
    <ui.List><ui.ListItem>항목 <ui.Link href="#a">링크</ui.Link></ui.ListItem></ui.List>
    <ui.Text as="p" color="secondary"><ui.Link href="#a" color="inherit">같은 색</ui.Link></ui.Text>
  </>; }`, { strict: true });
  await page.addStyleTag({ content: appLinks + ' * { transition: none !important; }' });
  const accent = await token(page, '--ids-text-accent'), hover = await token(page, '--ids-primary-hover');
  const text = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing'];
  const links = page.getByRole('link', { name: '링크' });
  await expect(links).toHaveCount(5);
  for (const item of await links.all()) {
    expect(await style(item, ...text)).toEqual(await style(item.locator('..'), ...text));
    expect(await style(item, 'color', 'textDecorationLine')).toEqual([accent, 'underline']);
    await item.hover();
    expect(await style(item, 'color', 'textDecorationLine', 'textDecorationThickness')).toEqual([hover, 'underline', '2px']);
  }
  const inherited = link(page, '같은 색'), secondary = await token(page, '--ids-text-secondary');
  expect(await style(inherited, 'color', 'textDecorationLine')).toEqual([secondary, 'underline']);
  await inherited.hover();
  expect(await style(inherited, 'color', 'textDecorationThickness')).toEqual([secondary, '2px']);
  expect(errors).toEqual([]);
});

test('--ids-link-color changes one link or an area, and hover follows it', async ({ page }) => {
  await mountPackage(page, `export default function () { return <>
    <p style={{ '--ids-link-color': 'rgb(10, 20, 30)' }}><ui.Link href="#a">영역</ui.Link></p>
    <p><ui.Link href="#a" className="brand">하나</ui.Link></p>
  </>; }`);
  await page.addStyleTag({ content: appLinks + ' .brand { --ids-link-color: rgb(40, 50, 60); --ids-link-color-hover: rgb(70, 80, 90); }' });
  for (const [name, rest, hover] of [['영역', 'rgb(10, 20, 30)', 'rgb(10, 20, 30)'], ['하나', 'rgb(40, 50, 60)', 'rgb(70, 80, 90)']]) {
    expect(await style(link(page, name), 'color')).toEqual([rest]);
    await link(page, name).hover();
    expect(await style(link(page, name), 'color')).toEqual([hover]);
  }
});

test('an underline on hover also appears with keyboard focus', async ({ page }) => {
  await mountPackage(page, `export default function () { return <>
    <ui.Table scrollLabel="표"><ui.TableBody><ui.TableRow><ui.TableCell><ui.Link href="#a" underline="hover">물류 센터 이전</ui.Link></ui.TableCell></ui.TableRow></ui.TableBody></ui.Table>
    <ui.Link href="#b" color="inherit" underline="hover">다음</ui.Link>
  </>; }`);
  await page.addStyleTag({ content: 'a { text-decoration: underline; }' });
  const item = link(page, '물류 센터 이전');
  expect(await style(item, 'textDecorationLine')).toEqual(['none']);
  await item.hover();
  expect(await style(item, 'textDecorationLine')).toEqual(['underline']);
  await page.mouse.move(0, 0);
  await item.focus();
  await page.keyboard.press('Shift');
  expect(await style(item, 'textDecorationLine', 'outlineStyle', 'outlineWidth')).toEqual(['underline', 'solid', '2px']);
  // Safari leaves links out of the Tab order by default, so the next link takes focus directly.
  await link(page, '다음').focus();
  expect(await style(item, 'textDecorationLine', 'outlineStyle')).toEqual(['none', 'none']);
});

test('a link that opens a new tab says so, with an icon that stays beside its last word', { tag: ['@mobile'] }, async ({ page }) => {
  const errors = await mountPackage(page, `export default function () { return <>
    <div id="lines">{Array.from({ length: 60 }, (_, index) => <ui.Text as="p" key={index} style={{ width: 80 + index * 3 }}>세금계산서는 <ui.Link href="#a" target="_blank">국세청 발급 안내</ui.Link>를 따릅니다.</ui.Text>)}</div>
    <ui.Text as="p" id="same">가나 <ui.Link href="#b" target="_blank">안내</ui.Link></ui.Text>
    <ui.Text as="p" id="plain">가나 <ui.Link href="#c">같은 탭</ui.Link></ui.Text>
    <ui.Link href="#d" target="_blank" showExternalIcon={false}>아이콘 없음</ui.Link>
    <ui.Link href="#e" showExternalIcon>아이콘만</ui.Link>
    <ui.Link render={<a href="#f" target="_blank" />}>라우터 요소</ui.Link>
    <ui.LocaleProvider locale="en"><ui.Link href="#g" target="_blank">Guide</ui.Link></ui.LocaleProvider>
    <ui.LocaleProvider messages={{ link: { opensInNewTab: '새 창' } }}><ui.Link href="#h" target="_blank">도움말</ui.Link></ui.LocaleProvider>
  </>; }`, { strict: true });
  const icon = name => link(page, name).locator('svg.idsIcon-root');
  await expect(link(page, '국세청 발급 안내 (새 탭에서 열림)')).toHaveCount(60);
  for (const [name, count] of [['안내 (새 탭에서 열림)', 1], ['같은 탭', 0], ['아이콘 없음 (새 탭에서 열림)', 0], ['아이콘만', 1], ['라우터 요소 (새 탭에서 열림)', 1], ['Guide (opens in a new tab)', 1], ['도움말 (새 창)', 1]]) {
    await expect(link(page, name)).toHaveCount(1);
    await expect(icon(name)).toHaveCount(count);
  }
  // The icon shares a line with the letter before it and the particle after it at every width.
  const split = await page.locator('#lines p').evaluateAll(paragraphs => paragraphs.flatMap(paragraph => {
    const anchor = paragraph.querySelector('a'), range = document.createRange();
    const letter = (node, start) => { range.setStart(node, start); range.setEnd(node, start + 1); return range.getBoundingClientRect(); };
    const last = letter(anchor.firstChild, anchor.firstChild.length - 1), next = letter(anchor.nextSibling, 0);
    const mark = anchor.querySelector('svg.idsIcon-root').getBoundingClientRect(), middle = (mark.top + mark.bottom) / 2;
    const beside = box => box.top < middle && middle < box.bottom;
    return beside(last) && beside(next) ? [] : [paragraph.style.width];
  }));
  expect(split).toEqual([]);
  const heights = await page.locator('#same, #plain').evaluateAll(items => items.map(item => item.getBoundingClientRect().height));
  expect(heights[0]).toBe(heights[1]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('a text link goes through the router and keeps the props of both elements', async ({ page, context }) => {
  const errors = await mountPackage(page, `
    const RouterLink = React.forwardRef(function RouterLink({ to, onClick, ...props }, ref) {
      return <a {...props} ref={ref} href={'/tests/fixtures/blank.html?page=' + to} onClick={event => {
        onClick?.(event);
        if (event.defaultPrevented || event.metaKey || event.ctrlKey) return;
        event.preventDefault();
        history.pushState(null, '', event.currentTarget.href);
        window.routes = [...(window.routes ?? []), to];
      }} />;
    });
    export default function () {
      const ref = React.useRef(null);
      React.useEffect(() => { window.tag = () => ref.current?.tagName; });
      return <p>프로젝트 <ui.Link ref={ref} className="mine" data-testid="name" onClick={() => { window.clicks = (window.clicks ?? 0) + 1; }}
        render={<RouterLink to="detail" className="theirs" />}>물류 센터 이전</ui.Link></p>;
    }`, { strict: true });
  const item = link(page, '물류 센터 이전');
  await expect(item).toHaveClass('idsLink-root idsLink-accent idsLink-underlined mine theirs');
  await expect(item).toHaveAttribute('data-testid', 'name');
  expect(await page.evaluate(() => window.tag())).toBe('A');
  await item.click();
  await item.press('Enter');
  expect(await page.evaluate(() => [window.routes, window.clicks])).toEqual([['detail', 'detail'], 2]);
  const [tab] = await Promise.all([context.waitForEvent('page'), item.click({ modifiers: [process.platform === 'darwin' ? 'Meta' : 'Control'] })]);
  await tab.close();
  expect(await page.evaluate(() => window.routes.length)).toBe(2);
  expect(errors).toEqual([]);
});

test('visited links look the same, and forced colors use the system link color', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'uses the DevTools protocol');
  await mountPackage(page, `export default function () { return <>
    <p><ui.Link href="#a" target="_blank">정산 기준</ui.Link></p>
    <p><ui.Link href="#b" color="inherit" underline="hover">물류 센터 이전</ui.Link></p>
    <p><a id="system" href="#c" style={{ color: 'LinkText' }}>기준</a></p>
  </>; }`);
  await page.addStyleTag({ content: appLinks });
  const session = await page.context().newCDPSession(page);
  await session.send('DOM.enable');
  await session.send('CSS.enable');
  const { root } = await session.send('DOM.getDocument');
  const { nodeIds } = await session.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '.idsLink-root' });
  expect(nodeIds).toHaveLength(2);
  for (const forcedColors of ['none', 'active']) {
    await page.emulateMedia({ forcedColors });
    for (const [index, nodeId] of nodeIds.entries()) {
      const item = page.locator('.idsLink-root').nth(index);
      const shot = visited => session.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: visited ? ['visited'] : [] }).then(() => item.screenshot());
      const [plain, visited] = [await shot(false), await shot(true)];
      expect(plain.equals(visited), `${forcedColors} ${index}`).toBe(true);
      if (forcedColors === 'active') {
        const system = await style(page.locator('#system'), 'color');
        expect(await style(item, 'color')).toEqual(system);
        await item.hover();
        expect(await style(item, 'color')).toEqual(system);
      }
    }
  }
});
