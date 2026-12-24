const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #172: list, chip and button group text in a panel of 240px and 300px.
const source = `
  const names = ['복사하기', '내보내기', '이름 바꾸기', '삭제하기'];
  export default function () {
    return <div className="wrap" style={{display: 'grid', gap: 16, gridTemplateColumns: 'minmax(0, 1fr)'}}>
      <ui.SelectableList aria-label="프로젝트">
        <ui.SelectableListItem>2026년 하반기 물류 센터 자동화 설비 정기 점검과 부품 교체 일정 안내</ui.SelectableListItem>
        <ui.SelectableListItem>2026년 하반기 물류 센터 자동화<ui.Chip>검토 완료</ui.Chip></ui.SelectableListItem>
        <ui.SelectableListItem>본사</ui.SelectableListItem>
      </ui.SelectableList>
      <ui.List>
        <ui.ListItem>2026년 하반기 물류 센터 자동화<ui.Chip data-chip="short" color="success">검토 완료</ui.Chip></ui.ListItem>
        <ui.ListItem><span>2026년 하반기 물류 센터 자동화 설비 정기 점검</span><ui.Chip data-chip="word">완료</ui.Chip></ui.ListItem>
        <ui.ListItem>2026년 하반기 물류 센터 자동화<ui.Chip data-chip="long">담당자가 확인하고 있어 결과를 기다리는 상태</ui.Chip></ui.ListItem>
        <ui.ListItem>2026년 하반기 물류 센터 자동화<ui.Chip data-chip="unbroken">{'inspection'.repeat(6)}</ui.Chip></ui.ListItem>
        <ui.ListItem><ui.Chip data-chip="alone">{'inspection'.repeat(6)}</ui.Chip></ui.ListItem>
        <ui.ListItem>본사<ui.Chip data-chip="wide">결과를 기다리는 중</ui.Chip></ui.ListItem>
      </ui.List>
      <ui.ButtonGroup aria-label="파일 작업">{names.map(name => <ui.Button key={name}>{name}</ui.Button>)}</ui.ButtonGroup>
      <ui.ButtonGroup aria-label="긴 작업"><ui.Button>선택한 항목을 다른 프로젝트의 보관함으로 옮기기</ui.Button><ui.Button color="danger">삭제</ui.Button></ui.ButtonGroup>
    </div>;
  }
`;

/** Lines of text in each element, measured from the text itself. */
const lines = locator => locator.evaluate(element => {
  const range = document.createRange();
  range.selectNodeContents(element);
  return new Set([...range.getClientRects()].filter(rect => rect.width).map(rect => Math.round(rect.top))).size;
});
const rect = locator => locator.evaluate(element => element.getBoundingClientRect().toJSON());
/** Words whose characters fall on more than one line. */
const brokenWords = locator => locator.evaluate(element => {
  const broken = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  for (let node; (node = walker.nextNode());) {
    for (const { 0: word, index } of node.data.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + word.length);
      if (new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size > 1) broken.push(word);
    }
  }
  return broken;
});

