const { test, expect } = require('@playwright/test');

test('CodeBlock copies only the selected file and keeps the usage example in sync', { tag: ['@mobile', '@theme'] }, async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/index.html#/components/code-block');
  const preview = page.getByRole('region', { name: '구문 강조 예제', exact: true });
  const block = page.locator('.idsCodeBlock-root').filter({ has: preview });
  const usage = page.getByRole('region', { name: '구문 강조 사용 코드' });
  const label = block.locator('.idsCodeBlock-language');
  const copy = block.getByRole('button', { name: '코드 복사', exact: true });
  await expect(label).toHaveText('SaveButton.tsx');
  await expect(usage).toContainText('filename="SaveButton.tsx"');
  await expect(copy).toHaveText('복사');
  await copy.focus();
  await page.evaluate(() => document.fonts.ready);
  const height = (await block.boundingBox()).height;
  await copy.press('Space');
  await expect(block.getByRole('status')).toHaveText('코드를 복사했습니다.');
  await expect(copy).toBeFocused();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await preview.textContent());
  expect((await block.boundingBox()).height).toBe(height);
  await page.getByRole('combobox', { name: /^예제 언어/ }).click();
  await page.getByRole('option', { name: 'Python', exact: true }).click();
  await expect(label).toHaveText('invoice.py');
  await expect(usage).toContainText('language="Python" filename="invoice.py"');
  await expect(preview).toContainText('class Invoice');
});

test('a pending clipboard write cannot report success for the next file', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', {
      value: () => new Promise(resolve => { window.finishCopy = resolve; }),
    });
  });
  await page.goto('/index.html#/components/code-block');
  const block = page.locator('.idsCodeBlock-root').filter({
    has: page.getByRole('region', { name: '구문 강조 예제', exact: true }),
  });
  await block.getByRole('button', { name: '코드 복사' }).click();
  await page.getByRole('combobox', { name: /^예제 언어/ }).click();
  await page.getByRole('option', { name: 'Python', exact: true }).click();
  await expect(block.locator('.idsCodeBlock-language')).toHaveText('invoice.py');
  await page.evaluate(() => {
    window.finishCopy();
    return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await expect(block.getByRole('status')).toBeEmpty();
});

