const { test, expect } = require('@playwright/test');

test('the chart examples keep raw days on zoom and show the target and each running total @theme @mobile', async ({ page }) => {
  await page.emulateMedia({ reducedMotion:'reduce' });
  await page.goto('/index.html#/components/charts?section=charts-waterfall');
  const waterfall = page.locator('#charts-waterfall').getByRole('slider');
  await expect(waterfall).toHaveAttribute('aria-valuetext', /기말, 합계 112개/);
  await waterfall.press('Home');
  await waterfall.press('ArrowRight');
  await expect(waterfall).toHaveAttribute('aria-valuetext', /입고, 증가 \+64개, 합계 184개/);
  const gauge = page.locator('#charts-gauge');
  for (const [value, status] of [[82,'주의'], [96,'과부하'], [58,'여유']]) {
    await gauge.getByRole('button', { name:value+'%' }).click();
    await expect(gauge.getByRole('meter')).toHaveAttribute('aria-valuetext', value+'%, '+status+', 목표 65%');
  }
  await expect(page.locator('#charts-references').getByRole('slider')).toHaveAccessibleDescription(/정상 18°C – 26°C.*주의 26°C – 30°C.*하한 18°C.*상한 26°C/);
  const days = page.locator('#charts-dense'), plot = days.getByRole('slider');
  await expect(plot).toHaveAttribute('aria-valuemax', '14');
  await days.getByRole('button', { name:'365일', exact:true }).click();
  await expect(plot).toHaveAttribute('aria-valuemax', '365');
  await plot.press('Home');
  await plot.press('ArrowRight');
  await expect(plot).toHaveAttribute('aria-valuetext', /^2일, 접수 31, 처리 25, 검토 17/);
  await days.getByRole('combobox', { name:'시작', exact:true }).selectOption({ label:'350일' });
  await expect(plot).toHaveAttribute('aria-valuemax', '16');
  await plot.press('Home');
  await expect(plot).toHaveAttribute('aria-valuetext', /^350일,/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
