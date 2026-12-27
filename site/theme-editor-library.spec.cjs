const {test, expect} = require('@playwright/test');
const {readFile} = require('node:fs/promises');

const url = '/index.html#/theme-editor';
const key = 'idenflu-ui-saved-themes';
const parts = page => {
  const button = name => page.getByRole('button', {name, exact: true});
  const save = page.getByRole('dialog', {name: '테마 저장', exact: true});
  const open = page.getByRole('dialog', {name: '테마 열기', exact: true});
  return {
    button, save, open,
    light: page.getByRole('textbox', {name: '라이트 브랜드 색', exact: true}),
    name: page.getByRole('textbox', {name: '테마 이름', exact: true}),
    title: save.getByRole('textbox', {name: '저장할 이름', exact: true}),
    inSave: name => save.getByRole('button', {name, exact: true}),
    inOpen: name => open.getByRole('button', {name, exact: true}),
    saved: open.getByRole('list', {name: '저장된 테마', exact: true}),
    presets: open.getByRole('list', {name: '프리셋', exact: true}),
    tab: name => open.getByRole('tab', {name}),
    confirm: page.getByRole('alertdialog').or(page.getByRole('dialog', {name: /할까요\?$/})),
    preview: name => page.getByRole('region', {name: `${name} 미리보기`, exact: true}),
    // Opened by keyboard, as a reader without a mouse would.
    async saveAs(title) {
      await button('테마 저장').press('Enter');
      await this.title.fill(title);
      await this.title.press('Enter');
    },
  };
};
const stored = page => page.evaluate(name => localStorage.getItem(name), key);
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test('a named theme survives a reload, is overwritten only on request and is deleted after a confirmation', {tag: ['@mobile', '@theme']}, async ({page}) => {
  await page.goto(url);
  const view = parts(page);
  await view.light.fill('#176545');
  // Editing alone never writes to the lasting store.
  expect(await stored(page)).toBeNull();
  await view.button('테마 저장').press('Enter');
  await expect(view.title).toBeFocused();
  await expect(view.title).toHaveValue('my-brand');
  await view.title.fill('  ');
  await view.title.press('Enter');
  await expect(view.save).toContainText('저장할 이름을 입력해주세요.');
  await expect(view.title).toBeFocused();
  await view.title.fill('신청 화면');
  await view.title.press('Enter');
  await expect(view.save).toBeHidden();
  await expect(page.getByText('‘신청 화면’ 이름으로 이 브라우저에 저장했습니다.', {exact: true})).toBeVisible();
  await expect(view.button('테마 저장')).toBeFocused();

  // Another edit under the same name shows both settings and changes nothing yet.
  await view.light.fill('#6b2f8f');
  const before = await stored(page);
  await view.saveAs('신청 화면');
  await expect(view.save).toContainText('‘신청 화면’ 이름으로 저장한 테마가 있습니다.');
  for (const color of ['#176545', '#6b2f8f']) await expect(view.save).toContainText(color);
  expect(await noOverflow(page)).toBe(true);
  await view.title.press('Enter');
  expect(await stored(page)).toBe(before);
  // Another name ends the question.
  await view.title.fill('신청 화면 2');
  await expect(view.inSave('덮어쓰기')).toHaveCount(0);
  await view.title.press('Enter');
  await view.light.fill('#003e82');
  await view.saveAs('신청 화면');
  await view.inSave('덮어쓰기').press('Enter');
  await expect(view.save).toBeHidden();

  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await expect(view.light).toHaveValue('#1062d3');
  await view.button('테마 열기').press('Enter');
  await expect(view.tab('저장된 테마 2')).toHaveAttribute('aria-selected', 'true');
  await view.inOpen('신청 화면 열기').press('Enter');
  await expect(view.open).toBeHidden();
  await expect(view.light).toHaveValue('#003e82');
  await expect(page.getByText('‘신청 화면’ 테마를 열었습니다.', {exact: true})).toBeVisible();

  await view.button('테마 열기').press('Enter');
  await view.inOpen('신청 화면 삭제').press('Enter');
  await expect(view.confirm).toContainText('‘신청 화면’ 테마를 삭제할까요?');
  await view.confirm.getByRole('button', {name: '취소', exact: true}).press('Enter');
  await expect(view.saved.getByRole('listitem')).toHaveCount(2);
  await view.inOpen('신청 화면 삭제').press('Enter');
  await view.confirm.getByRole('button', {name: '삭제', exact: true}).press('Enter');
  await expect(view.saved.getByRole('listitem')).toHaveCount(1);
  await expect(view.open.getByText('‘신청 화면’ 테마를 삭제했습니다.', {exact: true})).toBeFocused();
  await page.keyboard.press('Escape');
  // The theme on the page is an edit of its own.
  await expect(view.light).toHaveValue('#003e82');
});

