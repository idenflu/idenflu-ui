const {test, expect} = require('@playwright/test');

const buttons = '/index.html#/components/buttons';
const frameIn = (page, section) => page.locator(`#${section} [data-example-frame]`).first();
const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const toggle = (frame, name) => frame.getByRole('button', {name, exact:true});

test('an example keeps its preview and code in one frame, with all code open by default', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto(buttons);
  const short = frameIn(page, 'button-usage');
  await expect(short.locator('.site-example-preview').getByRole('button', {name:'저장', exact:true})).toBeVisible();
  await expect(short.getByRole('region', {name:'기본 사용법 코드', exact:true})).toBeVisible();
  await expect(toggle(short, '코드 보기')).toHaveCount(0);
  await expect(short.locator('.site-example-language')).toHaveText('jsx');

  const long = frameIn(page, 'button-appearance');
  const code = long.getByRole('region', {name:'외형과 색상 코드', exact:true});
  await expect(code).toBeVisible();
  await toggle(long, '코드 접기').press('Enter');
  await expect(code).toHaveCount(0);
  await expect(long.locator('.site-example-language')).toHaveText('jsx · 15줄');
  expect(await fits(page)).toBe(true);

  // Closed code is not a tab stop; the keyboard opens and closes it.
  await toggle(long, '코드 보기').focus();
  await expect(toggle(long, '코드 보기')).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Enter');
  await expect(toggle(long, '코드 접기')).toHaveAttribute('aria-expanded', 'true');
  await expect(toggle(long, '코드 접기')).toBeFocused();
  await expect(code).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(toggle(long, '코드 복사')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(code).toBeFocused();
  await toggle(long, '코드 접기').press('Space');
  await expect(code).toHaveCount(0);
  expect(await fits(page)).toBe(true);
});

test('closed code is copied in full and a failed copy is reported', async ({page}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {configurable:true, value:{writeText:async text => {
      if (window.failCopy) throw new DOMException('denied', 'NotAllowedError');
      window.copied = text;
    }}});
  });
  await page.goto(buttons);
  const frame = frameIn(page, 'button-toggle');
  await toggle(frame, '코드 접기').click();
  await toggle(frame, '코드 복사').click();
  await expect(frame.locator('.site-example-message')).toHaveText('코드를 복사했습니다.');
  await expect(toggle(frame, '코드 보기')).toBeVisible();
  const code = frame.getByRole('region', {name:'켜고 끄는 버튼 코드', exact:true, includeHidden:true});
  expect(await page.evaluate(() => window.copied)).toBe(await code.textContent());
  await page.evaluate(() => { window.failCopy = true; });
  await toggle(frame, '코드 복사').click();
  await expect(frame.locator('.site-example-message')).toHaveText('코드를 복사하지 못했습니다.');
});

test('the browser find opens closed code and keeps the state of the preview', async ({page}) => {
  await page.goto(buttons);
  const frame = frameIn(page, 'button-toggle');
  const bookmark = frame.getByRole('button', {name:'북마크', exact:true});
  await bookmark.click();
  await toggle(frame, '코드 접기').click();
  const supported = await page.evaluate(() => 'onbeforematch' in HTMLElement.prototype);
  test.skip(!supported, 'hidden="until-found" is not supported');
  const body = frame.locator('.site-example-source > div').last();
  await expect(body).toHaveAttribute('hidden', 'until-found');
  // The browser fires this event, then removes the attribute, when find reaches the text.
  await body.evaluate(node => node.dispatchEvent(new Event('beforematch', {bubbles:true})));
  await expect(toggle(frame, '코드 접기')).toBeVisible();
  await expect(body).not.toHaveAttribute('hidden');
  await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
  await toggle(frame, '코드 접기').click();
  await expect(body).toHaveAttribute('hidden', 'until-found');
  await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
});

