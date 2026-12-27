const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { auditAxe } = require('../tests/axe.cjs');

// #270 and #273: one list that keeps its place through a detail, a failed save, Back and reload.
const route = '#/patterns/project-workflow';
const open = async (page, query = '') => {
  await page.goto(`/index.html${query}${route}`);
  await expect(page.locator('.project-workflow-scroll [data-project-id], section[aria-label="프로젝트 상세"] h3').first()).toBeVisible();
};
const grid = page => page.getByRole('region', { name: '프로젝트 목록 표' });
const rows = page => grid(page).locator('tbody tr:has([data-project-id])');
const ids = page => rows(page).locator('[data-project-id]').evaluateAll(items => items.map(item => item.dataset.projectId));
const area = page => page.locator('.project-workflow-scroll');
const params = page => page.evaluate(() => Object.fromEntries(new URLSearchParams(location.search)));
const requests = page => page.locator('p', { hasText: /^최근 요청:/ });
const respond = async (page, name) => {
  await page.getByRole('combobox', { name: '다음 응답' }).click();
  await page.getByRole('option', { name, exact: true }).click();
};
const detail = page => page.getByRole('region', { name: '프로젝트 상세' });
const back = page => detail(page).getByRole('button', { name: '목록으로' });
const nextPage = async page => {
  const [first] = await ids(page);
  await page.getByRole('navigation', { name: /프로젝트 목록/ }).getByRole('button', { name: /다음/ }).click();
  await expect.poll(async () => ((await ids(page))[0] ?? first) !== first).toBe(true);
};