test('a preset replaces the edit, which one press brings back', {tag: ['@mobile']}, async ({page}) => {
  await page.goto(url);
  const view = parts(page);
  await view.light.fill('#8a2be2');
  await view.button('테마 열기').press('Enter');
  await view.tab('프리셋').press('Enter');
  await expect(view.presets.getByRole('listitem')).toHaveCount(5);
  expect(await noOverflow(page)).toBe(true);
  await view.inOpen('조밀한 운영 화면 열기').press('Enter');
  await expect(view.light).toHaveValue('#3d4a5c');
  await expect(view.name).toHaveValue('operations');
  await expect(view.preview('라이트').getByRole('button', {name: '저장', exact: true})).toHaveCSS('background-color', 'rgb(61, 74, 92)');
  await expect(page.getByRole('status', {name: '상태별 대비 요약', exact: true})).toHaveText('라이트: 29개 모두 충족다크: 29개 모두 충족');
  await view.button('이전 편집으로 되돌리기').press('Enter');
  await expect(view.light).toHaveValue('#8a2be2');
  await expect(view.name).toHaveValue('my-brand');
  await expect(page.getByText('이전 편집으로 되돌렸습니다.', {exact: true})).toBeFocused();
  // A new edit ends the offer, so it can never drop later work.
  await view.button('초기화').press('Enter');
  await expect(view.button('이전 편집으로 되돌리기')).toBeVisible();
  await view.light.fill('#176545');
  await expect(view.button('이전 편집으로 되돌리기')).toHaveCount(0);
  expect(await stored(page)).toBeNull();
});

test('two themes are compared with the same screens, checks and changed values', {tag: ['@mobile', '@theme']}, async ({page}) => {
  await page.goto(url);
  const view = parts(page);
  await view.light.fill('#176545');
  await view.saveAs('신청 화면');
  await view.light.fill('#ed0b1d');
  const select = page.getByRole('combobox', {name: '비교할 테마'});
  await select.press('Enter');
  await page.getByRole('option', {name: /^신청 화면/}).click();
  const table = page.getByRole('table').filter({hasText: '라이트 브랜드 색'});
  const row = name => table.getByRole('row').filter({has: page.getByRole('rowheader', {name, exact: true})});
  await expect(row('라이트 브랜드 색')).toContainText('#ed0b1d');
  await expect(row('라이트 브랜드 색')).toContainText('#176545');
  await expect(row('라이트 브랜드 색')).toContainText('다름');
  await expect(row('다크 브랜드 색')).toContainText('같음');
  await expect(row('라이트 대비 미달')).toContainText('29개 중 0개');
  // Both settings are named my-brand, and still each area keeps its own colors.
  const button = name => view.preview(name).getByRole('button', {name: '저장', exact: true});
  await expect(button('라이트')).toHaveCSS('background-color', 'rgb(237, 11, 29)');
  await expect(button('비교 라이트')).toHaveCSS('background-color', 'rgb(23, 101, 69)');
  await expect(button('비교 다크')).toBeVisible();
  await page.getByText(/^내보낸 CSS에서 달라지는 색 변수 \d+개$/).press('Enter');
  await expect(page.getByRole('row').filter({hasText: '--ids-primary-hover'})).toBeVisible();
  expect(await noOverflow(page)).toBe(true);
  await view.button('다크').first().press('Enter');
  await expect(view.preview('비교 라이트')).toHaveCount(0);
  // The exported file has only the edited theme.
  await expect(page.getByRole('region', {name: '테마 CSS', exact: true})).not.toContainText('compared-theme');
  await select.press('Enter');
  await page.getByRole('option', {name: '비교 안 함', exact: true}).click();
  await expect(table).toHaveCount(0);
  await expect(view.preview('비교 다크')).toHaveCount(0);
});