test('comparison tables show every column at 390px without scrolling', {tag:'@theme'}, async ({page}) => {
  await page.setViewportSize({width:390, height:844});
  await page.goto(buttons);
  for (const [name, last] of [['Button variant와 color 조합', 'danger'], ['Button variant별 상태', '비활성 아이콘']]) {
    const table = page.getByRole('table', {name, exact:true});
    await table.scrollIntoViewIfNeeded();
    await expect(table.getByRole('columnheader').last()).toHaveText(last);
    expect(await table.evaluate(node => {
      const area = node.parentElement.getBoundingClientRect();
      return [...node.querySelectorAll('th, td, button')].every(item => item.getBoundingClientRect().right <= area.right + 0.5)
        && node.parentElement.scrollWidth <= node.parentElement.clientWidth;
    }), name).toBe(true);
  }
  expect(await fits(page)).toBe(true);
});

test('links to an example’s code open it', {tag:'@mobile'}, async ({page}) => {
  await page.goto('/index.html#/components/select?section=doc-components-select-section-23');
  await expect(page.locator('#doc-components-select-section-23')).toBeFocused();
  await expect(page.locator('#select-binding').getByRole('region', {name:'React 사용 예시 코드', exact:true})).toBeVisible();
  await page.goto('/index.html#/patterns/form/basic?section=form-basic-code-title');
  await expect(page.locator('#form-basic-code-title')).toHaveAttribute('data-code-open', '');
  await expect(page.getByRole('region', {name:'기본 정보 전체 코드', exact:true})).toBeVisible();
});

test('opening code in a document with deferred grids keeps the reader’s place', async ({page}) => {
  await page.goto('/index.html#/components/data-grid?section=data-grid-server-title');
  await expect(page.locator('[data-deferred-example]')).toHaveCount(0, {timeout:30_000});
  const open = toggle(frameIn(page, 'data-grid-server'), '코드 보기');
  await toggle(frameIn(page, 'data-grid-server'), '코드 접기').press('Enter');
  await open.scrollIntoViewIfNeeded();
  const close = toggle(frameIn(page, 'data-grid-server'), '코드 접기');
  const top = locator => locator.evaluate(node => node.getBoundingClientRect().top);
  const before = await top(open);
  await open.press('Enter');
  await expect(close).toBeFocused();
  expect(Math.abs(await top(close) - before)).toBeLessThanOrEqual(1);
});

test('framed examples fit the page in both widths', {tag:['@mobile','@theme']}, async ({page}) => {
  for (const route of ['select', 'data-grid', 'table', 'charts', 'datetime-picker', 'tabs', 'gantt-chart', 'code-block']) {
    await page.goto(`/index.html#/components/${route}`);
    await expect(page.locator('[data-example-frame]').first()).toBeVisible();
    await expect(page.locator('[data-deferred-example]')).toHaveCount(0, {timeout:30_000});
    expect(await fits(page), route).toBe(true);
  }
});

test('printing includes folded source and leaves the screen state alone', async ({page}) => {
  await page.goto(buttons);
  const frame = frameIn(page, 'button-appearance');
  await toggle(frame, '코드 접기').click();
  const toggleButton = toggle(frame, '코드 보기');
  await expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
  await page.emulateMedia({media:'print'});
  await expect(frame.locator('.site-example-code pre')).toBeVisible();
  await expect(frame.locator('.site-example-code pre')).toHaveCSS('max-height', 'none');
  await expect(toggleButton).toBeHidden();
  await page.emulateMedia({media:'screen'});
  await expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
});

const wrapName = '코드 줄바꿈';
const sideways = region => region.evaluate(node => node.scrollWidth > node.clientWidth);
// Give a frame more or less room than its longest line, whatever the font.
const resize = (frame, width) => frame.evaluate((node, value) => { node.style.width = value; }, width);

