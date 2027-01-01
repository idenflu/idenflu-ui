const {test, expect} = require('@playwright/test');
const {readFile} = require('node:fs/promises');
const {auditAxe} = require('../tests/axe.cjs');

// The templates as standalone screens (?template=<id>) and the document that offers them.
// Each new flow has its own <id>-template.spec.cjs. The files of the downloaded projects are covered by tests/templates.test.mjs.
const titles = require('./template-titles.cjs');
const ids = Object.keys(titles);
const interactive = {tag: ['@mobile', '@theme']};
async function auditState(page, options) {
  // A dialog or an error may have just appeared. Measure its final colors.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled(document.getAnimations()
      .filter(animation => animation.effect?.getComputedTiming().endTime < Infinity)
      .map(animation => animation.finished));
  });
  const {unexpected, incomplete} = await auditAxe(page, options);
  expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
}
const both = {tag: ['@mobile']};
const narrow = page => page.viewportSize().width <= 720;
const open = async (page, id) => {
  await page.goto(`/index.html?template=${id}`);
  await expect(page.getByRole('heading', {level: 1})).toBeVisible();
};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const dialog = (page, name) => page.getByRole('dialog', {name});
const menu = (page, name) => button(page.getByRole('navigation', {name: '주요 메뉴'}), name).click();
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const choose = async (page, scope, label, option) => {
  await scope.getByRole('combobox', {name: label}).click();
  await page.getByRole('option', {name: option}).click();
};
const noOverflow = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

test('dashboard: a rejection survives an error and focus moves to the list', interactive, async ({page}) => {
  await open(page, 'dashboard');
  await menu(page, '승인 요청');
  await situation(page, '다음 저장 실패');
  await button(page, / 반려$/).first().click();
  const reject = dialog(page, '요청 반려'), reason = reject.getByRole('textbox'), submit = button(reject, '반려');
  await submit.click();
  await expect(reason).toBeFocused();
  await reason.fill('영수증이 없습니다');
  await submit.click();
  await expect(reject.getByRole('alert')).toBeVisible();
  await expect(reason).toHaveValue('영수증이 없습니다');
  await auditState(page);
  await submit.click();
  await expect(reject).toBeHidden();
  const title = page.getByRole('heading', {name: '기다리는 요청 3건'});
  await expect(title).toBeFocused();
  await button(page, / 승인$/).first().click();
  await expect(page.getByRole('heading', {name: '기다리는 요청 2건'})).toBeFocused();
  await page.getByText('처리 완료', {exact: true}).click();
  await expect(page.getByText('반려 사유: 영수증이 없습니다')).toBeVisible();
  // The overview counts the same requests.
  await menu(page, '현황');
  await expect(page.getByText('기다리는 요청 2건')).toBeVisible();
  await page.getByText('최근 4주', {exact: true}).click();
  await button(page, '강남점').click();
  await expect(dialog(page, '강남점').getByText('많이 팔린 메뉴')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button(page, '강남점')).toBeFocused();
  await noOverflow(page);
});

test('members: inviting, moving several members and the last administrator', interactive, async ({page}) => {
  await open(page, 'members');
  if (narrow(page)) await expect(page.getByRole('combobox', {name: '조직', exact: true})).toHaveValue('한결제작소');
  await button(page, '구성원 초대').click();
  const invite = dialog(page, '구성원 초대'), email = invite.getByRole('textbox', {name: /이메일/});
  await invite.getByRole('textbox', {name: /이름/}).fill('홍길동');
  await page.keyboard.press('Escape');
  await button(page, '계속 작성').click();
  await email.fill('seoyeon.kim@hangyeol.example');
  await button(invite, '초대 보내기').click();
  await expect(invite.getByText('이미 등록된 이메일입니다.')).toBeVisible();
  await expect(email).toBeFocused();
  await auditState(page);
  await email.fill('gildong@hangyeol.example');
  await button(invite, '초대 보내기').click();
  await expect(invite).toBeHidden();
  await expect(button(page, '구성원 초대')).toBeFocused();
  await expect(page.getByText('37개 항목').first()).toBeVisible();

  await page.getByRole('checkbox', {name: /강민재/}).check();
  await page.getByRole('checkbox', {name: /고은찬/}).check();
  await button(page, '조직 이동').click();
  const move = dialog(page, '조직 이동');
  await button(move, '2명 이동').click();
  await expect(move.getByRole('combobox')).toBeFocused();
  // A parent organization can hold members too.
  await choose(page, move, /옮길 조직/, /^사업본부/);
  await button(move, '2명 이동').click();
  await expect(move).toBeHidden();
  await expect(page.getByRole('heading', {name: '한결제작소'})).toBeFocused();

  await page.getByRole('checkbox', {name: /김서연/}).check();
  await button(page, '이용 중지').click();
  await button(dialog(page, /이용을 중지/), '이용 중지').click();
  await expect(page.getByRole('alert')).toContainText('전체 관리자가 한 명 이상');
  await noOverflow(page);
});

