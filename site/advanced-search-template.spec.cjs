const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// 고급 검색 템플릿(?template=advanced-search). 조회 실패와 빈 데이터의 공통 검사는 templates.spec.cjs에 있습니다.
const both = {tag: ['@mobile']};
const open = async page => {
  await page.goto('/index.html?template=advanced-search');
  await expect(page.getByRole('heading', {level: 1, name: '문의 검색'})).toBeVisible();
  await expect(result(page)).toHaveText('검색 결과 48건');
};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const result = page => page.getByRole('heading', {level: 2, name: /^검색 결과/});
const applied = page => page.getByRole('group', {name: '적용한 조건', exact: true});
const row = (page, name) => page.getByRole('group', {name, exact: true});
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const choose = async (page, scope, label, option) => {
  await scope.getByRole('combobox', {name: label}).click();
  await page.getByRole('option', {name: option, exact: true}).click();
};
const chooseMany = async (page, scope, label, options) => {
  await scope.getByRole('combobox', {name: label}).click();
  for (const option of options) await page.getByRole('option', {name: option, exact: true}).click();
  await page.keyboard.press('Escape');
};
const noOverflow = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
const audit = async page => {
  const {unexpected, incomplete} = await auditAxe(page);
  expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
};

test('conditions are checked first and change the results only when applied', both, async ({page}) => {
  await open(page);
  // The heading above the table counts the results; the table repeats the count only with its page range.
  await expect(page.getByText(/48개 항목/)).toHaveText(['1–10 / 48개 항목']);
  await button(page, '조건 추가').click();
  const first = row(page, '1번째 조건');
  await expect(first.getByRole('combobox', {name: '항목'})).toBeFocused();
  await button(page, '적용').click();
  await expect(first.getByText('값을 하나 이상 골라주세요.')).toBeVisible();
  await expect(first.getByRole('combobox', {name: '상태 값'})).toBeFocused();
  await expect(result(page)).toHaveText('검색 결과 48건');

  await chooseMany(page, first, '상태 값', ['대기']);
  await expect(page.getByText('아직 적용하지 않은 변경이 있습니다.')).toBeVisible();
  await expect(applied(page)).toContainText('없음');
  await button(page, '적용').click();
  await expect(result(page)).toHaveText('검색 결과 9건');
  await expect(applied(page)).toContainText('상태: 대기');
  await expect(page.getByText('아직 적용하지 않은 변경이 있습니다.')).toHaveCount(0);

  // The button in the only group, not '그룹 추가'.
  await button(page, '조건 추가').click();
  const second = row(page, '2번째 조건');
  await choose(page, second, '항목', '담당자');
  await chooseMany(page, second, '담당자 값', ['미지정']);
  await button(page, '적용').click();
  await expect(result(page)).toHaveText('검색 결과 5건');
  await button(page, '하나라도 (OR)').click();
  await expect(result(page)).toHaveText('검색 결과 5건');
  await button(page, '적용').click();
  await expect(result(page)).toHaveText('검색 결과 9건');
  await expect(applied(page)).toContainText('또는');

  await button(page, '담당자: 미지정 조건 빼기').click();
  await expect(second).toHaveCount(0);
  await expect(result(page)).toBeFocused();
  await button(page, '초기화').click();
  await expect(result(page)).toHaveText('검색 결과 48건');
  await expect(first).toHaveCount(0);
  await noOverflow(page);
});

