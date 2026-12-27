const { test, expect } = require('@playwright/test');

// #265, #276: named views of the columns for each user, without touching the data on screen.
const open = async page => {
  await page.goto('/index.html#/components/data-grid?section=data-grid-views');
  const example = page.locator('#data-grid-views'), grid = example.getByRole('group', { name: '보기를 저장하는 발주 목록', exact: true });
  await expect(grid).toBeVisible();
  const pick = async (label, option, scope = grid) => { await scope.getByRole('combobox', { name: label }).click(); await page.getByRole('option', { name: option, exact: true }).click(); };
  return {
    example, grid, pick, status: example.locator('p[role="status"]').last(),
    headers: () => grid.locator('thead th[data-grid-column]').evaluateAll(cells => cells.map(cell => cell.dataset.gridColumn)),
    menu: async item => { await grid.getByRole('button', { name: '보기 관리' }).click(); await page.getByRole('menuitem', { name: item }).click(); },
    move: async (name, ...keys) => { await grid.getByRole('button', { name: `${name} 열 이동` }).focus(); for (const key of ['Enter', ...keys, 'Enter']) await page.keyboard.press(key); },
    save: async name => { await page.getByRole('textbox', { name: '보기 이름' }).fill(name); await page.keyboard.press('Enter'); },
  };
};
const stored = (page, user) => page.evaluate(user => JSON.parse(localStorage.getItem(`order-views:${user}:purchase-orders`)), user);
const initial = ['id', 'item', 'partner', 'status', 'due', 'amount', 'manage'];

