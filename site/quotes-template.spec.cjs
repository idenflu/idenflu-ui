const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// The quotes template as a standalone screen (?template=quotes). Amounts are covered by tests/quotes.test.mjs.
const both = {tag: ['@mobile']};
const all = {tag: ['@mobile', '@theme']};
const open = async page => {
  await page.goto('/index.html?template=quotes');
  await expect(count(page, '전체 3건')).toBeVisible();
};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const title = (page, name) => page.getByRole('heading', {level: 1, name, exact: true});
const count = (page, name) => page.getByRole('heading', {level: 2, name, exact: true});
const text = (scope, name) => scope.getByRole('textbox', {name});
const menu = (page, name) => button(page.getByRole('navigation', {name: '주요 메뉴'}), name).click();
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const choose = async (page, label, option) => {
  await page.getByRole('combobox', {name: label}).click();
  await page.getByRole('option', {name: option}).click();
};
const line = (page, index) => page.getByRole('group', {name: `${index}번째 품목`, exact: true});
const number = (scope, label) => scope.getByLabel(label).and(scope.locator('input:not([type="hidden"])'));
const totals = (page, name) => page.getByRole('region', {name: '견적 금액'}).locator('dl > div').filter({hasText: name}).locator('dd');
const paper = page => page.getByRole('article', {name: '견적서'});
const noOverflow = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
const audit = async page => {
  const {unexpected, incomplete} = await auditAxe(page);
  expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
  await noOverflow(page);
};

test('quotes: errors, exact amounts, a failed issue and printing', both, async ({page}) => {
  await page.addInitScript(() => { window.printed = 0; window.print = () => { window.printed += 1; }; });
  await open(page);
  await button(page, '새 견적').click();
  await expect(text(page, /견적 이름/)).toBeFocused();
  await button(page, '견적서 확인').click();
  for (const message of ['견적 이름을 입력해주세요.', '거래처를 골라주세요.', '받는 사람을 입력해주세요.', '품목을 입력해주세요.', '단가를 입력해주세요.'])
    await expect(page.getByText(message)).toBeVisible();
  await expect(text(page, /견적 이름/)).toBeFocused();
  await text(page, /견적 이름/).fill('사무용 의자');
  await choose(page, /거래처/, /바른오피스/);
  await expect(text(page, /받는 사람/)).toHaveValue('정우석 과장');
  await text(line(page, 1), /품목/).fill('메시 의자');
  await number(line(page, 1), /수량/).fill('3');
  await number(line(page, 1), /단가/).fill('3335');
  await number(line(page, 1), /할인율/).fill('10');
  await page.keyboard.press('Tab');
  for (const [name, value] of [['품목 금액', '10,005원'], ['품목 할인', '-1,000원'], ['공급가액', '9,005원'], ['세액', '900원'], ['합계', '9,905원']])
    await expect(totals(page, name)).toHaveText(value);
  await page.getByRole('radio', {name: '부가세 포함'}).check();
  await expect(totals(page, '세액')).toHaveText('818원');
  await expect(totals(page, '합계')).toHaveText('9,005원');
  await page.getByRole('radio', {name: '면세'}).check();
  await expect(totals(page, '세액')).toHaveText('0원');
  await page.getByRole('radio', {name: '부가세 별도'}).check();

  await button(page, '품목 추가').click();
  await expect(text(line(page, 2), /품목/)).toBeFocused();
  await button(page, '2번째 품목 삭제').click();
  await expect(button(page, '품목 추가')).toBeFocused();

  await number(page, /추가 할인/).fill('9006');
  await button(page, '견적서 확인').click();
  await expect(page.getByText('할인할 수 있는 금액은 9,005원까지입니다.')).toBeVisible();
  await expect(number(page, /추가 할인/)).toBeFocused();
  // The value is reported while the button is pressed. The error may only leave after the click.
  await number(page, /추가 할인/).fill('5');
  await button(page, '견적서 확인').click();
  await expect(title(page, '견적서 확인')).toBeFocused();
  await expect(paper(page)).toContainText('금 구천구백원정');
  await expect(paper(page)).toContainText('발행 전 확인용');
  await button(page, '계속 수정').click();
  await expect(button(page, '견적서 확인')).toBeFocused();
  await page.keyboard.press('Enter');

  await situation(page, '다음 저장 실패');
  await button(page, '발행').click();
  await expect(page.getByRole('alert').filter({hasText: '작성한 내용은 그대로'})).toBeVisible();
  await expect(paper(page)).toBeVisible();
  await button(page, '발행').click();
  await expect(title(page, '사무용 의자')).toBeFocused();
  await expect(paper(page)).toContainText('Q-1043');
  await noOverflow(page);
  await button(page, '인쇄 · PDF 저장').click();
  expect(await page.evaluate(() => window.printed)).toBe(1);
  await button(page, '목록으로').click();
  await expect(button(page, '사무용 의자')).toBeFocused();
  await expect(count(page, '전체 4건')).toBeVisible();
});

