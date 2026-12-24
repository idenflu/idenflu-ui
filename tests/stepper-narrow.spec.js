const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `export default function () {
  const [steps, setSteps] = React.useState(['기본 정보', '팀원 초대', '권한 설정', '확인']);
  const [current, setCurrent] = React.useState(1);
  window.app = { setSteps, setCurrent };
  return <>
    <div id="area"><ui.Stepper aria-label="등록 단계" steps={steps} currentStep={current} /></div>
    <div style={{ display: 'flex', width: 900, marginTop: 24 }}><ui.Stepper aria-label="내용 폭" steps={['입력', '확인', '완료']} currentStep={1} /><span>안내</span></div>
  </>;
}`;
const settle = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
const resize = async (page, width) => {
  await page.evaluate(width => { document.getElementById('area').style.width = width; }, width);
  await settle(page);
};
const layout = (page, name = '등록 단계') => page.getByRole('list', { name }).evaluate(list => {
  const items = [...list.children].map(item => {
    const label = item.querySelector('.idsStepper-label'), text = label.firstChild, range = document.createRange();
    // The words a line break would split.
    const words = [...text.data.matchAll(/\S+/g)].map(word => { range.setStart(text, word.index); range.setEnd(text, word.index + word[0].length); return range.getClientRects().length; });
    const box = item.getBoundingClientRect();
    return { top: box.top, right: box.right, words, line: getComputedStyle(item, '::after').display !== 'none' && item.nextElementSibling !== null };
  });
  const box = list.getBoundingClientRect();
  return { rows: new Set(items.map(item => item.top)).size, whole: items.every(item => item.words.every(lines => lines === 1)), lines: items.filter(item => item.line).length,
    overflow: Math.max(...items.map(item => item.right)) - box.right, width: box.width, height: box.height };
});

// #214: the steps stayed side by side in a narrow panel and split words into single letters.
test('Stepper stacks when its own area is too narrow for the words', async ({ page }) => {
  expect(await mountPackage(page, source)).toEqual([]);
  for (const [width, rows] of [['320px', 4], ['480px', 1], ['800px', 1], ['240px', 4]]) {
    await resize(page, width);
    const result = await layout(page);
    expect(result, width).toMatchObject({ rows, whole: true, lines: rows === 1 ? 3 : 0 });
    expect(result.overflow, width).toBeLessThanOrEqual(0.5);
  }
  await resize(page, '800px');
  expect((await layout(page)).height).toBe(32);

  // The label can change after the area is measured.
  await resize(page, '480px');
  await page.evaluate(() => window.app.setSteps(['사업자등록정보', '담당자연락처정보', '결제계좌정보', '확인']));
  await settle(page);
  expect(await layout(page)).toMatchObject({ rows: 4, whole: true });
  await page.evaluate(() => window.app.setSteps(['입력', '확인']));
  await settle(page);
  expect(await layout(page)).toMatchObject({ rows: 1, whole: true });
});

test('Stepper keeps the width of its content in a shrink-to-fit area', async ({ page }) => {
  expect(await mountPackage(page, source)).toEqual([]);
  await settle(page);
  const natural = await layout(page, '내용 폭');
  expect(natural).toMatchObject({ rows: 1, whole: true });
  expect(natural.width).toBeGreaterThan(200);
  const parent = page.getByRole('list', { name: '내용 폭' }).locator('..');
  await parent.evaluate(element => { element.style.width = '160px'; });
  await settle(page);
  expect(await layout(page, '내용 폭')).toMatchObject({ rows: 3, whole: true });
  await parent.evaluate(element => { element.style.width = '900px'; });
  await settle(page);
  expect(await layout(page, '내용 폭')).toEqual(natural);
});

test('Stepper stays stacked on a phone', { tag: ['@mobile', '@mobile-only'] }, async ({ page }) => {
  expect(await mountPackage(page, source)).toEqual([]);
  expect(await layout(page)).toMatchObject({ rows: 4, whole: true, lines: 0 });

  // Long names wrap inside the screen, and a word longer than one line breaks instead of overflowing.
  for (const name of ['계약 상대방과 정산 계좌를 확인하고 담당자에게 승인을 요청합니다', '사업자등록정보확인'.repeat(6)]) {
    await page.evaluate(name => window.app.setSteps([name, '확인']), name);
    await settle(page);
    const result = await layout(page);
    expect(result).toMatchObject({ rows: 2, lines: 0 });
    expect(result.overflow, name).toBeLessThanOrEqual(0.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0);
  }
});
