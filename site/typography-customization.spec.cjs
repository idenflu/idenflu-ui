const {test, expect} = require('@playwright/test');

const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const metrics = locator => locator.evaluate(element => {
  const style = getComputedStyle(element);
  return `${parseFloat(style.fontSize)} / ${parseFloat(style.lineHeight)}`;
});
// Page title, Heading, Title, Body and Caption of a customization sample, in that order.
const sampleMetrics = root => root.evaluate(element => ['h4', 'h5', 'h6', 'p', 'p:last-child'].map(selector => {
  const style = getComputedStyle(element.querySelector(selector));
  return `${parseFloat(style.fontSize)} / ${parseFloat(style.lineHeight)}`;
}));
const defaults = ['24 / 32', '18 / 28', '16 / 24', '14 / 22', '12 / 18'];

function editor(page) {
  const section = page.locator('#customization-typography');
  const codeName = {name: '글자 역할 CSS 코드', exact: true};
  return {
    section,
    code: section.getByRole('region', codeName),
    block: section.locator('.idsCodeBlock-root').filter({has: page.getByRole('region', codeName)}),
    status: section.getByRole('status').filter({hasText: '바꾼 값:'}),
    preview: scope => section.locator(`[data-scope="${scope}"] > div`),
    field: (role, name) => section.getByRole('group', {name: role, exact: true}).getByRole('spinbutton', {name, exact: true}),
    async scope(name) {
      const option = section.getByRole('group', {name: '적용 범위', exact: true}).getByRole('button', {name, exact: true});
      await option.click();
      await expect(option).toHaveAttribute('aria-pressed', 'true');
    },
    async set(role, name, value) {
      const field = this.field(role, name);
      await field.fill(String(value));
      await field.press('Enter');
      await expect(field).toHaveValue(String(value));
    },
  };
}

test('Typography labels, role table and rendered samples agree', {tag: ['@mobile', '@theme']}, async ({page}) => {
  await page.goto('/index.html#/foundations/typography');
  const roles = ['Page title', 'Heading', 'Title', 'Body', 'Caption'];
  const sample = role => page.locator(`[data-type-sample="${role}"]`);
  const row = role => page.locator(`[data-type-role="${role}"]`);
  await expect(page.locator('[data-type-sample]')).toHaveCount(roles.length);
  for (const [index, role] of roles.entries()) {
    await expect(sample(role).locator('.site-caption')).toContainText(`${role} · ${defaults[index]} · `);
    expect(await metrics(sample(role).locator(':scope > :last-child')), role).toBe(defaults[index]);
    const value = defaults[index].split(' / ').map(number => `${number}px`).join(' / ');
    await expect(row(role)).toContainText(value);
    await expect(row(role).locator('[data-cell="current"]')).toHaveText(value);
  }
  // Defaults stay fixed while the samples and the current values follow the docs preferences.
  await page.evaluate(() => window.IdenfluPreferences.set({fontSize: 16, lineHeight: 26}));
  await expect(row('Page title').locator('[data-cell="current"]')).toHaveText('26px / 36px');
  await expect(sample('Page title').locator('.site-caption')).toContainText('24 / 32');
  expect(await metrics(sample('Page title').locator(':scope > :last-child'))).toBe('26 / 36');
  expect(await noOverflow(page)).toBe(true);
});

test('shared Typography section addresses keep their targets', async ({page}) => {
  for (const [id, title] of [
    ['doc-foundations-typography-section-1', 'Typeface'],
    ['doc-foundations-typography-section-2', 'Type scale'],
    ['doc-foundations-typography-section-3', '굵기'],
    ['doc-foundations-typography-section-4', '타이포그래피 사용 예시'],
    ['typography-web-title', 'Web에서 어떻게 표현하는가'],
  ]) {
    await page.goto(`/index.html#/foundations/typography?section=${id}`);
    await expect(page.locator(`[id="${id}"]`)).toHaveText(title);
    await expect(page.locator(`[id="${id}"]`)).toBeFocused();
  }
});

