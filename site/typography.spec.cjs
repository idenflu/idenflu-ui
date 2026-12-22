const {test, expect} = require('@playwright/test');
const {editor, open, noOverflow, views} = require('./tests/playground.cjs');

const route = '/index.html#/components/typography';
const text = {
  Heading: /^2026년 4분기 지역별 매출/,
  Text: /^12월 정산 금액은/,
  Caption: /^2026년 12월 23일/,
};
const sample = (item, name) => item.preview.getByText(text[name]);

/** Rendered type of an element, with the number of lines its box holds. */
const type = locator => locator.evaluate(node => {
  const style = getComputedStyle(node);
  return {
    tag: node.localName, size: style.fontSize, line: style.lineHeight, weight: style.fontWeight,
    lines: Math.round(node.getBoundingClientRect().height / parseFloat(style.lineHeight)),
  };
});

/** The color a token has where the element is, in either theme. */
async function expectColor(locator, token) {
  const [actual, expected] = await locator.evaluate((node, token) => {
    const probe = document.createElement('span');
    probe.style.color = `var(${token})`;
    node.parentElement.append(probe);
    const colors = [getComputedStyle(node).color, getComputedStyle(probe).color];
    probe.remove();
    return colors;
  }, token);
  expect(actual, token).toBe(expected);
}

/** Props with five or more choices use a Select. */
async function select(page, item, prop, value) {
  const field = item.root.getByRole('combobox', {name: new RegExp(`^${prop}`)});
  await field.focus();
  await field.press('ArrowDown');
  await page.getByRole('option', {name: value, exact: true}).click();
  await expect(field).toContainText(value);
}

test('Heading keeps its size when the level changes and shortens long titles', views, async ({page, context}) => {
  const heading = await open(page, context, 'typography', 'Heading');
  const title = sample(heading, 'Heading');
  expect(await type(title)).toMatchObject({tag: 'h2', size: '18px', line: '28px', weight: '600'});
  await expectColor(title, '--text');
  await expect(heading.code).toContainText('<Heading>2026년');

  await select(page, heading, 'as', 'h4');
  expect(await type(title)).toMatchObject({tag: 'h4', size: '18px', line: '28px', weight: '600'});
  await heading.choose('size', 'sm');
  expect(await type(title)).toMatchObject({size: '16px', line: '24px', weight: '600'});
  await heading.choose('size', 'lg');
  expect(await type(title)).toMatchObject({size: '24px', line: '32px', weight: '600'});
  await heading.choose('color', 'accent');
  await expectColor(title, '--text-accent');
  await heading.choose('align', 'end');
  await expect(title).toHaveCSS('text-align', 'end');

  await heading.resize('Home');
  await heading.toggle('truncate');
  expect((await type(title)).lines).toBe(1);
  expect(await title.evaluate(node => node.scrollWidth > node.clientWidth)).toBe(true);
  // lineClamp wins over truncate, and turning it off brings the single line back.
  await heading.choose('lineClamp', '2');
  expect((await type(title)).lines).toBe(2);
  expect(await title.evaluate(node => node.scrollHeight > node.clientHeight)).toBe(true);
  await expect(heading.code).toContainText('<Heading as="h4" size="lg" color="accent" align="end" truncate lineClamp={2}>');
  await heading.copy();
  await heading.choose('lineClamp', '없음');
  expect((await type(title)).lines).toBe(1);
  expect(await noOverflow(page)).toBe(true);

  await heading.reset();
  const initial = await type(title);
  expect(initial).toMatchObject({tag: 'h2', size: '18px'});
  expect(initial.lines).toBeGreaterThan(1);
});

test('Text is regular unless it is strong or has a weight of its own', views, async ({page, context}) => {
  const body = await open(page, context, 'typography', 'Text');
  const copy = sample(body, 'Text');
  expect(await type(copy)).toMatchObject({tag: 'span', size: '14px', line: '22px', weight: '400'});
  await body.choose('as', 'strong');
  expect(await type(copy)).toMatchObject({tag: 'strong', weight: '600'});
  await select(page, body, 'weight', 'regular');
  expect(await type(copy)).toMatchObject({tag: 'strong', weight: '400'});
  await expect(body.code).toContainText('<Text as="strong" weight="regular">');
  await select(page, body, 'weight', 'bold');
  expect(await type(copy)).toMatchObject({weight: '700'});
  await body.choose('as', 'span');
  await body.resize('Home');
  await body.choose('lineClamp', '3');
  expect((await type(copy)).lines).toBe(3);
  await body.toggle('tabularNums');
  await expect(copy).toHaveCSS('font-variant-numeric', 'tabular-nums');
  await expect(body.code).toContainText('<Text weight="bold" lineClamp={3} tabularNums>');
  await body.copy();
  await body.reset();
  expect(await type(copy)).toMatchObject({tag: 'span', weight: '400'});
  expect(await noOverflow(page)).toBe(true);
});

