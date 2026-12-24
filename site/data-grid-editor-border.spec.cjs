const { test, expect } = require('@playwright/test');

// #36: the cell editor keeps a 3:1 boundary against its cell while Tab moves to save or
// cancel and while the row is hovered. tests/data-grid-editor-border.spec.js adds selected
// rows and app overrides with only the public package.
const route = '/index.html#/components/data-grid';

const channels = value => {
  const srgb = value.match(/^color\(srgb ([\d.e+-]+) ([\d.e+-]+) ([\d.e+-]+)/);
  return srgb ? srgb.slice(1, 4).map(Number) : value.match(/[\d.]+/g).slice(0, 3).map(channel => Number(channel) / 255);
};
const luminance = value => {
  const [r, g, b] = channels(value).map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

// The editor boundary and the first opaque background behind it, after transitions end.
const sample = input => input.evaluate(async element => {
  await Promise.all(element.closest('tr').getAnimations({subtree:true}).filter(animation => animation instanceof CSSTransition).map(animation => animation.finished));
  let node = element.closest('td'), background = 'rgba(0, 0, 0, 0)';
  while (node && (background = getComputedStyle(node).backgroundColor) === 'rgba(0, 0, 0, 0)') node = node.parentElement;
  return {border:getComputedStyle(element).borderTopColor, background};
});

test('task editors keep a 3:1 boundary when Tab moves to save or cancel and when the row is hovered', async ({page}) => {
  await page.goto(route);
  const grid = page.getByRole('group', {name:'작업 편집 데이터그리드', exact:true});
  for (const theme of ['light', 'dark']) {
    await page.emulateMedia({colorScheme:theme});
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const hover = await grid.evaluate(element => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--ids-surface-hover)';
      element.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    });
    for (const header of ['작업 이름', '예상 시간']) {
      await grid.getByRole('button', {name:`토큰 사용 기준 정리 ${header} 편집`, exact:true}).click();
      const input = grid.locator('.idsDataGrid-editor input');
      await expect(input).toBeFocused();
      await page.mouse.move(0, 0);
      const measure = async state => {
        const measured = await sample(input);
        const ratio = contrast(measured.border, measured.background);
        const context = `${theme} ${header}, ${state}: border ${measured.border} on ${measured.background} is ${ratio.toFixed(2)}:1`;
        expect(measured.background, context).toBe(hover);
        expect(ratio, context).toBeGreaterThanOrEqual(3);
      };
      for (const action of ['저장', '취소']) {
        await page.keyboard.press('Tab');
        const button = grid.getByRole('button', {name:`${header} ${action}`, exact:true});
        await expect(button).toBeFocused();
        await expect(button).not.toHaveCSS('box-shadow', 'none');
        await measure(`${action} focused`);
      }
      await grid.getByRole('button', {name:`${header} 저장`, exact:true}).hover();
      await measure('row hovered');
      await page.keyboard.press('Escape');
      await expect(input).toHaveCount(0);
    }
  }
});