test('role settings preview the copied CSS and keep app and area values apart', {tag: ['@mobile', '@theme']}, async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/index.html#/customization?section=customization-typography-title');
  const demo = editor(page);
  const preferences = () => page.evaluate(() => JSON.stringify(window.IdenfluPreferences.get()));
  const before = await preferences();
  const sectionTitle = page.locator('#customization-typography-title');
  const titleMetrics = await metrics(sectionTitle);
  // A matching consumer class elsewhere in the document must keep its own values.
  await sectionTitle.evaluate(title => title.classList.add('reportArea'));

  expect(await sampleMetrics(demo.preview('app'))).toEqual(defaults);
  expect(await sampleMetrics(demo.preview('area'))).toEqual(defaults);
  await expect(demo.block.getByRole('button', {name: '코드 복사', exact: true})).toHaveCount(0);

  await demo.set('Title', '글자 크기', 20);
  // The area inherits the app value until it sets its own.
  expect((await sampleMetrics(demo.preview('area')))[2]).toBe('20 / 24');
  await demo.scope('특정 영역');
  await expect(demo.field('Title', '글자 크기')).toHaveValue('20');
  await demo.set('Heading', '글자 크기', 22);
  await demo.set('Title', '행간', 30);

  const css = ':root {\n  --ids-font-size-title: 20px;\n}\n\n.reportArea {\n  --ids-font-size-heading: 22px;\n  --ids-line-height-title: 30px;\n}';
  const appExpected = ['24 / 32', '18 / 28', '20 / 24', '14 / 22', '12 / 18'];
  const areaExpected = ['24 / 32', '22 / 28', '20 / 30', '14 / 22', '12 / 18'];
  await expect(demo.status).toHaveText('바꾼 값: 앱 전체 1개 · 특정 영역 2개');
  expect(await sampleMetrics(demo.preview('app'))).toEqual(appExpected);
  expect(await sampleMetrics(demo.preview('area'))).toEqual(areaExpected);
  expect(await metrics(sectionTitle)).toBe(titleMetrics);
  await demo.block.getByRole('button', {name: '코드 복사', exact: true}).click();
  await expect(demo.block.getByRole('status')).toHaveText('코드를 복사했습니다.');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(css);

  // The copied CSS gives the same result in an app that only loads the package styles.
  const html = await demo.preview('area').locator('.reportArea').evaluate(element => element.innerHTML);
  const app = await context.newPage();
  await app.goto('/tests/fixtures/blank.html');
  await app.addStyleTag({url: '/packages/react/dist/styles.css'});
  await app.addStyleTag({content: copied});
  await app.evaluate(sample => {
    document.body.innerHTML = `<div id="app">${sample}</div><div class="reportArea">${sample}</div>`;
  }, html);
  expect(await sampleMetrics(app.locator('#app'))).toEqual(appExpected);
  expect(await sampleMetrics(app.locator('.reportArea'))).toEqual(areaExpected);
  await app.close();

  // Reset clears the chosen scope only.
  await demo.section.getByRole('button', {name: '특정 영역 초기화', exact: true}).click();
  await expect(demo.code).toHaveText(':root {\n  --ids-font-size-title: 20px;\n}');
  expect(await sampleMetrics(demo.preview('area'))).toEqual(appExpected);
  await demo.scope('앱 전체');
  await expect(demo.field('Title', '글자 크기')).toHaveValue('20');
  await demo.section.getByRole('button', {name: '앱 전체 초기화', exact: true}).click();
  await expect(demo.status).toHaveText('바꾼 값: 앱 전체 0개 · 특정 영역 0개');
  expect(await sampleMetrics(demo.preview('app'))).toEqual(defaults);

  // Neither the docs preferences nor the page outside the previews changed.
  expect(await preferences()).toBe(before);
  expect(await metrics(sectionTitle)).toBe(titleMetrics);
  expect(await noOverflow(page)).toBe(true);
});

test('a larger size raises its line height only while it needs to', async ({page}) => {
  await page.goto('/index.html#/customization?section=customization-typography-title');
  const demo = editor(page);
  await demo.set('Body', '글자 크기', 30);
  await expect(demo.field('Body', '행간')).toHaveValue('30');
  await expect(demo.code).toHaveText(':root {\n  --ids-font-size-body: 30px;\n  --ids-line-height-body: 30px;\n}');
  // Passing through the raised field does not turn it into a chosen value.
  await demo.field('Body', '행간').focus();
  await demo.field('Body', '행간').blur();
  await demo.set('Body', '글자 크기', 15);
  await expect(demo.field('Body', '행간')).toHaveValue('22');
  await expect(demo.code).toHaveText(':root {\n  --ids-font-size-body: 15px;\n}');

  // A value outside the range is reported and never reaches the CSS; reset clears the draft.
  await demo.field('Body', '행간').fill('12');
  await demo.field('Body', '행간').press('Enter');
  await expect(demo.field('Body', '행간')).toHaveAttribute('aria-invalid', 'true');
  await expect(demo.code).toHaveText(':root {\n  --ids-font-size-body: 15px;\n}');
  await demo.section.getByRole('button', {name: '앱 전체 초기화', exact: true}).click();
  await expect(demo.field('Body', '행간')).toHaveValue('22');
  await expect(demo.field('Body', '행간')).not.toHaveAttribute('aria-invalid', 'true');
});

test('unset roles follow the docs base settings while chosen roles stay fixed', async ({page}) => {
  await page.goto('/index.html#/customization?section=customization-typography-title');
  const demo = editor(page);
  const note = demo.section.locator('[data-typography-base]');
  await demo.set('Title', '글자 크기', 20);
  await expect(note).toHaveCount(0);
  await page.evaluate(() => window.IdenfluPreferences.set({fontSize: 16, lineHeight: 26}));
  await expect(note).toContainText('글자 16px·행간 26px');
  await expect(demo.field('Body', '글자 크기')).toHaveValue('16');
  await expect(demo.field('Title', '글자 크기')).toHaveValue('20');
  expect(await sampleMetrics(demo.preview('app'))).toEqual(['26 / 36', '20 / 32', '20 / 28', '16 / 26', '14 / 22']);
  await expect(demo.code).toHaveText(':root {\n  --ids-font-size-title: 20px;\n}');
  await page.evaluate(() => window.IdenfluPreferences.reset());
  await expect(note).toHaveCount(0);
  await expect(demo.field('Body', '글자 크기')).toHaveValue('14');
});
