const { test, expect } = require('@playwright/test');
const routes = require('./routes.json');

// The document shell orders its headings by size and marks prose links. Examples, components and
// navigation keep their own type and link styles, so each test also checks what the rules must not reach.
const open = async (page, route) => {
  await page.goto(`/index.html#/${route}`);
  await page.locator(`.route-view[data-route="${route}"]`).waitFor();
};
const type = locator => locator.evaluate(element => {
  const { fontSize, lineHeight, fontWeight } = getComputedStyle(element);
  return `${parseFloat(fontSize)}/${parseFloat(lineHeight)} ${fontWeight}`;
});
const link = locator => locator.evaluate(element => {
  const { color, textDecorationLine } = getComputedStyle(element);
  return { color, line: textDecorationLine };
});
const token = (page, name) => page.evaluate(value => {
  const probe = document.createElement('span');
  probe.style.color = `var(${value})`;
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}, name);
const section = (page, id) => page.locator(`#${id} > .idenflu-ui-section-content`);

test('document, section and direct subheadings step down in size at every width', async ({ page }) => {
  const sizes = {
    1440: ['36/44 600', '20/28 600', '16/24 600'],
    768: ['36/44 600', '20/28 600', '16/24 600'],
    390: ['28/36 600', '18/26 600', '16/24 600'],
  };
  for (const [width, expected] of Object.entries(sizes)) {
    await page.setViewportSize({ width: Number(width), height: 900 });
    await open(page, 'patterns/dashboard');
    const subheading = page.locator('.idenflu-ui-section-content > h3', { hasText: '관련 패턴' });
    expect([
      await type(page.locator('#doc-title')),
      await type(page.locator('.idenflu-ui-section-title').first()),
      await type(subheading),
    ], `${width}px`).toEqual(expected);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${width}px`).toBe(true);
  }
});

test('headings follow the text size preferences and leave example titles alone', async ({ page }) => {
  await open(page, 'migration');
  const example = section(page, 'chip-migration').locator('h3.site-example-title').first();
  expect(await type(example)).toBe('14/22 600');
  await page.evaluate(() => window.IdenfluPreferences.set({ fontSize: 16, lineHeight: 26 }));
  expect(await type(page.locator('#doc-title'))).toBe('38/48 600');
  expect(await type(page.locator('#chip-migration-title'))).toBe('22/32 600');
  expect(await type(example)).toBe('16/26 600');
});

test('prose links use the theme primary and an underline in both themes', async ({ page }) => {
  // A list, a caption paragraph and a link placed straight into a section, then the named document
  // text outside them: the reuse table and the compared component list.
  const prose = [
    ['patterns/dashboard', view => view.locator('.idenflu-ui-section-content > ul a').first()],
    ['foundations/spacing', view => view.locator('.idenflu-ui-section-content > p.site-caption > a').first()],
    ['patterns/layout', view => view.locator('#layout-reuse-candidates th a').first()],
    ['foundations/states', view => view.locator('.site-compare-docs a').first()],
    ['migration', view => view.locator('.idenflu-ui-section-content > a').first()],
  ];
  for (const [route, find] of prose) {
    await open(page, route);
    const target = find(page.locator('.route-view'));
    for (const theme of ['light', 'dark']) {
      await page.evaluate(value => window.IdenfluTheme.set(value), theme);
      expect(await link(target), `${route} ${theme}`).toEqual({ color: await token(page, '--primary'), line: 'underline' });
    }
    await page.keyboard.press('Shift');
    await target.focus();
    await expect(target).toHaveCSS('outline-style', 'solid');
  }
  // The text beside a composition's code opens in its own dialog.
  await open(page, 'patterns/overview');
  await page.getByRole('button', { name: /코드 보기/ }).first().click();
  const source = page.getByRole('dialog').locator('.composition-components a').first();
  await expect(source).toBeVisible();
  expect(await link(source)).toEqual({ color: await token(page, '--primary'), line: 'underline' });
  await page.keyboard.press('Escape');
  await open(page, 'migration');
  // A custom primary recolors the links through the accent text role, which stays readable on the page.
  await page.evaluate(() => window.IdenfluPreferences.set({ colors: { light: { '--primary': '#f2c94c' }, dark: { '--primary': '#4a2c7a' } } }));
  for (const theme of ['light', 'dark']) {
    await page.evaluate(value => window.IdenfluTheme.set(value), theme);
    const target = page.locator('.idenflu-ui-section-content > a').first();
    await expect.poll(async () => (await link(target)).color, theme).toBe(await token(page, '--text-accent'));
  }
});

test('no document link outside examples and components keeps the browser color', async ({ page }) => {
  // Every link in document text sets its own color, so none may compute to the UA link color.
  const missed = [];
  for (const { route } of routes) {
    await open(page, route);
    missed.push(...await page.evaluate(name => {
      const probe = document.createElement('a');
      probe.href = '#';
      probe.style.color = '-webkit-link';
      document.body.append(probe);
      const browser = getComputedStyle(probe).color;
      probe.remove();
      return [...document.querySelectorAll('.route-view a[href]')]
        .filter(element => {
          // Look for a component between the link and its section. Document tables count as text.
          for (let block = element; block && !block.matches('.idenflu-ui-section-content, .route-view'); block = block.parentElement) {
            if (/\bids(?!Table)[A-Z]/.test(block.className)) return false;
          }
          return getComputedStyle(element).color === browser;
        })
        .map(element => `${name}: ${element.textContent.trim()}`);
    }, route));
  }
  expect(missed).toEqual([]);
});

test('navigation, card links, examples and components keep their own link styles', async ({ page }) => {
  await open(page, 'installation');
  const next = page.locator('.site-install-next a').first();
  await expect(next).toHaveCSS('text-decoration-line', 'none');
  await expect(next).toHaveCSS('color', await token(page, '--text'));
  await expect(page.locator('.page-pagination a').first()).toHaveCSS('text-decoration-line', 'none');
  await expect(page.locator('.docs-toc a').first()).toHaveCSS('text-decoration-line', 'none');

  // Button links stay buttons.
  await open(page, 'components/buttons');
  const button = page.locator('.route-view a.idsButton-default').first();
  await expect(button).toHaveCSS('text-decoration-line', 'none');
  await expect(button).toHaveCSS('color', await token(page, '--text-on-color'));

  // The rules select only a section's own prose. Nothing inside a component or an example wrapper matches.
  for (const route of ['components/accordion', 'components/buttons', 'patterns/save-form', 'patterns/overview']) {
    await open(page, route);
    const reached = await page.evaluate(() => {
      const content = '.idenflu-ui-section-content';
      const links = [...document.querySelectorAll(`${content} a`)].filter(element => {
        let block = element;
        while (!block.parentElement.matches(content)) block = block.parentElement;
        return !block.matches('p, ul, ol, dl, a') || /\bids[A-Z]/.test(block.className);
      });
      const probe = document.createElement('div');
      probe.innerHTML = '<div class="idenflu-ui-section-content"><p><a href="#">본문</a></p><div><p><a href="#">예제</a></p></div><ul class="idsList-root"><li><a href="#">목록</a></li></ul></div>';
      document.querySelector('.route-view').append(probe);
      const lines = [...probe.querySelectorAll('a')].map(element => getComputedStyle(element).textUnderlineOffset);
      probe.remove();
      return { matched: links.filter(element => getComputedStyle(element).textUnderlineOffset === '3px').map(element => element.outerHTML), lines };
    });
    expect(reached.matched, route).toEqual([]);
    expect(reached.lines, route).toEqual(['3px', 'auto', 'auto']);
  }
});