test('sorting, page, widths, focus and scroll come back after a detail, Back and reload', { tag: ['@theme', '@mobile'] }, async ({ page }) => {
  await open(page, '?campaign=winter');
  const narrow = page.viewportSize().width < 600;
  await grid(page).getByRole('button', { name: /^마감일/ }).click();
  await expect(grid(page).getByRole('columnheader', { name: /마감일/ })).toHaveAttribute('aria-sort', 'ascending');
  await nextPage(page);
  const handle = page.getByRole('separator', { name: /프로젝트/ }).first();
  await handle.focus();
  await page.keyboard.press('ArrowRight');
  const width = () => grid(page).locator('thead th').first().evaluate(node => Math.round(node.getBoundingClientRect().width));
  const saved = await width(), list = await ids(page);
  await area(page).evaluate(node => node.scrollTo(0, 160));
  const target = grid(page).locator(`[data-project-id="${list[5]}"]`);
  await target.scrollIntoViewIfNeeded();
  const top = await area(page).evaluate(node => node.scrollTop);
  expect(top).toBeGreaterThan(0);
  await target.click();
  await expect(detail(page).getByRole('heading')).toBeFocused();
  await expect(grid(page)).toHaveCount(narrow ? 0 : 1);
  expect(await params(page)).toEqual({ campaign: 'winter', 'projects.sort': 'due.asc', 'projects.page': '2', 'projects.id': list[5] });
  const log = await requests(page).textContent();

  await back(page).click();
  await expect(target).toBeFocused();
  await expect(target).toBeInViewport();
  expect(await ids(page)).toEqual(list);
  expect(Math.abs(await area(page).evaluate(node => node.scrollTop) - top)).toBeLessThanOrEqual(1);
  expect(await width()).toBe(saved);
  expect(await requests(page).textContent(), 'closing the detail asks for nothing').toBe(log);

  // The browser buttons and a reload lead to the same place.
  await page.goForward();
  await expect(detail(page)).toBeVisible();
  await page.reload();
  await expect(detail(page).getByRole('textbox', { name: '담당자' })).toBeVisible();
  await page.goBack();
  await expect(target).toBeFocused();
  expect(await ids(page)).toEqual(list);
  expect(await width()).toBe(saved);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('a failed save keeps the input, and a retry shows the new value in the same place', { tag: ['@theme', '@mobile'] }, async ({ page }) => {
  await open(page);
  await nextPage(page);
  const list = await ids(page);
  // 김민수 edits the design team. PRJ-013 is the first of its rows on page 2.
  const target = grid(page).locator('[data-project-id="PRJ-013"]');
  await target.click();
  const owner = detail(page).getByRole('textbox', { name: '담당자' });
  await expect(detail(page).getByRole('button', { name: '저장' })).toBeDisabled();
  await owner.fill('');
  await detail(page).getByRole('button', { name: '저장' }).click();
  await expect(owner).toBeFocused();
  await expect(detail(page).getByText('담당자를 입력하세요.')).toBeVisible();
  await owner.fill('한도윤');
  await respond(page, '저장 실패');
  await detail(page).getByRole('button', { name: '저장' }).click();
  await expect(detail(page).getByRole('alert')).toContainText('저장하지 못했습니다');
  await expect(owner).toHaveValue('한도윤');
  await detail(page).getByRole('button', { name: '다시 저장' }).click();
  await expect(detail(page)).toHaveCount(0);
  await expect(target).toBeFocused();
  await expect(rows(page).filter({ has: page.locator('[data-project-id="PRJ-013"]') })).toContainText('한도윤');
  await expect(page.getByRole('status').filter({ hasText: '변경 내용을 저장했습니다' })).toBeVisible();
  expect(await ids(page)).toEqual(list);
});

test('unsaved changes ask before the list, the Back button and another row', async ({ page }) => {
  await open(page);
  await grid(page).locator('[data-project-id="PRJ-001"]').click();
  const note = detail(page).getByRole('textbox', { name: '메모' });
  await note.fill('확인 중');
  const dialog = page.getByRole('dialog', { name: '저장하지 않은 변경이 있습니다' });
  for (const leave of [() => back(page).click(), () => page.goBack(), () => grid(page).locator('[data-project-id="PRJ-002"]').click()]) {
    await leave();
    await dialog.getByRole('button', { name: '계속 수정' }).click();
    await expect(dialog).toBeHidden();
    await expect(note).toHaveValue('확인 중');
    expect((await params(page))['projects.id']).toBe('PRJ-001');
  }
  await page.goBack();
  await dialog.getByRole('button', { name: '변경 버리기' }).click();
  await expect(detail(page)).toHaveCount(0);
  await expect(grid(page).locator('[data-project-id="PRJ-001"]')).toBeFocused();
  expect(await params(page)).toEqual({});
  await grid(page).locator('[data-project-id="PRJ-001"]').click();
  await expect(note).toHaveValue('');
});

const conflictDialog = page => page.getByRole('dialog', { name: '다른 사용자가 먼저 저장했습니다' });
const cells = (page, name) => conflictDialog(page).getByRole('row', { name: new RegExp(`^${name}`) }).getByRole('cell');
const editProject = async (page, { owner, note }) => {
  await grid(page).locator('[data-project-id="PRJ-001"]').click();
  if (owner) await detail(page).getByRole('textbox', { name: '담당자' }).fill(owner);
  if (note) await detail(page).getByRole('textbox', { name: '메모' }).fill(note);
};

test('a conflicting save compares three values and keeps what only the other person changed', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  await open(page);
  await editProject(page, { owner: '한도윤', note: '내 메모' });
  await respond(page, '다른 사용자가 먼저 저장');
  await detail(page).getByRole('button', { name: '저장' }).focus();
  await page.keyboard.press('Enter');
  const dialog = conflictDialog(page);
  await expect(dialog).toHaveAccessibleDescription(/내 입력은 저장하지 않았습니다/);
  // Both changed the owner, the other person alone changed the status and I alone the note.
  await expect(cells(page, '담당자')).toHaveText(['김민수', '한도윤', '박지훈']);
  await expect(cells(page, '진행 상태')).toHaveText(['준비 중', '준비 중', '진행 중']);
  await expect(cells(page, '메모')).toHaveText(['비어 있음', '내 메모', '비어 있음']);
  await expect(dialog).toContainText('진행 상태: 진행 중 (다른 사용자가 변경)');
  await expect(dialog).toContainText('메모: 내 메모 (내가 변경)');
  if (testInfo.project.name !== 'mobile') expect((await auditAxe(page, { include: 'dialog[open]' })).unexpected).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  // Nothing is preselected: saving first asks for the missing choice.
  const log = await requests(page).textContent();
  await dialog.getByRole('button', { name: '검토한 내용 저장' }).focus();
  await page.keyboard.press('Enter');
  await expect(dialog.getByText('저장할 값을 고르세요.')).toBeVisible();
  await expect(dialog.getByRole('radio', { name: '내 입력: 한도윤' })).toBeFocused();
  expect(await requests(page).textContent()).toBe(log);
  await page.keyboard.press('Space');

  await dialog.getByRole('button', { name: '검토한 내용 저장' }).focus();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(detail(page)).toHaveCount(0);
  const target = grid(page).locator('[data-project-id="PRJ-001"]');
  await expect(target).toBeFocused();
  const row = rows(page).filter({ has: page.locator('[data-project-id="PRJ-001"]') });
  await expect(row).toContainText('한도윤');
  await expect(row).toContainText('진행 중');
  await target.click();
  await expect(detail(page).getByRole('textbox', { name: '메모' })).toHaveValue('내 메모');
});

test('a conflict can be left for editing, compared again and conflict once more without losing input', async ({ page }) => {
  await open(page);
  await editProject(page, { owner: '한도윤' });
  await respond(page, '다른 사용자가 두 번 저장');
  const save = detail(page).getByRole('button', { name: '저장' });
  await save.click();
  const dialog = conflictDialog(page), review = dialog.getByRole('button', { name: '검토한 내용 저장' });
  await expect(cells(page, '담당자')).toHaveText(['김민수', '한도윤', '박지훈']);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  const owner = detail(page).getByRole('textbox', { name: '담당자' });
  await expect(owner).toBeFocused();
  await expect(owner).toHaveValue('한도윤');
  await detail(page).getByRole('button', { name: '변경 내용 비교' }).focus();
  await page.keyboard.press('Enter');
  await dialog.getByRole('radio', { name: '내 입력: 한도윤' }).check();

  // The version just compared is checked again: the second save by the other person returns here.
  await review.click();
  await expect(dialog.getByRole('alert')).toContainText('다른 사용자가 또 저장했습니다');
  await expect(cells(page, '담당자')).toHaveText(['김민수', '한도윤', '정수빈']);
  await expect(cells(page, '메모')).toHaveText(['비어 있음', '비어 있음', '일정을 확인한 뒤 다시 안내합니다.']);
  await expect(dialog.getByRole('radio', { checked: true })).toHaveCount(0);

  // A lost connection reads differently and keeps the choice for the retry.
  await dialog.getByRole('radio', { name: '내 입력: 한도윤' }).check();
  await page.keyboard.press('Escape');
  await expect(owner).toHaveValue('한도윤');
  await respond(page, '저장 실패');
  await detail(page).getByRole('button', { name: '변경 내용 비교' }).click();
  await dialog.getByRole('radio', { name: '내 입력: 한도윤' }).check();
  // Two activations before the loading button renders send one request.
  await review.focus();
  await review.evaluate(button => { button.click(); button.click(); });
  await expect(dialog.getByRole('alert')).toContainText('서버와 통신하지 못해');
  await expect(dialog.getByRole('radio', { name: '내 입력: 한도윤' })).toBeChecked();
  await expect(review).toBeFocused();
  await expect(requests(page)).toContainText('저장 PRJ-001 → 저장 PRJ-001 → 저장 PRJ-001 → 상세 PRJ-001');
  await page.keyboard.press('Enter');
  await expect(detail(page)).toHaveCount(0);
  const row = rows(page).filter({ has: page.locator('[data-project-id="PRJ-001"]') });
  await expect(row).toContainText('한도윤');
  await expect(row).toContainText('진행 중');
});

test('saving again without comparing conflicts again, and the latest values can replace the input', { tag: '@mobile' }, async ({ page }) => {
  await open(page);
  await editProject(page, { owner: '한도윤' });
  await respond(page, '다른 사용자가 먼저 저장');
  await detail(page).getByRole('button', { name: '저장' }).click();
  const dialog = conflictDialog(page);
  await dialog.getByRole('button', { name: '편집으로 돌아가기' }).click();
  await detail(page).getByRole('button', { name: '저장' }).click();
  await expect(cells(page, '담당자')).toHaveText(['김민수', '한도윤', '박지훈']);
  await dialog.getByRole('button', { name: '최신 값 사용' }).click();
  await expect(dialog).toBeHidden();
  await expect(detail(page).getByRole('heading')).toBeFocused();
  await expect(detail(page).getByRole('textbox', { name: '담당자' })).toHaveValue('박지훈');
  await expect(detail(page).getByRole('combobox', { name: '진행 상태' })).toContainText('진행 중');
  await expect(detail(page).getByRole('button', { name: '저장' })).toBeDisabled();
  await back(page).click();
  await expect(rows(page).filter({ has: page.locator('[data-project-id="PRJ-001"]') })).toContainText('박지훈');
});

test('typed criteria wait for the query, stay out of the address and come back with Back', { tag: '@mobile' }, async ({ page }) => {
  await open(page);
  const keyword = page.getByRole('searchbox', { name: '검색어' }), submit = page.getByRole('button', { name: '조회', exact: true });
  const all = await ids(page);
  await keyword.fill('포털');
  await expect(page.getByRole('status').filter({ hasText: '아직 적용하지 않았습니다' })).toBeVisible();
  await page.waitForTimeout(400);
  expect(await ids(page)).toEqual(all);
  await submit.click();
  await expect.poll(() => ids(page)).toEqual(['PRJ-003', 'PRJ-011', 'PRJ-019', 'PRJ-027', 'PRJ-035', 'PRJ-043']);
  expect(page.url()).not.toContain(encodeURIComponent('포털'));
  await page.reload();
  await expect.poll(() => ids(page)).toHaveLength(6);
  await expect(keyword).toHaveValue('포털');
  // A slow answer to newer criteria arrives after Back and is dropped.
  await respond(page, '느린 목록 조회');
  await keyword.fill('접근성');
  await submit.click();
  await page.goBack();
  await expect(keyword).toHaveValue('포털');
  await expect.poll(() => ids(page)).toHaveLength(6);
  await page.waitForTimeout(1700);
  expect((await ids(page))[0]).toBe('PRJ-003');
  await expect(requests(page)).toContainText('목록 1페이지 · 포털 → 목록 1페이지 · 접근성 → 목록 1페이지 · 포털');
});

test('broken addresses and settings fall back, and a page past the end moves to the last one', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('project-workflow:columns:v1:kim', JSON.stringify({ hidden: ['removed', 'team'], widths: { removed: 300, owner: 'wide' } })));
  await open(page, '?projects.team=unknown&projects.sort=removed.asc,due.up&projects.page=99&projects.size=7');
  await expect.poll(() => ids(page)).toHaveLength(7);
  expect(await params(page)).toEqual({ 'projects.page': '5' });
  await expect(grid(page).getByRole('columnheader')).toHaveCount(5);
  await expect(grid(page).getByRole('columnheader', { name: /담당 팀/ })).toHaveCount(0);
  await page.goto('/index.html?projects.id=PRJ-999' + route);
  await expect(detail(page).getByRole('alert')).toContainText('찾을 수 없습니다');
  await back(page).click();
  await expect(page.getByRole('heading', { name: '프로젝트', exact: true })).toBeFocused();
  await expect(page).toHaveURL(new RegExp(`${route}$`));
});

