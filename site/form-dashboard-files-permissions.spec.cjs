const { test, expect } = require('@playwright/test');
const { readFile } = require('node:fs/promises');

async function openExample(page, route) {
  await page.goto('/index.html#/' + route);
  const example = page.locator(`#${route.split('/').pop()}-example`);
  await expect(example).toBeVisible();
  return example;
}

async function expectNoPageOverflow(page) {
  const [scroll, width] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  expect(scroll).toBeLessThanOrEqual(width);
}

// #125
test('save form marks changes, keeps the draft after a failed save and asks before leaving', {tag:['@mobile','@theme']}, async ({page}) => {
  const example = await openExample(page, 'patterns/save-form');
  const name = example.getByRole('textbox', {name:/^프로젝트명/});
  const slug = example.getByRole('textbox', {name:/^프로젝트 주소/});
  const description = example.getByRole('textbox', {name:/^설명/});
  const save = example.getByRole('button', {name:'저장', exact:true});
  const close = example.getByRole('button', {name:'닫기', exact:true});
  const changed = example.getByText('저장하지 않은 변경', {exact:true});
  const requests = example.getByText(/^서버가 받은 저장 요청 \d+건$/);
  const listHeading = example.getByRole('heading', {name:'프로젝트 목록', exact:true});
  const leaveDialog = page.getByRole('dialog', {name:'저장하지 않은 변경이 있습니다'});

  // Restoring the initial value removes the mark, and an unchanged form closes without asking.
  await name.fill('결제 흐름 개선');
  await expect(changed).toBeVisible();
  await name.fill('');
  await expect(changed).toBeHidden();
  await close.click();
  await expect(leaveDialog).toBeHidden();
  await expect(listHeading).toBeFocused();
  await example.getByRole('button', {name:'프로젝트 등록 열기'}).click();

  // Missing values are listed and the first one takes focus.
  await save.click();
  await expect(example.getByRole('region', {name:'2개 항목을 확인해주세요'})).toBeVisible();
  await expect(name).toBeFocused();

  // Two clicks before the loading state renders still send one request. A failure keeps the input.
  await name.fill('결제 흐름 개선');
  await slug.fill('payment-flow');
  await example.getByRole('group', {name:'다음 저장 응답'}).getByRole('button', {name:'저장 실패'}).click();
  await save.evaluate((button) => { button.click(); button.click(); });
  await expect(example.getByRole('alert')).toContainText('저장하지 못했습니다');
  await expect(requests).toHaveText('서버가 받은 저장 요청 1건');
  await expect(name).toHaveValue('결제 흐름 개선');
  await expect(changed).toBeVisible();

  // Retrying with the keyboard saves the same values and makes them the new baseline.
  await example.getByRole('group', {name:'다음 저장 응답'}).getByRole('button', {name:'저장 성공'}).click();
  await save.focus();
  await page.keyboard.press('Enter');
  await expect(example.getByText(/^저장했습니다\./)).toBeVisible();
  await expect(requests).toHaveText('서버가 받은 저장 요청 2건');
  await expect(changed).toBeHidden();
  await expect(save).toBeFocused();
  await close.press('Enter');
  await expect(leaveDialog).toBeHidden();
  await expect(example).toContainText('저장된 프로젝트: 결제 흐름 개선 (payment-flow)');

  // Keep writing returns to the field that was being edited with its value.
  await example.getByRole('button', {name:'프로젝트 수정 열기'}).click();
  await description.fill('결제 단계를 줄입니다.');
  await example.getByRole('navigation', {name:'예제 화면'}).getByRole('button', {name:'프로젝트 목록'}).click();
  await expect(leaveDialog).toBeVisible();
  await expect(leaveDialog.getByRole('button', {name:'계속 작성'})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(leaveDialog).toBeHidden();
  await expect(description).toBeFocused();
  await expect(description).toHaveValue('결제 단계를 줄입니다.');

  // Only discarding removes the draft; the saved values come back.
  await close.click();
  await leaveDialog.getByRole('button', {name:'변경 폐기'}).click();
  await expect(listHeading).toBeFocused();
  await example.getByRole('button', {name:'프로젝트 수정 열기'}).click();
  await expect(description).toHaveValue('');
  await expect(name).toHaveValue('결제 흐름 개선');
  await expect(changed).toBeHidden();
  await expectNoPageOverflow(page);
});

// #126
test('dashboard metrics, chart and table follow one period and separate zero, no data and failure', {tag:['@mobile','@theme']}, async ({page, isMobile}) => {
  const example = await openExample(page, 'patterns/dashboard');
  // The period status; a Select popup can hold its own status for search results.
  const status = example.getByRole('status').filter({hasText:/^2026년/});
  const metrics = example.getByRole('list', {name:'핵심 지표'}).getByRole('listitem');
  const note = example.getByText(/같은 기간 대비$|비교하지 않음$/);
  const totals = example.locator('tfoot td');
  const period = example.getByRole('combobox', {name:/^조회 기간/});
  const choose = async (label) => {
    await period.click();
    await page.getByRole('option', {name:label, exact:true}).click();
  };

  await expect(status).toHaveText('2026년 11월 지표를 표시합니다.');
  // The counted days and the compared month are written once, not on every metric.
  await expect(note).toHaveText('2026년 11월 1일–28일 · 10월 같은 기간 대비');
  await expect(metrics.filter({hasText:'10월'})).toHaveCount(0);
  await expect(metrics).toHaveCount(4);
  await expect(metrics.nth(0)).toContainText('198건');
  await expect(metrics.nth(0)).toContainText('29건 증가');
  await expect(metrics.nth(2)).toContainText('90.9%');
  await expect(metrics.nth(2)).toContainText('5.7%p 증가 · 개선');
  await expect(metrics.nth(3)).toContainText('8건 감소 · 개선');
  // Overdue requests over the limit are named in words as well as in color.
  await expect(metrics.nth(3)).toContainText('조치 필요');
  await expect(metrics.filter({hasText:'조치 필요'})).toHaveCount(1);
  // The table totals match the metrics.
  await expect(totals).toHaveText(['198', '180', '14']);
  await expect(example.getByRole('region', {name:'2026년 11월 주별 처리 현황'})).toBeVisible();

  // #193: the package chart writes both counts, and the dates of a week can always be read.
  const chart = example.getByRole('slider', {name:/확인할 항목$/});
  await expect(chart.locator('.idsChart-value')).toHaveText(['42', '38', '51', '44', '47', '46', '58', '52']);
  await expect(chart).toHaveAttribute('aria-describedby', /.+/);
  const ranges = ['11/1–11/7', '11/8–11/14', '11/15–11/21', '11/22–11/28'];
  if (isMobile) await expect(chart.locator('.idsChart-detail')).toHaveCount(0);
  else await expect(chart.locator('.idsChart-detail')).toHaveText(ranges);
  await chart.press('Home');
  await expect(chart).toHaveAttribute('aria-valuetext', '1주, 11/1–11/7, 접수 42건, 처리 완료 38건');
  await expect(example.locator('.idsChart-tooltip')).toHaveText('1주11/1–11/7접수42건처리 완료38건');

  // The week chosen in November is not chosen in another period.
  await choose('2026년 10월');
  await expect(status).toHaveText('2026년 10월 지표를 표시합니다.');
  await expect(chart).toHaveAttribute('aria-valuetext', /^마지막 항목 4주, 10\/22–10\/28/);
  await expect(chart.locator('.idsChart-band')).toHaveCount(0);
  await expect(example.locator('.idsChart-tooltip')).toHaveCount(0);

  // A counted period with no requests shows 0 and no rate.
  await choose('2026년 9월');
  await expect(status).toHaveText('2026년 9월 지표를 표시합니다.');
  await expect(metrics.nth(0)).toContainText('0건');
  await expect(metrics.nth(2)).toContainText('계산 안 함');
  await expect(example).toContainText('모든 값이 0건입니다');
  await expect(totals).toHaveText(['0', '0', '0']);
  await expect(note).toHaveText('2026년 9월 1일–28일 · 8월 집계가 없어 비교하지 않음');
  await expect(metrics.filter({hasText:'조치 필요'})).toHaveCount(0);
  const plain = await metrics.nth(0).locator('strong').evaluate(node => getComputedStyle(node).color);
  await expect(metrics.nth(3).locator('strong')).toHaveCSS('color', plain);
  await expect(chart.locator('.idsChart-value')).toHaveText(Array(8).fill('0'));

  // A period without records is not shown as zeros.
  await choose('2026년 8월');
  await expect(status).toHaveText('2026년 8월에는 집계된 데이터가 없습니다.');
  await expect(example.getByText('집계된 데이터가 없습니다', {exact:true})).toBeVisible();
  await expect(metrics).toHaveCount(0);
  await expect(example.locator('table')).toHaveCount(0);
  await expect(note).toHaveCount(0);
  await expect(chart).toHaveCount(0);

  // A failure clears the figures and retrying asks for the same period again.
  await choose('2026년 10월');
  await expect(totals).toHaveText(['169', '144', '22']);
  await example.getByRole('button', {name:'조회 실패 재현'}).click();
  // While it loads and after it fails, no period or comparison is claimed for missing figures.
  await expect(status).toHaveText('2026년 10월 지표를 불러오는 중입니다.');
  await expect(note).toHaveCount(0);
  await expect(status).toHaveText('2026년 10월 지표를 불러오지 못했습니다.');
  await expect(metrics).toHaveCount(0);
  await expect(note).toHaveCount(0);
  const retry = example.getByRole('button', {name:'다시 조회'});
  await retry.focus();
  await page.keyboard.press('Enter');
  await expect(status).toHaveText('2026년 10월 지표를 표시합니다.');
  await expect(example.getByRole('region', {name:'2026년 10월 지표'})).toBeFocused();
  await expect(totals).toHaveText(['169', '144', '22']);

  // Labels and values wrap instead of being cut off.
  for (const metric of await metrics.all()) {
    const [scroll, client] = await metric.evaluate((element) => [element.scrollWidth, element.clientWidth]);
    expect(scroll).toBeLessThanOrEqual(client);
  }
  await expectNoPageOverflow(page);
});

test('dashboard metrics take four, two or one column by the width they get', {tag:'@theme'}, async ({page}) => {
  await page.setViewportSize({width:1440, height:1000});
  const example = await openExample(page, 'patterns/dashboard');
  const metrics = example.getByRole('list', {name:'핵심 지표'}).getByRole('listitem');
  await expect(metrics).toHaveCount(4);
  const perLine = async () => {
    const boxes = await metrics.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top));
    return boxes.filter(top => Math.abs(top - boxes[0]) < 1).length;
  };
  await expect.poll(perLine).toBe(4);
  await expect(example.locator('tfoot th')).toHaveCSS('font-weight', '600');
  await expect(example.locator('tfoot td').first()).toHaveCSS('font-weight', '600');

  await page.setViewportSize({width:390, height:844});
  await expect.poll(perLine).toBe(2);
  await expectNoPageOverflow(page);
  // A narrow panel of an app, narrower than any supported window.
  await example.locator('.idenflu-ui-section-content').evaluate(node => { node.style.width = '220px'; });
  await expect.poll(perLine).toBe(1);
  // The clipped line and padding before the first column never reach its text.
  const [text, band] = await metrics.first().evaluate(node => [
    node.querySelector('strong').getBoundingClientRect().left, node.parentElement.parentElement.getBoundingClientRect().left,
  ]);
  expect(text).toBeGreaterThanOrEqual(band - 0.5);
});