test('CodeBlock keeps its header visible while the body scrolls and copies the displayed code', { tag: ['@mobile', '@theme'] }, async ({ page, context, isMobile }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/index.html#/components/code-block');

  const payload = page.getByRole('region', { name: '스케줄 Payload JSON' });
  const block = page.locator('.idsCodeBlock-root').filter({ has: payload });
  const label = block.getByText('JSON', { exact: true });
  const copy = block.getByRole('button', { name: '코드 복사', exact: true });
  await expect(label).toBeVisible();
  await expect(copy).toBeVisible();
  expect(await payload.locator('code').textContent()).toContain('\n    "id": 9007199254740993');
  await expect(payload).toHaveCSS('white-space', 'pre');
  await expect(payload).toHaveCSS('max-height', '160px');

  await payload.scrollIntoViewIfNeeded();
  await payload.focus();
  await expect(payload).toBeFocused();
  await expect(payload).toHaveCSS('outline-style', 'solid');
  // A late font swap would resize the header text between the two measurements.
  await page.evaluate(() => document.fonts.ready);
  const before = await label.boundingBox();
  const copyBefore = await copy.boundingBox();
  const body = await payload.boundingBox();
  expect(copyBefore.x).toBeGreaterThan(before.x + before.width);
  expect(copyBefore.x + copyBefore.width).toBeLessThanOrEqual(body.x + body.width);
  expect(copyBefore.y + copyBefore.height).toBeLessThanOrEqual(body.y);
  await payload.evaluate(element => element.scrollBy(element.scrollWidth, element.scrollHeight));
  await expect.poll(() => payload.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  if (isMobile) {
    await expect.poll(() => payload.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  }
  expect(await label.boundingBox()).toEqual(before);
  expect(await copy.boundingBox()).toEqual(copyBefore);

  const xml = page.getByRole('region', { name: 'XML 코드' });
  await expect(xml.locator('code')).toHaveJSProperty('textContent', '<settings>\n  <audit>\n    <retentionDays>1</retentionDays>\n  </audit>\n</settings>');
  await expect(xml).toHaveCSS('white-space', 'pre-wrap');

  await page.keyboard.press('Shift+Tab');
  await expect(copy).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: '코드를 복사했습니다.' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await payload.locator('code').textContent());
});

test('CodeBlock wraps a long JSON value without horizontal overflow', { tag: ['@mobile', '@mobile-only'] }, async ({ page }) => {
  await page.goto('/index.html#/components/code-block');

  const preview = page.getByRole('region', { name: '긴 경로 JSON' });
  const path = 'platform.audit.history.cleanup.scheduled.retentionPolicy';
  await expect(preview).toBeVisible();
  await expect(page.locator('.idsCodeBlock-root').filter({ has: preview })).toHaveClass(/\bidsCodeBlock-wrap\b/);
  await expect(preview).toHaveCSS('white-space', 'pre-wrap');
  const code = preview.locator('code');
  await expect(code).toContainText(path);
  const lines = await code.evaluate((element, value) => {
    const text = element.querySelector('.idsCodeBlock-string').firstChild;
    const start = text.textContent.indexOf(value);
    const range = document.createRange();
    range.setStart(text, start);
    range.setEnd(text, start + value.length);
    return range.getClientRects().length;
  }, path);
  expect(lines).toBeGreaterThan(1);
  expect(await preview.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
});

test('Docs site inherits Default, persists choices and keeps local overrides separate', {tag:['@theme', '@mobile']}, async ({ page }) => {
  await page.goto('/index.html#/components/code-block');
  const block = name => page.locator('.idsCodeBlock-root').filter({
    has: page.getByRole('region', {name, exact:true}),
  });
  const preview = block('구문 강조 예제');
  const sample = block('스케줄 Payload JSON');
  const choose = async (label, option) => {
    await page.getByRole('combobox', {name:new RegExp('^' + label)}).click();
    await page.getByRole('option', {name:option, exact:true}).click();
  };
  const settings = page.getByRole('button', {name:'화면 조정', exact:true});
  await expect(preview).toHaveClass(/idsCodeBlock-default/);
  await expect(preview.locator('.idsCodeBlock-keyword').first()).toHaveText('import');
  await choose('예제 언어', 'Python');
  await expect(preview.locator('code')).toContainText('class Invoice');
  await choose('예제 스타일', 'Vivid');
  await expect(preview).toHaveClass(/idsCodeBlock-vivid/);
  await expect(sample).toHaveClass(/idsCodeBlock-default/);
  await page.getByRole('button', {name:'문서 설정 따르기'}).click();
  await settings.click();
  await choose('구문 강조 스타일', 'Subtle');
  await expect(preview).toHaveClass(/idsCodeBlock-subtle/);
  await choose('구문 강조 스타일', '끄기');
  await expect(sample.locator('code span')).toHaveCount(0);
  await expect(preview.locator('code span')).toHaveCount(0);
  await page.reload();
  await expect(sample.locator('code')).toContainText('9007199254740993');
  await expect(sample.locator('code span')).toHaveCount(0);
  await settings.click();
  await choose('구문 강조 스타일', 'Vivid');
  await page.goto('/index.html#/components/table');
  await page.reload();
  const source = block('React 사용 예시 코드');
  await expect(source).toHaveClass(/idsCodeBlock-vivid/);
  await settings.click();
  await page.getByRole('dialog',{name:'화면 조정'}).getByRole('button',{name:'초기화',exact:true}).click();
  await expect(source).toHaveClass(/idsCodeBlock-default/);
});

test('CodeBlock reports a clipboard write failure', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', {
      value: async () => { throw new DOMException('Clipboard permission denied', 'NotAllowedError'); },
    });
  });
  await page.goto('/index.html#/components/code-block');

  const payload = page.getByRole('region', { name: '스케줄 Payload JSON' });
  const block = page.locator('.idsCodeBlock-root').filter({ has: payload });
  await block.getByRole('button', { name: '코드 복사', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: '코드를 복사하지 못했습니다.' })).toBeVisible();
});
