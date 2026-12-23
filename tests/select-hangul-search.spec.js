const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #169: a lone consonant matches no label, so results vanished between syllables.
// CDP drives Chromium's composition events; it is not a real macOS or Windows input method.
const source = `
  window.queries = [];
  const people = ['김민수', '김서연', '이서연', '박지훈', '기획팀'].map((label, index) => ({value: 'v' + index, label}));
  export default function () {
    return <form>
      <ui.SearchSelect label="검색 선택" name="single" options={people} onQueryChange={query => window.queries.push(query)} />
      <ui.MultiSelect label="여러 선택" options={people} searchable showSelectAll onQueryChange={query => window.queries.push(query)} />
      <ui.TreeSelect label="조직 선택" items={[{value: 'hq', label: '본부', children: people}]} />
      <ui.SearchSelect label="서버 선택" options={people} searchMode="server" onQueryChange={query => window.queries.push(query)} />
    </form>;
  }
`;
const fields = {
  '검색 선택': { open: page => page.getByRole('combobox', { name: '검색 선택' }).click() },
  '여러 선택': { open: page => page.getByRole('combobox', { name: /^여러 선택: / }).click() },
  '조직 선택': { open: page => page.getByRole('combobox', { name: /^조직 선택: / }).click() },
};
const results = page => page.evaluate(() => {
  const rows = [...document.querySelectorAll('[role=option], [role=treeitem]')].filter(node => node.offsetParent && !node.hasAttribute('aria-expanded'));
  return rows.map(node => (node.querySelector('.idsTreeSelect-label') ?? node).textContent.split(',')[0]);
});
const empty = page => page.locator('.idsSelect-empty:visible');
const all = ['김민수', '김서연', '이서연', '박지훈', '기획팀'];

async function ime(page) {
  const client = await page.context().newCDPSession(page);
  const compose = text => client.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length });
  return { compose, commit: text => client.send('Input.insertText', { text }) };
}

for (const [name, field] of Object.entries(fields)) {
  test(`${name} keeps its results while a syllable starts and follows it afterwards`, async ({ page }) => {
    const errors = await mountPackage(page, source);
    const { compose, commit } = await ime(page);
    await field.open(page);
    const search = page.locator(':focus');
    // The tree starts closed at its branch; searching opens it.
    const before = name === '조직 선택' ? [] : all;
    expect(await results(page)).toEqual(before);

    for (const [text, expected] of [['ㄱ', before], ['기', ['기획팀']], ['김', ['김민수', '김서연']]]) {
      await compose(text);
      await expect(search).toHaveValue(text);
      expect(await results(page), text).toEqual(expected);
      await expect(empty(page), text).toHaveCount(0);
    }
    // The next syllable starts while the first one is committed.
    await commit('김');
    await compose('ㅁ');
    await expect(search).toHaveValue('김ㅁ');
    expect(await results(page), '김ㅁ').toEqual(['김민수', '김서연']);
    await compose('미');
    expect(await results(page), '김미').toEqual([]);
    await compose('민');
    expect(await results(page), '김민').toEqual(['김민수']);

    // Deleting inside the composition goes back through the lone consonant.
    await compose('ㅁ');
    expect(await results(page), '되돌린 김ㅁ').toEqual(['김민수']);
    await compose('');
    await expect(search).toHaveValue('김');
    expect(await results(page), '지운 뒤 김').toEqual(['김민수', '김서연']);
    expect(errors).toEqual([]);
  });

  test(`${name} searches a lone consonant literally once the composition ends`, async ({ page }) => {
    await mountPackage(page, source);
    const { compose, commit } = await ime(page);
    await field.open(page);
    await compose('ㄱ');
    await expect(empty(page)).toHaveCount(0);
    await commit('ㄱ');
    await expect(empty(page)).toHaveText('검색 결과가 없습니다.');
    expect(await results(page)).toEqual([]);

    // Latin text, digits, deletion and pasted text apply at once.
    const search = page.locator(':focus');
    await search.fill('');
    expect((await results(page)).length).toBe(name === '조직 선택' ? 0 : 5);
    await page.keyboard.type('a');
    await expect(empty(page)).toHaveCount(1);
    await page.keyboard.press('Backspace');
    await expect(empty(page)).toHaveCount(0);
    await search.evaluate(node => {
      node.focus();
      document.execCommand('insertText', false, '박지훈');
    });
    expect(await results(page)).toEqual(['박지훈']);
  });
}

test('closing during a composition clears the kept results, and server search reports every step', async ({ page }) => {
  await mountPackage(page, source);
  const { compose } = await ime(page);
  const trigger = page.getByRole('combobox', { name: /^여러 선택: / });
  await trigger.click();
  await compose('김');
  await compose('김ㅅ');
  expect(await results(page)).toEqual(['김민수', '김서연']);
  await expect(page.getByRole('button', { name: /2개/ })).toBeVisible();
  await page.mouse.click(600, 500);
  await trigger.click();
  expect(await results(page)).toEqual(all);
  await page.keyboard.press('Escape');

  await page.evaluate(() => { window.queries = []; });
  await page.getByRole('combobox', { name: '서버 선택' }).click();
  for (const text of ['ㄱ', '기', '김']) await compose(text);
  expect(await page.evaluate(() => window.queries)).toEqual(['ㄱ', '기', '김']);
});