// #127
test('attachments keep valid files, upload each file on its own and confirm deletion', {tag:['@mobile','@theme']}, async ({page}) => {
  const example = await openExample(page, 'patterns/files');
  const button = (name) => example.getByRole('button', {name, exact:true});
  const queue = example.getByRole('list', {name:'전송 목록'});
  const saved = example.getByRole('list', {name:'저장된 파일'});

  // Files over a limit are listed with the reason; the valid ones stay.
  await button('예제 파일 추가').click();
  await expect(example.getByText(/^\d+개 파일을 제외했습니다$/)).toBeVisible();
  await expect(example).toContainText('지원하지 않는 형식.csv · PDF, PNG, JPG, TXT 형식만 첨부할 수 있습니다.');
  await expect(example).toContainText('용량 초과.txt · 파일당 5MB까지 첨부할 수 있습니다.');
  await expect(example).toContainText('요구사항 정의서.txt · 같은 이름의 파일이 이미 목록에 있습니다.');
  for (const file of ['회의록.txt', '전송 실패 재현.txt', '현장 사진.txt']) await expect(queue).toContainText(file);

  // Removing a file that was never sent needs no confirmation.
  await button('전송 시작').click();
  await button('회의록.txt 전송 취소').click();
  await expect(button('회의록.txt 재시도')).toBeFocused();
  // One cancelled and one failed upload do not stop the third.
  await expect(saved).toContainText('현장 사진.txt', {timeout:10000});
  await expect(button('전송 실패 재현.txt 재시도')).toBeVisible({timeout:10000});
  await expect(queue).toContainText('전송 취소됨');

  // Retrying sends only the failed file.
  await button('전송 실패 재현.txt 재시도').click();
  await expect(saved).toContainText('전송 실패 재현.txt', {timeout:10000});
  await expect(queue).toContainText('회의록.txt');
  await expect(queue).toContainText('전송 취소됨');
  await button('회의록.txt 목록에서 제거').click();
  await expect(example.getByRole('list', {name:'전송 목록'})).toHaveCount(0);

  // A stored file downloads under its own name.
  const [download] = await Promise.all([page.waitForEvent('download'), button('요구사항 정의서.txt 다운로드').click()]);
  expect(download.suggestedFilename()).toBe('요구사항 정의서.txt');
  expect(await readFile(await download.path(), 'utf8')).toContain('파일별로 취소하고 다시 전송');

  // Cancelling keeps the file and returns focus; confirming removes only that file and moves on.
  const dialog = page.getByRole('alertdialog', {name:'파일을 삭제할까요?'});
  const remove = button('요구사항 정의서.txt 삭제');
  await remove.focus();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', {name:'취소', exact:true}).press('Enter');
  await expect(dialog).toBeHidden();
  await expect(remove).toBeFocused();
  await expect(saved).toContainText('요구사항 정의서.txt');
  await page.keyboard.press('Enter');
  await dialog.getByRole('button', {name:'삭제', exact:true}).press('Enter');
  await expect(dialog).toBeHidden();
  await expect(saved).not.toContainText('요구사항 정의서.txt');
  await expect(saved).toContainText('화면 설계.txt');
  await expect(button('화면 설계.txt 다운로드')).toBeFocused();
  await expectNoPageOverflow(page);
});

