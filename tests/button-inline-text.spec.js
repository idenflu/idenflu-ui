const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

test('inline text buttons and links keep the line height and show hover, focus and loading @theme', async ({ page }) => {
  const errors = await mountPackage(page, `
    export default function () {
      const [loading, setLoading] = React.useState(false);
      return <p style={{fontSize: '16px', lineHeight: '24px'}}>
        알림 <ui.Button variant="text" loading={loading} onClick={() => setLoading(true)}>다시 시도</ui.Button>
        {' '}<ui.ButtonLink variant="text" href="#help">도움말</ui.ButtonLink>
      </p>
    }
  `);
  const retry = page.getByRole('button');
  const link = page.getByRole('link');
  for (const action of [retry, link]) {
    await expect(action).toHaveCSS('font-size', '16px');
    await expect(action).toHaveCSS('line-height', '24px');
    await expect(action).toHaveCSS('padding-inline-start', '0px');
    await expect(action).toHaveCSS('padding-inline-end', '0px');
    await expect(action).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(action).toHaveCSS('text-decoration-line', 'none');
    await action.hover();
    await expect(action).toHaveCSS('text-decoration-line', 'underline');
    await page.mouse.move(0, 0);
    await page.keyboard.press('Tab');
    await expect(action).toBeFocused();
    await expect(action).toHaveCSS('outline-style', 'solid');
  }
  await expect(page.locator('p')).toHaveCSS('height', '24px');
  const before = await link.boundingBox();
  await retry.click();
  await expect(retry).toHaveAttribute('aria-busy', 'true');
  expect(await link.boundingBox()).toEqual(before);
  expect(errors).toEqual([]);
});