test('the screen works without browser storage and says so', async ({ page }) => {
  await page.addInitScript(() => {
    const blocked = () => { throw new DOMException('blocked', 'SecurityError'); };
    const { getItem, setItem } = Storage.prototype;
    Storage.prototype.getItem = function (key) { return key.startsWith('project-workflow') ? blocked() : getItem.call(this, key); };
    Storage.prototype.setItem = function (key, value) { return key.startsWith('project-workflow') ? blocked() : setItem.call(this, key, value); };
  });
  await open(page);
  const handle = page.getByRole('separator', { name: /상태/ }).first();
  await handle.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('p', { hasText: '보기 설정을 저장할 수 없어' })).toBeVisible();
});

test('each reset clears its own part, and another user starts with their own settings', async ({ page }) => {
  await open(page);
  const width = () => grid(page).locator('thead th').nth(1).evaluate(node => Math.round(node.getBoundingClientRect().width));
  await page.getByRole('searchbox', { name: '검색어' }).fill('김민수');
  await page.getByRole('button', { name: '조회', exact: true }).click();
  await grid(page).getByRole('button', { name: /^프로젝트/ }).click();
  const handle = page.getByRole('separator', { name: /상태/ }).first();
  await handle.focus();
  for (let step = 0; step < 3; step++) await page.keyboard.press('ArrowRight');
  const wide = await width();
  expect(wide).toBeGreaterThan(110);
  await page.getByRole('button', { name: '조건 초기화', exact: true }).click();
  await expect(page.getByRole('searchbox', { name: '검색어' })).toHaveValue('');
  await expect.poll(() => ids(page)).toHaveLength(10);
  expect(await params(page)).toEqual({ 'projects.sort': 'name.asc' });
  expect(await width()).toBe(wide);

  await page.getByRole('searchbox', { name: '검색어' }).fill('김민수');
  await page.getByRole('button', { name: '조회', exact: true }).click();
  await page.getByRole('combobox', { name: '로그인한 사용자' }).click();
  await page.getByRole('option', { name: /박지훈/ }).click();
  await expect(page.getByRole('searchbox', { name: '검색어' })).toHaveValue('');
  await expect.poll(width).toBe(110);
  // 박지훈 is on another team, so the same project can only be read.
  await expect.poll(() => ids(page)).toHaveLength(10);
  await page.getByRole('combobox', { name: '로그인한 사용자' }).click();
  await page.getByRole('option', { name: /김민수/ }).click();
  await expect.poll(width).toBe(wide);
  await page.getByRole('button', { name: '조건과 보기 초기화' }).click();
  await expect.poll(width).toBe(110);
  expect(await params(page)).toEqual({});
});