// #128
test('roles change menus, row actions and details, and a revoked permission is never saved', {tag:['@mobile','@theme']}, async ({page}) => {
  const example = await openExample(page, 'patterns/permissions');
  const role = (name) => example.getByRole('group', {name:'로그인한 역할'}).getByRole('button', {name, exact:true});
  const button = (name) => example.getByRole('button', {name, exact:true});
  const heading = (name) => example.getByRole('heading', {name, exact:true});
  const owner = example.getByRole('textbox', {name:'담당자', exact:true});
  const memo = example.getByRole('textbox', {name:'메모', exact:true});
  const menu = example.getByRole('navigation', {name:'예제 메뉴'}).getByRole('button');

  // An editor changes the owner and saves it.
  await expect(menu).toHaveText(['공지', '프로젝트']);
  await button('디자인 시스템 v2 수정').press('Enter');
  await expect(heading('프로젝트 상세')).toBeFocused();
  await owner.fill('최유진');
  await button('저장').press('Enter');
  await expect(example.getByText('저장했습니다.', {exact:true})).toBeVisible();

  // A temporary lock keeps the action disabled with its reason.
  await button('목록으로').click();
  await button('모바일 앱 온보딩 수정').click();
  await expect(button('저장')).toBeDisabled();
  await expect(owner).not.toBeEditable();
  await expect(owner).toHaveAccessibleDescription(/검토가 끝나면 다시 수정할 수 있습니다/);

  // The viewer sees the saved change read-only, without edit actions, and hears why on the field.
  await role('뷰어').click();
  await expect(heading('프로젝트 목록')).toBeVisible();
  await expect(button('디자인 시스템 v2 보기')).toBeVisible();
  await expect(example.getByRole('button', {name:/ 수정$/})).toHaveCount(0);
  await button('디자인 시스템 v2 보기').press('Enter');
  await expect(owner).toHaveValue('최유진');
  await expect(owner).not.toBeEditable();
  await owner.focus();
  await expect(owner).toHaveAccessibleDescription(/현재 역할은 프로젝트를 수정할 수 없습니다/);
  await expect(button('저장')).toHaveCount(0);

  // Without access the menu is hidden and a shared link shows nothing of the project.
  await role('외부 협력사').click();
  await expect(menu).toHaveText(['공지']);
  await expect(heading('공지')).toBeVisible();
  await button('공유받은 링크 열기').click();
  await expect(example).toContainText('/projects/PRJ-003');
  await expect(example.getByText('이 화면을 볼 권한이 없습니다', {exact:true})).toBeVisible();
  await expect(example).not.toContainText('파트너 포털');
  await expect(example).not.toContainText('박지훈');
  await button('공지로 이동').press('Enter');
  await expect(heading('공지')).toBeFocused();

  // A permission revoked during work is refused by the server and not shown as saved.
  await role('편집자').click();
  await button('파트너 포털 수정').click();
  await memo.fill('권한 회수 전에 고친 메모');
  await button('편집 권한 회수').click();
  await button('저장').click();
  const refused = example.getByRole('alert').filter({hasText:'권한이 변경되어 저장하지 못했습니다'});
  await expect(refused).toBeFocused();
  await expect(example.getByText('저장했습니다.', {exact:true})).toHaveCount(0);
  await expect(memo).toHaveValue('계약 자료를 공유하는 화면을 만듭니다.');
  await expect(memo).not.toBeEditable();
  await expect(button('저장')).toHaveCount(0);
  await button('목록으로').click();
  await expect(button('파트너 포털 보기')).toBeVisible();

  // Switching roles leaves no draft, data or action of the previous role.
  await role('뷰어').click();
  await role('편집자').click();
  await button('파트너 포털 수정').click();
  await memo.fill('역할 전환 전 초안');
  await role('뷰어').click();
  await expect(heading('프로젝트 목록')).toBeVisible();
  await expect(memo).toHaveCount(0);
  await button('파트너 포털 보기').click();
  await expect(memo).toHaveValue('계약 자료를 공유하는 화면을 만듭니다.');
  await expectNoPageOverflow(page);
});