test('orders: a shortage leaves its orders selected until stock arrives', interactive, async ({page}) => {
  await open(page, 'orders');
  const heading = name => page.getByRole('heading', {level: 2, name});
  const ready = page.getByText('출고 준비', {exact: true}).first();
  await expect(ready).toHaveCSS('color', await page.locator('body').evaluate(el => getComputedStyle(el).color));
  await page.getByRole('checkbox', {name: /전체 선택/}).first().check();
  await button(page, /건 출고$/).click();
  const shortage = page.getByRole('alert').filter({hasText: '출고하지 못한 주문 2건'});
  await expect(shortage).toContainText('접이식 북스탠드 1개 부족');
  await expect(heading('출고 준비 2건')).toBeVisible();
  await button(shortage, '부족한 재고 보기').click();
  await expect(page.getByRole('checkbox', {name: '부족한 상품만'})).toBeChecked();
  for (const name of ['접이식 북스탠드', '무선 충전 독서등']) {
    await button(page, `${name} 입고`).click();
    const receive = dialog(page, '입고 등록'), quantity = receive.locator('input').first();
    await button(receive, '입고').click();
    await expect(quantity).toBeFocused();
    await auditState(page);
    await quantity.fill('30');
    await button(receive, '입고').click();
    await expect(receive).toBeHidden();
    await expect(heading(/부족한 상품/)).toBeFocused();
  }
  await menu(page, '주문');
  // The two orders are still selected, so the reader does not look for them again.
  await button(page, '2건 출고').click();
  await expect(heading('출고 준비 0건')).toBeFocused();
  // Cancelling a shipped order returns its stock and leaves a record.
  if (narrow(page)) await choose(page, page, /주문 상태/, /출고 완료/);
  else await page.getByText(/^출고 완료 \d+$/).click();
  await button(page, /^O-/).first().click();
  await button(dialog(page, / 주문$/), '주문 취소').click();
  const cancel = dialog(page, /주문 취소$/);
  await choose(page, cancel, /취소 사유/, '주소 오류');
  await button(cancel, '주문 취소').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(heading(/출고 완료/)).toBeFocused();
  await menu(page, '입출고 이력');
  await expect(page.getByText(/출고 취소$/).first()).toBeVisible();
  await noOverflow(page);
});

for (const viewport of [{width: 1280, height: 900}, {width: 320, height: 740}]) {
  test(`orders: only the order that failed is tried again after stock arrives, by keyboard at ${viewport.width}px`, async ({page}) => {
    await page.setViewportSize(viewport);
    await open(page, 'orders');
    const heading = name => page.getByRole('heading', {level: 2, name});
    const pick = id => page.getByRole('checkbox', {name: new RegExp(id)});
    const receive = async (name, amount) => {
      await button(page, `${name} 입고`).press('Enter');
      const box = dialog(page, '입고 등록');
      await expect(box.locator('input').first()).toBeFocused();
      await page.keyboard.type(String(amount));
      await button(box, '입고').press('Enter');
      await expect(box).toBeHidden();
    };
    const goTo = name => button(page.getByRole('navigation', {name: '주요 메뉴'}), name).press('Enter');
    for (const id of ['O-26114', 'O-26110']) await pick(id).press('Space');
    await button(page, '2건 출고').press('Enter');
    await expect(heading('출고 준비 6건')).toBeFocused();
    await expect(page.getByRole('alert')).toContainText('O-26110: 접이식 북스탠드 1개 부족');
    await button(page, '부족한 재고 보기').press('Enter');
    await receive('접이식 북스탠드', 30);
    await goTo('주문');
    await expect(pick('O-26110')).toBeChecked();
    await expect(page.getByRole('checkbox', {checked: true})).toHaveCount(1);
    await expect(page.getByText(/개 부족/)).toHaveCount(0);
    await expect(page.getByText('지금 재고로 다시 출고할 수 있는 주문 1건: O-26110')).toBeVisible();
    await button(page, '1건 출고').press('Enter');
    await expect(heading('출고 준비 5건')).toBeFocused();
    await expect(page.getByText(/출고할 수 있는 주문/)).toHaveCount(0);
    await noOverflow(page);
    // Each product of the two orders left one record, and no other order was touched.
    await goTo('입출고 이력');
    await expect(page.getByText('O-26110 출고', {exact: true})).toHaveCount(1);
    await expect(page.getByText('O-26114 출고', {exact: true})).toHaveCount(2);
    for (const id of ['O-26113', 'O-26112', 'O-26111', 'O-26109', 'O-26108']) await expect(page.getByText(`${id} 출고`, {exact: true})).toHaveCount(0);
  });
}

