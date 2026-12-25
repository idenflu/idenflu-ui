const { test, expect } = require('@playwright/test');

test('three charts share series and dates and reset them independently @theme @mobile', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/index.html#/components/charts?section=charts-compare');
  const compare = page.locator('#charts-compare');
  const plots = compare.getByRole('slider');
  await expect(plots).toHaveCount(3);
  const grouped = plots.nth(1).locator('.idsBarChart-bar[data-series]').first();
  await expect(grouped).toBeVisible();
  // Four series across eight weeks should remain bars even on a phone.
  expect((await grouped.boundingBox()).width).toBeGreaterThanOrEqual(2);
  const legend = name => compare.getByRole('button', { name: new RegExp('^' + name) });
  await legend('이메일').first().press('Space');
  await legend('방문').nth(1).press('Enter');
  await compare.getByRole('combobox', { name: '시작', exact: true }).first().selectOption({ label: '10월 3주' });
  await compare.getByRole('combobox', { name: '끝', exact: true }).last().selectOption({ label: '11월 2주' });
  await expect(compare.getByText('홈페이지, 전화 · 10월 3주~11월 2주')).toBeVisible();
  for (const plot of await plots.all()) {
    await expect(plot).toHaveAttribute('aria-valuemax', '4');
    await plot.press('Home');
    await expect(plot).toHaveAttribute('aria-valuetext', /10월 3주.*홈페이지 17건.*전화 0건/);
    await expect(plot).not.toHaveAttribute('aria-valuetext', /이메일|방문/);
    await plot.press('Escape');
  }
  await compare.getByRole('button', { name: '전체 보기' }).last().click();
  for (let i = 0; i < 3; i++) {
    await expect(plots.nth(i)).toHaveAttribute('aria-valuemax', '8');
    await expect(legend('이메일').nth(i)).toHaveAttribute('aria-pressed', 'false');
  }
  await compare.getByRole('button', { name: '처음 상태로' }).click();
  await expect(compare.getByText('홈페이지, 전화, 이메일, 방문 · 전체 기간')).toBeVisible();
  await expect(compare.getByRole('button', { pressed: true })).toHaveCount(12);
});
