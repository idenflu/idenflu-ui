const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// The sales template as a standalone screen (?template=sales).
const both = {tag: ['@mobile']};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const dialog = (page, name) => page.getByRole('dialog', {name, exact: true});
const total = (page, text) => expect(page.getByRole('heading', {level: 2, name: /^진행 중/})).toHaveText(text);
const open = async page => {
  await page.goto('/index.html?template=sales');
  await total(page, '진행 중 7건 · 214,000,000원');
};
const menu = (page, name) => button(page.getByRole('navigation', {name: '주요 메뉴'}), name).click();
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const choose = async (page, scope, label, option) => {
  // The name of a filled select ends with its value.
  await scope.getByRole('combobox', {name: typeof label === 'string' ? new RegExp(`^${label}`) : label}).click();
  await page.getByRole('option', {name: option, exact: true}).click();
};
const stage = async (page, id, count, amount) => {
  // Inspect both totals without moving focus after a save.
  await expect(page.locator(`[data-stage="${id}"]`)).toHaveText(`${count}${amount}`);
  await expect(page.locator(`[data-kanban-column="${id}"] .sal-subtotal`)).toHaveText(amount);
};
/** The column a card is in, read from the board itself. */
const card = (page, title) => page.locator('[data-kanban-card]').filter({has: page.getByRole('button', {name: title, exact: true})});
const inColumn = (page, title, column) => expect(page.getByRole('list', {name: column}).or(page.getByRole('region', {name: column})).or(page.getByRole('group', {name: column})).getByRole('button', {name: title, exact: true})).toHaveCount(1);
const moveTo = async (page, title, column) => {
  await button(page, `‘${title}’ 이동 메뉴`).press('Enter');
  const item = page.getByRole('menuitem', {name: `‘${column}’ 열로 이동`});
  await item.focus();
  await page.keyboard.press('Enter');
};
const noOverflow = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

test('sales: the first activity and the stage totals are reachable on a phone', {tag: ['@mobile', '@mobile-only']}, async ({page}) => {
  await page.setViewportSize({width: 375, height: 812});
  await open(page);
  const first = card(page, '배차 관리 도입');
  await expect(first.locator('.sal-next')).toBeInViewport({ratio: 1});
  const toggle = page.getByText('단계별 금액', {exact: true});
  const lead = page.locator('[data-stage="lead"]');
  await expect(lead).toBeHidden();
  await toggle.press('Enter');
  await expect(lead).toBeVisible();
  await stage(page, 'lead', '발굴 2건', '36,000,000원');
  await toggle.press('Space');
  await expect(lead).toBeHidden();
  await noOverflow(page);
});

test('sales: a move keeps cards, counts and amounts in step, and a failed one is retried on its card', both, async ({page}) => {
  await open(page);
  await stage(page, 'lead', '발굴 2건', '36,000,000원');
  await moveTo(page, '배차 관리 도입', '상담');
  await stage(page, 'lead', '발굴 1건', '24,000,000원');
  await stage(page, 'meeting', '상담 3건', '66,000,000원');
  await inColumn(page, '배차 관리 도입', /상담/);
  await total(page, '진행 중 7건 · 214,000,000원');
  await expect(card(page, '배차 관리 도입')).not.toHaveAttribute('aria-busy', 'true');

  await situation(page, '다음 저장 실패');
  await moveTo(page, '배차 관리 도입', '제안');
  const failed = card(page, '배차 관리 도입');
  await expect(failed.getByRole('alert')).toContainText('‘제안’ 단계로 옮기지 못했습니다');
  await inColumn(page, '배차 관리 도입', /상담/);
  await stage(page, 'meeting', '상담 3건', '66,000,000원');
  await stage(page, 'proposal', '제안 2건', '81,000,000원');
  await button(page, '‘배차 관리 도입’ 다시 시도').press('Enter');
  await expect(failed.getByRole('alert')).toHaveCount(0);
  await stage(page, 'proposal', '제안 3건', '93,000,000원');
  await inColumn(page, '배차 관리 도입', /제안/);
  await expect(failed.locator(':focus')).toHaveCount(1);
  await expect(failed).not.toHaveAttribute('aria-busy', 'true');

  // The history has the two saved moves and not the failed one.
  await button(page, '배차 관리 도입').click();
  const drawer = dialog(page, '배차 관리 도입');
  await expect(drawer.getByRole('heading', {name: '이력 3건'})).toBeVisible();
  await expect(drawer.getByText('발굴 → 상담', {exact: true})).toBeVisible();
  await expect(drawer.getByText('상담 → 제안', {exact: true})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(failed.locator(':focus')).toHaveCount(1);
  await noOverflow(page);
});

test('sales: a card can be dragged to another stage', async ({page}) => {
  await open(page);
  const from = await button(page, '‘창고 재고 연동’ 옮기기').boundingBox(), to = await card(page, '생산 이력 조회').boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {steps: 12});
  await page.mouse.up();
  await stage(page, 'negotiation', '협상 0건', '0원');
  await stage(page, 'meeting', '상담 3건', '97,000,000원');
  await inColumn(page, '창고 재고 연동', /상담/);
});

