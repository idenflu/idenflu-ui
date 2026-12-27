const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// The inspections template as a standalone screen (?template=inspections).
const both = {tag: ['@mobile']};
const open = async page => {
  await page.goto('/index.html?template=inspections');
  await expect(count(page, '검사 필요 3건')).toBeVisible();
};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const dialog = (page, name) => page.getByRole('dialog', {name});
const title = (page, name) => page.getByRole('heading', {level: 1, name, exact: true});
const count = (page, name) => page.getByRole('heading', {level: 2, name, exact: true});
const menu = (page, name) => button(page.getByRole('navigation', {name: '주요 메뉴'}), name).click();
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const choose = async (page, scope, label, option) => {
  await scope.getByRole('combobox', {name: label}).click();
  await page.getByRole('option', {name: option, exact: true}).click();
};
const verdict = (page, item, name) => page.getByRole('radiogroup', {name: item}).getByRole('radio', {name, exact: true});
const upload = (scope, name) => scope.locator('input[type="file"]').and(scope.getByLabel(name));
const noOverflow = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
/** A real picture, as the screen decodes each file before it takes it. */
const photo = async (page, name, type = 'image/png') => {
  const url = await page.evaluate(mime => {
    const canvas = Object.assign(document.createElement('canvas'), {width: 80, height: 60});
    canvas.getContext('2d').fillRect(10, 10, 40, 20);
    return canvas.toDataURL(mime);
  }, type);
  return {name, mimeType: type, buffer: Buffer.from(url.split(',')[1], 'base64')};
};
const control = '제어 모듈 CM-2612-07', housing = '알루미늄 하우징 AH-2612-15', recheck = '제어 모듈 CM-2612-06';

test('inspections: a defect goes from its photo through correction and two rechecks', both, async ({page}) => {
  await open(page);
  await button(page, control).click();
  await expect(title(page, control)).toBeFocused();
  await button(page, '검사 완료').click();
  await expect(page.getByText(/판정을 골라주세요/)).toHaveCount(4);
  await expect(verdict(page, '납땜', '적합')).toBeFocused();
  // Verdicts are chosen with the keyboard alone.
  await page.keyboard.press('Space');
  await expect(verdict(page, '납땜', '적합')).toBeChecked();
  await verdict(page, '커넥터 체결', '적합').focus();
  await page.keyboard.press('ArrowRight');
  await expect(verdict(page, '커넥터 체결', '부적합')).toBeChecked();
  await verdict(page, '전원 작동', '적합').check();
  await verdict(page, '포장', '적합').check();
  await expect(page.getByText('4개 중 4개 판정 · 부적합 1개')).toBeVisible();
  await button(page, '검사 완료').click();
  const defect = page.getByRole('group', {name: '커넥터 체결 불량 내용'});
  await expect(defect.getByRole('combobox', {name: /불량 사유/})).toBeFocused();
  await choose(page, defect, /불량 사유/, '조립 불량');
  await button(page, '검사 완료').click();
  const picker = upload(defect, /커넥터 체결 불량 사진/);
  await expect(picker).toBeFocused();
  await picker.setInputFiles(await photo(page, '들뜸.png'));
  await expect(button(defect, '들뜸.png 크게 보기')).toBeVisible();
  // Choosing the other verdict by mistake keeps what was written.
  await verdict(page, '커넥터 체결', '적합').check();
  await expect(defect).toBeHidden();
  await verdict(page, '커넥터 체결', '부적합').check();
  await expect(button(defect, '들뜸.png 크게 보기')).toBeVisible();

  await situation(page, '다음 저장 실패');
  await button(page, '검사 완료').click();
  const confirm = dialog(page, '1차 검사를 완료할까요?');
  await expect(confirm).toContainText('부적합 1건을 시정 조치로 넘깁니다.');
  await button(confirm, '완료').click();
  await expect(confirm.getByRole('alert')).toBeVisible();
  await button(confirm, '다시 시도').click();
  await expect(count(page, '시정 조치')).toBeVisible();
  await expect(title(page, control)).toBeFocused();

  // A recheck needs every correction.
  await button(page, '재검사 요청').click();
  await expect(page.getByText('시정 조치 1건을 기록한 뒤 재검사를 요청해주세요.')).toBeVisible();
  await expect(button(page, '커넥터 체결 조치 기록')).toBeFocused();
  const correct = async (fail, earlier) => {
    if (fail) await situation(page, '다음 저장 실패');
    await button(page, '커넥터 체결 조치 기록').click();
    const form = dialog(page, '커넥터 체결 시정 조치');
    await button(form, '저장').click();
    await expect(form.getByRole('textbox', {name: /원인/})).toBeFocused();
    await form.getByRole('textbox', {name: /원인/}).fill('체결 확인을 빠뜨렸습니다.');
    await form.getByRole('textbox', {name: /조치 내용/}).fill('다시 체결했습니다.');
    await choose(page, form, /조치한 사람/, '윤지호');
    await upload(form, /조치 사진/).setInputFiles(await photo(page, '조치.jpg', 'image/jpeg'));
    await expect(button(form, '조치.jpg 크게 보기')).toHaveCount(1);
    await button(form, '저장').click();
    if (fail) {
      await expect(form.getByRole('alert')).toContainText('입력한 내용은 그대로');
      await expect(form.getByRole('textbox', {name: /조치 내용/})).toHaveValue('다시 체결했습니다.');
      await button(form, '저장').click();
    }
    await expect(form).toBeHidden();
    await expect(button(page, '커넥터 체결 조치 수정')).toBeFocused();
    // Each round keeps its own photo: one here and, from the second round on, one in the earlier record.
    await expect(button(page.getByRole('region', {name: '시정 조치', exact: true}), '조치.jpg 크게 보기')).toHaveCount(1);
    await expect(button(page.getByRole('region', {name: '지난 부적합과 시정 조치'}), '조치.jpg 크게 보기')).toHaveCount(earlier);
  };
  await correct(true, 0);
  await situation(page, '다음 저장 실패');
  await button(page, '재검사 요청').click();
  await expect(page.getByRole('alert')).toContainText('서버에 연결하지 못했습니다');
  await button(page, '재검사 요청').click();

  // Only the failed item is judged again, next to its earlier record.
  await expect(count(page, '2차 재검사')).toBeVisible();
  await expect(title(page, control)).toBeFocused();
  await expect(page.getByRole('radiogroup')).toHaveCount(1);
  await expect(page.getByText('다시 체결했습니다.')).toBeVisible();
  await verdict(page, '커넥터 체결', '부적합').check();
  await choose(page, defect, /불량 사유/, '작동 이상');
  await picker.setInputFiles(await photo(page, '재발.png'));
  await button(page, '재검사 완료').click();
  await button(dialog(page, '2차 재검사를 완료할까요?'), '완료').click();
  await expect(page.getByText('1건 중 0건 기록')).toBeVisible();
  await expect(count(page, '지난 부적합과 시정 조치')).toBeVisible();
  await correct(false, 1);
  await button(page, '재검사 요청').click();
  await verdict(page, '커넥터 체결', '적합').check();
  await button(page, '재검사 완료').click();
  await button(dialog(page, '3차 재검사를 완료할까요?'), '완료').click();
  await expect(page.getByText('재검사에서 부적합 항목이 모두 적합으로 바뀌어 합격했습니다.')).toBeVisible();
  const history = page.getByRole('region', {name: '처리 이력'}).getByRole('listitem');
  await expect(history).toHaveCount(7);
  await expect(history.last()).toContainText('3차 재검사 완료 · 모두 적합');
  await noOverflow(page);
  await button(page, '목록으로').click();
  // It left the filtered list, so the list title takes the focus.
  await expect(count(page, '검사 필요 2건')).toBeFocused();
});