test('each field type has its own operators, inputs and messages', both, async ({page}) => {
  await open(page);
  await button(page, '조건 추가').click();
  const first = row(page, '1번째 조건');
  await choose(page, first, '항목', '주문 금액');
  const amount = first.getByRole('textbox', {name: '주문 금액 값'}).or(first.getByRole('spinbutton', {name: '주문 금액 값'}));
  await amount.fill('많이');
  await button(page, '적용').click();
  // The field explains unreadable text itself; the form does not replace that message.
  await expect(amount).toBeFocused();
  await expect(amount).toHaveAttribute('aria-invalid', 'true');
  await expect(amount).toHaveValue('많이');
  await expect(first.getByText('숫자를 입력해주세요.', {exact: true})).toHaveCount(0);
  // Pressing again without a change returns to the field again.
  await button(page, '적용').click();
  await expect(amount).toBeFocused();
  await expect(result(page)).toHaveText('검색 결과 48건');

  await choose(page, first, '비교 방법', '범위');
  const end = name => first.getByRole('textbox', {name}).or(first.getByRole('spinbutton', {name}));
  await end('주문 금액 최솟값').fill('100000');
  await end('주문 금액 최댓값').fill('50000');
  await button(page, '적용').click();
  await expect(first.getByText('최솟값보다 크거나 같아야 합니다.')).toBeVisible();
  await expect(end('주문 금액 최댓값')).toBeFocused();
  await end('주문 금액 최댓값').fill('200000');
  // The value is reported as the button is pressed and the button must not move away from the click.
  await button(page, '적용').click();
  await expect(applied(page)).toContainText('주문 금액: 100,000원 ~ 200,000원');

  await choose(page, first, '항목', '접수일');
  await choose(page, first, '비교 방법', '기간');
  await button(page, '적용').click();
  await expect(first.getByText('시작일과 종료일을 모두 입력해주세요.')).toBeVisible();
  await choose(page, first, '비교 방법', '최근');
  await end('접수일 값').fill('7');
  await button(page, '적용').click();
  await expect(applied(page)).toContainText('접수일: 최근 7일');

  await choose(page, first, '항목', '제목');
  const title = first.getByRole('textbox', {name: '제목 값'});
  await title.fill('없는 문의');
  await title.press('Enter');
  await expect(result(page)).toHaveText('검색 결과 0건');
  await button(page, '조건 모두 지우기').click();
  await expect(result(page)).toHaveText('검색 결과 48건');
  await expect(result(page)).toBeFocused();
  await noOverflow(page);
});

test('a press right after typing an amount is not lost while its error goes away', both, async ({page, hasTouch}) => {
  await open(page);
  await button(page, '조건 추가').click();
  const first = row(page, '1번째 조건');
  await choose(page, first, '항목', '주문 금액');
  const amount = first.getByRole('spinbutton', {name: '주문 금액 값'}), submit = button(page, '적용');
  /** A held press on the place where the button is before the field loses focus. */
  const press = async () => {
    await submit.scrollIntoViewIfNeeded();
    const {x, y, width, height} = await submit.boundingBox();
    if (hasTouch) return page.touchscreen.tap(x + width / 2, y + height / 2);
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    await page.waitForTimeout(150);
    await page.mouse.up();
  };
  for (const [wrong, message, right, text] of [['', '숫자를 입력해주세요.', '100000', '100,000원 이상'], ['많이', null, '200000', '200,000원 이상']]) {
    await amount.fill(wrong);
    await press();
    await expect(amount).toBeFocused();
    await expect(amount).toHaveAttribute('aria-invalid', 'true');
    if (message) await expect(first.getByText(message)).toBeVisible();
    await amount.fill(right);
    await press();
    await expect(applied(page)).toContainText(`주문 금액: ${text}`);
    await expect(amount).not.toHaveAttribute('aria-invalid', 'true');
  }
});

test('groups combine their own AND and OR', both, async ({page}) => {
  await open(page);
  await button(page, '먼저 볼 문의').click();
  await expect(result(page)).toHaveText('검색 결과 6건');
  await expect(button(page, '먼저 볼 문의')).toHaveAttribute('aria-pressed', 'true');
  await expect(applied(page).getByText('또는', {exact: true})).toBeVisible();
  const groups = page.getByRole('group', {name: '그룹 조합'});
  await button(groups, '모두 (AND)').click();
  await button(page, '적용').click();
  await expect(result(page)).not.toHaveText('검색 결과 6건');
  await expect(applied(page)).toContainText('먼저 볼 문의 (바꿈)');
  await button(page, '그룹 추가').click();
  await expect(row(page, '3번째 그룹 1번째 조건').getByRole('combobox', {name: '항목'})).toBeFocused();
  await noOverflow(page);
  await button(page, '3번째 그룹 1번째 조건 삭제').click();
  await expect(button(page, '그룹 추가')).toBeFocused();
  await button(page, '2번째 그룹 삭제').click();
  await expect(groups).toHaveCount(0);
  await expect(row(page, '2번째 조건')).toBeVisible();
});