test('sales: several filtered deals change together or not at all', both, async ({page}) => {
  await open(page);
  await choose(page, page, '담당자', '박민재');
  await total(page, '진행 중 2건 · 76,000,000원');
  await stage(page, 'lost', '실주 1건', '9,000,000원');
  await page.getByRole('checkbox', {name: '‘환자 안내 화면 개편’ 선택'}).check();
  await page.getByRole('checkbox', {name: '‘현장 점검 앱’ 선택'}).check();
  const bulk = page.getByRole('group', {name: '선택한 기회 바꾸기'});
  await expect(bulk.getByText('2건 선택')).toBeVisible();
  await situation(page, '다음 저장 실패');
  await choose(page, bulk, '옮길 단계', '협상');
  await expect(page.getByRole('alert')).toContainText('2건을 ‘협상’ 단계로 옮기지 못했습니다');
  await stage(page, 'lead', '발굴 1건', '24,000,000원');
  await stage(page, 'proposal', '제안 1건', '52,000,000원');
  await expect(bulk.getByText('2건 선택')).toBeVisible();
  await choose(page, bulk, '옮길 단계', '협상');
  await stage(page, 'negotiation', '협상 2건', '76,000,000원');
  await stage(page, 'lead', '발굴 0건', '0원');
  await total(page, '진행 중 2건 · 76,000,000원');
  await expect(page.getByRole('heading', {level: 2, name: /^진행 중/})).toBeFocused();

  // Handing them over takes them out of this filter and adds them once to the other person.
  for (const name of ['환자 안내 화면 개편', '현장 점검 앱']) await page.getByRole('checkbox', {name: `‘${name}’ 선택`}).check();
  await choose(page, bulk, '바꿀 담당자', '이도현');
  await total(page, '진행 중 0건 · 0원');
  await choose(page, page, '담당자', '이도현');
  await total(page, '진행 중 3건 · 94,000,000원');
  await choose(page, page, '담당자', '전체');
  await total(page, '진행 중 7건 · 214,000,000원');
});