test('Caption keeps one size for every tag and starts in the secondary color', views, async ({page, context}) => {
  const caption = await open(page, context, 'typography', 'Caption');
  const note = sample(caption, 'Caption');
  for (const tag of ['span', 'p', 'small']) {
    await caption.choose('as', tag);
    expect(await type(note)).toMatchObject({tag, size: '12px', line: '18px', weight: '400'});
  }
  await expectColor(note, '--text-secondary');
  await caption.choose('color', 'default');
  await expectColor(note, '--text');
  await caption.choose('color', 'danger');
  await expectColor(note, '--text-danger');
  await expect(caption.code).toContainText('<Caption as="small" color="danger">');
  await caption.copy();
  await caption.reset();
  await expectColor(note, '--text-secondary');
  expect(await noOverflow(page)).toBe(true);
});

test('each example takes the width of the preview and wraps without being cut', views, async ({page, context}) => {
  const heading = await open(page, context, 'typography', 'Heading');
  await heading.choose('size', 'lg');
  for (const name of ['Heading', 'Text', 'Caption']) {
    const item = editor(page, name);
    const handle = item.root.getByRole('separator', {name: `${name} 미리보기 너비`, exact: true});
    for (const key of ['Home', 'End']) {
      await item.resize(key);
      const shown = Number(await handle.getAttribute('aria-valuenow'));
      const box = await sample(item, name).evaluate(node => ({
        width: node.getBoundingClientRect().width, cut: node.scrollWidth > node.clientWidth,
      }));
      expect(Math.abs(box.width - shown), `${name} ${key}`).toBeLessThanOrEqual(1);
      expect(box.cut, `${name} ${key}`).toBe(false);
    }
  }
  expect(await noOverflow(page)).toBe(true);
});

test('a shared link restores one editor and leaves the others at their defaults', async ({page, context}) => {
  const heading = await open(page, context, 'typography', 'Heading');
  const body = editor(page, 'Text');
  await select(page, heading, 'as', 'h3');
  await heading.choose('size', 'lg');
  await heading.choose('lineClamp', '2');
  await body.choose('color', 'danger');
  const link = new URL(await heading.link());
  const query = new URLSearchParams(link.hash.split('?')[1]);
  expect(query.get('section')).toBe('heading-playground-title');
  expect(Object.fromEntries(new URLSearchParams(query.get('props')))).toEqual({
    as: 'h3', size: 'lg', color: 'default', align: 'inherit', truncate: 'false', lineClamp: '2', tabularNums: 'false',
  });
  const tab = await context.newPage();
  await tab.goto(link.href);
  const opened = editor(tab, 'Heading');
  await expect(opened.code).toHaveText(await heading.code.textContent());
  expect(await type(sample(opened, 'Heading'))).toMatchObject({tag: 'h3', size: '24px', lines: 2});
  await expect(editor(tab, 'Text').root.getByText('기본값입니다.', {exact: true})).toBeVisible();
  await tab.close();
});

test('headings inside the examples stay out of the contents at every level', async ({page, context}) => {
  const heading = await open(page, context, 'typography', 'Heading');
  const title = sample(heading, 'Heading');
  const contents = () => page.locator('main .docs-toc nav a').evaluateAll(links => links.map(link => ({
    title: link.textContent.trim(), id: new URLSearchParams(link.hash.split('?')[1]).get('section'),
  })));
  // Moving to another section makes the shell read the headings of the page again.
  const go = async section => {
    await page.evaluate(hash => { location.hash = hash; }, `#/components/typography?section=${section}-title`);
    await expect(page.locator(`#${section}-title`)).toBeFocused();
  };
  const initial = await contents();
  // The contents group React API before usage even when the table ends the page.
  expect(initial.map(item => item.id)).toEqual([
    'heading-basic', 'heading-playground', 'text-basic', 'text-playground', 'caption-basic', 'caption-playground',
    'typography-sizes', 'typography-align', 'typography-content', 'typography-overflow', 'typography-semantics',
    'typography-api', 'typography-usage',
  ].map(id => `${id}-title`));
  await expect(title).not.toHaveAttribute('id');
  for (const level of ['h1', 'h3', 'h2']) {
    await select(page, heading, 'as', level);
    await go('typography-api');
    await go('heading-playground');
    expect((await type(title)).tag).toBe(level);
    await expect(title).not.toHaveAttribute('id');
    expect(await contents(), level).toEqual(initial);
  }
});