test('long lines wrap in every example of the document and unwrap again', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {configurable:true, value:{writeText:async text => { window.copied = text; }}});
  });
  await page.goto('/index.html#/components/data-grid');
  const name = '프로젝트 데이터그리드 코드';
  // Folding hides the code region, but its preview is always available.
  const frame = page.locator('[data-example-frame]').filter({has:page.getByRole('group', {name:'프로젝트 데이터그리드', exact:true})});
  const other = frameIn(page, 'data-grid-server');
  const code = frame.getByRole('region', {name, exact:true}), otherCode = other.locator('.site-example-code pre');
  await expect(code).toBeVisible();
  await expect(page.locator('[data-deferred-example]')).toHaveCount(0, {timeout:30_000});
  // Long enough to overflow in the widest layout too.
  await resize(other, '280px');
  const wrap = toggle(frame, wrapName), otherWrap = toggle(other, wrapName);
  const top = button => button.evaluate(node => node.getBoundingClientRect().top);
  await expect(wrap).toHaveAttribute('aria-pressed', 'false');
  await expect(toggle(frame, '코드 접기')).toHaveAttribute('aria-expanded', 'true');
  expect(await sideways(code)).toBe(true);
  const source = await code.textContent();

  await wrap.focus();
  const before = await top(wrap);
  await page.keyboard.press('Space');
  await expect(wrap).toHaveAttribute('aria-pressed', 'true');
  await expect(wrap).toBeFocused();
  expect(Math.abs(await top(wrap) - before)).toBeLessThanOrEqual(1);
  for (const region of [code, otherCode]) {
    await expect(region).toHaveCSS('white-space', 'pre-wrap');
    expect(await sideways(region)).toBe(false);
  }
  expect(await fits(page)).toBe(true);
  // Wrapping adds nothing to the copied text, and folding keeps the choice.
  await toggle(frame, '코드 복사').click();
  await expect(frame.locator('.site-example-message')).toHaveText('코드를 복사했습니다.');
  expect(await page.evaluate(() => window.copied)).toBe(source);
  await toggle(frame, '코드 접기').click();
  await expect(wrap).toHaveCount(0);
  await toggle(frame, '코드 보기').click();
  await expect(wrap).toHaveAttribute('aria-pressed', 'true');

  // Another example turns it off for all of them and keeps its place on the screen.
  await otherWrap.scrollIntoViewIfNeeded();
  await otherWrap.focus();
  const otherBefore = await top(otherWrap);
  await page.keyboard.press('Enter');
  await expect(otherWrap).toHaveAttribute('aria-pressed', 'false');
  expect(Math.abs(await top(otherWrap) - otherBefore)).toBeLessThanOrEqual(1);
  await expect(code).toHaveCSS('white-space', 'pre');
  expect(await sideways(code)).toBe(true);

  // The next document starts without wrapping.
  await otherWrap.press('Enter');
  await expect(code).toHaveCSS('white-space', 'pre-wrap');
  await page.goto(buttons);
  await expect(frameIn(page, 'button-appearance').locator('.site-example-code pre')).toHaveCSS('white-space', 'pre');
});

test('the wrap button follows the width of the code, also while it wraps', async ({page}) => {
  await page.goto('/index.html#/components/kanban-board');
  const frame = frameIn(page, 'kanban-board-work-orders'), code = frame.locator('.site-example-code pre');
  const wrap = toggle(frame, wrapName);
  await resize(frame, '3000px');
  await expect(wrap).toHaveCount(0);
  await resize(frame, '320px');
  await expect(wrap).toHaveAttribute('aria-pressed', 'false');
  await wrap.click();
  await expect(wrap).toHaveAttribute('aria-pressed', 'true');
  await resize(frame, '3000px');
  await expect(wrap).toHaveCount(0);
  await resize(frame, '280px');
  await expect(wrap).toHaveAttribute('aria-pressed', 'true');
  expect(await frame.locator('.site-example-bar').evaluate(bar => {
    const area = bar.getBoundingClientRect();
    return [...bar.querySelectorAll('button')].every(item => {
      const box = item.getBoundingClientRect();
      return box.left >= area.left - 0.5 && box.right <= area.right + 0.5;
    });
  })).toBe(true);
  await wrap.click();
  await expect(code).toHaveCSS('white-space', 'pre');
  await expect(wrap).toHaveAttribute('aria-pressed', 'false');
});
