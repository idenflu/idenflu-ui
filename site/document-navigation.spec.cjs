const {test, expect} = require('@playwright/test');
const routes = require('./dist/routes.json');

const base = '/index.html#/';
const preferencesKey = 'idenflu-ui-preferences-v1';
const largest = {fontSize:18, lineHeight:32, spacing:150, controlHeight:48, radius:0};

// Load the document again so the first Tab and the shared address start from a fresh page.
async function openFresh(page, path) {
  await page.goto('about:blank');
  await page.goto(base + path);
  await expect(page.locator('.docs-layout')).toBeVisible();
}

const contrast = (foreground, background) => {
  const luminance = color => {
    const [r, g, b] = color.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => {
      const channel = value / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
};

test('the first Tab shows an opaque skip link over the brand and Enter focuses main in both themes', {tag:'@mobile'}, async ({page, isMobile}) => {
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({colorScheme});
    await openFresh(page, 'foundations/colors');
    await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
    const skip = page.getByRole('link', {name:'본문 바로가기', exact:true});
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    const style = await skip.evaluate(element => {
      const computed = getComputedStyle(element);
      return {color:computed.color, background:computed.backgroundColor, shadow:computed.boxShadow};
    });
    expect(style.background, colorScheme).toMatch(/^rgb\(/);
    expect(contrast(style.color, style.background), colorScheme).toBeGreaterThanOrEqual(4.5);
    // The ring has a focus band and a canvas band so it stays visible against the fill and the page.
    expect(style.shadow, colorScheme).toMatch(/rgb.*inset.*rgb.*inset/);

    const brand = page.locator(isMobile ? '.mobile-brand > a' : '.sidebar-brand .wordmark');
    const link = await skip.boundingBox(), logo = await brand.boundingBox();
    expect(link.x).toBeLessThanOrEqual(logo.x);
    expect(link.y).toBeLessThanOrEqual(logo.y);
    expect(link.x + link.width).toBeGreaterThanOrEqual(logo.x + logo.width);
    expect(link.y + link.height).toBeGreaterThanOrEqual(logo.y + logo.height);
    // The skip link is the element on top at every corner of the wordmark.
    const covered = await page.evaluate(({x, y, width, height}) => [[x + 1, y + 1], [x + width - 1, y + 1], [x + 1, y + height - 1], [x + width - 1, y + height - 1]]
      .every(([left, top]) => document.elementFromPoint(left, top)?.closest('.skip-link')), logo);
    expect(covered, colorScheme).toBe(true);

    await page.keyboard.press('Enter');
    await expect(page.locator('main#main')).toBeFocused();
    await expect(skip).not.toBeInViewport();
  }
});

test('brand, overview cards and document links use the theme before and after navigation', {tag:['@theme', '@mobile']}, async ({page, isMobile}) => {
  await openFresh(page, 'overview');
  const [text, secondary, primary, focus] = await page.evaluate(() => {
    const probe = document.createElement('span');
    document.body.append(probe);
    const colors = ['--ids-text', '--ids-text-secondary', '--ids-primary', '--ids-focus'].map(token => {
      probe.style.color = `var(${token})`;
      return getComputedStyle(probe).color;
    });
    probe.remove();
    return colors;
  });
  const brand = page.locator(isMobile ? '.mobile-brand > a' : '.sidebar-brand .wordmark');
  const cards = page.locator('.overview-links > a');
  const next = page.locator('#next-doc');
  await expect(cards).toHaveCount(4);
  expect(await cards.evaluateAll(items => items.map(item => item.getAttribute('href'))))
    .toEqual(['#/foundations/colors', '#/components/buttons', '#/patterns/overview', '#/templates']);
  for (const link of [brand, ...await cards.all(), next]) {
    await expect(link).toHaveCSS('color', text);
    await expect(link).toHaveCSS('text-decoration-line', 'none');
  }
  const card = cards.first();
  if (!isMobile) {
    for (const link of [brand, card, next]) {
      await link.hover();
      await expect(link).toHaveCSS('color', primary);
    }
    await page.mouse.move(0, 0);
  }
  await page.locator('main').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('.overview-live header a')).toBeFocused();
  // The interactive order example now precedes the cards. Enter the cards from the keyboard.
  await cards.nth(1).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(card).toBeFocused();
  await expect(card).toHaveCSS('outline-color', focus);
  await expect(card).toHaveCSS('outline-style', 'solid');
  await expect(card.locator('h3')).toHaveCSS('color', primary);
  await expect(card.locator('p')).toHaveCSS('color', secondary);
  await page.keyboard.press('Enter');
  const previous = page.locator('#previous-doc');
  await expect(previous).toHaveAttribute('href', '#/theme-editor');
  await expect(previous.locator('strong')).toHaveCSS('color', text);
  await brand.click();
  await page.mouse.move(0, 0);
  await expect(card.locator('h3')).toHaveCSS('color', text);
  await expect(next.locator('strong')).toHaveCSS('color', text);
});

test('Time picker style and React example have separate addresses, focus and current link', {tag:'@mobile'}, async ({page, isMobile}) => {
  await openFresh(page, 'components/time-picker');
  const contents = page.getByRole('navigation', {name:'이 페이지 목차', exact:true});
  const openContents = async () => { if (isMobile) await page.locator('.docs-toc > summary').click(); };
  await openContents();
  const style = contents.getByRole('link', {name:'스타일', exact:true});
  const example = contents.getByRole('link', {name:'React 사용 예시', exact:true});
  await expect(style).toHaveAttribute('href', '#/components/time-picker?section=time-picker-style-title');
  // The example keeps the address that was already shared.
  await expect(example).toHaveAttribute('href', '#/components/time-picker?section=doc-components-time-picker-section-11');

  await style.click();
  const styleHeading = page.getByRole('heading', {name:'스타일', exact:true});
  await expect(page).toHaveURL(/components\/time-picker\?section=time-picker-style-title$/);
  await expect(styleHeading).toBeFocused();
  await openContents();
  await expect(contents.locator('[aria-current="location"]')).toHaveCount(1);
  await expect(contents.locator('[aria-current="location"]')).toHaveText('스타일');
  await page.reload();
  await expect(styleHeading).toBeFocused();
  await openContents();
  await expect(contents.locator('[aria-current="location"]')).toHaveText('스타일');

  await openFresh(page, 'components/time-picker?section=doc-components-time-picker-section-11');
  await expect(page.getByRole('heading', {name:'React 사용 예시', exact:true})).toBeFocused();
  await openContents();
  await expect(contents.locator('[aria-current="location"]')).toHaveCount(1);
  await expect(contents.locator('[aria-current="location"]')).toHaveText('React 사용 예시');
});

test('every contents link in every document targets exactly one element', async ({page}) => {
  test.setTimeout(180000);
  await openFresh(page, 'overview');
  const problems = [];
  for (const {route, title} of routes) {
    await page.evaluate(path => { location.hash = `#/${path}`; }, route);
    await expect(page.locator(`.route-view[data-route="${route}"]`)).toBeVisible();
    await expect(page.locator('#breadcrumb-title')).toHaveText(title);
    problems.push(...await page.evaluate(path => {
      const links = [...document.querySelectorAll('.docs-toc nav a')];
      const ids = links.map(link => new URLSearchParams(link.getAttribute('href').split('?')[1]).get('section'));
      return ids.flatMap((id, index) => {
        const count = document.querySelectorAll(`[id="${CSS.escape(id)}"]`).length;
        const repeated = ids.indexOf(id) !== index;
        return count === 1 && !repeated ? [] : [`${path}: ${id} (${count}개${repeated ? ', 목차 중복' : ''})`];
      });
    }, route));
  }
  expect(problems).toEqual([]);
});

test('every Time picker contents link focuses its heading and becomes the only current link', async ({page}) => {
  await openFresh(page, 'components/time-picker');
  const contents = page.getByRole('navigation', {name:'이 페이지 목차', exact:true});
  const hrefs = await contents.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href')));
  expect(hrefs.length).toBeGreaterThan(8);
  for (const href of hrefs) {
    const id = new URLSearchParams(href.split('?')[1]).get('section');
    await contents.locator(`a[href="${href}"]`).click();
    await expect(page.locator(`[id="${id}"]`)).toBeFocused();
    await expect(contents.locator('[aria-current="location"]')).toHaveCount(1);
    await expect(contents.locator('[aria-current="location"]')).toHaveAttribute('href', href);
  }
});

const headingBelowHeader = async (page, name) => {
  const heading = page.getByRole('heading', {name, exact:true});
  await expect(heading).toBeFocused();
  // Wait for the scroll to settle before measuring against the sticky header.
  await expect.poll(async () => {
    const [box, bar] = await Promise.all([heading.boundingBox(), page.locator('.docs-topbar').boundingBox()]);
    return box.y >= bar.y + bar.height - 0.5 && box.y + box.height <= page.viewportSize().height;
  }, {message:`${name} 제목이 헤더 아래에 보여야 합니다`}).toBe(true);
};

test('section targets stay below the measured header at 320px and tablet widths with default and largest settings', async ({page}) => {
  test.setTimeout(120000);
  for (const preferences of [null, largest]) {
    await page.addInitScript(([key, values]) => {
      try {
        if (values) localStorage.setItem(key, JSON.stringify(values));
        else localStorage.removeItem(key);
      } catch { /* about:blank has no storage. */ }
    }, [preferencesKey, preferences]);
    for (const viewport of [{width:320, height:740}, {width:768, height:1024}]) {
      await page.setViewportSize(viewport);
      const label = `${viewport.width}px ${preferences ? '최대 설정' : '기본 설정'}`;
      await openFresh(page, 'components/buttons');
      await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ids-font-size-base').trim()), label)
        .toBe(preferences ? '18px' : '0.875rem');
      const details = page.locator('.docs-toc');
      await details.locator(':scope > summary').click();
      await details.getByRole('link', {name:'기본 사용법', exact:true}).click();
      await expect(page, label).toHaveURL(/components\/buttons\?section=button-usage-title$/);
      await headingBelowHeader(page, '기본 사용법');
      // The contents link and the shared address use the same anchor after a reload.
      await page.reload();
      await headingBelowHeader(page, '기본 사용법');
      await openFresh(page, 'components/data-grid?section=data-grid-props-title');
      await headingBelowHeader(page, '속성 · DataGridProps<T>');
    }
  }
});

test('wide contents keep the reading highlight and history with the largest settings', async ({page}) => {
  await page.addInitScript(([key, values]) => {
    try { localStorage.setItem(key, JSON.stringify(values)); } catch { /* about:blank has no storage. */ }
  }, [preferencesKey, largest]);
  await openFresh(page, 'components/buttons');
  const toc = page.locator('.docs-toc');
  const active = toc.locator('[aria-current="location"]');
  await toc.getByRole('link', {name:'상태', exact:true}).click();
  await headingBelowHeader(page, '상태');
  await expect(active).toHaveText('상태');
  // The sticky contents start at the same anchor line as the section headings.
  const [contents, bar] = await Promise.all([toc.boundingBox(), page.locator('.docs-topbar').boundingBox()]);
  expect(contents.y).toBeGreaterThanOrEqual(bar.y + bar.height);
  const anchor = await page.getByRole('heading', {name:'상태', exact:true}).evaluate(node => parseFloat(getComputedStyle(node).scrollMarginTop));
  expect(Math.abs(contents.y - anchor)).toBeLessThanOrEqual(1);
  await toc.getByRole('link', {name:'Button API', exact:true}).click();
  await headingBelowHeader(page, 'Button API');
  await page.goBack();
  await expect(page).toHaveURL(/section=button-states-title$/);
  await headingBelowHeader(page, '상태');
  await expect(active).toHaveText('상태');
});

test('visually hidden table captions take no space and still name their tables', async ({page}) => {
  test.setTimeout(180000);
  await openFresh(page, 'components/buttons');
  const table = page.getByRole('table', {name:'Button 속성: 항목, 타입, 기본값과 사용 방법', exact:true});
  await expect(table).toBeVisible();
  const caption = table.locator('caption');
  await expect(caption).toHaveClass(/\bsr-only\b/);
  const [captionBox, tableBox, headBox] = await Promise.all([caption.boundingBox(), table.boundingBox(), table.locator('thead').boundingBox()]);
  expect(captionBox.width).toBeLessThanOrEqual(2);
  expect(captionBox.height).toBeLessThanOrEqual(2);
  // The column header starts at the top of the table, with no caption line above it.
  expect(Math.abs(headBox.y - tableBox.y)).toBeLessThanOrEqual(2);

  // A caption without the class stays visible.
  const visible = await page.locator('.route-view').evaluate(view => {
    const sample = document.createElement('table');
    sample.innerHTML = '<caption>보이는 표 설명</caption><tbody><tr><td>값</td></tr></tbody>';
    view.append(sample);
    const {width, height} = sample.querySelector('caption').getBoundingClientRect();
    sample.remove();
    return width > 2 && height > 2;
  });
  expect(visible).toBe(true);

  const shown = [];
  for (const {route, title} of routes) {
    await page.evaluate(path => { location.hash = `#/${path}`; }, route);
    await expect(page.locator('#breadcrumb-title')).toHaveText(title);
    await expect(page.locator(`.route-view[data-route="${route}"]`)).toBeVisible();
    shown.push(...await page.locator('caption.sr-only').evaluateAll((captions, path) => captions.flatMap(node => {
      const {width, height} = node.getBoundingClientRect();
      return width > 2 || height > 2 ? [`${path}: ${node.textContent} ${Math.round(width)}×${Math.round(height)}`] : [];
    }), route));
  }
  expect(shown).toEqual([]);
});