for (const width of [240, 300]) {
  test(`list items and chips stay readable at ${width}px`, async ({ page }) => {
    expect(await mountPackage(page, source, { width: `${width}px` })).toEqual([]);
    for (const dir of ['ltr', 'rtl']) {
      await page.evaluate(dir => { document.documentElement.dir = dir; }, dir);
      const item = page.getByRole('button', { name: '부품 교체' });
      expect(await lines(item)).toBeGreaterThan(1);
      const { row, edges } = await item.evaluate(element => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const { left, right } = element.getBoundingClientRect();
        return { row: { left, right }, edges: [...range.getClientRects()].map(({ left, right }) => ({ left, right })) };
      });
      for (const line of edges) {
        if (dir === 'ltr') expect(line.left - row.left).toBeCloseTo(12, 0);
        else expect(row.right - line.right).toBeCloseTo(12, 0);
      }
    }
    await page.evaluate(() => { document.documentElement.dir = 'ltr'; });
    expect(await lines(page.getByRole('button', { name: '검토 완료' }).locator('.idsChip-root'))).toBe(1);
    for (const name of ['short', 'word']) expect(await lines(page.locator(`[data-chip=${name}]`)), name).toBe(1);
    // A long chip wraps inside the row instead of pushing past it, and leaves room for the text.
    for (const name of ['long', 'unbroken', 'alone']) {
      const chip = page.locator(`[data-chip=${name}]`);
      const row = await rect(chip.locator('..'));
      expect((await rect(chip)).right, name).toBeLessThanOrEqual(row.right - 11);
      expect(await chip.locator('..').evaluate(element => element.scrollWidth <= element.clientWidth), name).toBe(true);
    }
    expect(await brokenWords(page.locator('[data-chip=long]'))).toEqual([]);
  });

  test(`button groups wrap between buttons at ${width}px`, { tag: ['@theme'] }, async ({ page }, testInfo) => {
    await mountPackage(page, source, { width: `${width}px` });
    await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, testInfo.project.use.colorScheme);
    for (const name of ['파일 작업', '긴 작업']) {
      const group = page.getByRole('group', { name });
      const box = await rect(group);
      expect(box.width).toBeLessThanOrEqual(width);
      expect(await group.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
      for (const button of await group.getByRole('button').all()) {
        expect(await brokenWords(button)).toEqual([]);
        const { left, right } = await rect(button);
        expect(left).toBeGreaterThanOrEqual(box.left);
        expect(right).toBeLessThanOrEqual(box.right);
      }
    }
    // Short labels keep one line, so the group wraps by whole buttons.
    const group = page.getByRole('group', { name: '파일 작업' });
    for (const button of await group.getByRole('button').all()) expect(await lines(button)).toBe(1);
    const tops = await group.getByRole('button').evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().top));
    const rows = [...new Set(tops)].length;
    expect(rows).toBeGreaterThan(1);
    expect((await rect(group)).height).toBe(36 + 35 * (rows - 1));
  });
}

test('one-line lists, chips and button groups keep their size', async ({ page }) => {
  await mountPackage(page, source, { width: '700px' });
  const group = page.getByRole('group', { name: '파일 작업' });
  // Font files for the label characters load on first use, so wait for them before measuring.
  await group.getByRole('button').first().evaluate(button => {
    const { fontFamily, fontSize, fontWeight } = getComputedStyle(button);
    return document.fonts.load(`${fontWeight} ${fontSize} ${fontFamily}`, button.parentElement.textContent);
  });
  const { width, height } = await rect(group);
  expect(height).toBe(36);
  const buttons = await group.getByRole('button').evaluateAll(items => items.map(item => {
    const range = document.createRange();
    range.selectNodeContents(item);
    return { cell: item.getBoundingClientRect().width, text: range.getBoundingClientRect().width };
  }));
  // Text, 12px of padding on both sides and one divider between neighbours.
  for (const [index, { cell, text }] of buttons.entries()) expect(cell).toBeCloseTo(text + 24 + (index ? 1 : 0), 1);
  expect(width).toBeCloseTo(buttons.reduce((sum, { cell }) => sum + cell, 2), 1);
  // A stretched group leaves its free space after the last button.
  await group.evaluate(element => { element.style.width = '600px'; });
  const stretched = await group.getByRole('button').evaluateAll(items => items.map(item => item.getBoundingClientRect().width));
  stretched.forEach((cell, index) => expect(cell).toBeCloseTo(buttons[index].cell, 1));
  const chip = page.locator('[data-chip=wide]');
  expect(await lines(chip)).toBe(1);
  const row = await rect(chip.locator('..'));
  expect(row.right - (await rect(chip)).right).toBeCloseTo(12, 0);
});

test('fullWidth buttons share the row of a stretched button group', async ({ page }) => {
  await mountPackage(page, `export default function () {
    return <ui.ButtonGroup aria-label="확인" style={{width: '100%'}}>
      <ui.Button fullWidth>취소</ui.Button><ui.Button fullWidth>확인</ui.Button>
    </ui.ButtonGroup>;
  }`, { width: '300px' });
  const buttons = await page.getByRole('button').evaluateAll(items => items.map(item => item.getBoundingClientRect().toJSON()));
  expect(buttons[1].top).toBe(buttons[0].top);
  for (const { width } of buttons) expect(Math.abs(width - 149)).toBeLessThanOrEqual(1);
  expect(buttons[1].right).toBeCloseTo((await rect(page.getByRole('group'))).right - 1, 1);
});
