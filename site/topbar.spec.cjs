const {test, expect} = require('@playwright/test');

// #359: one line for the name and version, a wide document search and one starting line down the menu.
const largest = {fontSize:18, lineHeight:32, spacing:150, controlHeight:48, radius:0};

const open = async (page, route, {width, preferences, version} = {}) => {
  if (width) await page.setViewportSize({width, height:900});
  if (version) await page.route('**/index.html', async handler => {
    const response = await handler.fetch();
    const body = (await response.text()).replace('</head>', `<meta name="idenflu-ui-published-version" content="${version}"></head>`);
    await handler.fulfill({response, body});
  });
  await page.goto(`/index.html#/${route}`);
  await expect(page.locator('.docs-topbar')).toBeVisible();
  if (preferences) await page.evaluate(values => window.IdenfluPreferences.set(values), preferences);
  await page.evaluate(() => document.fonts.ready);
};

/** Rectangles of the visible text and controls, rounded to what the reader sees. */
const measure = page => page.evaluate(() => {
  const rect = value => {
    const {left, right, top, bottom, width, height} = value.getBoundingClientRect();
    return {left, right, top, bottom, width, height};
  };
  const text = selector => {
    const element = document.querySelector(selector);
    const node = [...element.childNodes].filter(child => child.nodeType === Node.TEXT_NODE && child.textContent.trim());
    const range = document.createRange();
    range.setStartBefore(node[0]);
    range.setEndAfter(node.at(-1));
    return rect(range);
  };
  const box = selector => rect(document.querySelector(selector));
  return {
    brand:box('.sidebar-brand'), name:text('.sidebar-brand .wordmark'), version:text('.sidebar-implementation'),
    bar:box('.docs-topbar'), location:box('.breadcrumb'), search:box('.docs-search-open'),
    searchParts:[...document.querySelector('.docs-search-open').children].map(rect),
    tools:['.site-density-open', '.site-settings-open', '.docs-topbar .theme-toggle'].map(box),
    icon:box('.docs-menu-filter-icon'),
    menu:text('#site-nav a[href="#/overview"]'),
  };
});

const overlaps = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
const inside = (outer, inner) => inner.left >= outer.left - 0.5 && inner.right <= outer.right + 0.5 && inner.top >= outer.top - 0.5 && inner.bottom <= outer.bottom + 0.5;

// 901px is the narrowest desktop layout, where the search may give up some of its width.
for (const width of [1440, 1000, 901]) {
  test(`the top bar keeps one line and one starting edge at ${width}px`, {tag:'@theme'}, async ({page}) => {
    await open(page, 'overview', {width, version:'0.28.0'});
    const {brand, name, version, bar, search, searchParts, tools, icon, menu} = await measure(page);
    expect(brand.height).toBe(56);
    expect(bar.height).toBe(56);
    expect(overlaps({...name, left:0, right:1}, {...version, left:0, right:1}), 'name and version share a line').toBe(true);
    expect(name.right).toBeLessThan(version.left);
    expect(version.right).toBeLessThanOrEqual(brand.right - 24);
    for (const [label, box] of Object.entries({name, icon, menu}))
      expect(Math.abs(box.left - 24), label).toBeLessThanOrEqual(0.5);
    if (width > 901) expect(search.width).toBe(280);
    else expect(search.width).toBeLessThanOrEqual(280);
    expect(search.right - searchParts.at(-1).right, 'the key sits at the end').toBeLessThanOrEqual(12);
    await expect(page.locator('.docs-search-open kbd')).toHaveCSS('border-top-width', '1px');
    expect(tools[1].left - tools[0].right).toBe(4);
    expect(tools[2].left - tools[1].right).toBe(4);
    expect(tools[0].left - search.right, 'the search stands apart from the tools').toBeGreaterThan(4);
  });
}

test('the version keeps its meaning for screen readers and in the footer', async ({page}) => {
  await open(page, 'overview', {version:'0.28.0'});
  const version = page.locator('.sidebar-implementation');
  await expect(version).toHaveText('설치 버전 React v0.28.0');
  expect((await version.locator('.sr-only').boundingBox()).width).toBeLessThanOrEqual(1);
  await expect(page.locator('.docs-footer')).toContainText('설치 버전 v0.28.0');
});