test('a theme another tab saves appears, and an overwrite asks again when it changed meanwhile', async ({page, context}) => {
  await page.goto(url);
  const view = parts(page);
  await view.saveAs('공용');
  const other = await context.newPage();
  await other.goto(url);
  const second = parts(other);
  await view.light.fill('#176545');
  await view.saveAs('공용');
  await expect(view.inSave('덮어쓰기')).toBeVisible();
  await second.light.fill('#6b2f8f');
  await second.saveAs('공용');
  await second.inSave('덮어쓰기').press('Enter');
  await expect(second.save).toBeHidden();
  await view.inSave('덮어쓰기').press('Enter');
  await expect(view.save).toContainText('#6b2f8f');
  await view.inSave('취소').press('Enter');
  await second.saveAs('다른 탭');
  await view.button('테마 열기').press('Enter');
  await expect(view.tab('저장된 테마 2')).toBeVisible();
});

test('damaged themes are kept for a backup, and saving works again after they are cleared', {tag: ['@mobile']}, async ({page}) => {
  await page.addInitScript(name => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(name, '{broken'); sessionStorage.setItem('seeded', '1'); } }, key);
  await page.goto(url);
  const view = parts(page);
  await view.saveAs('새 테마');
  await expect(view.save).toContainText('저장된 테마 목록을 읽을 수 없어 바꾸지 않았습니다.');
  expect(await stored(page)).toBe('{broken');
  await view.inSave('취소').press('Enter');
  await view.button('테마 열기').press('Enter');
  await expect(view.open).toContainText('저장된 테마 목록이 손상됐습니다');
  const [download] = await Promise.all([page.waitForEvent('download'), view.inOpen('원본 내려받기').press('Enter')]);
  expect(await readFile(await download.path(), 'utf8')).toBe('{broken');
  await view.inOpen('목록 비우기').press('Enter');
  await view.confirm.getByRole('button', {name: '비우기', exact: true}).press('Enter');
  await expect(view.open).toContainText('저장한 테마가 없습니다.');
  await page.keyboard.press('Escape');
  await view.saveAs('새 테마');
  await expect(view.save).toBeHidden();
  expect(await stored(page)).toContain('새 테마');
});

test('one unreadable theme leaves the others usable', async ({page}) => {
  await page.addInitScript(name => localStorage.setItem(name, JSON.stringify({schemaVersion: 1, themes: [
    {title: '정상', savedAt: '2026-12-26T01:00:00.000Z', settings: {brand: {name: 'good', light: {'--ids-primary': '#176545'}}}},
    {title: '이상', savedAt: '2026-12-26T01:00:00.000Z', settings: {brand: {name: 'bad', light: {'--ids-primary': 'url(https://example.com/x)'}}}},
  ]})), key);
  await page.goto(url);
  const view = parts(page);
  await view.button('테마 열기').press('Enter');
  await expect(view.open).toContainText('읽을 수 없는 테마 1개가 있습니다');
  await view.inOpen('정상 열기').press('Enter');
  await expect(view.light).toHaveValue('#176545');
});

test('a full or blocked store explains itself, and editing and presets still work', {tag: ['@mobile']}, async ({page}) => {
  await page.goto(url);
  const view = parts(page);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (this === localStorage) throw new DOMException('full', 'QuotaExceededError');
      return original.call(this, name, value);
    };
  });
  await view.saveAs('가득 참');
  await expect(view.save).toContainText('브라우저 저장 공간이 부족해 저장하지 못했습니다.');
  await expect(view.title).toBeFocused();
  await view.inSave('취소').press('Enter');

  await page.addInitScript(() => {
    const denied = () => { throw new DOMException('denied', 'SecurityError'); };
    Object.defineProperty(window, 'localStorage', {get: denied});
    Object.defineProperty(window, 'sessionStorage', {get: denied});
  });
  await page.reload();
  await view.light.fill('#6b2f8f');
  await view.saveAs('막힘');
  await expect(view.save).toContainText('이 브라우저에서 저장소를 쓸 수 없어 저장하지 못했습니다.');
  await view.inSave('취소').press('Enter');
  await view.button('테마 열기').press('Enter');
  await expect(view.open).toContainText('저장된 테마를 읽을 수 없습니다');
  await view.tab('프리셋').press('Enter');
  await view.inOpen('여유 있는 신청 화면 열기').press('Enter');
  await expect(view.light).toHaveValue('#176545');
});