test('two views switch and survive a reload without changing the search or the selection', async ({ page }) => {
  let view = await open(page);
  await view.grid.getByRole('searchbox').fill('PO');
  await view.grid.getByRole('checkbox', { name: /제어 보드/ }).check();
  await view.move('금액', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft');
  await expect(view.status).toContainText('저장하지 않은 배치가 있습니다.');
  await view.menu('새 보기로 저장');
  await expect(page.getByRole('textbox', { name: '보기 이름' })).toBeFocused();
  await view.save('정산 확인');
  await expect(view.status).toHaveText('정산 확인');
  const settlement = ['id', 'amount', 'item', 'partner', 'status', 'due', 'manage'];
  expect(await view.headers()).toEqual(settlement);

  await view.pick('보기', '기본 보기');
  expect(await view.headers()).toEqual(initial);
  await view.move('납기일', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft');
  await view.grid.getByRole('separator', { name: '납기일 열 너비' }).focus();
  await page.keyboard.press('ArrowRight');
  await view.grid.getByRole('button', { name: '촘촘한 행 간격' }).click();
  await view.grid.getByRole('button', { name: '열 고정' }).click();
  await page.getByRole('combobox', { name: /끝쪽에 고정/ }).click();
  await page.getByRole('option', { name: '상태' }).click();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await view.menu('새 보기로 저장');
  await view.save('출고 관리');
  await expect(view.status).toHaveText('출고 관리');
  const shipping = ['id', 'due', 'item', 'partner', 'amount', 'status', 'manage'];
  expect(await view.headers()).toEqual(shipping);

  await view.pick('보기', '정산 확인');
  expect(await view.headers()).toEqual(settlement);
  await expect(view.grid.getByRole('searchbox')).toHaveValue('PO');
  await expect(view.grid.getByRole('checkbox', { name: /제어 보드/ })).toBeChecked();
  await view.pick('보기', '출고 관리');
  await page.reload();
  view = await open(page);
  await expect(view.status).toHaveText('출고 관리');
  expect(await view.headers()).toEqual(shipping);
  await expect(view.grid).toHaveAttribute('data-density', 'compact');
  await expect(view.grid.getByRole('separator', { name: '납기일 열 너비' })).toHaveAttribute('aria-valuenow', '140');
  await expect(view.grid.locator('th[data-pinned="end"]')).toHaveCount(2);
  await view.pick('보기', '정산 확인');
  expect(await view.headers()).toEqual(settlement);
});

test('another user starts from the default, and deleting a view keeps the rows chosen', async ({ page }) => {
  const view = await open(page);
  await view.move('금액', 'ArrowLeft');
  await view.menu('새 보기로 저장');
  await view.save('내 보기');
  await expect(view.status).toHaveText('내 보기');
  await view.pick('로그인한 사용자', '출고 담당 이준호', view.example);
  await expect(view.status).toHaveText('기본 보기');
  expect(await view.headers()).toEqual(initial);
  expect(await stored(page, 'shipping')).toBeNull();
  await view.pick('로그인한 사용자', '정산 담당 김서연', view.example);
  await expect(view.status).toHaveText('내 보기');
  await view.menu('이름 변경');
  await view.save('');
  await expect(page.getByText('보기 이름을 입력해주세요.', { exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: '보기 이름' })).toBeFocused();
  await view.save('정산');
  await expect(view.status).toHaveText('정산');
  await view.grid.getByRole('searchbox').fill('보드');
  await view.grid.getByRole('checkbox', { name: /제어 보드/ }).check();
  await view.menu('보기 삭제');
  await expect(view.status).toHaveText('기본 보기');
  expect(await view.headers()).toEqual(initial);
  await expect(view.grid.getByRole('searchbox')).toHaveValue('보드');
  await expect(view.grid.getByRole('checkbox', { name: /제어 보드/ })).toBeChecked();
  expect((await stored(page, 'finance')).views).toEqual([]);
});

test('a failed save keeps the views and the layout until a retry succeeds', async ({ page }) => {
  const view = await open(page);
  await view.move('금액', 'ArrowLeft');
  await view.menu('새 보기로 저장');
  await view.save('정산');
  await expect(view.status).toHaveText('정산');
  const before = await stored(page, 'finance');
  await view.move('금액', 'ArrowLeft');
  const layout = await view.headers();
  await view.example.getByRole('checkbox', { name: '저장 실패' }).check();
  await view.grid.getByRole('button', { name: '보기 저장', exact: true }).click();
  const alert = view.example.getByRole('alert');
  await expect(alert).toContainText('보기를 저장하지 못했습니다.');
  expect(await stored(page, 'finance')).toEqual(before);
  expect(await view.headers()).toEqual(layout);
  await expect(view.status).toContainText('저장하지 않은 배치가 있습니다.');
  await view.menu('보기 삭제');
  await expect(alert).toContainText('보기를 삭제하지 못했습니다.');
  await expect(view.status).toContainText('정산');
  await view.grid.getByRole('button', { name: '보기 저장', exact: true }).click();
  await expect(alert).toContainText('이전에 저장한 보기와 지금 배치는 그대로입니다.');
  // The retry saves the layout of now, not that of the failed attempt.
  await view.grid.getByRole('button', { name: '촘촘한 행 간격' }).click();
  await view.example.getByRole('checkbox', { name: '저장 실패' }).uncheck();
  await alert.getByRole('button', { name: '다시 시도' }).click();
  await expect(alert).toHaveCount(0);
  await expect(view.status).toHaveText('정산');
  expect((await stored(page, 'finance')).views[0].settings.density).toBe('compact');
  expect((await stored(page, 'finance')).views[0].settings.columnOrder).toEqual(['id', 'item', 'partner', 'amount', 'status', 'due', 'manager', 'manage']);
  // A failed switch still applies, and says what a reload would bring back.
  await view.example.getByRole('checkbox', { name: '저장 실패' }).check();
  await view.pick('보기', '기본 보기');
  await expect(view.status).toHaveText('기본 보기');
  await expect(alert).toContainText('고른 보기를 적용했지만 마지막 보기로 저장하지 못했습니다.');
  expect((await stored(page, 'finance')).currentId).not.toBe('');
  await view.example.getByRole('checkbox', { name: '저장 실패' }).uncheck();
  await alert.getByRole('button', { name: '다시 시도' }).click();
  await expect(alert).toHaveCount(0);
  expect((await stored(page, 'finance')).currentId).toBe('');
  // The browser itself refuses to store.
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  await view.menu('새 보기로 저장');
  await view.save('두 번째');
  await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
  await expect(page.getByRole('textbox', { name: '보기 이름' })).toHaveValue('두 번째');
  await expect(page.getByRole('textbox', { name: '보기 이름' })).not.toHaveAttribute('aria-invalid', 'true');
  // A cancelled name leaves nothing to retry.
  await page.getByRole('button', { name: '취소', exact: true }).click();
  await expect(alert).toHaveCount(0);
  await view.menu('새 보기로 저장');
  await expect(page.getByRole('dialog').getByRole('alert')).toHaveCount(0);
});

test('a view never brings back a column without permission, nor breaks on corrupt values', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('order-views:shipping:purchase-orders', '{broken');
    localStorage.setItem('order-views:finance:purchase-orders', JSON.stringify({ currentId: 'a', views: [
      { id: 'a', name: '예전 보기', settings: { hiddenColumnIds: [], columnOrder: ['gone', 'amount', 'amount', 'id', 'item', 'partner'], columnWidths: { item: 'wide', gone: 200 }, pinnedColumns: { amount: 'start' } } },
      { id: 'a', name: '중복 보기', settings: {} }, { id: 3, name: '숫자 ID' }, null, { id: 'b', name: '빈 설정' },
    ] }));
  });
  const view = await open(page);
  await expect(view.status).toHaveText('예전 보기');
  expect(await view.headers(), '담당자는 보기를 저장한 뒤 추가된 열이라 기본값대로 숨깁니다').toEqual(['amount', 'id', 'item', 'partner', 'status', 'due', 'manage']);
  await view.example.getByRole('checkbox', { name: '금액 열람 권한' }).uncheck();
  expect(await view.headers()).toEqual(['id', 'item', 'partner', 'status', 'due', 'manage']);
  await expect(view.grid).not.toContainText('0원');
  await view.grid.getByRole('button', { name: '표시 열' }).click();
  await expect(page.getByRole('checkbox', { name: '금액', exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await view.grid.getByRole('combobox', { name: '보기' }).click();
  await expect(page.getByRole('option')).toHaveText(['기본 보기', '예전 보기', '빈 설정']);
  await page.keyboard.press('Escape');
  await view.pick('로그인한 사용자', '출고 담당 이준호', view.example);
  await expect(view.status).toHaveText('기본 보기');
});

test('the views fit a phone screen', { tag: '@mobile' }, async ({ page }) => {
  const view = await open(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await view.menu('새 보기로 저장');
  await view.save('모바일');
  await expect(view.status).toHaveText('모바일');
});

test('views save on an address without a secure context', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(Crypto.prototype, 'randomUUID', { value: undefined }); });
  const view = await open(page);
  for (const name of ['하나', '둘']) {
    await view.menu('새 보기로 저장');
    await view.save(name);
    await expect(view.status).toHaveText(name);
  }
  const { views } = await stored(page, 'finance');
  expect(new Set(views.map(item => item.id)).size).toBe(2);
});

test('the detail shows the row within the permission and returns to its button', async ({ page }) => {
  const view = await open(page), button = view.grid.getByRole('button', { name: '제어 보드 상세' }), dialog = page.getByRole('dialog', { name: '제어 보드' });
  await button.click();
  for (const text of ['PO-002', '서해물류', '720,000원', '이준호']) await expect(dialog).toContainText(text);
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await view.example.getByRole('checkbox', { name: '금액 열람 권한' }).uncheck();
  await button.click();
  await expect(dialog).toContainText('서해물류');
  await expect(dialog).not.toContainText('금액');
});
