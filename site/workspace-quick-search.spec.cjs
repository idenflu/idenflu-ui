const { test, expect } = require('@playwright/test');
const { themes, transparent, contrast, surface, computed, openInTheme, rest } = require('./tests/computed-colors.cjs');

// #143: the topbar search reads as a neutral button with a quiet shortcut hint, not as a focused field.
const layouts = ['sidebar', 'top-menu', 'top-side', 'icon-rail', 'full-menu'];
const search = page => page.locator('.layout-workspace-topbar').getByRole('button', {name:'빠른 검색', exact:true});
const dialog = page => page.getByRole('dialog', {name:'빠른 검색', exact:true});
const settled = locator => locator.evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)));
const channels = color => color.match(/[\d.]+/g).slice(0, 3).map(Number);
const neutral = color => new Set(channels(color)).size === 1;
// The button and each part inside it, to show that states move nothing.
const geometry = button => button.evaluate(element => [element, ...element.children].map(node => {
  const {x, y, width, height} = node.getBoundingClientRect();
  return [x, y, width, height];
}));

test('the topbar search stays neutral at rest and on hover, and only focus adds the ring', async ({page}) => {
  for (const colorScheme of themes) {
    await openInTheme(page, colorScheme, '/index.html?layout=sidebar');
    const button = search(page), hint = button.locator('kbd');
    await rest(page);
    await settled(button);
    const box = await geometry(button);
    const idle = await computed(button);
    const line = idle.shadow.match(/^(rgb\([^)]*\)) 0px 0px 0px 1px inset$/)?.[1];
    expect(line, `${colorScheme} border ${idle.shadow}`).toBeTruthy();
    expect(neutral(line), `${colorScheme} border ${line}`).toBe(true);
    expect(idle.background, colorScheme).toBe(transparent);

    await button.hover();
    await settled(button);
    const hovered = await computed(button);
    expect(hovered.background, `${colorScheme} hover`).toBe(await surface(button, '--ids-control-bg-hover'));
    expect(neutral(hovered.background), `${colorScheme} hover ${hovered.background}`).toBe(true);
    expect(hovered.shadow, `${colorScheme} hover border`).toBe(idle.shadow);
    // The hint keeps its own fill and readable text on the hovered button.
    const hintLook = await computed(hint);
    expect(hintLook.background, `${colorScheme} hint fill`).toBe(await surface(button, '--ids-surface'));
    expect(hintLook.background).not.toBe(hovered.background);
    expect(contrast(hintLook.color, hintLook.background), `${colorScheme} hint text`).toBeGreaterThanOrEqual(4.5);
    expect(await geometry(button), `${colorScheme} hover geometry`).toEqual(box);

    await rest(page);
    // Reach the button with Tab so the ring is the keyboard one.
    await button.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(button).toBeFocused();
    await settled(button);
    const focused = await computed(button);
    const ring = await surface(button, '--ids-focus');
    expect(focused.shadow.startsWith(`${ring} 0px 0px 0px 2px inset`), `${colorScheme} ring ${focused.shadow}`).toBe(true);
    expect(neutral(ring), `${colorScheme} ring color`).toBe(false);
    expect(await geometry(button), `${colorScheme} focus geometry`).toEqual(box);
  }
});

test('the shortcut is a borderless hint smaller than the label in every layout', async ({page}) => {
  for (const layout of layouts) {
    await page.goto(`/index.html?layout=${layout}`);
    const button = search(page), hint = button.locator('kbd');
    await rest(page);
    await settled(button);
    const look = await computed(button);
    expect(look.background, layout).toBe(transparent);
    expect(look.color, layout).toBe(await surface(button, '--ids-text'));
    expect(look.shadow, layout).not.toBe('none');
    await expect(button.getByText('메뉴 및 프로젝트 검색', {exact:true}), layout).toBeVisible();
    await expect(hint, layout).toBeVisible();
    await expect(hint, layout).toHaveText('⌘ K');
    await expect(hint, layout).toHaveCSS('border-top-width', '0px');
    const metrics = await button.evaluate(element => {
      const label = element.querySelector('span'), hint = element.querySelector('kbd'), icon = element.querySelector('svg');
      const middle = node => { const {top, height} = node.getBoundingClientRect(); return top + height / 2; };
      return {
        height:element.getBoundingClientRect().height, hintHeight:hint.getBoundingClientRect().height,
        controlHeight:parseFloat(getComputedStyle(element).getPropertyValue('min-height')),
        label:parseFloat(getComputedStyle(label).fontSize), hint:parseFloat(getComputedStyle(hint).fontSize),
        offsets:[icon, label, hint].map(node => Math.abs(middle(node) - middle(element))),
      };
    });
    expect(metrics.height, layout).toBe(metrics.controlHeight);
    expect(metrics.hint, layout).toBeLessThan(metrics.label);
    expect(metrics.hintHeight, layout).toBeLessThan(metrics.height / 2);
    for (const offset of metrics.offsets) expect(offset, layout).toBeLessThanOrEqual(1);
  }
});

test('the button and both shortcuts open search, also as an icon on a narrow screen', {tag:['@mobile', '@theme']}, async ({page, isMobile}) => {
  await page.goto('/index.html?layout=sidebar');
  const button = search(page);
  await expect(button).toBeVisible();
  if (isMobile) {
    await expect(button.locator('kbd')).toBeHidden();
    await expect(button.getByText('메뉴 및 프로젝트 검색', {exact:true})).toBeHidden();
    await expect(button.locator('svg')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  }
  for (const open of [() => button.click(), () => page.keyboard.press('Control+k'), () => page.keyboard.press('Meta+k')]) {
    await open();
    await expect(dialog(page).getByRole('combobox')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
  }
});
