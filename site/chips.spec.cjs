const {test, expect} = require('@playwright/test');
const url = '/index.html#/components/chips';
const section = (page, title) => page.locator('.idenflu-ui-section').filter({has:page.getByRole('heading',{name:title,exact:true,level:2})});

test('sort chips switch the single active option with the keyboard', {tag:'@mobile'}, async ({page}) => {
  await page.goto(url);
  const group = page.getByRole('group', {name:'정렬 기준'});
  const latest = group.getByRole('button', {name:'최신순'});
  const byStatus = group.getByRole('button', {name:'상태순'});
  await expect(latest).toHaveAttribute('aria-pressed', 'true');
  await latest.focus();
  await page.keyboard.press('Tab');
  await expect(byStatus).toBeFocused();
  await page.keyboard.press('Space');
  await expect(latest).toHaveAttribute('aria-pressed', 'false');
  await expect(byStatus).toHaveAttribute('aria-pressed', 'true');
  await byStatus.press('Enter');
  await expect(byStatus).toHaveAttribute('aria-pressed', 'true');
});

test('all six color cards show fixed, toggle and closable chips', {tag:['@theme','@mobile']}, async ({page}) => {
  await page.goto(url);
  const palette = section(page, '색상');
  const cards = palette.getByRole('group', {name:/ 칩 예제$/});
  const colors = ['neutral', 'primary', 'secondary', 'success', 'warning', 'danger'];
  await expect(cards).toHaveCount(colors.length);
  for (const [index, color] of colors.entries()) {
    const card = cards.nth(index);
    await expect(card).toHaveAccessibleName(`${color} 칩 예제`);
    const buttons = card.getByRole('button');
    await expect(buttons).toHaveCount(4);
    const normal = buttons.nth(0);
    const pressed = buttons.nth(1);
    const toggle = buttons.nth(2);
    const remove = card.getByRole('button', {name:/ 칩 제거$/});
    await expect(normal).toHaveText('일반');
    await expect(pressed).toHaveText('Pressed');
    await expect(toggle).toHaveText('토글');
    await expect(buttons.nth(3)).toHaveAccessibleName(await remove.getAttribute('aria-label'));
    await expect(normal).toHaveAttribute('aria-pressed', 'false');
    await expect(pressed).toHaveAttribute('aria-pressed', 'true');
    await expect(normal).toHaveAttribute('tabindex', '-1');
    await expect(pressed).toHaveAttribute('tabindex', '-1');

    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.press('Space');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    const selected = await selectedChipAppearance(pressed);
    await expect(toggle).toHaveCSS('background-color', selected.background);
    await expect(toggle).toHaveCSS('color', selected.foreground);
    await toggle.press('Enter');
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(normal).toHaveAttribute('aria-pressed', 'false');
    await expect(pressed).toHaveAttribute('aria-pressed', 'true');
    await card.getByText('Closable', {exact:true}).click();
    await expect(remove).toBeVisible();
    await remove.press('Space');
    const restore = card.getByRole('button', {name:'다시 표시'});
    await expect(remove).toHaveCount(0);
    await expect(restore).toBeFocused();
    await restore.press('Enter');
    await expect(remove).toBeFocused();
  }
});

test('disabled chips have a separate section and reject interaction', {tag:['@theme','@mobile']}, async ({page}) => {
  await page.goto(url);
  const examples = section(page, '비활성화');
  const buttons = examples.getByRole('group', {name:'비활성 칩 예제'}).getByRole('button');
  await expect(buttons).toHaveCount(3);
  await expect(examples.getByRole('button', {name:'비활성', exact:true})).toBeDisabled();
  const pressed = examples.getByRole('button', {name:'Pressed 비활성'});
  await expect(pressed).toBeDisabled();
  await expect(pressed).toHaveAttribute('aria-pressed', 'true');
  const remove = examples.getByRole('button', {name:'비활성 칩 제거'});
  await expect(remove).toBeDisabled();
  await expect(section(page, '선택 칩').getByRole('group', {name:'분야 필터'}).getByRole('button')).toHaveCount(3);

  // Tab skips the three disabled chips: the color code is followed by the disabled section's code.
  await section(page, '색상').getByRole('region', {name:'색상 코드', exact:true}).focus();
  await page.keyboard.press('Tab');
  await expect(examples.getByRole('button', {name:'코드 복사', exact:true})).toBeFocused();
});

test('pill chips keep their shape when selected using the keyboard', {tag:'@theme'}, async ({page}) => {
  await page.goto(url);
  const round = page.getByRole('button',{name:'알약 선택',exact:true});
  await round.press('Space');
  await expect(round).toHaveAttribute('aria-pressed','true');
  const radius = await round.evaluate(el => ({radius:parseFloat(getComputedStyle(el).borderTopLeftRadius),height:el.getBoundingClientRect().height}));
  expect(radius.radius).toBeGreaterThanOrEqual(radius.height / 2);
});

