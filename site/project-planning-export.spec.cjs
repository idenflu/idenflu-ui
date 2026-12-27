const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test, expect} = require('@playwright/test');
const {render} = require('./tests/copied-app.cjs');

const route = '/index.html#/patterns/project-planning';
const dataKey = 'project-planning:data:v1', viewKey = 'project-planning:view:v1:kim';
const example = page => page.locator('#project-planning-example');
const button = (scope, name) => scope.getByRole('button', {name, exact: true});

async function open(page, stored = {}) {
  await page.goto('/tests/fixtures/blank.html');
  await page.evaluate(values => Object.entries(values).forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value))), stored);
  await page.goto(route);
  await expect(button(example(page), '내보내기')).toBeEnabled();
}
async function download(page, scope, name) {
  await button(scope, '내보내기').click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', {name, exact: true}).click()]);
  return {name: file.suggestedFilename(), body: readFileSync(await file.path())};
}
/** 브라우저의 XML 분석기로 읽어 글자, 크기와 바깥을 가리키는 내용이 있는지 확인합니다. */
const readSvg = (page, text) => page.evaluate(source => {
  const file = new DOMParser().parseFromString(source, 'image/svg+xml'), root = file.documentElement;
  return {
    valid: !file.querySelector('parsererror') && root.localName === 'svg', texts: [...file.querySelectorAll('text')].map(node => node.textContent),
    unsafe: [...file.querySelectorAll('*')].filter(node => ['script', 'style', 'image', 'foreignObject', 'use', 'a'].includes(node.localName) || [...node.attributes].some(({name, value}) => /^on|href/i.test(name) || /url\(/i.test(value))).length,
    width: Number(root.getAttribute('width')), height: Number(root.getAttribute('height')), viewBox: root.getAttribute('viewBox'),
  };
}, text);
/** 실제로 그려진 그림인지 확인합니다. corner는 바탕색, colors는 표본에서 찾은 색의 수입니다. */
const readPng = (page, body) => page.evaluate(async source => {
  const image = new Image();
  image.src = source;
  await image.decode();
  const canvas = Object.assign(document.createElement('canvas'), {width: image.naturalWidth, height: image.naturalHeight}), context = canvas.getContext('2d');
  context.drawImage(image, 0, 0);
  const {data} = context.getImageData(0, 0, canvas.width, canvas.height), colors = new Set();
  for (let at = 0; at < data.length; at += 4 * 37) colors.add(`${data[at]},${data[at + 1]},${data[at + 2]},${data[at + 3]}`);
  return {width: canvas.width, height: canvas.height, corner: [...data.slice(0, 4)], colors: colors.size};
}, `data:image/png;base64,${body.toString('base64')}`);

const task = (id, change = {}) => ({
  id, title: `작업 ${id}`, phase: 'build', status: 'doing', owner: 'park', start: '2026-12-21', end: '2027-01-08', progress: 35, dependsOn: [], note: '', version: 1, ...change,
});

test('the chart files hold what the filter shows, in Korean, on white in both themes', {tag: ['@theme', '@mobile']}, async ({page}) => {
  await open(page, {[viewKey]: {view: 'gantt', scale: 'month', filters: {keyword: '', owner: 'lee', phase: 'all'}}});
  const png = await download(page, example(page), 'PNG 이미지'), svg = await download(page, example(page), 'SVG 이미지'), csv = await download(page, example(page), 'CSV 데이터');
  await expect(example(page)).toContainText('CSV 파일의 다운로드를 요청했습니다.');
  await expect(button(example(page), '내보내기')).toBeFocused();
  expect([png, svg, csv].map(({name}) => name)).toEqual(['png', 'svg', 'csv'].map(type => `주문-서비스-개편-간트-차트-2026-12-28.${type}`));

  const drawn = await readSvg(page, svg.body.toString('utf8'));
  expect(drawn).toMatchObject({valid: true, unsafe: 0, viewBox: `0 0 ${drawn.width} ${drawn.height}`});
  for (const text of ['주문 서비스 개편 · 간트 차트', '조건 · 담당자 이서연', '2026-12-28 기준 · 작업 3건 (전체 11건)', '주문 화면 시안', '이서연 · 검토 중 · 지연', '알림 문구 정리', '통합 테스트', '오늘'])
    expect(drawn.texts, text).toContain(text);
  expect(drawn.texts).not.toContain('주문 API 변경');

  const image = await readPng(page, png.body);
  expect(image.corner).toEqual([255, 255, 255, 255]);
  expect(image.colors).toBeGreaterThan(8);
  expect(Math.abs(image.width / image.height - drawn.width / drawn.height)).toBeLessThan(0.01);
  expect(image.width).toBe(Math.floor(drawn.width * 2));

  const lines = csv.body.toString('utf8').split('\r\n');
  expect(lines[0]).toBe('\ufeffID,작업,단계,상태,지연,진행률(%),담당자,시작일,종료일,선행 작업,메모');
  expect(lines[1]).toBe('PLN-03,주문 화면 시안,디자인,검토 중,지연,80,이서연,2026-12-17,2026-12-24,개편 범위 확정,결제 수단 선택 영역을 다시 확인합니다.');
  expect(lines).toHaveLength(5);
});

test('the board draws a collapsed column, and typed text never becomes markup or a formula', async ({page}) => {
  const title = '<img src=x onerror=alert(1)> & "확인"';
  await open(page, {[viewKey]: {view: 'board', collapsed: ['doing']}, [dataKey]: {tasks: [task('PLN-01', {title, note: '=HYPERLINK("http://example.com")'}), task('PLN-02', {status: 'todo', progress: 0, owner: null})], history: []}});
  await expect(button(example(page), title)).toBeHidden();
  const drawn = await readSvg(page, (await download(page, example(page), 'SVG 이미지')).body.toString('utf8'));
  expect(drawn).toMatchObject({valid: true, unsafe: 0});
  expect(drawn.texts.join(' ')).toContain(title);
  for (const text of ['할 일', '진행 중', '검토 중', '완료', '담당자 없음', '박지훈']) expect(drawn.texts, text).toContain(text);
  const csv = (await download(page, example(page), 'CSV 데이터')).body.toString('utf8');
  expect(csv).toContain(`"${title.replace(/"/g, '""')}"`);
  expect(csv).toContain(`"'=HYPERLINK(""http://example.com"")"`);
});

test('the list keeps the shown columns and the sorted order', async ({page}) => {
  await open(page, {[viewKey]: {view: 'list', hidden: ['phase', 'note', 'start'], sort: [{columnId: 'progress', direction: 'desc'}], filters: {keyword: '', owner: 'all', phase: 'design'}}});
  const csv = (await download(page, example(page), 'CSV 데이터')).body.toString('utf8');
  expect(csv).toBe(['\ufeff작업,상태,진행률(%),담당자,종료일', '주문 화면 시안,검토 중 · 지연,80,이서연,2026-12-24', '알림 문구 정리,진행 중,40,이서연,2026-12-30', '접근성 점검 기준 작성,할 일,0,정수빈,2026-12-31', ''].join('\r\n'));
  const shown = await example(page).getByRole('row').getByRole('button', {name: /^(주문 화면 시안|알림 문구 정리|접근성 점검 기준 작성)$/}).allInnerTexts();
  expect(shown).toEqual(['주문 화면 시안', '알림 문구 정리', '접근성 점검 기준 작성']);
});

test('a plan too large for a PNG says why, and SVG and print still hold every task', async ({page, browser}) => {
  await page.addInitScript(() => { window.print = () => { (top.printed ??= []).push(document.documentElement.outerHTML); }; });
  const tasks = Array.from({length: 180}, (_, index) => task(`PLN-${String(index + 1).padStart(3, '0')}`));
  await open(page, {[dataKey]: {tasks, history: []}});
  await button(example(page), '내보내기').click();
  await page.getByRole('menuitem', {name: 'PNG 이미지'}).click();
  const alert = example(page).getByRole('alert');
  await expect(alert).toContainText('PNG로 만들기에는 너무 큽니다.');
  await button(alert, '닫기').click();
  await expect(alert).toHaveCount(0);
  const names = texts => texts.filter(text => /^작업 PLN-\d+$/.test(text));
  expect(names((await readSvg(page, (await download(page, example(page), 'SVG 이미지')).body.toString('utf8'))).texts)).toHaveLength(180);

  const before = await page.evaluate(() => [scrollY, document.title]);
  await button(example(page), '내보내기').click();
  await page.getByRole('menuitem', {name: '인쇄', exact: true}).click();
  await expect(example(page)).toContainText('인쇄 창을 열었습니다.');
  const [html] = await page.evaluate(() => window.printed);
  expect(await page.evaluate(() => [scrollY, document.title])).toEqual(before);
  const paper = await browser.newPage();
  await paper.setContent(html);
  const sheets = await paper.locator('svg').evaluateAll(list => list.map(svg => ({texts: [...svg.querySelectorAll('text')].map(node => node.textContent), ratio: svg.viewBox.baseVal.width / svg.viewBox.baseVal.height})));
  expect(names(sheets.flatMap(({texts}) => texts))).toHaveLength(180);
  for (const {texts, ratio} of sheets) {
    expect(texts).toContain('작업');
    // A4 가로의 인쇄 영역은 277×190mm입니다. 이보다 길면 다음 쪽으로 밀립니다.
    expect(ratio).toBeGreaterThanOrEqual(277 / 190);
  }
  const pdf = (await paper.pdf({preferCSSPageSize: true})).toString('latin1');
  expect(pdf.match(/\/Type\s*\/Page\b(?!s)/g)).toHaveLength(sheets.length);
  await paper.close();
});

test('an image the browser cannot make offers another try', async ({page}) => {
  await page.addInitScript(() => {
    const make = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (done, ...rest) { HTMLCanvasElement.prototype.toBlob = make; done(null, ...rest); };
  });
  await open(page);
  await button(example(page), '내보내기').click();
  await page.getByRole('menuitem', {name: 'PNG 이미지'}).click();
  const alert = example(page).getByRole('alert');
  await expect(alert).toContainText('PNG를 만들지 못했습니다.');
  const [file] = await Promise.all([page.waitForEvent('download'), button(alert, '다시 시도').click()]);
  expect(file.suggestedFilename()).toMatch(/\.png$/);
  await expect(alert).toHaveCount(0);
});

test('both component examples export their own data after a change', async ({page}) => {
  await open(page);
  const section = page.locator('#project-planning-export');
  await button(section, '‘비상 정지 버튼’ 이동 메뉴').click();
  await page.getByRole('menuitem', {name: '‘점검 완료’ 열로 이동'}).click();
  const [gantt, board] = [button(section, '내보내기').first(), button(section, '내보내기').last()];
  await board.click();
  let [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', {name: 'CSV 데이터'}).click()]);
  expect(readFileSync(await file.path(), 'utf8')).toContain('점검 완료,비상 정지 버튼,,2026-12-30');
  await gantt.click();
  [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', {name: 'SVG 이미지'}).click()]);
  expect((await readSvg(page, readFileSync(await file.path(), 'utf8'))).texts).toEqual(expect.arrayContaining(['배포 일정', '요구 사항 정리', '김민수 · 완료', '화면 개발']));
});

test('the copied files run with the package alone', {tag: ['@mobile']}, async ({page}) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const code = JSON.parse(readFileSync(join(__dirname, 'dist/complete-examples.json'), 'utf8'));
  // render는 처음 내보낸 컴포넌트를 표시하므로 예제 전체를 묶은 마지막 하나만 내보냅니다.
  const whole = (source, name) => source.replace(/^export function (\w+)/gm, (text, found) => (found === name ? text : `function ${found}`));
  await render(page, whole(code['patterns/project-planning'], 'ProjectPlanningDemo'));
  await page.getByRole('button', {name: '보드', exact: true}).click();
  await page.getByRole('button', {name: '‘주문 API 변경’ 이동 메뉴', exact: true}).click();
  await page.getByRole('menuitem', {name: '‘검토 중’ 열로 이동'}).click();
  await expect(page.getByRole('status').first()).toContainText('검토 중 35%');
  expect((await readPng(page, (await download(page, page, 'PNG 이미지')).body)).colors).toBeGreaterThan(8);
  await render(page, whole(code['patterns/project-planning/export'], 'PlanningExportExample'));
  await expect(page.getByRole('button', {name: '내보내기'})).toHaveCount(2);
  expect(errors).toEqual([]);
});
