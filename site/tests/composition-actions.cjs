const { expect } = require('@playwright/test');

// The ten compositions on Patterns Overview and the behavior each card names. The same
// steps run on the live screen and on the copied code in an app of its own.
const compositions = [
  {
    id: 'composition-query', title: '기본 조회형',
    async run(root) {
      const rows = root.locator('tbody tr[data-grid-row-id]');
      await expect(rows).toHaveCount(5);
      await root.getByRole('searchbox', {name:'검색어', exact:true}).fill('결제');
      await expect(rows).toHaveCount(5);
      await root.getByRole('button', {name:'조회', exact:true}).click();
      await expect(rows).toHaveCount(1);
      await expect(rows).toContainText('결제 흐름 개선');
    },
  },
  {
    id: 'composition-master-detail', title: '마스터·디테일형',
    async run(root) {
      const list = root.getByRole('group', {name:'프로젝트 목록', exact:true});
      const detail = root.getByRole('region', {name:'프로젝트 상세', exact:true});
      await list.getByRole('button', {name:/파트너 포털/}).click();
      await expect(detail).toContainText('48%');
      await list.getByRole('button', {name:/접근성 점검/}).click();
      await expect(detail.getByRole('heading', {name:'접근성 점검', exact:true})).toBeVisible();
      await expect(detail).toContainText('84%');
      await expect(detail).not.toContainText('48%');
    },
    // Side by side when there is room, one below the other at 320px.
    async layout(root, wide) {
      await expectPlaced(root.getByRole('group', {name:'프로젝트 목록', exact:true}), root.getByRole('region', {name:'프로젝트 상세', exact:true}), wide);
    },
  },
  {
    id: 'composition-top-bottom', title: '상하 분할형',
    async run(root) {
      const items = root.getByRole('region', {name:'주문 품목', exact:true}).locator('tbody tr');
      const order = root.getByRole('button', {name:'SO-2611-012', exact:true});
      await expect(items).toHaveCount(3);
      await order.press('Enter');
      await expect(order).toHaveAttribute('aria-pressed', 'true');
      await expect(items).toHaveCount(4);
      await expect(root.getByRole('status').filter({hasText:'품목 4종'})).toContainText('대성오토메이션');
      // The rest of the row picks the order as well.
      await root.getByRole('row').filter({hasText:'SO-2611-013'}).getByText('서진로지스').click();
      await expect(items).toHaveCount(2);
    },
    async layout(root) {
      await expectPlaced(root.getByRole('region', {name:'주문 목록', exact:true}), root.getByRole('region', {name:'주문 품목', exact:true}), false);
    },
  },
  {
    id: 'composition-tree-list', title: '트리·목록형',
    async run(root) {
      const users = root.getByRole('region', {name:'사용자 목록', exact:true}).locator('tbody tr');
      await expect(users).toHaveCount(9);
      const team = root.getByRole('treeitem', {name:'플랫폼 개발팀', exact:true});
      await team.click();
      await expect(team).toHaveAttribute('aria-current', 'true');
      await expect(users).toHaveCount(3);
      await expect(users.first()).toContainText('박지훈');
      // The arrow keys move through the tree and Enter picks a team.
      await team.press('ArrowUp');
      await root.getByRole('treeitem', {name:'프로덕트 디자인팀', exact:true}).press('Enter');
      await expect(users).toHaveCount(2);
    },
    async layout(root, wide) {
      await expectPlaced(root.getByRole('tree', {name:'부서', exact:true}), root.getByRole('region', {name:'사용자 목록', exact:true}), wide);
    },
  },
  {
    id: 'composition-search-tabs', title: '검색·탭형',
    async run(root) {
      const keyword = root.getByRole('searchbox', {name:'검색어', exact:true});
      await keyword.fill('출고');
      await keyword.press('Enter');
      const tabs = root.getByRole('tablist', {name:'처리 상태', exact:true});
      await expect(tabs.getByRole('tab')).toHaveText(['전체 4', '접수 1', '진행 중 2', '완료 1']);
      await tabs.getByRole('tab', {name:'진행 중 2', exact:true}).click();
      await expect(root.getByRole('region', {name:'진행 중 요청 목록', exact:true}).locator('tbody tr')).toHaveCount(2);
      await tabs.getByRole('tab', {name:'완료 1', exact:true}).click();
      await expect(root.getByRole('region', {name:'완료 요청 목록', exact:true}).locator('tbody tr')).toHaveCount(1);
      await expect(keyword).toHaveValue('출고');
      await expect(root.getByRole('search')).toContainText('적용한 조건');
    },
  },
  {
    id: 'composition-list-drawer', title: '목록·Drawer형',
    async run(root, page) {
      const opener = root.locator('button[data-project-id]').nth(2);
      const name = (await opener.textContent()).trim();
      await opener.click();
      const drawer = page.getByRole('dialog', {name, exact:true});
      await expect(drawer).toBeVisible();
      await drawer.getByRole('button', {name:'수정', exact:true}).click();
      await drawer.getByRole('textbox', {name:/담당자/}).fill('저장하지 않을 이름');
      await page.keyboard.press('Escape');
      await expect(drawer).toBeHidden();
      // Escape closes only the panel, and the row that opened it has focus again.
      await expect(opener).toBeVisible();
      await expect(opener).toBeFocused();
      await expect(root).not.toContainText('저장하지 않을 이름');
    },
  },
  {
    id: 'composition-basic-form', title: '기본 입력형',
    async run(root) {
      const name = root.getByRole('textbox', {name:/거래처명/});
      const status = root.getByRole('form', {name:'거래처 정보', exact:true}).getByRole('status');
      await name.fill('새 거래처');
      await expect(status).toHaveText('저장하지 않은 변경이 있습니다.');
      await root.getByRole('button', {name:'취소', exact:true}).click();
      await expect(name).toHaveValue('한빛물산');
      await name.fill('');
      await root.getByRole('button', {name:'저장', exact:true}).click();
      await expect(name).toBeFocused();
      await expect(root.getByText('거래처명을 입력해주세요.', {exact:true})).toBeVisible();
      await name.fill('새 거래처');
      await root.getByRole('button', {name:'저장', exact:true}).click();
      await expect(status).toHaveText('새 거래처 정보를 저장했습니다.');
    },
  },
  {
    id: 'composition-order-form', title: '복합 입력형',
    async run(root) {
      const quantity = root.getByRole('spinbutton', {name:'광전 센서 수량', exact:true});
      const total = root.getByLabel('총 주문 금액', {exact:true});
      await expect(total).toHaveText('3,487,000원');
      await quantity.fill('20');
      await quantity.press('Enter');
      await expect(total).toHaveText('4,015,000원');
      await quantity.press('ArrowUp');
      await expect(total).toHaveText('4,067,800원');
      // A quantity out of range is not ordered with the previous one.
      await quantity.fill('0');
      await root.getByRole('button', {name:'주문 등록', exact:true}).click();
      await expect(quantity).toBeFocused();
      await expect(quantity).toHaveAttribute('aria-invalid', 'true');
      await quantity.fill('20');
      await root.getByRole('button', {name:'주문 등록', exact:true}).click();
      await expect(root.getByRole('status').filter({hasText:'주문을 등록했습니다'})).toContainText('4,015,000원');
    },
    async layout(root, wide) {
      await expectPlaced(root.getByRole('region', {name:'주문 품목', exact:true}), root.getByRole('region', {name:'합계', exact:true}), wide);
    },
  },
  {
    id: 'composition-card-list', title: '카드 목록형',
    async run(root) {
      const cards = root.getByRole('list', {name:'설비 목록', exact:true}).getByRole('listitem');
      await expect(cards).toHaveCount(8);
      await root.getByRole('button', {name:'점검 2', exact:true}).click();
      await expect(cards).toHaveCount(2);
      await expect(root.getByRole('status').filter({hasText:'설비 8대'})).toContainText('2대를 표시합니다');
      const search = root.getByRole('searchbox', {name:'설비 검색', exact:true});
      await search.fill('없는 설비');
      await root.getByRole('button', {name:'조건 초기화', exact:true}).click();
      await expect(cards).toHaveCount(8);
      await expect(search).toBeFocused();
    },
  },
  {
    id: 'composition-dashboard', title: '대시보드형',
    async run(root, page) {
      const areas = month => root.getByRole('region', {name:`2026년 ${month}월 지표`, exact:true});
      // The metric, the chart and the table all belong to the period that is named.
      const expectMonth = async (month, {received, chart}) => {
        // The Select popup can hold a status of its own for search results.
        await expect(root.getByRole('status').filter({hasText:/^2026년/})).toHaveText(`2026년 ${month}월 지표를 표시합니다.`);
        await expect(root.locator('[aria-busy="true"]')).toHaveCount(0);
        await expect(areas(month).getByRole('list', {name:'핵심 지표'}).getByRole('listitem').first()).toContainText(`${received}건`);
        await expect(areas(month).getByText(/^접수는 /)).toHaveText(chart);
        await expect(areas(month).locator('tfoot td').first()).toHaveText(String(received));
      };
      await expectMonth(11, {received:198, chart:'접수는 1주 42건에서 4주 58건으로 늘었습니다. 가장 많이 접수된 주는 4주(58건)입니다.'});
      await root.getByRole('combobox', {name:/조회 기간/}).click();
      await page.getByRole('option', {name:'2026년 10월', exact:true}).click();
      await expectMonth(10, {received:169, chart:'접수는 1주 36건에서 4주 49건으로 늘었습니다. 가장 많이 접수된 주는 4주(49건)입니다.'});
      await expect(areas(11)).toHaveCount(0);
    },
  },
];

/**
 * second sits to the end of first when wide, and below it otherwise. The screens measure
 * themselves after they mount, so the check repeats until the layout for the width is there.
 */
async function expectPlaced(first, second, wide) {
  await expect(async () => {
    const [a, b] = [await first.boundingBox(), await second.boundingBox()];
    if (wide) {
      expect(b.x).toBeGreaterThanOrEqual(a.x + a.width - 1);
      expect(b.y).toBeLessThan(a.y + a.height);
    } else expect(b.y).toBeGreaterThanOrEqual(a.y + a.height - 1);
  }).toPass({timeout:5000});
}

module.exports = { compositions };
