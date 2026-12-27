const { test, expect } = require('@playwright/test');
const { readFile } = require('node:fs/promises');

test('CSV import validates rows, fixes errors and retries only failed rows without duplicates', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto('/index.html#/patterns/files');
  const section = page.locator('.idenflu-ui-section').filter({has:page.getByRole('heading', {name:'CSV로 여러 행 일괄 등록'})});
  const button = name => section.getByRole('button', {name, exact:true});
  const input = section.locator('input[type="file"]');
  const summary = section.getByRole('status').filter({hasText:/전체 \d+행/});
  const sample = async label => {
    const [download] = await Promise.all([page.waitForEvent('download'), button(`${label} 내려받기`).click()]);
    return { name:download.suggestedFilename(), mimeType:'text/csv', buffer:await readFile(await download.path()) };
  };
  const mixed = await sample('정상·오류 혼합 예제');
  const empty = await sample('빈 파일');
  const columns = await sample('열 구조 오류 예제');

  await input.setInputFiles(mixed);
  await expect(summary).toContainText('전체 6행 · 정상 2 · 오류 4');
  await input.setInputFiles(empty);
  await expect(section.getByRole('alert')).toContainText('빈 파일입니다');
  await expect(summary).toHaveCount(0);
  await input.setInputFiles(columns);
  await expect(section.getByRole('alert')).toContainText('열 구조가 다릅니다');
  const csv = text => ({ name:'확인.csv', mimeType:'text/csv', buffer:Buffer.from(text) });
  // A header quoted as one field is one column, not four.
  await input.setInputFiles(csv('"사번,이름,이메일,입사일"\nE-1001,김서연,seoyeon@example.com,2027-01-04\n'));
  await expect(section.getByRole('alert')).toContainText('받은 첫 줄은 1개 열');
  await expect(summary).toHaveCount(0);
  await input.setInputFiles(csv('사번,이름,이메일,입사일,부서\nE-1001,김서연,seoyeon@example.com,2027-01-04,디자인\n'));
  await expect(section.getByRole('alert')).toContainText('받은 첫 줄은 5개 열');
  // A data row with another number of columns and a repeated number are row errors.
  await input.setInputFiles(csv('사번,이름,이메일,입사일\nE-1001,김서연,seoyeon@example.com\nE-1001,이도윤,doyun@example.com,2027-01-04\n'));
  await expect(summary).toContainText('전체 2행 · 정상 0 · 오류 2');
  await expect(section).toContainText('열이 3개입니다');
  await expect(section).toContainText('사번: 3행과 중복됩니다.');
  await expect(section).toContainText('사번: 2행과 중복됩니다.');
  await input.setInputFiles(mixed);
  await expect(summary).toContainText('전체 6행 · 정상 2 · 오류 4');
  await expect(section.getByRole('alert')).toHaveCount(0);

  const edit = async (line, column, value) => {
    await button(`${line}행 ${column} 편집`).click();
    const field = section.getByRole('group', {name:`${column} 편집`, exact:true}).getByRole('textbox');
    await field.fill(value);
    await field.press('Enter');
    await expect(field).toHaveCount(0);
  };
  await section.getByRole('button', {name:'오류 행만', exact:true}).click();
  await expect(section.getByText('2행', {exact:true})).toHaveCount(0);
  await edit(4, '이름', '한지우');
  await edit(5, '이메일', 'jihoon@example.com');
  await edit(5, '입사일', '2027-02-27');
  await edit(6, '사번', 'E-1006');
  // The other row of the duplicate stays an error until the file is checked again.
  await expect(summary).toContainText('오류 1 · 검증 필요 3');
  await button('다시 검증').click();
  await expect(summary).toContainText('정상 6 · 오류 0 · 검증 필요 0');

  await button('6명 등록').click();
  const dialog = page.getByRole('dialog', {name:'담당자 6명을 등록할까요?'});
  await dialog.getByRole('button', {name:'등록', exact:true}).dblclick();
  await expect(dialog).toBeHidden();
  await expect(summary).toContainText('5명을 등록했습니다. 1행은 실패했습니다.');
  await expect(summary).toContainText('등록 완료 5 · 서버에 등록된 담당자 5명');
  await expect(section).toContainText('이메일: 서버에서 다른 담당자가 사용 중입니다.');

  await edit(7, '이메일', 'minsu.jung@example.com');
  await button('다시 검증').click();
  await button('1명 등록').click();
  await page.getByRole('dialog', {name:'담당자 1명을 등록할까요?'}).getByRole('button', {name:'등록', exact:true}).click();
  await expect(summary).toContainText('등록 완료 6 · 서버에 등록된 담당자 6명');
  await expect(button('0명 등록')).toBeDisabled();
  await expect(summary).toBeFocused();

  // Sorting keeps the fixed value on its original line.
  await section.getByRole('button', {name:'전체', exact:true}).click();
  await expect(section.getByText('minsu.jung@example.com')).toBeVisible();

  await input.setInputFiles(empty);
  await expect(summary).toHaveCount(0);
  await expect(section).not.toContainText('minsu.jung@example.com');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