test('quotes: a draft continues, a rejection returns to its field and leaving asks first', both, async ({page}) => {
  await open(page);
  await button(page, '창고 무선망 증설').click();
  const price = number(line(page, 2), /단가/);
  // Text that is no number keeps the last value, so nothing may be saved.
  await price.fill('팔만');
  await button(page, '임시 저장').click();
  await expect(price).toBeFocused();
  await expect(page.getByText('저장하지 않은 변경 있음')).toHaveCount(0);
  await price.fill('80000');
  await situation(page, '다음 저장 실패');
  await button(page, '임시 저장').click();
  await expect(page.getByRole('alert').filter({hasText: '입력한 내용은 그대로'})).toBeVisible();
  await expect(price).toHaveValue('80,000');
  await button(page, '임시 저장').click();
  await expect(page.getByText('저장됨', {exact: true})).toBeVisible();
  await expect(totals(page, '합계')).toHaveText('3,769,920원');

  await text(page, /견적일/).fill('2020-01-01');
  await text(page, /유효기한/).fill('2020-01-31');
  await button(page, '견적서 확인').click();
  await button(page, '발행').click();
  await expect(page.getByText(/유효기한이 이미 지났습니다/)).toBeVisible();
  await expect(text(page, /유효기한/)).toBeFocused();
  await menu(page, '거래처');
  await button(page, '계속 작성').click();
  await expect(text(page, /유효기한/)).toHaveValue('2020-01-31');
  await button(page, '목록으로').click();
  await button(page, '버리기').click();
  await expect(button(page, '창고 무선망 증설')).toBeFocused();
  await button(page, '창고 무선망 증설').click();
  await expect(price).toHaveValue('80,000');
  await expect(text(page, /유효기한/)).not.toHaveValue('2020-01-31');
  await button(page, '목록으로').click();
  await button(page, '창고 무선망 증설 삭제').click();
  await button(page.getByRole('dialog'), '삭제').click();
  await expect(count(page, '전체 2건')).toBeFocused();
});

test('quotes: a customer is added while writing and an issued quote keeps the earlier name', both, async ({page}) => {
  await open(page);
  await button(page, '새 견적').click();
  await button(page, '새 거래처 등록').click();
  const dialog = page.getByRole('dialog', {name: '거래처 등록'});
  await expect(text(dialog, /거래처 이름/)).toBeFocused();
  await text(dialog, /거래처 이름/).fill('한빛상사');
  await text(dialog, /사업자등록번호/).fill('0000000012');
  await text(dialog, /담당자/).fill('이도현');
  await button(dialog, '등록').click();
  await expect(dialog.getByText('바른오피스에서 이미 쓰는 사업자등록번호입니다.')).toBeVisible();
  await expect(text(dialog, /사업자등록번호/)).toBeFocused();
  await text(dialog, /사업자등록번호/).fill('0000000099');
  await button(dialog, '등록').click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('combobox', {name: /거래처/})).toHaveValue('한빛상사');
  await expect(text(page, /받는 사람/)).toHaveValue('이도현');
  await expect(button(page, '새 거래처 등록')).toBeFocused();

  await menu(page, '거래처');
  await button(page, '버리기').click();
  await expect(page.getByText('000-00-00099')).toBeVisible();
  await button(page, '바른오피스 수정').click();
  await text(page.getByRole('dialog'), /거래처 이름/).fill('바른가구');
  await button(page.getByRole('dialog'), '저장').click();
  await expect(button(page, '바른가구 수정')).toBeVisible();
  await menu(page, '견적서');
  await button(page, '회의실 화상 장비').click();
  await expect(paper(page)).toContainText('바른오피스');
  await expect(paper(page)).not.toContainText('바른가구');
  await button(page, '복사해서 새로 작성').click();
  await expect(title(page, '새 견적')).toBeVisible();
  await expect(page.getByRole('combobox', {name: /거래처/})).toHaveValue('바른가구');
  await expect(number(line(page, 1), /단가/)).toHaveValue('890,000');
});

