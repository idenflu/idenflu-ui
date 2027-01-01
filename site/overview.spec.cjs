const { test, expect } = require('@playwright/test');
const { auditAxe } = require('../tests/axe.cjs');

const overview = '/index.html#/overview';
const live = page => page.getByRole('region', {name:'실제 업무 화면', exact:true});
const table = page => live(page).getByRole('table', {name:'주문 목록', exact:true});
const row = (page, id) => table(page).getByRole('row').filter({hasText:id});
const rows = page => table(page).locator('tbody tr');
const metrics = page => live(page).locator('dd strong');
const chart = page => live(page).getByRole('slider', {name:/^일별 매출 추이/});
const result = page => live(page).locator('.overview-window-filter > [role="status"]');
const search = page => live(page).getByRole('searchbox', {name:'주문 검색', exact:true});
const period = (page, name) => live(page).getByRole('group', {name:'조회 기간', exact:true}).getByRole('button', {name, exact:true});

async function open(page) {
  await page.goto(overview);
  await expect(table(page)).toBeVisible();
}
async function expectNoPageOverflow(page) {
  const [scroll, width] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  expect(scroll).toBeLessThanOrEqual(width);
}

test('the working screen follows the introduction and leaves the other sections in order', {tag:['@mobile','@theme']}, async ({page}, info) => {
  await open(page);
  await expect(page.locator('.route-overview h2')).toHaveText(['실제 업무 화면', '디자인 원칙', '기본값을 정한 이유', '문서 둘러보기', '프레임워크별 구현']);
  await expectNoPageOverflow(page);
  const {unexpected, incomplete} = await auditAxe(page, {include:'.overview-live'});
  expect(unexpected).toEqual([]);
  expect(incomplete).toEqual([]);
  await live(page).screenshot({path:info.outputPath('overview-live.png')});
  await live(page).getByRole('link', {name:'템플릿 전체 보기', exact:true}).click();
  await expect(page).toHaveURL(/#\/templates$/);
});

test('the period changes the metrics and the chart together', {tag:'@mobile'}, async ({page}) => {
  await open(page);
  await expect(metrics(page)).toHaveText(['1,563만원', '363건', '43,058원']);
  await expect(chart(page)).toHaveAttribute('aria-valuemax', '7');
  await period(page, '최근 4주').click();
  await expect(metrics(page)).toHaveText(['5,899만원', '1,366건', '43,184원']);
  await expect(chart(page)).toHaveAttribute('aria-valuemax', '28');
  await period(page, '최근 7일').click();
  await expect(metrics(page).first()).toHaveText('1,563만원');
});

test('the search and the status narrow the orders, and no result names the conditions', {tag:'@mobile'}, async ({page}) => {
  await open(page);
  await expect(result(page)).toHaveText('5건');
  await search(page).fill('o-26116');
  await expect(rows(page)).toHaveCount(1);
  await expect(row(page, 'O-26116')).toBeVisible();
  await expect(result(page)).toHaveText('1건');
  // The chosen order is hidden now, so it is not counted for shipping.
  await expect(live(page).getByRole('button', {name:'출고', exact:true})).toBeVisible();

  await live(page).getByRole('combobox', {name:'주문 상태: 전체 상태', exact:true}).click();
  await page.getByRole('option', {name:'취소', exact:true}).click();
  await expect(result(page)).toHaveText('0건');
  await expect(table(page)).toContainText('‘o-26116’ 검색어와 ‘취소’ 상태에 맞는 주문이 없습니다.');
  await search(page).fill('');
  await expect(rows(page)).toHaveCount(1);
  await expect(row(page, 'O-26115')).toBeVisible();
  await search(page).fill('없는 주문');
  await live(page).getByRole('button', {name:'조건 지우기', exact:true}).click();
  await expect(search(page)).toBeFocused();
  await expect(search(page)).toHaveValue('');
  await expect(rows(page)).toHaveCount(5);
});

test('orders are chosen and shipped with the keyboard, and the result is announced', async ({page}) => {
  await open(page);
  await period(page, '최근 4주').focus();
  await page.keyboard.press('Enter');
  await expect(metrics(page).first()).toHaveText('5,899만원');
  await page.keyboard.press('Tab');
  await expect(chart(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(search(page)).toBeFocused();
  const ship = live(page).getByRole('button', {name:/출고$/});
  await expect(ship).toHaveText('1건 출고');
  await live(page).getByRole('checkbox', {name:'O-26117 선택', exact:true}).focus();
  await page.keyboard.press('Space');
  await expect(ship).toHaveText('2건 출고');
  await ship.focus();
  await page.keyboard.press('Enter');
  await expect(result(page)).toHaveText('2건을 출고했습니다.');
  for (const id of ['O-26118', 'O-26117']) {
    await expect(row(page, id)).toContainText('배송 중');
    await expect(live(page).getByRole('checkbox', {name:`${id} 선택`, exact:true})).toBeDisabled();
  }
  // Shipping leaves the focus in place, and pressing again explains what is missing.
  await expect(ship).toBeFocused();
  await expect(ship).toHaveText('출고');
  await page.keyboard.press('Enter');
  await expect(result(page)).toHaveText('출고할 주문을 먼저 고르세요.');
});

test('metrics, filters and orders fit a 390px screen', {tag:'@theme'}, async ({page}, info) => {
  await page.setViewportSize({width:390, height:844});
  await open(page);
  await expectNoPageOverflow(page);
  const frame = await live(page).locator('.overview-window').boundingBox();
  const inside = live(page).locator('.overview-window :is(dd strong, dd > span, input[type="search"], [role="combobox"]:not([aria-hidden]), .overview-window-filter button:not([hidden]), tbody .idsChip-root, tbody .overview-order-amount)');
  for (const item of await inside.all()) {
    const box = await item.boundingBox();
    expect(box.x, await item.textContent()).toBeGreaterThanOrEqual(frame.x);
    expect(box.x + box.width, await item.textContent()).toBeLessThanOrEqual(frame.x + frame.width + 1);
  }
  // Customer and product are under the order number instead of in hidden columns.
  await expect(row(page, 'O-26118').locator('.overview-order-narrow')).toBeVisible();
  await expect(table(page).getByRole('columnheader', {name:'고객', exact:true})).toHaveCount(0);
  await live(page).screenshot({path:info.outputPath('overview-live-390.png')});
});

test('the color, text size, corners and density of the display settings reach the screen', {tag:'@theme'}, async ({page}) => {
  await open(page);
  const frame = live(page).locator('.overview-window');
  const button = live(page).getByRole('button', {name:'1건 출고', exact:true});
  const look = async () => ({
    button:await button.evaluate(node => getComputedStyle(node).backgroundColor),
    font:await row(page, 'O-26118').evaluate(node => getComputedStyle(node).fontSize),
    radius:await frame.evaluate(node => getComputedStyle(node).borderTopLeftRadius),
    height:(await button.boundingBox()).height,
  });
  expect(await look()).toMatchObject({font:'14px', radius:'0px', height:36});
  const before = (await look()).button;
  await page.evaluate(() => {
    const theme = document.documentElement.dataset.theme;
    window.IdenfluPreferences.set({fontSize:18, lineHeight:28, controlHeight:44, radius:8, colors:{[theme]:{'--ids-primary':'#7a1fa2'}}});
  });
  await expect.poll(look).toMatchObject({font:'18px', radius:'8px', height:44});
  await expect.poll(async () => (await look()).button).not.toBe(before);
  await expectNoPageOverflow(page);

  const surface = () => frame.evaluate(node => getComputedStyle(node).backgroundColor);
  const current = await surface();
  await page.evaluate(() => window.IdenfluTheme.set(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
  await expect.poll(surface).not.toBe(current);
});

test('the page is complete before the screen loads, and a failed load leaves it readable', async ({page}) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    const held = [];
    window.requestIdleCallback = run => held.push(run);
    window.releaseIdle = () => held.splice(0).forEach(run => run());
  });
  await page.goto(overview);
  await expect(page.getByRole('heading', {level:2, name:'디자인 원칙', exact:true})).toBeVisible();
  await expect(live(page)).toContainText('주문 화면을 불러오는 중입니다.');
  await expect(table(page)).toHaveCount(0);
  await page.route('**/part-*.js', route => route.abort());
  await page.evaluate(() => window.releaseIdle());
  await expect(live(page).getByRole('alert')).toContainText('주문 화면을 불러오지 못했습니다.');
  await expect(live(page).getByRole('button', {name:'새로고침', exact:true})).toBeVisible();
  await expect(page.getByRole('heading', {level:2, name:'디자인 원칙', exact:true})).toBeVisible();
  expect(errors).toEqual([]);
});