test('orders: a partial delivery leaves the exact shortage, and a cancelled order is not tried again', async ({page}) => {
  await open(page, 'orders');
  const heading = name => page.getByRole('heading', {level: 2, name});
  await page.getByRole('checkbox', {name: /전체 선택/}).first().check();
  await button(page, /건 출고$/).click();
  const shortage = page.getByRole('alert').filter({hasText: '출고하지 못한 주문'});
  const first = 'O-26110', second = 'O-26108';
  await expect(shortage).toContainText('무선 충전 독서등 1개 부족');
  const change = async (kind, amount) => {
    await button(page, `무선 충전 독서등 ${kind}`).click();
    const box = page.getByRole('dialog');
    await box.locator('input').first().fill(String(amount));
    if (kind === '재고 조정') await box.getByRole('textbox', {name: /조정 사유/}).fill('파손 폐기');
    await button(box, kind === '입고' ? '입고' : '조정').click();
    await expect(box).toHaveCount(0);
  };
  // The count follows the stock both ways: nothing left, then one of the three the order needs.
  await button(shortage, '부족한 재고 보기').click();
  await change('재고 조정', 0);
  await menu(page, '주문');
  await expect(shortage).toContainText('무선 충전 독서등 3개 부족');
  await menu(page, '재고');
  await change('입고', 1);
  await menu(page, '주문');
  await expect(shortage).toContainText('무선 충전 독서등 2개 부족');
  await expect(shortage).toContainText('접이식 북스탠드 1개 부족');
  await expect(button(page, '2건 출고')).toBeVisible();
  await button(page, first).click();
  await button(dialog(page, `${first} 주문`), '주문 취소').click();
  await choose(page, dialog(page, /주문 취소$/), /취소 사유/, '주소 오류');
  await button(dialog(page, /주문 취소$/), '주문 취소').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(heading('출고 준비 1건')).toBeVisible();
  await expect(shortage).not.toContainText(first);
  await expect(shortage).toContainText(second);
  await expect(button(page, '1건 출고')).toBeVisible();
});

test('permissions: dependent rights, the review before saving and unsaved changes', interactive, async ({page}) => {
  await open(page, 'permissions');
  const right = (name, action) => narrow(page)
    ? page.getByRole('group', {name, exact: true}).getByRole('checkbox', {name: action})
    : page.getByRole('checkbox', {name: `${name} ${action}`, exact: true});
  const role = name => narrow(page) ? choose(page, page, /^역할/, name) : button(page, new RegExp(`^${name}`)).first().click();
  const title = page.locator('#perm-role');
  await right('정산', '승인').check();
  await expect(right('정산', '조회')).toBeChecked();
  await right('주문', '조회').uncheck();
  await expect(right('주문', '수정')).not.toBeChecked();
  await role('재무 담당자');
  await button(page, '계속 편집').click();
  await expect(title).toHaveText('운영 담당자');
  // Looking at the history keeps the draft.
  await menu(page, '변경 이력');
  await menu(page, '역할');
  await expect(right('정산', '승인')).toBeChecked();
  await button(page, '변경 확인').click();
  const review = dialog(page, /저장할까요/);
  await expect(review).toContainText('조회·승인 추가');
  await expect(review).toContainText('박하은, 최준서, 정유진 외 2명');
  await auditState(page);
  await button(review, '권한 저장').click();
  await expect(review).toBeHidden();
  await expect(title).toBeFocused();
  await menu(page, '변경 이력');
  await expect(page.getByText(/정산 조회·승인 권한 추가/)).toBeVisible();
  await menu(page, '역할');
  await role('전체 관리자');
  await expect(right('주문', '조회')).toBeDisabled();
  await noOverflow(page);
});