test('quotes: the keyboard alone fills in and checks a quote', async ({page}) => {
  await open(page);
  await button(page, '새 견적').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.type('키보드 견적');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.type('늘봄');
  await page.keyboard.press('Enter');
  await expect(text(page, /받는 사람/)).toHaveValue('김나래 실장');
  await text(line(page, 1), /품목/).focus();
  await page.keyboard.type('점검');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(number(line(page, 1), /수량/)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await number(line(page, 1), /단가/).focus();
  await page.keyboard.type('50000');
  // Enter in a number confirms it and stays there; in a text field it checks the quote.
  await page.keyboard.press('Enter');
  await expect(totals(page, '합계')).toHaveText('110,000원');
  await text(line(page, 1), /품목/).focus();
  await page.keyboard.press('Enter');
  await expect(title(page, '견적서 확인')).toBeFocused();
  await expect(paper(page)).toContainText('110,000원');
});

test('quotes: paper has only the quote, in light colors and on whole pages', all, async ({page}) => {
  await open(page);
  await button(page, '회의실 화상 장비').click();
  await expect(title(page, '회의실 화상 장비')).toBeFocused();
  const screenTitle = await page.title();
  const names = await page.evaluate(() => {
    window.dispatchEvent(new Event('beforeprint'));
    const name = document.title;
    window.dispatchEvent(new Event('afterprint'));
    return [name, document.title];
  });
  expect(names).toEqual(['견적서_Q-1041_바른오피스', screenTitle]);
  await situation(page, '다음 저장 실패'); // Shows a toast, which must not reach the paper.
  await expect(page.getByText(/한 번 실패합니다/)).toBeVisible();

  await page.emulateMedia({media: 'print'});
  await page.setViewportSize({width: 680, height: 980});
  await expect(paper(page)).toBeVisible();
  await expect(page.locator('.app-header')).toBeHidden();
  await expect(title(page, '회의실 화상 장비')).toBeHidden();
  await expect(page.getByText(/한 번 실패합니다/)).toBeHidden();
  await expect(paper(page).getByRole('columnheader')).toHaveText(['품목', '수량', '단가', '할인', '금액']);
  await expect(paper(page).getByText('합계', {exact: true}).locator('xpath=following-sibling::dd')).toHaveText('4,190,560원');
  expect(await paper(page).evaluate(element => {
    const luminance = value => { const [r, g, b] = value.match(/[\d.]+/g).map(Number); return (r + g + b) / 3; };
    const style = getComputedStyle(element);
    return [luminance(style.color) < 60, luminance(style.backgroundColor) > 240, getComputedStyle(document.documentElement).colorScheme];
  })).toEqual([true, true, 'light']);
  await noOverflow(page);
  const pages = async () => (await page.pdf({preferCSSPageSize: true})).toString('latin1').match(/\/Type\s*\/Page\b/g).length;
  expect(await pages()).toBe(1);
  // A long quote runs on to further pages and leaves no empty one behind.
  await paper(page).locator('tbody').evaluate(body => {
    const row = body.rows[0];
    for (let count = 0; count < 40; count += 1) body.append(row.cloneNode(true));
  });
  expect(await pages()).toBe(3);
});

test('quotes: loading errors, empty data and axe in each theme', all, async ({page}) => {
  await open(page);
  await audit(page);
  await button(page, '창고 무선망 증설').click();
  await expect(title(page, '견적 작성')).toBeVisible();
  await audit(page);
  await button(page, '견적서 확인').click();
  await expect(page.getByText('단가를 입력해주세요.')).toBeVisible();
  await audit(page);
  await button(page, '목록으로').click();
  await button(page, '회의실 화상 장비').click();
  await expect(paper(page)).toBeVisible();
  await audit(page);
  await menu(page, '거래처');
  await button(page, '거래처 등록').click();
  await button(page.getByRole('dialog'), '등록').click();
  await expect(page.getByText('거래처 이름을 입력해주세요.')).toBeVisible();
  await audit(page);
  await button(page.getByRole('dialog'), '취소').click();
  await situation(page, '조회 실패로 다시 열기');
  await expect(page.getByRole('alert')).toContainText('거래처를 불러오지 못했습니다');
  await audit(page);
  await button(page, '다시 조회').click();
  await expect(count(page, '등록한 거래처 3곳')).toBeVisible();
  await situation(page, '데이터 없이 시작');
  await expect(page.getByText('등록한 거래처가 없습니다')).toBeVisible();
  await audit(page);
  await menu(page, '견적서');
  await expect(page.getByText('작성한 견적서가 없습니다')).toBeVisible();
  await audit(page);
  await button(page, '새 견적').click();
  await expect(page.getByText(/먼저 거래처를 등록해주세요/)).toBeVisible();
  await situation(page, '처음 데이터로 되돌리기');
  await expect(count(page, '전체 3건')).toBeVisible();
});
