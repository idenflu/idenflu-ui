const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// The assets template as a standalone screen (?template=assets).
const both = {tag: ['@mobile']};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const dialog = (page, name) => page.getByRole('dialog', {name, exact: true});
const count = (page, name) => page.getByRole('heading', {level: 2, name, exact: true});
const open = async page => {
  await page.goto('/index.html?template=assets');
  await expect(count(page, '보유 중 12개')).toBeVisible();
};
const menu = (page, name) => button(page.getByRole('navigation', {name: '주요 메뉴'}), name).click();
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const choose = async (page, scope, label, option) => {
  await scope.getByRole('combobox', {name: label}).click();
  await page.getByRole('option', {name: option, exact: typeof option === 'string'}).click();
};
/** Rows and cards both keep the number next to the name that opens the asset. */
const asset = (page, id) => page.locator('.app-text-button').and(page.locator(`:has(+ .app-sub:text-is("${id}"))`));
const openAsset = async (page, id, name) => {
  await asset(page, id).click();
  const drawer = dialog(page, `${id} ${name}`);
  await expect(drawer.getByRole('heading', {name: '현재 상태'})).toBeVisible();
  return drawer;
};
const filter = (page, name) => choose(page, page, '자산 상태', new RegExp(`^${name}`));
const noOverflow = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

test('assets: a registered asset is lent once, returned and lent again', both, async ({page}) => {
  await open(page);
  await button(page, '자산 등록').click();
  const register = dialog(page, '자산 등록');
  await button(register, '등록').click();
  await expect(register.getByText('자산 이름을 입력해주세요.')).toBeVisible();
  await expect(register.getByRole('textbox', {name: /자산 이름/})).toBeFocused();
  await register.getByRole('textbox', {name: /자산 이름/}).fill('그램 17');
  await choose(page, register, /분류/, '노트북');
  // The serial number of NB-0231.
  await register.getByRole('textbox', {name: /시리얼 번호/}).fill('sn23757');
  await button(register, '등록').click();
  await expect(register.getByText('이미 NB-0231로 등록한 시리얼 번호입니다.')).toBeVisible();
  await expect(register.getByRole('textbox', {name: /시리얼 번호/})).toBeFocused();
  await register.getByRole('textbox', {name: /시리얼 번호/}).fill('SN99001');
  await button(register, '등록').click();
  await expect(register).toBeHidden();
  await expect(count(page, '보유 중 13개')).toBeVisible();

  const drawer = await openAsset(page, 'NB-0235', '그램 17');
  // Lent with the keyboard, after one failure that keeps what was chosen.
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await situation(page, '다음 저장 실패');
  await openAsset(page, 'NB-0235', '그램 17');
  await button(drawer, '대여').press('Enter');
  const lend = dialog(page, 'NB-0235 대여');
  await button(lend, '대여').press('Enter');
  await expect(lend.getByText('사용할 사람을 골라주세요.')).toBeVisible();
  await expect(lend.getByRole('combobox', {name: /사용할 사람/})).toBeFocused();
  await choose(page, lend, /사용할 사람/, '윤지호');
  await button(lend, '대여').click();
  await expect(lend.getByRole('alert')).toContainText('입력한 내용은 그대로');
  await expect(lend.getByRole('combobox', {name: /사용할 사람/})).toContainText('윤지호');
  await button(lend, '대여').click();
  await expect(lend).toBeHidden();
  await expect(drawer.getByRole('heading', {name: '현재 상태'})).toBeFocused();
  await expect(drawer.getByText('대여 중', {exact: true})).toBeVisible();
  await expect(drawer.getByText(/^윤지호님에게 대여/)).toBeVisible();
  // It cannot be lent twice, and it has to come back before it is disposed of.
  await expect(button(drawer, '대여')).toHaveCount(0);
  await expect(button(drawer, '폐기')).toHaveCount(0);

  await button(drawer, '반납').click();
  const giveBack = dialog(page, 'NB-0235 반납');
  await choose(page, giveBack, /보관 장소/, '판교 창고');
  await button(giveBack, '반납 처리').click();
  await expect(giveBack).toBeHidden();
  await expect(drawer.getByText('대여 가능', {exact: true})).toBeVisible();
  await button(drawer, '대여').click();
  await choose(page, lend, /사용할 사람/, '한서진');
  await button(lend, '대여').click();
  await expect(drawer.getByRole('heading', {name: '이력 4건'})).toBeVisible();
  await noOverflow(page);
});