test('contracts: an error summary, dependent fields, totals and a failed save', interactive, async ({page}) => {
  await open(page, 'contracts');
  const next = () => button(page, '다음').click();
  const step = name => page.getByRole('heading', {level: 2, name, exact: true});
  const field = name => page.getByRole('textbox', {name});
  const summary = page.getByRole('group', {name: '확인할 입력'});
  await button(page, '새 계약').click();
  await expect(step('기본 정보')).toBeFocused();
  await next();
  await expect(summary).toBeFocused();
  await auditState(page);
  await button(summary, '거래처를 골라주세요.').click();
  await expect(page.getByRole('combobox', {name: /거래처/})).toBeFocused();
  await choose(page, page, /거래처/, /바른오피스/);
  await field(/계약 이름/).fill('회의실 의자 구매');
  await page.getByRole('radio', {name: '물품 공급'}).check();
  await field(/시작일/).fill('2027-01-01');
  await field(/종료일/).fill('2027-02-28');
  await field(/납품 장소/).fill('3층 회의실');
  await field(/납품일/).fill('2027-03-02');
  await next();
  await expect(summary).toContainText('납품일은 계약 기간 안에');
  // The date is reported while the button is pressed. The summary closes after the click.
  await field(/납품일/).fill('2027-02-10');
  await next();
  await expect(step('품목과 금액')).toBeFocused();

  const item = page.getByRole('group', {name: '1번째 품목'});
  const items = page.getByRole('list', {name: '계약 품목'}).getByRole('listitem');
  const add = button(page, '품목 추가');
  await add.click();
  await expect(items).toHaveCount(2);
  await expect(items.nth(1).getByRole('group', {name: '2번째 품목'})).toBeVisible();
  await auditState(page);
  await button(page, '2번째 품목 삭제').click();
  await expect(add).toBeFocused();
  await expect(items).toHaveCount(1);
  await auditState(page);
  await item.getByRole('textbox', {name: /품목/}).fill('의자');
  await item.locator('input').nth(1).fill('3');
  await item.locator('input').nth(2).fill('150000');
  await page.keyboard.press('Tab');
  await expect(page.getByText('495,000원')).toBeVisible();
  await next();
  await choose(page, page, /담당자/, /박하은/);
  await choose(page, page, /승인자/, /박하은/);
  await next();
  await expect(summary).toContainText('다른 사람이어야');
  await auditState(page);
  await choose(page, page, /승인자/, /김서연/);
  await page.locator('input[type=file]').setInputFiles({name: '계약서.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x')});
  await next();
  await situation(page, '다음 저장 실패');
  await button(page, '계약 등록').click();
  await expect(page.getByRole('alert')).toContainText('입력한 내용은 그대로');
  await auditState(page);
  await expect(page.getByText('계약서.pdf')).toBeVisible();
  await button(page, '계약 등록').click();
  await expect(page.getByRole('heading', {name: '등록한 계약 4건'})).toBeFocused();
  await noOverflow(page);
});

test('contracts: a draft is continued, a registered contract is edited and leaving asks first', interactive, async ({page}) => {
  await open(page, 'contracts');
  await button(page, '새 계약').click();
  const name = page.getByRole('textbox', {name: /계약 이름/});
  await name.fill('네트워크 교체');
  await button(page, '초안 저장').click();
  await expect(page.getByText(/· 저장됨/)).toBeVisible();
  await button(page, '목록으로').click();
  await menu(page, '작성 중');
  await button(page, '네트워크 교체').click();
  await expect(name).toHaveValue('네트워크 교체');
  await menu(page, '계약');
  await button(page, '브랜드 웹사이트 개편').click();
  await name.fill('브랜드 개편');
  await auditState(page);
  for (const leave of [() => button(page, '목록으로').click(), () => menu(page, '작성 중'), () => situation(page, '데이터 없이 시작')]) {
    await leave();
    await button(page, '계속 작성').click();
    await expect(name).toHaveValue('브랜드 개편');
  }
  for (let count = 0; count < 3; count += 1) await button(page, '다음').click();
  await button(page, '변경 저장').click();
  await expect(button(page, '브랜드 개편')).toBeVisible();
  await expect(page.getByRole('heading', {name: '등록한 계약 3건'})).toBeFocused();
});

test('contracts: starting over also clears a failure that was waiting', interactive, async ({page}) => {
  await open(page, 'contracts');
  const saveDraft = async name => {
    await button(page, '새 계약').click();
    await page.getByRole('textbox', {name: /계약 이름/}).fill(name);
    await button(page, '초안 저장').click();
  };
  const saved = page.getByText(/· 저장됨/), failed = page.getByRole('alert');
  for (const start of ['처음 데이터로 되돌리기', '데이터 없이 시작']) {
    await situation(page, '다음 저장 실패');
    await situation(page, start);
    await saveDraft('첫 요청');
    await expect(saved).toBeVisible();
    await expect(failed).toHaveCount(0);
    await button(page, '목록으로').click();
  }
  // Without starting over the failure happens once and the input stays.
  await situation(page, '다음 저장 실패');
  await saveDraft('한 번 실패');
  await expect(failed).toBeVisible();
  await expect(page.getByRole('textbox', {name: /계약 이름/})).toHaveValue('한 번 실패');
  await button(page, '초안 저장').click();
  await expect(saved).toBeVisible();
  // Deciding to stay does not start over, so the failure still waits.
  await page.getByRole('textbox', {name: /계약 이름/}).fill('이어서 작성');
  await situation(page, '다음 저장 실패');
  await situation(page, '처음 데이터로 되돌리기');
  await button(page, '계속 작성').click();
  await button(page, '초안 저장').click();
  await expect(failed).toBeVisible();
});

