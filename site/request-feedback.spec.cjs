const { test, expect } = require('@playwright/test');

// #296: queries, saves and deletes send one request, are announced once and keep the next step in reach.

/** Records every text a live region of the example shows, in order. */
const listen = (page, selector) => page.locator(selector).evaluate(root => {
  const seen = window.announced = [];
  const read = () => {
    for (const node of root.querySelectorAll('[role="status"], [role="alert"]')) {
      const text = (node.getAttribute('aria-label') ?? node.textContent).trim();
      if (node.closest('[aria-hidden="true"]') || node.lastRead === text) continue;
      node.lastRead = text;
      if (text) seen.push(text);
    }
  };
  read();
  seen.length = 0;
  new MutationObserver(read).observe(root, { subtree: true, childList: true, characterData: true, attributes: true });
});
const announced = page => page.evaluate(() => window.announced.splice(0));
/** Two activations before the button can render its loading state. */
const twice = async button => {
  await button.focus();
  await button.evaluate(node => { node.click(); node.click(); });
};

test('a detail query announces progress and result once and retries the same project', { tag: '@mobile' }, async ({ page }) => {
  await page.goto('/index.html#/patterns/master-detail');
  const detail = page.getByRole('region', { name: '프로젝트 상세', exact: true });
  await page.getByRole('combobox', { name: /^다음 상세 응답/ }).click();
  await page.getByRole('option', { name: '실패', exact: true }).click();
  await listen(page, '#master-detail-example');
  await page.locator('#master-detail-example').getByRole('button', { name: /^파트너 포털 PRJ-003/ }).click();
  const retry = detail.getByRole('button', { name: '다시 시도', exact: true });
  await expect(retry).toBeVisible();
  expect(await announced(page)).toEqual(['파트너 포털 상세 정보를 불러오는 중입니다.', '파트너 포털 상세 정보를 불러오지 못했습니다.']);
  await retry.focus();
  await page.keyboard.press('Enter');
  await expect(detail).toContainText('48%');
  await expect(detail.getByRole('heading', { name: '파트너 포털' })).toBeFocused();
  expect(await announced(page)).toEqual(['파트너 포털 상세 정보를 불러오는 중입니다.', '파트너 포털 상세 정보를 표시합니다.']);
  await expect(page.getByRole('list', { name: '상세 요청 기록', exact: true }).getByRole('listitem')).toHaveCount(2);
});

test('the composed query states are announced by one message', async ({ page }) => {
  await page.goto('/index.html#/patterns/data-states');
  await expect(page.locator('.react-pattern-state[data-state="success"]')).toBeVisible();
  await listen(page, '.react-pattern-state[data-state]');
  await page.getByRole('button', { name: '조회 실패', exact: true }).click();
  await expect(page.locator('.react-pattern-state[data-state="error"]')).toBeVisible();
  expect(await announced(page)).toEqual(['프로젝트를 불러오는 중입니다.', '프로젝트를 조회하지 못했습니다.']);
});

test('a save keeps the input after a failure, sends one request each time and announces each step once', { tag: '@mobile' }, async ({ page }) => {
  await page.goto('/index.html#/patterns/save-form');
  const example = page.locator('#save-form-example');
  const save = example.getByRole('button', { name: '저장', exact: true });
  const outcome = name => example.getByRole('group', { name: '다음 저장 응답' }).getByRole('button', { name }).click();
  await example.getByRole('textbox', { name: /^프로젝트명/ }).fill('결제 흐름 개선');
  await example.getByRole('textbox', { name: /^프로젝트 주소/ }).fill('payment-flow');
  await outcome('저장 실패');
  await listen(page, '#save-form-example');
  await twice(save);
  await expect(example.getByRole('alert')).toBeVisible();
  await expect(save).toBeFocused();
  await expect(example.getByText('서버가 받은 저장 요청 1건')).toBeVisible();
  const failed = await announced(page);
  expect(failed[0]).toBe('저장하는 중입니다.');
  expect(failed[1]).toContain('저장하지 못했습니다');
  expect(failed).toHaveLength(2);

  await outcome('저장 성공');
  await twice(save);
  await expect(example.getByText(/^저장했습니다\./)).toBeVisible();
  await expect(save).toBeFocused();
  await expect(example.getByText('서버가 받은 저장 요청 2건')).toBeVisible();
  expect(await announced(page)).toEqual(['저장하는 중입니다.', '저장했습니다. 이후 변경은 저장한 내용과 비교합니다.']);
});

test('a delete keeps its target after a failure and sends one request each time', { tag: '@mobile' }, async ({ page }) => {
  await page.addInitScript(() => {
    const original = window.setTimeout;
    window.deletes = 0;
    window.setTimeout = (callback, delay, ...rest) => {
      if (delay === 1500) window.deletes += 1;
      return original(callback, delay === 1500 ? 300 : delay, ...rest);
    };
  });
  await page.goto('/index.html#/components/dialog');
  await page.getByRole('button', { name: '선택한 프로젝트 삭제', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '프로젝트 3건을 삭제할까요?', exact: true });
  await expect(dialog.getByRole('button', { name: '취소', exact: true })).toBeFocused();
  await listen(page, 'dialog[open]');
  await twice(dialog.getByRole('button', { name: '삭제', exact: true }));
  const retry = dialog.getByRole('button', { name: '다시 시도', exact: true });
  await expect(retry).toBeFocused();
  await expect(dialog).toContainText('물류 센터 개선, 모바일 앱 개편, 분기 보고서');
  expect(await announced(page)).toEqual(['삭제하고 있습니다.', '서버에 연결할 수 없어 프로젝트 3건을 삭제하지 못했습니다. 다시 시도해주세요.']);
  expect(await page.evaluate(() => window.deletes)).toBe(1);
  await twice(retry);
  await expect(page.getByText('프로젝트 3건을 삭제했습니다. 1건이 남아 있습니다.')).toBeFocused();
  expect(await announced(page)).toEqual(['삭제하고 있습니다.']);
  expect(await page.evaluate(() => window.deletes)).toBe(2);
});