test('a named search survives a failed save and a reload and belongs to one user', both, async ({page}) => {
  await open(page);
  await button(page, '담당자 없는 새 문의').click();
  await expect(result(page)).toHaveText('검색 결과 5건');
  await button(page, '상태: 대기 조건 빼기').click();
  await situation(page, '다음 저장 실패');
  await button(page, '다른 이름으로 저장').click();
  const save = page.getByRole('dialog', {name: '조건 저장'}), name = save.getByRole('textbox', {name: /조건 이름/});
  await expect(name).toBeFocused();
  await button(save, '저장').click();
  await expect(save.getByText('조건 이름을 입력해주세요.')).toBeVisible();
  await name.fill('먼저 볼 문의');
  await button(save, '저장').click();
  await expect(save.getByRole('alert')).toContainText('입력한 내용은 그대로');
  await expect(name).toHaveValue('먼저 볼 문의');
  await button(save, '다시 저장').click();
  await expect(save.getByText(/이미 저장한 이름입니다/)).toBeVisible();
  await expect(name).toBeFocused();
  await name.fill('미지정 전체');
  await button(save, /저장$/).click();
  await expect(save).toBeHidden();
  await expect(button(page, '미지정 전체')).toHaveAttribute('aria-pressed', 'true');

  // The applied search and the edits not applied yet both come back.
  await button(page, '조건 추가').click();
  await page.reload();
  await expect(button(page, '미지정 전체')).toHaveAttribute('aria-pressed', 'true');
  await expect(applied(page)).toContainText('담당자: 미지정');
  await expect(row(page, '2번째 조건')).toBeVisible();

  await choose(page, page, '사용자', '박민재');
  await expect(button(page, '내가 맡은 문의')).toBeVisible();
  await expect(button(page, '미지정 전체')).toHaveCount(0);
  await expect(result(page)).toHaveText('검색 결과 48건');
  await choose(page, page, '사용자', '김서연');

  await button(page, '저장한 조건 4개').click();
  const drawer = page.getByRole('dialog', {name: '저장한 조건', exact: true}), star = button(drawer, '‘미지정 전체’ 즐겨찾기');
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'false');
  await expect(star).toBeFocused();
  await button(drawer, '‘미지정 전체’ 삭제').click();
  await button(page.getByRole('dialog', {name: '저장한 조건을 삭제할까요?'}), '삭제').click();
  // The notice about the removal names it too, so only the list is checked.
  await expect(button(drawer, '미지정 전체')).toHaveCount(0);
  await expect(drawer.getByRole('listitem')).toHaveCount(3);
  await expect(drawer.getByRole('heading', {name: '저장한 조건'})).toBeFocused();
  await button(drawer, '최근 환불 문의').click();
  await expect(drawer).toBeHidden();
  await expect(applied(page)).toContainText('접수일: 최근 14일');
  await page.reload();
  await expect(button(page, '저장한 조건 3개')).toBeVisible();
  await noOverflow(page);
});

test('changing a saved search and blocked browser storage', async ({page}) => {
  await open(page);
  await button(page, '담당자 없는 새 문의').click();
  await button(page, '상태: 대기 조건 빼기').click();
  await page.evaluate(() => {
    const {setItem} = Storage.prototype;
    Storage.prototype.setItem = function (...values) {
      if (this === localStorage) throw new DOMException('full', 'QuotaExceededError');
      setItem.apply(this, values);
    };
    window.allowStorage = () => { Storage.prototype.setItem = setItem; };
  });
  const update = button(page, '‘담당자 없는 새 문의’에 변경 저장');
  await update.click();
  await expect(page.getByRole('alert')).toContainText('이 브라우저에 저장할 수 없습니다');
  await expect(applied(page)).toContainText('담당자: 미지정');
  await page.evaluate(() => window.allowStorage());
  await update.click();
  await expect(update).toHaveCount(0);
  await expect(result(page)).toBeFocused();
  await expect(button(page, '담당자 없는 새 문의')).toHaveAttribute('aria-pressed', 'true');
});