test('inspections: photos are checked, previewed, removed and kept in a draft', both, async ({page}) => {
  await open(page);
  await button(page, control).click();
  await verdict(page, '납땜', '부적합').check();
  const defect = page.getByRole('group', {name: '납땜 불량 내용'}), picker = upload(defect, /납땜 불량 사진/);
  await picker.setInputFiles({name: '기록.txt', mimeType: 'text/plain', buffer: Buffer.from('text')});
  await expect(defect.getByRole('listitem')).toHaveCount(0);
  await picker.setInputFiles({name: '가짜.png', mimeType: 'image/png', buffer: Buffer.from('not a picture')});
  await expect(defect.getByText('이미지로 읽을 수 없는 파일을 제외했습니다: 가짜.png')).toBeVisible();
  await picker.setInputFiles([await photo(page, '첫째.png'), await photo(page, '둘째.png')]);
  await expect(defect.getByRole('listitem')).toHaveCount(2);
  await picker.setInputFiles([await photo(page, '셋째.png'), await photo(page, '넷째.png')]);
  await expect(defect.getByText(/3장까지 추가할 수 있습니다/)).toBeVisible();
  await expect(defect.getByRole('listitem')).toHaveCount(2);

  await button(defect, '첫째.png 크게 보기').focus();
  await page.keyboard.press('Enter');
  const preview = dialog(page, '납땜 불량 사진');
  await expect(preview.getByText('첫째.png · 1/2')).toBeVisible();
  await expect.poll(() => preview.getByRole('img', {name: '납땜 불량 사진: 첫째.png'}).evaluate(image => image.naturalWidth)).toBe(80);
  await page.keyboard.press('ArrowRight');
  await expect(preview.getByText('둘째.png · 2/2')).toBeVisible();
  await noOverflow(page);
  await page.keyboard.press('Escape');
  await expect(preview).toBeHidden();
  await expect(button(defect, '첫째.png 크게 보기')).toBeFocused();
  await button(defect, '첫째.png 삭제').click();
  await expect(defect.getByRole('listitem')).toHaveCount(1);
  await expect(picker).toBeFocused();

  // Leaving asks first; a failed save keeps the photo and a saved one comes back.
  await button(page, '목록으로').click();
  await button(page, '계속 검사').click();
  await menu(page, '시정 조치');
  await button(page, '계속 검사').click();
  await situation(page, '다음 저장 실패');
  await button(page, '임시 저장').click();
  await expect(page.getByRole('alert').filter({hasText: '입력한 내용은 그대로'})).toBeVisible();
  await button(page, '임시 저장').click();
  await expect(page.getByText('저장됨', {exact: true})).toBeVisible();
  await button(page, '목록으로').click();
  await expect(button(page, control)).toBeFocused();
  await expect(page.getByRole('listitem').filter({hasText: control})).toContainText('검사 중');
  await button(page, control).click();
  await expect(verdict(page, '납땜', '부적합')).toBeChecked();
  await expect(button(defect, '둘째.png 크게 보기')).toBeVisible();
  await defect.getByRole('textbox', {name: '상세 내용'}).fill('버릴 내용');
  await button(page, '목록으로').click();
  await button(page, '버리기').click();
  await expect(button(page, control)).toBeFocused();
  await noOverflow(page);
});