test('chip sizes and longest labels fit mobile at the largest preferences', {tag:['@mobile','@mobile-only']}, async ({page}) => {
  await page.setViewportSize({width:320,height:740});
  await page.goto(url);
  const sizes = section(page,'사이즈');
  const sizeChips = sizes.locator('.idsChip-root.site-size-chip');
  await expect(sizeChips).toHaveCount(3);
  const heights = () => sizeChips.evaluateAll(chips => chips.map(chip => chip.getBoundingClientRect().height));
  expect(await heights()).toEqual([20,24,28]);
  const remove = page.getByRole('button', {name:'홍길동 제거', exact:true});
  // The remove button is a 4px-smaller circle inside the md chip: 24px chip, 20px button.
  await expect(remove.locator('..')).toHaveCSS('height','24px');
  await expect(remove).toHaveCSS('width','20px');
  await expect(remove).toHaveCSS('height','20px');
  await page.evaluate(() => window.IdenfluPreferences.set({fontSize:18,lineHeight:32,spacing:150,controlHeight:48,radius:12}));
  expect(await heights()).toEqual([20,24,28]);
  await expect(remove).toHaveCSS('width','20px');
  const input = page.getByRole('textbox', {name:'수신자', exact:true});
  // Native input widths vary by platform. Exercise a wide intrinsic width even with narrow fonts.
  await input.evaluate(element => { element.size = 48; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await input.fill('아주긴수신자이름'.repeat(5));
  await input.press('Enter');
  await expect(page.getByRole('button', {name:'아주긴수신자이름'.repeat(5) + ' 제거'})).toBeVisible();
  const geometry = await page.locator('.route-chips .idsChip-root').evaluateAll(chips => chips.map(el => ({
    left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right,
    contentWidth:el.scrollWidth,width:el.clientWidth,contentHeight:el.scrollHeight,height:el.clientHeight,
  })));
  for (const chip of geometry) {
    expect(chip.left).toBeGreaterThanOrEqual(0);
    expect(chip.right).toBeLessThanOrEqual(320);
    expect(chip.contentWidth).toBeLessThanOrEqual(chip.width);
    expect(chip.contentHeight).toBeLessThanOrEqual(chip.height);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});


async function selectedChipAppearance(chip) {
  return chip.evaluate(element => {
    const styles = getComputedStyle(element);
    const bounds = element.getBoundingClientRect();
    return {foreground:styles.color,background:styles.backgroundColor,outlineStyle:styles.outlineStyle,outlineColor:styles.outlineColor,outlineWidth:parseFloat(styles.outlineWidth),shadow:styles.boxShadow,width:bounds.width,height:bounds.height,label:element.textContent,children:element.childElementCount};
  });
}
function chipContrast(first, second) {
  const luminance = input => {
    const isSrgb = input.startsWith('color(srgb');
    const channels = input.match(/[\d.]+/g).slice(0,3).map(Number).map(value => isSrgb ? value : value / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const a = luminance(first), b = luminance(second);
  return (Math.max(a,b) + 0.05) / (Math.min(a,b) + 0.05);
}
test('pressed toggle chips match the fixed samples and keep keyboard focus under theme preferences', async ({page}) => {
  await page.goto(url);
  const cards = await section(page, '색상').getByRole('group', {name:/ 칩 예제$/}).all();
  for (const theme of ['light','dark']) {
    await page.evaluate(theme => {
      window.IdenfluPreferences.reset();
      window.IdenfluTheme.set(theme);
      window.IdenfluPreferences.set({colors:{[theme]:{
        '--primary':'#ffeb3b', '--success':'#ffffff', '--warning':'#000000', '--danger':'#777777',
      }}});
    }, theme);
    for (const card of cards) {
      const chip = card.getByRole('button', {name:'토글'});
      await chip.press('Space');
      await expect(chip).toHaveAttribute('aria-pressed','true');
      await chip.blur();
      const before = await selectedChipAppearance(chip);
      const fixed = await selectedChipAppearance(card.getByRole('button', {name:'Pressed', exact:true}));
      expect(before.background).toBe(fixed.background);
      expect(before.foreground).toBe(fixed.foreground);
      await chip.hover();
      await expect(chip).toHaveCSS('background-color', fixed.background);
      await expect(chip).toHaveCSS('color', fixed.foreground);
      await expect(chip).toHaveCSS('box-shadow', before.shadow);
      await page.keyboard.press('Shift');
      await chip.focus();
      await expect(chip).toBeFocused();
      await expect(chip).not.toHaveCSS('box-shadow', before.shadow);
      await expect(chip).toHaveCSS('background-color', fixed.background);
      await expect(chip).toHaveCSS('color', fixed.foreground);
      await chip.press('Enter');
      await expect(chip).toHaveAttribute('aria-pressed','false');
    }
  }
});

test('chip focus and selected colors respect forced-color system settings', async ({page}) => {
  await page.goto(url);
  await page.evaluate(() => window.IdenfluPreferences.set({colors:{light:{'--primary':'#ffeb3b'}}}));
  await page.emulateMedia({forcedColors:'active'});
  const card = section(page,'색상').getByRole('group', {name:'primary 칩 예제'});
  const chip = card.getByRole('button', {name:'토글'});
  await chip.press('Space');
  await expect(chip).toHaveAttribute('aria-pressed','true');
  const appearance = await selectedChipAppearance(chip);
  const normal = await selectedChipAppearance(card.getByRole('button', {name:'일반'}));
  const fixed = await selectedChipAppearance(card.getByRole('button', {name:'Pressed', exact:true}));
  // System colors must not erase the selected state: pressed chips stay distinct from unpressed ones.
  expect(appearance.background).not.toBe(normal.background);
  expect(appearance.background).toBe(fixed.background);
  expect(appearance.foreground).toBe(fixed.foreground);
  expect(appearance.outlineStyle).not.toBe('none');
  expect(appearance.outlineWidth).toBeGreaterThanOrEqual(2);
  expect(chipContrast(appearance.foreground,appearance.background)).toBeGreaterThanOrEqual(4.5);
  expect(await chip.evaluate(element => getComputedStyle(element).forcedColorAdjust)).toBe('none');
});