for (const id of ids) {
  test(`${id}: loading errors, empty data and axe in each theme`, {tag: ['@theme', '@mobile']}, async ({page}) => {
    await open(page, id);
    await expect(page).toHaveTitle(`${titles[id]} — Idenflu UI 템플릿`);
    const views = await page.getByRole('navigation', {name: '주요 메뉴'}).getByRole('button').all();
    for (const view of views) {
      await view.click();
      await expect(page.locator('.idsSkeleton-root')).toHaveCount(0);
      await auditState(page);
      await noOverflow(page);
    }
    await situation(page, '조회 실패로 다시 열기');
    await button(page, '다시 조회').first().click();
    await expect(page.locator('.idsSkeleton-root')).toHaveCount(0);
    await expect(button(page, '다시 조회')).toHaveCount(0);
    await situation(page, '데이터 없이 시작');
    for (const view of views) {
      await view.click();
      await expect(page.locator('.idsSkeleton-root')).toHaveCount(0);
      await auditState(page);
      await noOverflow(page);
    }
  });
}

test('the overview chooses the theme and lists every template without running one', both, async ({page}) => {
  const requested = [];
  page.on('request', request => { if (/template-(?!styles)[\w-]+\.json|template=/.test(request.url())) requested.push(request.url()); });
  await page.goto('/index.html#/templates');
  await expect(page.getByRole('heading', {level: 1, name: '템플릿 개요'})).toBeVisible();
  for (const section of ['theme', 'run', 'adapt']) await expect(page.locator(`#templates-${section}-title`)).toBeVisible();
  const view = page.locator('.route-view');
  const links = view.locator('a[href^="#/templates/"]');
  await expect.poll(() => links.evaluateAll(items => items.map(item => item.getAttribute('href')))).toEqual(ids.map(id => `#/templates/${id}`));
  await expect(links).toContainText(ids.map(id => titles[id]));
  // Each card has a screenshot. Component names are still searchable.
  const cards = page.locator('#templates-list article');
  await expect(cards).toHaveCount(ids.length);
  const previews = cards.locator('img[loading="lazy"][decoding="async"][alt=""]');
  const mode = await page.locator('html').getAttribute('data-theme');
  await expect.poll(() => previews.evaluateAll(images => images.map(img => img.getAttribute('src'))))
    .toEqual(ids.map(id => `assets/template-previews/${mode}/${id}.webp`));
  await expect(cards.locator('.template-card-description')).toHaveCount(ids.length);
  await expect(cards.locator('.template-card-note')).toHaveCount(ids.length);
  // Running, opening, reading and downloading belong to each template's own document.
  await expect(page.locator('main iframe')).toHaveCount(0);
  await expect(view.getByRole('button', {name: /(미리보기|내려받기|소스 보기)$/})).toHaveCount(0);
  await expect(view.getByRole('link', {name: /새 탭에서 열기$/})).toHaveCount(0);
  expect(requested).toEqual([]);
  await noOverflow(page);
  await links.nth(ids.indexOf('orders')).click();
  await expect(page).toHaveURL(/#\/templates\/orders$/);
  await expect(page.getByRole('heading', {level: 1, name: titles.orders, exact: true})).toBeFocused();
});

test('the mobile contents lead from the preview to usage, recovery and testing', {tag: ['@mobile', '@mobile-only']}, async ({page}) => {
  const toc = page.locator('.docs-toc');
  for (const id of ['dashboard', 'members', 'orders', 'permissions', 'contracts']) {
    await page.goto(`/index.html#/templates/${id}`);
    await expect(page.locator(`#${id}-example iframe`)).toBeVisible();
    for (const part of ['usage', 'recovery', 'testing']) {
      const heading = `${id}-${part}-title`;
      await toc.locator('summary').press('Space');
      await toc.locator(`a[href$="section=${heading}"]`).press('Enter');
      await expect(page.locator(`#${heading}`)).toBeFocused();
      await expect(toc.getByRole('navigation')).toBeHidden();
    }
  }
});

test('the overview is searched and narrowed by keyboard, and Back returns to the same place', interactive, async ({page}) => {
  await page.goto('/index.html#/templates');
  const list = page.locator('#templates-list'), links = list.locator('a[href^="#/templates/"]');
  const search = list.getByRole('searchbox', {name: '업무나 동작으로 찾기'}), category = list.getByRole('group', {name: '업무 분류'});
  const titleOf = id => list.getByRole('link', {name: titles[id], exact: true});
  await search.fill('입고');
  await expect(titleOf('orders')).toBeVisible();
  await expect(links).not.toHaveCount(ids.length);
  await search.fill('');
  await category.getByRole('button', {name: /^일정과 예약 \d+$/}).press('Enter');
  await expect(titleOf('calendar')).toBeVisible();
  await expect(titleOf('reservations')).toBeVisible();
  await expect(titleOf('orders')).toHaveCount(0);
  // Both conditions apply together.
  await search.fill('입고');
  await expect(links).toHaveCount(0);
  await expect(list.getByRole('heading', {name: '조건에 맞는 템플릿이 없습니다'})).toBeVisible();
  await auditState(page);
  await button(list, '조건 지우기').press('Enter');
  await expect(search).toBeFocused();
  await expect(links).toHaveCount(ids.length);
  expect(new Set(await links.evaluateAll(items => items.map(item => item.getAttribute('href')))).size).toBe(ids.length);
  await auditState(page);
  await noOverflow(page);

  await search.fill('승인');
  const count = await links.count();
  await titleOf('approvals').focus();
  const position = await page.evaluate(() => scrollY);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', {level: 1, name: titles.approvals, exact: true})).toBeFocused();
  await page.goBack();
  await expect(titleOf('approvals')).toBeFocused();
  await expect(titleOf('approvals')).toBeInViewport();
  await expect(search).toHaveValue('승인');
  await expect(links).toHaveCount(count);
  expect(Math.abs(await page.evaluate(() => scrollY) - position)).toBeLessThanOrEqual(2);
  // A link to the overview opens the whole list from its top.
  await page.goto('/index.html#/overview');
  await page.locator('main a[href="#/templates"]').first().click();
  await expect(page.getByRole('heading', {level: 1, name: '템플릿 개요'})).toBeFocused();
  await expect(links).toHaveCount(ids.length);
});

test('every template has its own document with its tasks, actions and the way to the theme', both, async ({page}) => {
  const patterns = {dashboard: 'patterns/dashboard', permissions: 'patterns/permissions'};
  await page.goto('/index.html#/templates');
  // The first document is opened from the list, and each following one with the next document button.
  for (const [index, id] of ids.entries()) {
    await page.locator(index ? '#next-doc' : `#templates-list a[href="#/templates/${id}"]`).click();
    await expect(page).toHaveURL(new RegExp(`#/templates/${id}$`));
    await expect(page.getByRole('heading', {level: 1, name: titles[id], exact: true})).toBeFocused();
    const example = page.locator(`#${id}-example`);
    await expect(example.getByRole('link', {name: `${titles[id]} 새 탭에서 열기`})).toHaveAttribute('href', `?template=${id}`);
    for (const name of ['미리보기 닫기', '소스 내려받기', '소스 보기']) await expect(button(example, `${titles[id]} ${name}`)).toBeVisible();
    expect(await example.locator('ul.template-tasks > li').count()).toBeGreaterThanOrEqual(3);
    await expect(page.locator('.route-view').getByRole('link', {name: '적용할 테마', exact: true})).toHaveAttribute('href', '#/templates?section=templates-theme');
    if (patterns[id]) await expect(page.locator(`.route-view a[href="#/${patterns[id]}"]`).first()).toBeVisible();
    // Its own preview is open without a press, and no other screen runs.
    await expect(button(example, `${titles[id]} 미리보기 닫기`)).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('main iframe')).toHaveCount(1);
    await expect(example.locator(`iframe[title="${titles[id]} 미리보기"]`)).toHaveCount(1);
    await noOverflow(page);
  }
});

