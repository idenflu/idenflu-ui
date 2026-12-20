const { test, expect } = require('@playwright/test');

// Exercise Chromium's composition pipeline with Korean text. A keydown dispatched
// by the test alone would miss focus changes that terminate the composition.
async function compose(page, input, text) {
  await expect(input).toBeFocused();
  const session = await page.context().newCDPSession(page);
  try {
    await session.send('Input.imeSetComposition', {
      text, selectionStart: text.length, selectionEnd: text.length,
    });
    await expect(input).toHaveValue(text);
    await page.keyboard.press('Enter');
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute('aria-expanded', 'true');
    await session.send('Input.insertText', { text });
  } finally {
    await session.detach();
  }
}

test('Korean IME confirmation does not choose a team or filter DataGrid rows', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Input.imeSetComposition requires Chromium.');
  await page.goto('/index.html#/components/select');
  const search = page.getByRole('combobox', { name: '팀 검색', exact: true }).first();
  await search.click();
  await compose(page, search, '디자');
  await expect(search).toHaveValue('디자');
  await page.keyboard.press('Enter');
  await expect(search).toHaveValue('디자인');
  await expect(search).toHaveAttribute('aria-expanded', 'false');

  for (const label of ['여러 팀', '참여 팀']) {
    const trigger = page.getByRole('combobox', { name: new RegExp('^' + label + ':') }).first();
    await trigger.click();
    const input = page.getByRole('combobox', { name: label + ' 검색', exact: true }).first();
    const option = page.getByRole('option', { name: '마케팅', exact: true });
    const selected = await option.getAttribute('aria-selected');
    await compose(page, input, '마케');
    await expect(option).toHaveAttribute('aria-selected', selected);
    await page.keyboard.press('Enter');
    await expect(option).toHaveAttribute('aria-selected', String(selected !== 'true'));
    await page.keyboard.press('Escape');
  }

  await page.goto('/index.html#/components/data-grid');
  const grid = page.locator('#data-grid-multi-filter-demo');
  const rows = grid.locator('tbody tr[data-grid-row-id]');
  await grid.getByRole('combobox', { name: /^담당 팀 필터:/ }).click();
  const teamSearch = grid.getByRole('combobox', { name: '담당 팀 필터 검색', exact: true });
  await compose(page, teamSearch, '디자인');
  await expect(rows).toHaveCount(6);
  await page.keyboard.press('Enter');
  await expect(rows).toHaveCount(2);
});
