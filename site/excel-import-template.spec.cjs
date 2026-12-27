const {test, expect} = require('@playwright/test');
const {readFile} = require('node:fs/promises');
const {auditAxe} = require('../tests/axe.cjs');

// The excel-import template (?template=excel-import), run on the .xlsx files it offers.
// The reader itself is covered byte by byte in tests/excel-import.test.mjs.
const mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const both = {tag: ['@mobile']};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const dialog = (page, name) => page.getByRole('dialog', {name});
const step = (page, name) => page.getByRole('heading', {level: 2, name, exact: true});
const summary = page => page.getByRole('status').filter({hasText: '등록 가능'});
const input = page => page.locator('input[type=file]');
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
const open = async page => {
  await page.goto('/index.html?template=excel-import');
  await expect(step(page, '파일 선택')).toBeVisible();
};
/** Downloads a sample as a reader would and picks the downloaded file. */
const pickSample = async (page, name) => {
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, `${name} 내려받기`).click()]);
  expect(download.suggestedFilename()).toMatch(/\.xlsx$/);
  await input(page).setInputFiles({name: download.suggestedFilename(), mimeType, buffer: await readFile(await download.path())});
  await expect(page.getByText(/^시트 1개를 찾았습니다/)).toBeVisible();
  await button(page, '다음').click();
  await expect(step(page, '열 연결')).toBeFocused();
};
const openMixed = async page => {
  await open(page);
  await pickSample(page, '오류가 섞인 샘플');
  await choose(page, page, /^관리 부서/, /사용처/);
  await button(page, '검증').click();
  await expect(step(page, '검증과 수정')).toBeFocused();
};
const field = (scope, name) => scope.getByRole('textbox', {name});
const save = scope => button(scope, '저장').click();

test('a clean file is mapped, checked and registered into the list', both, async ({page}) => {
  await open(page);
  await button(page, '다음').click();
  await expect(page.getByText('등록할 파일을 골라주세요.')).toBeVisible();
  await expect(input(page)).toBeFocused();
  await pickSample(page, '정상 샘플');
  await expect(page.getByRole('combobox', {name: /^취득가/})).toContainText('F열');
  await button(page, '검증').click();
  await expect(summary(page)).toHaveText('전체 4행 · 등록 가능 4 · 수정 필요 0 · 다시 검증 0');
  await button(page, '4건 등록').click();
  await button(dialog(page, '자산 4건을 등록할까요?'), '등록').click();
  await expect(step(page, '4건을 등록했습니다')).toBeFocused();
  await button(page, '자산 목록 보기').click();
  await expect(step(page, '등록한 자산 8건')).toBeVisible();
  await expect(page.getByText('IT-2026-051')).toBeVisible();
  await noOverflow(page);
  // The import starts over.
  await menu(page, '일괄 등록');
  await expect(step(page, '파일 선택')).toBeVisible();
});

test('wrong rows are fixed, checked again and registered; failures keep the input', both, async ({page}) => {
  await open(page);
  await pickSample(page, '오류가 섞인 샘플');
  // The title row was found below the document heading, and one column has an unknown name.
  await expect(page.getByRole('combobox', {name: '제목 행'})).toContainText('2행');
  const department = page.getByRole('combobox', {name: /^관리 부서/});
  await button(page, '검증').click();
  await expect(department).toBeFocused();
  await expect(page.getByText('값을 읽을 열을 골라주세요.')).toBeVisible();
  await choose(page, page, /^관리 부서/, /사용처/);
  await situation(page, '다음 저장 실패');
  await button(page, '검증').click();
  await expect(page.getByRole('alert')).toContainText('서버에 연결하지 못했습니다');
  await expect(department).toContainText('사용처');
  await button(page, '검증').click();
  await expect(step(page, '검증과 수정')).toBeFocused();
  await expect(summary(page)).toHaveText('전체 8행 · 등록 가능 2 · 수정 필요 6 · 다시 검증 0');
  await expect(page.getByText('자산번호: 이미 등록된 자산번호입니다.')).toBeVisible();

  // Closing with the keyboard returns to the row. A value that is still wrong stays open.
  await button(page, '4행 수정').click();
  let edit = dialog(page, '4행 수정');
  await expect(field(edit, /자산명/)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button(page, '4행 수정')).toBeFocused();
  await button(page, '4행 수정').click();
  await save(edit);
  await expect(field(edit, /자산명/)).toBeFocused();
  await field(edit, /자산명/).fill('24인치 모니터');
  await page.keyboard.press('Enter');
  await expect(edit).toBeHidden();

  await button(page, '5행 수정').click();
  await choose(page, dialog(page, '5행 수정'), /분류/, '노트북');
  await save(dialog(page, '5행 수정'));
  await button(page, '6행 수정').click();
  await field(dialog(page, '6행 수정'), /취득일/).fill('2026-11-30');
  await save(dialog(page, '6행 수정'));
  // One new number clears both rows that shared it.
  await button(page, '7행 수정').click();
  await field(dialog(page, '7행 수정'), /자산번호/).fill('IT-2026-044');
  await save(dialog(page, '7행 수정'));
  await expect(summary(page)).toHaveText('전체 8행 · 등록 가능 2 · 수정 필요 1 · 다시 검증 5');

  // Looking at the list keeps the rows.
  await menu(page, '자산 목록');
  await menu(page, '일괄 등록');
  await situation(page, '다음 저장 실패');
  await button(page, '5행 다시 검증').click();
  await expect(page.getByRole('alert')).toContainText('고친 값은 그대로');
  await button(page, '5행 다시 검증').click();
  await expect(summary(page)).toHaveText('전체 8행 · 등록 가능 7 · 수정 필요 1 · 다시 검증 0');

  await situation(page, '다음 저장 실패');
  await button(page, '7건 등록').click();
  const confirm = dialog(page, '자산 7건을 등록할까요?');
  await expect(confirm).toContainText('나머지 1행');
  await button(confirm, '등록').click();
  await expect(confirm.getByRole('alert')).toBeVisible();
  await button(confirm, '다시 시도').click();
  await expect(confirm).toBeHidden();
  await expect(summary(page)).toHaveText('7건을 등록했습니다. 전체 1행 · 등록 가능 0 · 수정 필요 1 · 다시 검증 0');
  await expect(step(page, '검증과 수정')).toBeFocused();
  await noOverflow(page);

  await button(page, '8행 수정').click();
  edit = dialog(page, '8행 수정');
  await field(edit, /자산번호/).fill('IT-2026-045');
  await save(edit);
  await button(page, '1행 다시 검증').click();
  await button(page, '1건 등록').click();
  await button(dialog(page, '자산 1건을 등록할까요?'), '등록').click();
  await expect(step(page, '8건을 등록했습니다')).toBeFocused();
});