test('amounts line up at the end with digits of one width', views, async ({page}) => {
  await page.goto(`${route}?section=typography-content-title`);
  const section = page.locator('#typography-content');
  await expect(section.locator('p').filter({hasText: /^December supplier settlement$/})).toHaveAttribute('lang', 'en');
  const [wide, narrow] = await Promise.all(['28,450,000', '11,111,100'].map(amount =>
    section.locator('td p').filter({hasText: new RegExp(`^${amount}$`)}).evaluate(async node => {
      await document.fonts.ready;
      const range = document.createRange();
      range.selectNodeContents(node);
      const {width, right} = range.getBoundingClientRect();
      return {width, right: right - node.closest('table').getBoundingClientRect().left};
    })));
  expect(wide.width).toBeCloseTo(narrow.width, 1);
  expect(wide.right).toBeCloseTo(narrow.right, 1);
  expect(await noOverflow(page)).toBe(true);
});

test('alignment, line limits and heading levels follow the props in the examples', views, async ({page}) => {
  await page.goto(`${route}?section=typography-align-title`);
  const align = page.locator('#typography-align');
  for (const [name, value] of [['시작 정렬', 'start'], ['가운데 정렬', 'center'], ['끝 정렬', 'end']]) {
    // The code below shows the same words, so only rendered paragraphs are matched.
    await expect(align.locator('p').filter({hasText: new RegExp(`^${name}$`)})).toHaveCSS('text-align', value);
  }
  // Without align the text follows the box around it.
  await expect(align.getByRole('heading', {name: '등록한 공급사가 없습니다', exact: true})).toHaveCSS('text-align', 'center');

  const overflow = page.locator('#typography-overflow');
  expect((await type(overflow.getByRole('heading', {level: 3}))).lines).toBe(1);
  const notes = overflow.locator('p').filter({hasText: /^계약 단가가/});
  await expect(notes).toHaveCount(2);
  expect((await type(notes.nth(0))).lines).toBe(2);
  expect((await type(notes.nth(1))).lines).toBe(3);

  const semantics = page.locator('#typography-semantics');
  const third = await type(semantics.getByRole('heading', {name: '지급 안내', level: 3, exact: true}));
  const fourth = await type(semantics.getByRole('heading', {name: '지급 계좌', level: 4, exact: true}));
  expect(third.size).toBe(fourth.size);
  await expect(semantics.locator('strong').filter({hasText: '12월 31일'})).toHaveCSS('font-weight', '600');
  await expect(semantics.locator('small').filter({hasText: '은행 점검 시간'})).toHaveCSS('font-size', '12px');
  expect(await noOverflow(page)).toBe(true);
});

test('sizes follow the base font size and line height the reader sets', async ({page, context}) => {
  const heading = await open(page, context, 'typography', 'Heading');
  await heading.choose('size', 'lg');
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--font-size-base', '18px');
    document.documentElement.style.setProperty('--line-height-base', '30px');
  });
  expect(await type(sample(heading, 'Heading'))).toMatchObject({size: '28px', line: '40px'});
  expect(await type(sample(editor(page, 'Text'), 'Text'))).toMatchObject({size: '18px', line: '30px'});
  expect(await type(sample(editor(page, 'Caption'), 'Caption'))).toMatchObject({size: '16px', line: '26px'});
  expect(await noOverflow(page)).toBe(true);
});

test('each example copies the module shown below it', async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(route);
  for (const [section, label, name] of [
    ['heading-basic', 'Heading 크기 코드', 'HeadingSizesExample'],
    ['text-basic', 'Text 굵기와 색 코드', 'TextStylesExample'],
    ['caption-basic', 'Caption 보조 설명 코드', 'CaptionExample'],
    ['typography-align', '정렬 코드', 'TextAlignExample'],
    ['typography-content', '한글·영문·금액 코드', 'SettlementTableExample'],
    ['typography-overflow', '말줄임 코드', 'TextOverflowExample'],
    ['typography-semantics', '태그와 의미 코드', 'TextSemanticsExample'],
  ]) {
    const root = page.locator(`#${section}`);
    const button = root.getByRole('button', {name: '코드 복사', exact: true});
    await button.focus();
    await button.press('Enter');
    await expect(root.getByText('코드를 복사했습니다.', {exact: true})).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toBe(await root.getByRole('region', {name: label, exact: true}).textContent());
    expect(copied).toContain("import '@idenflu/idf-ui-react/styles.css';");
    expect(copied).toContain(`export function ${name}()`);
  }
});