test('inspections: a lot is registered once and inspected at once', both, async ({page}) => {
  await open(page);
  await situation(page, '데이터 없이 시작');
  await button(page, '첫 검사 등록').click();
  const form = dialog(page, '검사 등록');
  await button(form, '등록').click();
  await expect(form.getByRole('combobox', {name: /제품/})).toBeFocused();
  await choose(page, form, /제품/, '구동 모터');
  await form.getByRole('textbox', {name: /로트 번호/}).fill('DM-1');
  await page.keyboard.press('Escape');
  await button(page, '계속 입력').click();
  await expect(form.getByRole('textbox', {name: /로트 번호/})).toHaveValue('DM-1');
  await choose(page, form, /검사자/, '정유진');
  await button(form, '등록').click();
  await expect(title(page, '구동 모터 DM-1')).toBeFocused();
  for (const item of ['축 흔들림', '작동 소음', '배선']) await verdict(page, item, '적합').check();
  await button(page, '검사 완료').click();
  await button(dialog(page, '1차 검사를 완료할까요?'), '완료').click();
  await expect(page.getByText('모든 검사 항목이 적합해 합격했습니다.')).toBeVisible();
  await button(page, '목록으로').click();
  await button(page, '검사 등록').click();
  await choose(page, form, /제품/, '구동 모터');
  await form.getByRole('textbox', {name: /로트 번호/}).fill('DM-1');
  await choose(page, form, /검사자/, '정유진');
  await button(form, '등록').click();
  await expect(form.getByText('이 로트의 입고 검사는 QC-1044로 등록되어 있습니다.')).toBeVisible();
  await expect(form.getByRole('textbox', {name: /로트 번호/})).toBeFocused();
  await noOverflow(page);
});

test('inspections: loading errors, empty data and axe in each theme', {tag: ['@theme', '@mobile']}, async ({page}) => {
  const audit = async () => {
    // The photo dialog and its backdrop fade in separately. Measure their final colors.
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter(item => item instanceof CSSTransition).length)).toBe(0);
    const {unexpected, incomplete} = await auditAxe(page);
    expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
    await noOverflow(page);
  };
  await open(page);
  await audit();
  await button(page, recheck).click();
  await verdict(page, '커넥터 체결', '부적합').check();
  await button(page, '재검사 완료').click();
  await expect(page.getByText('불량 사유를 골라주세요.')).toBeVisible();
  await audit();
  await button(page, '커넥터-들뜸.svg 크게 보기').click();
  const preview = dialog(page, '커넥터 체결 1차 불량 사진');
  await expect(preview).toBeVisible();
  await expect(preview).toHaveCSS('opacity', '1');
  await audit();
  await page.keyboard.press('Escape');
  await menu(page, '시정 조치');
  await button(page, '버리기').click();
  await expect(count(page, '조치 필요 1건')).toBeVisible();
  await audit();
  await button(page, '표면 · 긁힘·찍힘').click();
  await expect(title(page, housing)).toBeFocused();
  await button(page, '표면 조치 기록').click();
  await button(dialog(page, '표면 시정 조치'), '저장').click();
  await audit();
  await button(dialog(page, '표면 시정 조치'), '취소').click();
  await situation(page, '조회 실패로 다시 열기');
  await expect(page.getByText('검사 목록을 불러오지 못했습니다')).toBeVisible();
  await audit();
  await button(page, '다시 조회').click();
  await expect(count(page, '조치 필요 1건')).toBeVisible();
  await situation(page, '데이터 없이 시작');
  await expect(page.getByText('조치할 부적합이 없습니다')).toBeVisible();
  await menu(page, '검사');
  await expect(page.getByText('등록한 검사가 없습니다')).toBeVisible();
  await audit();
});