test('assets: a loan made meanwhile by a colleague is not overwritten', both, async ({page}) => {
  await open(page);
  const drawer = await openAsset(page, 'NB-0232', '맥북 프로 14');
  await button(drawer, '다른 담당자가 대여하게 하기').click();
  await button(drawer, '대여').click();
  const lend = dialog(page, 'NB-0232 대여');
  await choose(page, lend, /사용할 사람/, '이도현');
  await button(lend, '대여').click();
  await expect(lend.getByRole('alert')).toContainText('박민재님이 먼저 처리했습니다. 지금 장부에는 ‘최하늘 사용 중’');
  await button(lend, '취소').click();
  await button(dialog(page, '입력한 내용을 버릴까요?'), '버리기').click();
  await expect(drawer.getByText('최하늘', {exact: true})).toBeVisible();
  await expect(drawer.getByText(/이도현/)).toHaveCount(0);
  await expect(button(drawer, '반납')).toBeVisible();
});

test('assets: a stocktake records why an asset differs and holds it until it is settled', both, async ({page}) => {
  await open(page);
  await menu(page, '실사');
  await expect(page.getByText('12개 중 0개 확인 · 불일치 0개')).toBeVisible();
  await button(page, '실사 완료').click();
  await expect(page.getByRole('alert')).toContainText('확인하지 않은 자산이 12개');

  // A failed check stays on its own row; the next row gets the focus after it is saved.
  await situation(page, '다음 저장 실패');
  await button(page, 'NB-0231 일치').press('Enter');
  await expect(page.getByRole('listitem').filter({hasText: 'NB-0231'}).getByRole('alert')).toContainText('확인 결과는 저장되지 않았습니다');
  await button(page, 'NB-0231 일치').press('Enter');
  await expect(button(page, 'NB-0231 일치')).toHaveCount(0);
  await expect(button(page, 'NB-0232 일치')).toBeFocused();

  await button(page, 'NB-0232 불일치 기록').click();
  const record = dialog(page, 'NB-0232 불일치 기록');
  await expect(record.getByText('장부에는 ‘본사 비품실 보관’으로 적혀 있습니다.')).toBeVisible();
  await button(record, '기록').click();
  await expect(record.getByText('확인한 내용과 사유를 적어주세요.')).toBeVisible();
  await choose(page, record, /장부와 다른 점/, '보관 장소가 다름');
  await record.getByRole('textbox', {name: /확인 내용과 사유/}).fill('판교 창고에서 발견. 이동 기록 누락.');
  await button(record, '기록').click();
  await expect(record).toBeHidden();
  await expect(page.getByText('12개 중 2개 확인 · 불일치 1개')).toBeVisible();
  await expect(button(page, 'NB-0233 일치')).toBeFocused();
  for (let left = 10; left > 0; left -= 1) {
    await page.keyboard.press('Enter');
    await expect(page.getByText(`12개 중 ${13 - left}개 확인 · 불일치 1개`)).toBeVisible();
  }
  await expect(page.getByRole('heading', {level: 2, name: /정기 실사/})).toBeFocused();
  await button(page, '실사 완료').click();
  await button(dialog(page, '실사를 완료할까요?'), '실사 완료').click();
  await expect(page.getByText(/불일치 1개를 자산 목록의/)).toBeVisible();
  await expect(page.getByText('보관 장소가 다름 · 판교 창고에서 발견. 이동 기록 누락.')).toBeVisible();

  // Until someone settles it, the asset cannot be lent.
  await menu(page, '자산');
  await filter(page, '확인 필요');
  const drawer = await openAsset(page, 'NB-0232', '맥북 프로 14');
  await expect(button(drawer, '대여')).toHaveCount(0);
  await button(drawer, '장부 정리').click();
  const settle = dialog(page, 'NB-0232 장부 정리');
  await choose(page, settle, /보관 장소/, '판교 창고');
  await settle.getByRole('textbox', {name: /정리한 내용/}).fill('보관 장소를 판교 창고로 변경');
  await button(settle, '정리 완료').click();
  await expect(settle).toBeHidden();
  await expect(button(drawer, '대여')).toBeVisible();
  await expect(drawer.getByText('판교 창고', {exact: true})).toBeVisible();
  await expect(drawer.getByRole('heading', {name: '이력 3건'})).toBeVisible();
  // Its row has left this list, so the focus goes to the heading.
  await button(drawer, '자산 정보 닫기').click();
  await expect(count(page, '확인 필요 0개')).toBeFocused();
  await noOverflow(page);
});