test('sales: closing a deal asks what it needs first and takes it out of the open total', both, async ({page}) => {
  await open(page);
  await moveTo(page, '창고 재고 연동', '수주');
  const won = dialog(page, '수주로 마감');
  await expect(won).toContainText('43,000,000원을 진행 중 합계에서 빼고');
  // Nothing changes while the dialog is open or after it is cancelled.
  await button(won, '취소').click();
  await expect(won).toBeHidden();
  await total(page, '진행 중 7건 · 214,000,000원');
  await inColumn(page, '창고 재고 연동', /협상/);

  await moveTo(page, '창고 재고 연동', '수주');
  await won.getByRole('spinbutton', {name: /계약 금액/}).fill('41000000');
  await button(won, '수주로 마감').click();
  await expect(won).toBeHidden();
  await total(page, '진행 중 6건 · 171,000,000원');
  await stage(page, 'won', '수주 2건', '56,000,000원');
  await expect(card(page, '창고 재고 연동').locator(':focus').or(page.getByRole('heading', {level: 2, name: /^진행 중/}).and(page.locator(':focus')))).toHaveCount(1);

  await situation(page, '다음 저장 실패');
  await moveTo(page, '부품 주문 연동', '실주');
  const lost = dialog(page, '실주로 마감');
  await button(lost, '실주로 마감').click();
  await expect(lost.getByText('실주 사유를 골라주세요.')).toBeVisible();
  await choose(page, lost, /실주 사유/, '가격');
  await button(lost, '실주로 마감').click();
  await expect(lost.getByRole('alert')).toContainText('입력한 내용은 그대로');
  await total(page, '진행 중 6건 · 171,000,000원');
  await button(lost, '실주로 마감').click();
  await total(page, '진행 중 5건 · 142,000,000원');

  // A closed deal has no move menu; it is reopened from its details.
  await expect(button(page, '‘부품 주문 연동’ 이동 메뉴')).toHaveCount(0);
  await button(page, '부품 주문 연동').click();
  const drawer = dialog(page, '부품 주문 연동');
  await expect(drawer.getByText('제안 → 실주', {exact: true})).toBeVisible();
  await button(drawer, '다시 진행').click();
  await expect(drawer.getByText('실주 → 협상', {exact: true})).toBeVisible();
  await expect(drawer.getByRole('heading', {name: '기회 정보'})).toBeFocused();
  await button(drawer, '영업 기회 닫기').click();
  await total(page, '진행 중 6건 · 171,000,000원');
});

test('sales: follow-ups and stage changes are read per customer', both, async ({page}) => {
  await open(page);
  await moveTo(page, '수강생 앱 구축', '제안');
  await stage(page, 'proposal', '제안 3건', '117,000,000원');
  await expect(card(page, '수강생 앱 구축')).not.toHaveAttribute('aria-busy', 'true');
  await menu(page, '고객별 활동');
  await button(page.getByRole('navigation', {name: '고객', exact: true}), /^다온교육/).press('Enter');
  await expect(page.getByRole('heading', {level: 2, name: '다온교육'})).toBeVisible();
  await expect(page.getByText('수강생 앱 구축 · 상담 → 제안')).toBeVisible();
  await expect(page.getByText('출결 관리 · 제안 → 실주')).toBeVisible();
  await expect(page.getByText(/^지남 ·/)).toBeVisible();

  await button(page, '수강생 앱 구축').click();
  const drawer = dialog(page, '수강생 앱 구축');
  await button(drawer, '활동 기록').click();
  const activity = dialog(page, '활동 기록');
  await expect(activity).toContainText('‘요구 사항 회의록 전달’을 마친 것으로 처리합니다');
  await activity.getByRole('textbox', {name: /활동 내용/}).fill('회의록을 전달하고 일정을 다시 정했습니다.');
  await activity.getByRole('textbox', {name: '다음에 할 일'}).fill('견적 범위 확인');
  await button(activity, '기록').click();
  await expect(activity.getByText('다음 활동일을 입력해주세요.')).toBeVisible();
  const on = await page.evaluate(() => { const date = new Date(); date.setDate(date.getDate() + 5); return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-'); });
  await activity.getByRole('combobox', {name: '다음 활동일'}).or(activity.getByRole('textbox', {name: '다음 활동일'})).fill(on);
  await page.keyboard.press('Tab');
  await button(activity, '기록').click();
  await expect(activity).toBeHidden();
  await expect(drawer.getByText('견적 범위 확인').first()).toBeVisible();
  await button(drawer, '영업 기회 닫기').click();
  await expect(button(page, '수강생 앱 구축')).toBeFocused();
  await expect(page.getByText(/^지남 ·/)).toHaveCount(0);
  await expect(page.getByRole('region', {name: /^활동과 변경 이력/}).getByText('회의록을 전달하고 일정을 다시 정했습니다.')).toBeVisible();
  await noOverflow(page);
});

const auditScreen = async page => {
  // Colors still in transition would be measured halfway.
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter(item => item.playState === 'running').length)).toBe(0);
  const {unexpected, incomplete} = await auditAxe(page);
  expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
  await noOverflow(page);
};