test('a project of another team is read only and names who to ask', { tag: '@mobile' }, async ({ page }) => {
  await open(page, '?projects.id=PRJ-002');
  await expect(detail(page)).toContainText('플랫폼 개발 팀만 수정할 수 있습니다');
  await expect(detail(page).getByRole('textbox', { name: '담당자' })).toHaveAttribute('readonly', '');
  await expect(detail(page).getByRole('button', { name: '저장' })).toHaveCount(0);
});

test('a failed query and an empty result keep the next step in reach', { tag: '@mobile' }, async ({ page }) => {
  await open(page);
  await respond(page, '목록 조회 실패');
  await page.getByRole('searchbox', { name: '검색어' }).fill('없는 이름');
  await page.keyboard.press('Enter');
  await expect(grid(page)).toContainText('프로젝트를 조회하지 못했습니다');
  await grid(page).getByRole('button', { name: '다시 시도' }).focus();
  await page.keyboard.press('Enter');
  await expect(grid(page)).toContainText('검색 결과가 없습니다');
  await expect(grid(page)).toBeFocused();
  await grid(page).getByRole('button', { name: '조건 초기화', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('searchbox', { name: '검색어' })).toBeFocused();
  await expect.poll(() => ids(page)).toHaveLength(10);
});

test('leaving the document takes the list out of the address and Back restores it', async ({ page }) => {
  await open(page);
  await nextPage(page);
  const list = await ids(page);
  await page.evaluate(() => { location.hash = '#/components/table'; });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Table');
  expect(await params(page)).toEqual({});
  await page.goBack();
  await expect.poll(() => ids(page)).toEqual(list);
  // The entry before the list belongs to another document.
  await page.goForward();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Table');
});

test('the list, the detail and the dialog have no accessibility problems', { tag: ['@theme', '@mobile'] }, async ({ page }) => {
  await open(page);
  // Colors settle before they are measured.
  const audit = async () => {
    await page.evaluate(() => Promise.allSettled(document.getAnimations().map(animation => animation.finished)));
    expect((await auditAxe(page, { include: '[aria-labelledby="project-workflow-example-title"], .project-workflow-scroll, dialog[open], section[aria-label="프로젝트 상세"]' })).unexpected).toEqual([]);
  };
  await audit();
  await grid(page).locator('[data-project-id="PRJ-001"]').click();
  await detail(page).getByRole('textbox', { name: '메모' }).fill('확인 중');
  await audit();
  await back(page).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await audit();
});

test('the copied file works alone, by keyboard, with only the package and its styles', { tag: '@mobile' }, async ({ page }) => {
  const dist = resolve(__dirname, '../packages/react/dist');
  const code = JSON.parse(readFileSync(resolve(__dirname, 'dist/complete-examples.json'), 'utf8'))['patterns/project-workflow'];
  const { outputFiles } = buildSync({
    stdin: { contents: `${code}\nimport { createRoot } from 'react-dom/client';\ncreateRoot(document.getElementById('root')!).render(<ProjectWorkflowDemo />);`, loader: 'tsx', resolveDir: resolve(__dirname, '../packages/react') },
    bundle: true, write: false, outdir: '/copy', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'error',
    alias: { '@idenflu/idf-ui-react/icons': `${dist}/icons/index.js`, '@idenflu/idf-ui-react/styles.css': `${dist}/styles.css`, '@idenflu/idf-ui-react': `${dist}/index.js` },
    loader: { '.woff2': 'dataurl' },
  });
  const file = type => outputFiles.find(({ path }) => path.endsWith(type)).text;
  await page.route('**/copied-app*', request => request.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>앱</title><link rel="stylesheet" href="/copied.css"></head><body><div id="root"></div><script src="/copied.js"></script></body></html>' }));
  await page.route('**/copied.js', request => request.fulfill({ contentType: 'text/javascript', body: file('.js') }));
  await page.route('**/copied.css', request => request.fulfill({ contentType: 'text/css', body: file('.css') }));
  await page.goto('/copied-app?tab=work');
  await expect(rows(page)).toHaveCount(10);
  await nextPage(page);
  await grid(page).getByRole('button', { name: /^마감일/ }).press('Enter');
  await expect.poll(() => ids(page)).toHaveLength(10);
  await nextPage(page);
  const list = await ids(page), target = grid(page).locator('[data-project-id="PRJ-013"]');
  await respond(page, '저장 실패');
  await target.press('Enter');
  await expect(detail(page).getByRole('heading', { name: /피드백 분석/ })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('한도윤');
  await page.keyboard.press('Enter');
  await expect(detail(page).getByRole('alert')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(target).toBeFocused();
  await expect(rows(page).filter({ has: page.locator('[data-project-id="PRJ-013"]') })).toContainText('한도윤');
  expect(await params(page)).toEqual({ tab: 'work', 'projects.sort': 'due.asc', 'projects.page': '2' });
  await page.reload();
  await expect.poll(() => ids(page)).toEqual(list);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