test('the largest type and spacing neither overlap nor clip the top bar', async ({page}) => {
  for (const width of [901, 1000, 1440]) {
    await open(page, 'patterns/project-planning', {width, version:'0.28.0', preferences:largest});
    // The brand follows the measured top bar, which can settle a frame later.
    await expect.poll(async () => {
      const {brand, bar} = await measure(page);
      return Math.abs(brand.bottom - bar.bottom);
    }, {message:`${width}px bottom lines`}).toBeLessThanOrEqual(1);
    const {brand, name, version, bar, location, search, searchParts, tools, icon, menu} = await measure(page);
    expect(overlaps(name, version), `${width}px name and version`).toBe(false);
    for (const box of [name, version]) expect(inside(brand, box), `${width}px brand`).toBe(true);
    const parts = [location, search, ...tools];
    for (const box of parts) expect(inside(bar, box), `${width}px top bar`).toBe(true);
    parts.forEach((box, index) => parts.slice(index + 1).forEach(other => expect(overlaps(box, other), `${width}px controls`).toBe(false)));
    for (const box of searchParts) expect(inside(search, box), `${width}px search`).toBe(true);
    for (const box of [icon, menu]) expect(Math.abs(box.left - name.left), `${width}px starting edge`).toBeLessThanOrEqual(0.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  }
});

test('the search gives way before the location while the settings panel narrows the page', async ({page}) => {
  await open(page, 'components/buttons', {width:1200});
  await page.locator('.site-settings-open').click();
  await expect.poll(async () => (await measure(page)).bar.width).toBeLessThan(600);
  const {bar, location, search, searchParts, tools} = await measure(page);
  expect(search.width).toBeLessThan(280);
  for (const box of searchParts) expect(inside(search, box)).toBe(true);
  for (const box of [location, search, ...tools]) expect(inside(bar, box)).toBe(true);
  expect(overlaps(location, search)).toBe(false);
});

test('/, Ctrl+K and ⌘K open the search and return focus to where it was', async ({page}) => {
  await open(page, 'components/card');
  const origin = page.locator('#site-nav [aria-current="page"]');
  const dialog = page.getByRole('dialog', {name:'문서 검색', exact:true});
  for (const key of ['/', 'Control+k', 'Meta+k']) {
    await origin.focus();
    await page.keyboard.press(key);
    await expect(dialog.getByRole('combobox'), key).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog, key).toBeHidden();
    await expect(origin, key).toBeFocused();
  }
});

test('a section link stops below the lower top bar', async ({page}) => {
  for (const width of [1000, 1440]) {
    await page.goto('about:blank');
    await open(page, 'components/buttons?section=button-usage-title', {width});
    const heading = page.locator('#button-usage-title');
    await expect(heading).toBeFocused();
    await expect.poll(async () => {
      const [box, bar] = await Promise.all([heading.boundingBox(), page.locator('.docs-topbar').boundingBox()]);
      const gap = box.y - bar.y - bar.height;
      return gap >= -0.5 && gap < 48;
    }, {message:`${width}px`}).toBe(true);
  }
});

test('the menu filter keeps its border and focus ring, also in forced colors', {tag:'@theme'}, async ({page}) => {
  await open(page, 'components/card');
  const input = page.getByRole('searchbox', {name:'메뉴 필터'});
  const style = () => input.evaluate(node => {
    const group = node.parentElement, css = getComputedStyle(group), ring = getComputedStyle(group, '::after');
    const sides = ['Top', 'Right', 'Bottom', 'Left'];
    return {
      widths:sides.map(side => css[`border${side}Width`]), colors:sides.map(side => css[`border${side}Color`]),
      background:getComputedStyle(group.closest('.sidebar')).backgroundColor, outline:css.outlineStyle, ring:ring.boxShadow,
    };
  });
  for (const forcedColors of ['none', 'active']) {
    await page.emulateMedia({forcedColors});
    await page.locator('#doc-title').focus();
    await expect.poll(async () => {
      const {colors, background} = await style();
      return colors.every(color => color !== background && color !== 'rgba(0, 0, 0, 0)');
    }, {message:`${forcedColors} border`}).toBe(true);
    expect((await style()).widths).toEqual(['1px', '1px', '1px', '1px']);
    await input.focus();
    const focused = await style();
    if (forcedColors === 'active') expect(focused.outline).toBe('solid');
    else expect(focused.ring).toContain('inset');
  }
});

test('900px and below keep the earlier top bar and menu heading', async ({page}) => {
  await open(page, 'components/card', {width:900, version:'0.28.0'});
  const tools = page.locator('.docs-topbar-tools');
  await expect(tools).toHaveCSS('column-gap', '6px');
  expect((await page.locator('.docs-search-open').boundingBox()).width).toBe(32);
  await expect(page.locator('.docs-search-open-text').first()).toBeHidden();
  await page.getByRole('button', {name:'메뉴', exact:true}).click();
  const brand = page.locator('.sidebar-brand');
  await expect(brand.getByText('Design system', {exact:true})).toBeVisible();
  await expect(brand.locator('.sidebar-implementation')).toHaveText('React · 설치 버전 v0.28.0');
  await expect(brand.locator('.wordmark')).toHaveCSS('letter-spacing', '1.4px');
  await expect(page.locator('.docs-menu-filter-icon')).toHaveCSS('margin-inline-start', '0px');
});

for (const width of [1440, 390]) {
  test(`Components stays a single list of document links at ${width}px`, {tag:'@theme'}, async ({page}) => {
    await open(page, 'components/card', {width});
    if (width <= 900) await page.getByRole('button', {name:'메뉴', exact:true}).click();
    const links = page.locator('#site-nav a[href^="#/components/"]');
    const expected = require('./routes.json').filter(item => item.group.startsWith('Components / '));
    await expect(links).toHaveCount(expected.length);
    expect(await links.evaluateAll(items => items.map(item => item.getAttribute('href'))))
      .toEqual(expected.map(item => '#/' + item.route));
    expect(await links.evaluateAll(items => items.every(item => item.getAttribute('aria-level') === '2' &&
      item.parentElement === items[0].parentElement))).toBe(true);
  });
}
