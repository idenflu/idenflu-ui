const { test, expect } = require('@playwright/test');

// #292: rows of the order form are added, changed and removed without mixing up their values.
async function openForm(page) {
  await page.goto('/index.html#/patterns/overview');
  await page.getByRole('button', { name: '복합 입력형 전체 화면으로 열기', exact: true }).click();
  const form = page.getByRole('form', { name: '주문 등록', exact: true });
  await expect(form).toBeVisible();
  return {
    form,
    add: form.getByRole('button', { name: '품목 추가', exact: true }),
    submit: form.getByRole('button', { name: '주문 등록', exact: true }),
    total: form.getByLabel('총 주문 금액', { exact: true }),
    result: form.getByRole('status').filter({ hasText: '주문을 등록했습니다' }),
    product: index => form.getByRole('combobox', { name: new RegExp(`^${index}번 품목`) }),
    products: form.getByRole('combobox', { name: /^\d+번 품목/ }),
    quantity: name => form.getByRole('spinbutton', { name: `${name} 수량`, exact: true }),
    remove: name => form.getByRole('button', { name: `${name} 삭제`, exact: true }),
    async choose(index, name) {
      const trigger = form.getByRole('combobox', { name: new RegExp(`^${index}번 품목`) });
      await trigger.focus();
      await page.keyboard.press('Enter');
      await page.getByRole('option', { name, exact: true }).click();
    },
  };
}

test('rows are added, merged by hand and registered with the shown total', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  const { form, add, submit, total, result, product, products, quantity, choose } = await openForm(page);
  await add.focus();
  await page.keyboard.press('Enter');
  await expect(product(4)).toBeFocused();
  // A new row is neither an error nor part of the total until it is filled in.
  await expect(form.getByText('품목을 선택해주세요.')).toHaveCount(0);
  await expect(total).toHaveText('3,487,000원');

  await submit.click();
  await expect(product(4)).toBeFocused();
  await expect(form.getByText('품목을 선택해주세요.')).toBeVisible();
  await add.click();
  await expect(product(5)).toBeFocused();
  await expect(form.getByText('품목을 선택해주세요.')).toHaveCount(1);
  await form.getByRole('button', { name: '5번 품목 삭제', exact: true }).click();
  await expect(product(4)).toBeFocused();

  // The same product twice is marked on the later row and stops the order there.
  await choose(4, '광전 센서');
  await expect(form.getByText('2번 행과 같은 품목입니다. 한 행으로 합쳐주세요.')).toBeVisible();
  await submit.click();
  await expect(product(4)).toBeFocused();
  await expect(result).toHaveCount(0);

  await choose(4, '비상 정지 스위치');
  await expect(form.getByText(/같은 품목입니다/)).toHaveCount(0);
  await quantity('비상 정지 스위치').fill('1000');
  await submit.click();
  await expect(quantity('비상 정지 스위치')).toBeFocused();
  await expect(quantity('비상 정지 스위치')).toHaveAttribute('aria-invalid', 'true');
  await quantity('비상 정지 스위치').fill('3');
  await quantity('비상 정지 스위치').press('Tab');
  await expect(total).toHaveText('3,576,100원');
  await submit.click();
  await expect(result).toContainText('합계 3,576,100원 주문을 등록했습니다. 벨트 컨베이어 1.2m 2개, 광전 센서 10개, 제어 케이블 3m 20개, 비상 정지 스위치 3개');
  await expect(products).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('removing rows keeps the other values and moves focus to the row that follows', { tag: '@mobile' }, async ({ page }) => {
  const { form, add, submit, total, result, product, products, quantity, remove } = await openForm(page);
  await quantity('제어 케이블 3m').fill('7');
  await quantity('제어 케이블 3m').press('Enter');
  await remove('광전 센서').focus();
  await page.keyboard.press('Enter');
  await expect(product(2)).toBeFocused();
  await expect(product(2)).toHaveAccessibleName(/제어 케이블 3m/);
  await expect(quantity('제어 케이블 3m')).toHaveValue('7');
  await expect(form.getByRole('status').filter({ hasText: '광전 센서 삭제 · 남은 품목 2개' })).toBeVisible();
  await expect(total).toHaveText('2,823,150원');

  // The last row hands focus to the one before it, and the only row to the add button.
  await remove('제어 케이블 3m').press('Enter');
  await expect(product(1)).toBeFocused();
  await remove('벨트 컨베이어 1.2m').press('Enter');
  await expect(add).toBeFocused();
  await expect(products).toHaveCount(0);
  await expect(form).toContainText('주문할 품목이 없습니다.');
  await expect(total).toHaveText('0원');
  await submit.click();
  await expect(add).toBeFocused();
  await expect(add).toHaveAccessibleDescription('주문할 품목을 하나 이상 추가해주세요.');
  await expect(result).toHaveCount(0);

  await page.keyboard.press('Enter');
  await expect(product(1)).toBeFocused();
  await expect(form.getByText('품목을 선택해주세요.')).toHaveCount(0);
  await expect(products).toHaveCount(1);
});