test('rows are excluded and leaving asks before the edits are lost', both, async ({page}) => {
  await openMixed(page);
  await button(page, '7행 수정').click();
  await button(dialog(page, '7행 수정'), '행 제외').click();
  await expect(step(page, '검증과 수정')).toBeFocused();
  await expect(summary(page)).toHaveText('7행을 제외했습니다. 전체 7행 · 등록 가능 2 · 수정 필요 4 · 다시 검증 1');
  const leaving = dialog(page, '남은 행을 버릴까요?');
  await button(page, '열 연결로').click();
  await button(leaving, '계속 작업').click();
  await expect(button(page, '열 연결로')).toBeFocused();
  await situation(page, '처음 데이터로 되돌리기');
  await button(leaving, '계속 작업').click();
  await expect(summary(page)).toContainText('전체 7행');
  await button(page, '열 연결로').click();
  await button(leaving, '버리기').click();
  await expect(step(page, '열 연결')).toBeFocused();
  await expect(page.getByRole('combobox', {name: /^관리 부서/})).toContainText('사용처');
});

test('a file that cannot be read says why and the next one works', both, async ({page}) => {
  await open(page);
  const pick = (name, content) => input(page).setInputFiles({name, mimeType, buffer: Buffer.from(content)});
  const alert = page.getByRole('alert');
  await pick('자산.xlsx', '자산번호,자산명');
  await expect(alert).toContainText('엑셀 파일이 아닙니다');
  await pick('자산.xlsx', [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
  await expect(alert).toContainText('암호 없이 .xlsx로');
  await pick('자산.xlsx', 'PK\u0003\u0004 끊긴 파일');
  await expect(alert).toContainText('손상');
  await button(page, '다음').click();
  await expect(input(page)).toBeFocused();
  // The field refuses other types and oversized files before they are read.
  await pick('자산.xls', 'x');
  await expect(page.getByText('지원하지 않는 파일 형식입니다.')).toBeVisible();
  await pick('자산.xlsx', Buffer.alloc(2 * 1024 * 1024 + 1));
  await expect(page.getByText('파일 크기가 허용 범위를 초과합니다.')).toBeVisible();
  await noOverflow(page);
  await pickSample(page, '정상 샘플');
  await expect(alert).toHaveCount(0);
});

test('every step passes axe and fits the screen in each theme', {tag: ['@theme', '@mobile']}, async ({page}) => {
  const audit = async () => {
    // Colors are final only after every transition, including the dialog and its backdrop.
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter(item => item.playState !== 'finished').length)).toBe(0);
    const {unexpected, incomplete} = await auditAxe(page);
    expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
    await noOverflow(page);
  };
  await open(page);
  await audit();
  await pickSample(page, '오류가 섞인 샘플');
  await audit();
  await choose(page, page, /^관리 부서/, /사용처/);
  await button(page, '검증').click();
  await expect(step(page, '검증과 수정')).toBeFocused();
  await audit();
  await button(page, '5행 수정').click();
  const edit = dialog(page, '5행 수정');
  await expect(edit).toBeVisible();
  await expect(edit).toHaveCSS('opacity', '1');
  await expect(edit.getByRole('combobox', {name: /분류/})).toBeFocused();
  await audit();
});