test('a template document previews, shows and downloads the same project', both, async ({page}) => {
  await page.goto('/index.html#/templates/orders');
  await expect(page.getByRole('heading', {level: 1, name: titles.orders, exact: true})).toBeVisible();
  const section = page.locator('#orders-example');
  await expect(section.getByRole('link', {name: '주문·재고 관리 새 탭에서 열기'})).toHaveAttribute('href', '?template=orders');
  // The preview is open as soon as the document is, and it closes and opens again.
  const close = button(section, '주문·재고 관리 미리보기 닫기'), show = button(section, '주문·재고 관리 미리보기');
  await expect(close).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('main iframe')).toHaveCount(1);
  await close.click();
  await expect(show).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('main iframe')).toHaveCount(0);
  await show.click();
  await expect(close).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('main iframe')).toHaveCount(1);
  const preview = page.frameLocator('iframe[title="주문·재고 관리 미리보기"]');
  await expect(preview.getByRole('heading', {level: 1, name: '주문 관리'})).toBeVisible();
  // The documentation styles are off, as they are missing from the downloaded project.
  // The build links them, and the Vite server adds them as style elements.
  const media = await preview.locator('html').evaluate(root => [...root.ownerDocument.querySelectorAll('link[rel="stylesheet"][href*="docs-dist/docs"], style[data-vite-dev-id*="/site/"]')].map(sheet => sheet.media));
  expect(media.length).toBeGreaterThanOrEqual(1);
  expect(media.filter(value => value !== 'not all')).toEqual([]);
  await section.getByText('320px', {exact: true}).click();
  await expect(preview.getByRole('combobox', {name: /주문 상태/})).toBeVisible();
  await button(section, '주문·재고 관리 소스 보기').click();
  await expect(button(section, '주문·재고 관리 소스 닫기')).toHaveAttribute('aria-expanded', 'true');
  await expect(show).toHaveAttribute('aria-expanded', 'false');
  // The preview stays open behind the source, out of sight and out of reach.
  await expect(page.locator('main iframe')).toHaveCount(1);
  await expect(page.locator('main iframe')).not.toBeInViewport();
  await choose(page, section, '주문·재고 관리 파일', 'src/orders/api.ts');
  await expect(section.getByRole('region', {name: '주문·재고 관리 src/orders/api.ts'})).toContainText('createOrdersApi');
  const [download] = await Promise.all([page.waitForEvent('download'), button(section, '주문·재고 관리 소스 내려받기').click()]);
  expect(download.suggestedFilename()).toBe('idenflu-template-orders.zip');
  const archive = await readFile(await download.path());
  expect(archive.readUInt32LE(0)).toBe(0x04034b50);
  expect(archive.includes('idenflu-template-orders/src/orders/api.ts')).toBe(true);
  await expect(section.getByRole('status').filter({hasText: '내려받았습니다'})).toBeVisible();
  await noOverflow(page);
  // The steps to run the download are on the overview.
  await section.getByRole('link', {name: '실행 방법', exact: true}).click();
  await expect(page).toHaveURL(/#\/templates\?section=templates-run$/);
  await expect(page.locator('#templates-run-title')).toBeFocused();
});