test('a failed search keeps the conditions and unreadable storage is ignored', both, async ({page}) => {
  await open(page);
  await button(page, '먼저 볼 문의').click();
  await expect(result(page)).toHaveText('검색 결과 6건');
  await situation(page, '조회 실패로 다시 열기');
  await expect(page.getByRole('alert')).toContainText('문의를 불러오지 못했습니다');
  await expect(row(page, '2번째 그룹 2번째 조건')).toBeVisible();
  await button(page, '다시 조회').click();
  await expect(result(page)).toHaveText('검색 결과 6건');
  await expect(result(page)).toBeFocused();
  await page.evaluate(() => {
    for (const storage of [localStorage, sessionStorage])
      for (const key of ['seoyeon:saved', 'seoyeon:session']) storage.setItem(`idenflu-template-advanced-search:${key}`, '[{"id":1},');
  });
  await page.reload();
  await expect(result(page)).toHaveText('검색 결과 48건');
  await expect(button(page, '저장한 조건 3개')).toBeVisible();
});

const opened = page => page.locator('.adv-detail');
const titles = page => page.locator('.adv-search [data-ticket]');
/** Sorts by title, opens the second page and returns the row in the middle of it. */
const secondPage = async page => {
  await button(page, '조건 추가').click();
  await chooseMany(page, row(page, '1번째 조건'), '상태 값', ['대기', '처리 중']);
  await button(page, '적용').click();
  await expect(applied(page)).toContainText('상태: 대기, 처리 중');
  await expect(result(page)).toHaveText(/ \d+건$/);
  const total = Number((await result(page).textContent()).match(/\d+/)[0]);
  expect(total).toBeGreaterThan(13);
  const sort = page.getByRole('combobox', {name: /정렬/}).first();
  if (await sort.isVisible()) {
    await sort.click();
    await page.getByRole('option', {name: /문의/}).first().click();
  } else await page.getByRole('columnheader', {name: /문의/}).getByRole('button').first().click();
  await button(page, /다음 페이지|^다음$/).click();
  await expect(page.getByText(new RegExp(`^11–\\d+ / ${total}개 항목`))).toBeVisible();
  return {order: await titles(page).allTextContents(), target: titles(page).nth(2)};
};

test('a ticket opened from the second page returns to the same conditions, order, place and row', both, async ({page}) => {
  await open(page);
  const {order, target} = await secondPage(page), name = await target.textContent();
  // A condition being edited and an amount that cannot be read are not applied and not lost.
  await button(page, '조건 추가').click();
  const draft = row(page, '2번째 조건');
  await choose(page, draft, '항목', '주문 금액');
  const amount = draft.getByRole('spinbutton', {name: '주문 금액 값'});
  await amount.fill('많이');
  await target.focus();
  await target.evaluate(node => node.scrollIntoView({block: 'center'}));
  const top = await page.evaluate(() => scrollY);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', {level: 1, name})).toBeFocused();
  await expect(opened(page)).toContainText('문의 내용');
  await expect(result(page)).toHaveCount(0);
  await noOverflow(page);

  await button(page, '검색 결과로').press('Enter');
  await expect(target).toBeFocused();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(top - 4);
  expect(await page.evaluate(() => scrollY)).toBeLessThan(top + 4);
  expect(await titles(page).allTextContents()).toEqual(order);
  await expect(amount).toHaveValue('많이');
  await expect(applied(page)).not.toContainText('주문 금액');
  await expect(page.getByText('아직 적용하지 않은 변경이 있습니다.')).toBeVisible();

  // The browser's own back button and a reload in the detail lead to the same place.
  await target.click();
  await expect(page.getByRole('heading', {level: 1, name})).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', {level: 1, name})).toBeVisible();
  await page.goBack();
  await expect(target).toBeFocused();
  expect(await titles(page).allTextContents()).toEqual(order);

  // Applying other conditions starts at the first page; the order stays.
  await button(page, '초기화').click();
  await expect(page.getByText('1–10 / 48개 항목')).toBeVisible();
});

