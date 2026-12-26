const { test, expect } = require('@playwright/test');

const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test('file deletion confirms once and keeps the reason in the dialog for retry', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto('/index.html#/patterns/files');
  const example = page.locator('#files-example');
  const saved = example.getByRole('list', {name:'저장된 파일'});
  await example.getByRole('switch', {name:'삭제 요청 실패 재현'}).check();
  const remove = example.getByRole('button', {name:'요구사항 정의서.txt 삭제', exact:true});
  await remove.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('alertdialog', {name:'파일을 삭제할까요?'});
  await expect(dialog.getByRole('button', {name:'취소', exact:true})).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('status')).toHaveText('파일을 삭제하고 있습니다.');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', {name:'취소', exact:true})).toBeDisabled();
  await expect(dialog.getByRole('alert')).toContainText('파일을 삭제하지 못했습니다');
  await expect(saved).toContainText('요구사항 정의서.txt');
  await dialog.getByRole('button', {name:'다시 시도', exact:true}).press('Enter');
  await expect(dialog).toBeHidden();
  await expect(saved).not.toContainText('요구사항 정의서.txt');
  await expect(example.getByRole('button', {name:'화면 설계.txt 다운로드', exact:true})).toBeFocused();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test('project deletion returns focus on cancel and moves to the next target after success', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto('/index.html#/components/dialog');
  const section = page.locator('.idenflu-ui-section').filter({has:page.getByRole('heading', {name:'ConfirmDialog 확인과 재시도'})});
  const remove = name => section.getByRole('button', {name:`${name} 삭제`, exact:true});
  await remove('물류 센터 개선').focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('alertdialog', {name:/프로젝트를 삭제할까요/});
  await expect(dialog.getByRole('button', {name:'취소', exact:true})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(remove('물류 센터 개선')).toBeFocused();

  await page.keyboard.press('Enter');
  const confirm = dialog.getByRole('button', {name:'삭제', exact:true});
  await confirm.click();
  await expect(dialog.getByRole('alert')).toContainText('삭제하지 못했습니다');
  await dialog.getByRole('button', {name:'다시 시도', exact:true}).click();
  await expect(dialog).toBeHidden();
  await expect(remove('모바일 앱 개편')).toBeFocused();

  // A long title and its actions stay readable inside a narrow window.
  await section.getByRole('button', {name:/2027년 상반기 장기 프로젝트 삭제/}).click();
  await expect(dialog).toBeVisible();
  for (const button of await dialog.getByRole('button').all()) await expect(button).toBeInViewport({ratio:1});
  expect(await dialog.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  await page.keyboard.press('Escape');

  const review = section.getByRole('button', {name:'검토 요청', exact:true});
  await review.click();
  const request = page.getByRole('dialog', {name:'팀에 검토를 요청할까요?'});
  await expect(request.getByRole('button', {name:'요청', exact:true})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(request).toBeHidden();
  await expect(review).toBeFocused();
});