test('reading the source keeps unsaved input, its step and the width of the preview', interactive, async ({page}) => {
  await page.goto('/index.html#/templates/contracts');
  const section = page.locator('#contracts-example'), title = titles.contracts;
  const preview = page.frameLocator(`iframe[title="${title} 미리보기"]`), name = preview.getByRole('textbox', {name: /계약 이름/});
  await section.getByText('320px', {exact: true}).click();
  await button(preview, '새 계약').click();
  await name.fill('검토용 계약');
  await button(section, `${title} 소스 보기`).click();
  const code = section.getByRole('region', {name: new RegExp(`^${title} src/`)});
  await expect(code).toContainText('export function App');
  // Tab goes through the source and past it without entering the screen behind.
  const select = section.getByRole('combobox', {name: new RegExp(`^${title} 파일`)});
  await select.focus();
  for (let count = 0; count < 8; count += 1) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement.tagName)).not.toBe('IFRAME');
    expect(await page.evaluate(() => !!document.activeElement.closest('.template-running'))).toBe(false);
  }
  await button(section, `${title} 미리보기`).click();
  await expect(name).toBeVisible();
  await expect(name).toHaveValue('검토용 계약');
  await expect(preview.getByRole('heading', {level: 2, name: '기본 정보', exact: true})).toBeVisible();
  await expect(section.getByRole('group', {name: `${title} 미리보기 너비`}).getByRole('button', {name: '320px'})).toHaveAttribute('aria-pressed', 'true');
  await name.fill('검토용 계약 2차');
  await expect(name).toHaveValue('검토용 계약 2차');
});

test('two compared themes each keep their own input while the source is read', both, async ({page}) => {
  await page.goto('/index.html#/templates/contracts');
  const section = page.locator('#contracts-example'), title = titles.contracts;
  await section.getByRole('switch', {name: '두 테마 나란히 비교'}).check();
  const names = ['기본 테마', '편집한 테마'].map(theme => page.frameLocator(`iframe[title="${title} ${theme} 미리보기"]`));
  for (const [index, frame] of names.entries()) {
    await expect(frame.getByRole('heading', {level: 1})).toBeVisible();
    await button(frame, '새 계약').click();
    await frame.getByRole('textbox', {name: /계약 이름/}).fill(`계약 ${index + 1}`);
  }
  await button(section, `${title} 소스 보기`).click();
  await expect(section.getByRole('region', {name: new RegExp(`^${title} src/`)})).toBeVisible();
  // 소스 닫기 also returns to the preview that was open.
  await button(section, `${title} 소스 닫기`).click();
  for (const [index, frame] of names.entries()) await expect(frame.getByRole('textbox', {name: /계약 이름/})).toHaveValue(`계약 ${index + 1}`);
});