test('assets: disposal shows its result first, survives cancel and failure, and keeps the history', both, async ({page}) => {
  await open(page);
  const drawer = await openAsset(page, 'TB-0053', '아이패드 에어');
  await button(drawer, '폐기').click();
  const dispose = dialog(page, '자산을 폐기할까요?');
  await expect(dispose).toContainText('TB-0053 아이패드 에어');
  await expect(dispose).toContainText('되돌릴 수 없습니다. 자산 번호와 이력은 남습니다.');
  await button(dispose, '취소').click();
  await expect(dispose).toBeHidden();
  await expect(drawer.getByText('대여 가능', {exact: true})).toBeVisible();
  await button(drawer, '자산 정보 닫기').click();
  await expect(asset(page, 'TB-0053')).toBeFocused();

  await situation(page, '다음 저장 실패');
  await openAsset(page, 'TB-0053', '아이패드 에어');
  await button(drawer, '폐기').click();
  // Lost is only for an asset a stocktake could not find.
  await choose(page, dispose, /폐기 사유/, '분실');
  await dispose.getByRole('textbox', {name: /처리 내용/}).fill('화면 파손으로 수리 불가. 초기화 확인.');
  await button(dispose, '폐기').click();
  await expect(dispose.getByText('분실은 실사에서 찾지 못한 자산에만 고를 수 있습니다.')).toBeVisible();
  await choose(page, dispose, /폐기 사유/, '고장으로 수리 불가');
  await button(dispose, '폐기').click();
  await expect(dispose.getByRole('alert')).toContainText('입력한 내용은 그대로');
  await expect(drawer.getByText('대여 가능', {exact: true})).toBeVisible();
  await button(dispose, '폐기').click();
  await expect(dispose).toBeHidden();
  await expect(drawer.getByText('고장으로 수리 불가', {exact: true})).toBeVisible();
  await expect(button(drawer, '대여')).toHaveCount(0);
  await button(drawer, '자산 정보 닫기').click();
  await expect(count(page, '보유 중 11개')).toBeFocused();
  await filter(page, '폐기');
  await expect(count(page, '폐기 2개')).toBeVisible();
  await openAsset(page, 'TB-0053', '아이패드 에어');
  await expect(drawer.getByRole('heading', {name: '이력 2건'})).toBeVisible();
  await page.keyboard.press('Escape');
  // It also leaves the stocktake that is under way.
  await menu(page, '실사');
  await expect(page.getByText('11개 중 0개 확인 · 불일치 0개')).toBeVisible();
});

test('assets: loading errors, empty data and axe in each theme', {tag: ['@theme', '@mobile']}, async ({page}) => {
  const settled = node => node.evaluate(one => one.getAnimations({subtree: true}).filter(item => item.playState === 'running').length);
  const audit = async () => {
    // Colors still in transition would be measured halfway.
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter(item => item.playState === 'running').length)).toBe(0);
    const {unexpected, incomplete} = await auditAxe(page);
    expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
    await noOverflow(page);
  };
  await open(page);
  await audit();
  const drawer = await openAsset(page, 'NB-0233', '그램 16');
  await expect.poll(() => settled(drawer)).toBe(0);
  await audit();
  await button(drawer, '반납').click();
  const giveBack = dialog(page, 'NB-0233 반납');
  await giveBack.getByRole('radio', {name: '파손됨'}).check();
  await button(giveBack, '반납 처리').click();
  await expect(giveBack.getByText('파손된 부위와 상태를 적어주세요.')).toBeVisible();
  await expect.poll(() => settled(giveBack)).toBe(0);
  await audit();
  await giveBack.getByRole('textbox', {name: /확인 내용/}).fill('모서리 깨짐');
  await button(giveBack, '반납 처리').click();
  await expect(drawer.getByText('파손됨', {exact: true})).toBeVisible();
  await expect.poll(() => settled(drawer)).toBe(0);
  await audit();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await menu(page, '실사');
  await audit();
  await situation(page, '조회 실패로 다시 열기');
  await expect(page.getByRole('alert')).toContainText('자산을 불러오지 못했습니다');
  await button(page, '다시 조회').click();
  await expect(page.getByText('12개 중 0개 확인 · 불일치 0개')).toBeVisible();
  await situation(page, '데이터 없이 시작');
  await expect(page.getByRole('heading', {name: '시작한 실사가 없습니다'})).toBeVisible();
  await menu(page, '자산');
  await button(page, '첫 자산 등록').click();
  await expect(dialog(page, '자산 등록')).toBeVisible();
});