test('a ticket that cannot be loaded offers a retry and the way back', both, async ({page}) => {
  await open(page);
  const target = titles(page).nth(1), name = await target.textContent();
  await target.click();
  await expect(page.getByRole('heading', {level: 1, name})).toBeVisible();
  await situation(page, '조회 실패로 다시 열기');
  await expect(opened(page).getByRole('alert')).toContainText('문의를 불러오지 못했습니다');
  await button(page, '검색 결과로').click();
  await expect(target).toBeFocused();
  await target.click();
  await situation(page, '조회 실패로 다시 열기');
  await button(opened(page), '다시 조회').click();
  await expect(page.getByRole('heading', {level: 1, name})).toBeFocused();
  await expect(opened(page)).toContainText('문의 내용');
});

test('a ticket removed meanwhile leaves the focus on the next row or the result heading', both, async ({page}) => {
  await open(page);
  const names = await titles(page).allTextContents(), ids = await titles(page).evaluateAll(all => all.map(one => one.dataset.ticket));
  await titles(page).nth(1).click();
  await button(page, '다른 담당자가 삭제하게 하기').click();
  await button(page, '검색 결과로').click();
  await expect(result(page)).toHaveText('검색 결과 47건');
  await expect(page.locator(`[data-ticket="${ids[2]}"]`)).toBeFocused();
  await expect(page.getByText(`‘${names[1]}’ 문의는 조건에 맞지 않거나 삭제되어 결과에서 뺐습니다.`)).toBeVisible();

  // An address that points to the removed ticket explains itself. Example data starts over on a reload, so an unknown one is used.
  await page.goto('/index.html?template=advanced-search#tickets/Q-1');
  await page.reload();
  await expect(opened(page).getByRole('alert')).toContainText('문의를 찾을 수 없습니다');
  await button(page, '검색 결과로').click();
  await expect(result(page)).toBeFocused();

  // Wait for the new rows before removing matches until there is no row to focus.
  await button(page, '조건 추가').click();
  await choose(page, row(page, '1번째 조건'), '항목', '제목');
  const title = row(page, '1번째 조건').getByRole('textbox', {name: '제목 값'});
  await title.fill(names[0]);
  await title.press('Enter');
  await expect(applied(page)).toContainText(names[0]);
  await expect(titles(page).first()).toHaveText(names[0]);
  for (let left = await titles(page).count(); left > 0; left -= 1) {
    await titles(page).first().click();
    await button(page, '다른 담당자가 삭제하게 하기').click();
    await button(page, '검색 결과로').click();
    await expect(result(page)).toHaveText(`검색 결과 ${left - 1}건`);
  }
  await expect(result(page)).toBeFocused();
});

test('conditions, errors and saved searches pass axe in each theme', {tag: ['@theme', '@mobile']}, async ({page}) => {
  await open(page);
  await button(page, '먼저 볼 문의').click();
  await expect(result(page)).toHaveText('검색 결과 6건');
  await button(page, '그룹 추가').click();
  await button(page, '적용').click();
  await expect(page.getByText('값을 하나 이상 골라주세요.')).toBeVisible();
  await audit(page);
  await noOverflow(page);
  await button(page, '저장한 조건 3개').click();
  await expect(page.getByRole('dialog', {name: '저장한 조건', exact: true})).toBeVisible();
  await audit(page);
  await page.keyboard.press('Escape');
  await titles(page).first().click();
  await expect(opened(page)).toContainText('문의 내용');
  await audit(page);
});