test('a main task opens its component document and the file that builds it', interactive, async ({page}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {value: {writeText: async text => { window.copied = text; }}});
  });
  await page.goto('/index.html#/templates/orders');
  const section = page.locator('#orders-example'), title = titles.orders;
  const task = name => section.getByRole('listitem').filter({hasText: name}).filter({has: page.getByRole('button', {name: /소스 열기/})});
  await expect(task('주문 목록과 출고').getByRole('link', {name: 'DataGrid 문서'})).toHaveAttribute('href', '#/components/data-grid');
  const preview = page.frameLocator(`iframe[title="${title} 미리보기"]`);
  await expect(preview.getByRole('heading', {level: 1, name: '주문 관리'})).toBeVisible();
  await button(preview.getByRole('navigation', {name: '주요 메뉴'}), '재고').click();
  const select = section.getByRole('combobox', {name: new RegExp(`^${title} 파일`)});
  for (const [name, file, text] of [['주문 목록과 출고', 'Orders.tsx', 'export function Orders'], ['재고 확인과 입고', 'Stock.tsx', 'export function Stock'], ['재고 확인과 입고', 'api.ts', 'createOrdersApi']]) {
    const link = button(section, `${file} 소스 열기, ${name}`);
    await link.press('Enter');
    await expect(select).toBeFocused();
    const source = section.getByRole('region', {name: `${title} src/orders/${file}`});
    await expect(source).toContainText(text);
    await button(section, '코드 복사').press('Enter');
    expect(await page.evaluate(() => window.copied)).toBe(await source.locator('code').textContent());
    await button(section, `${title} 미리보기로 돌아가기`).press('Enter');
    await expect(link).toBeFocused();
    await expect(preview.getByRole('heading', {level: 1, name: '재고 관리'})).toBeVisible();
  }
  await auditState(page, {include: ['.template-works']});
  await noOverflow(page);
});

test('the document is found by a screen name and an unknown template lists the known ones', async ({page}) => {
  await page.goto('/index.html#/overview');
  await page.keyboard.press('/');
  await page.getByRole('combobox', {name: /검색/}).or(page.getByRole('searchbox', {name: /문서 검색/})).first().fill('재고 관리');
  await expect(page.getByRole('option', {name: /주문·재고 관리/}).or(page.getByRole('link', {name: /주문·재고 관리/})).first()).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/templates\/orders$/);
  await page.goto('/index.html?template=toString');
  await expect(page.getByRole('heading', {level: 1, name: '템플릿을 찾을 수 없습니다'})).toBeVisible();
  await page.getByRole('link', {name: /관리자 대시보드/}).click();
  await expect(page.getByRole('heading', {level: 1, name: '매장 운영 현황'})).toBeVisible();
});

test('template screenshots are lazy, theme-specific and optional for navigation', async ({page}) => {
  const requested = [];
  await page.setViewportSize({width:390, height:844});
  await page.emulateMedia({colorScheme:'light'});
  await page.route('**/template-previews/**', route => {
    const path = new URL(route.request().url()).pathname;
    requested.push(path);
    return path.endsWith('/light/dashboard.webp') ? route.abort() : route.continue();
  });
  await page.goto('/index.html#/templates');
  const cards = page.locator('#templates-list article');
  const first = cards.first();
  await expect(first.locator('img')).toHaveAttribute('hidden', '');
  await expect(first.getByRole('link', {name: titles.dashboard})).toBeVisible();
  await expect(first.locator('.template-card-description')).toBeVisible();
  const layout = () => cards.evaluateAll(list => list.map(el => el.getBoundingClientRect().height));
  const before = await layout();
  expect(requested.every(url => url.includes('/light/'))).toBe(true);
  expect(requested.length).toBeLessThan(ids.length);
  await page.evaluate(() => window.IdenfluTheme.set('dark'));
  await expect.poll(() => first.locator('img').evaluate(img => img.naturalWidth)).toBe(864);
  expect(requested.some(url => url.endsWith('/dark/dashboard.webp'))).toBe(true);
  expect(await layout()).toEqual(before);
  expect((await cards.nth(1).boundingBox()).y).toBeGreaterThan((await first.boundingBox()).y);
  await noOverflow(page);
  await page.getByRole('searchbox', {name:'업무나 동작으로 찾기'}).fill('DataGrid');
  await expect(page.getByRole('main').getByRole('link', {name:titles.orders, exact:true})).toBeVisible();
  await expect(cards).not.toHaveCount(ids.length);
});