test('sales: a new deal, loading errors, empty data and axe in each theme', {tag: ['@theme', '@mobile']}, async ({page}) => {
  const audit = () => auditScreen(page);
  await open(page);
  await page.getByRole('checkbox', {name: '‘배차 관리 도입’ 선택'}).check();
  await page.getByRole('checkbox', {name: '‘수강생 앱 구축’ 선택'}).check();
  await audit();
  await situation(page, '다음 저장 실패');
  await moveTo(page, '배차 관리 도입', '상담');
  await expect(button(page, '‘배차 관리 도입’ 다시 시도')).toBeVisible();
  await expect(card(page, '배차 관리 도입')).not.toHaveAttribute('data-landed', 'true');
  await audit();
  await menu(page, '고객별 활동');
  await audit();
  await button(page, '배차 관리 도입').click();
  const drawer = dialog(page, '배차 관리 도입');
  await expect.poll(() => drawer.evaluate(node => node.getAnimations({subtree: true}).filter(item => item.playState === 'running').length)).toBe(0);
  await audit();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await situation(page, '조회 실패로 다시 열기');
  await expect(page.getByRole('alert')).toContainText('영업 기회를 불러오지 못했습니다');
  await button(page, '다시 조회').click();
  await expect(page.getByRole('heading', {level: 2, name: '가온물류'})).toBeVisible();
  await menu(page, '파이프라인');
  await situation(page, '데이터 없이 시작');
  await button(page, '첫 기회 등록').click();
  const create = dialog(page, '영업 기회 등록');
  await create.getByRole('textbox', {name: /기회 이름/}).fill('회의실 예약 화면');
  await choose(page, create, /고객/, '한빛전자');
  await create.getByRole('spinbutton', {name: /예상 금액/}).fill('8000000');
  await button(create, '등록').click();
  await expect(create.getByText('예상 계약일을 입력해주세요.')).toBeVisible();
  const soon = await page.evaluate(() => { const date = new Date(); date.setDate(date.getDate() + 20); return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-'); });
  await create.getByRole('combobox', {name: /예상 계약일/}).or(create.getByRole('textbox', {name: /예상 계약일/})).fill(soon);
  await page.keyboard.press('Tab');
  await button(create, '등록').click();
  await total(page, '진행 중 1건 · 8,000,000원');
});

test('sales: enhanced customer totals and next activity follow the selected customer', {tag: ['@mobile', '@theme']}, async ({page}) => {
  await page.goto('/index.html?template=sales&layout=enhanced');
  const overview = page.getByRole('region', {name: '가온물류'});
  await expect(overview).toContainText('55,000,000원');
  const next = button(overview, /담당 부서 확인 전화/);
  await next.press('Enter');
  const drawer = dialog(page, '배차 관리 도입');
  await button(drawer, '영업 기회 닫기').click();
  await expect(drawer).toBeHidden();
  await expect(next).toBeFocused();
  if (page.viewportSize().width <= 760) await choose(page, page, '고객 선택', '다온교육');
  else await button(page, /^다온교육/).click();
  const current = page.getByRole('region', {name: '다온교육'});
  await expect(current).toContainText('36,000,000원');
  await expect(button(current, /기한 지남/)).toContainText('요구 사항 회의록 전달');
  await auditScreen(page);
});
