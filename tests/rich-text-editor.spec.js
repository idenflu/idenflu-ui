const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');
const { auditAxe } = require('./axe.cjs');

const p = (text, marks) => ({ type: 'paragraph', content: text ? [{ text, ...marks }] : [] });
const cells = (...rows) => ({ type: 'table', headerRow: true, rows: rows.map(row => row.map(text => (text ? [{ text }] : []))) });
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const full = {
  blocks: [
    { type: 'heading', level: 2, content: [{ text: '컨베이어 3호기 정기 점검' }] },
    { type: 'paragraph', content: [{ text: '벨트 이음부에서 ' }, { text: '마모', bold: true }, { text: '를 확인했습니다. ' }, { text: '점검 기준', link: 'https://example.com/guide' }] },
    { type: 'listItem', list: 'ordered', depth: 0, content: [{ text: '전원을 차단합니다.' }] },
    { type: 'listItem', list: 'bullet', depth: 1, content: [{ text: '잠금 장치를 겁니다.' }] },
    { type: 'quote', content: [{ text: '다음 점검은 1월입니다.' }] },
    { type: 'image', src: '/site/assets/image-viewer/conveyor-check.svg', alt: '점검 위치를 표시한 컨베이어' },
    cells(['항목', '기준', '측정값', '판정'], ['장력', '450N 이상', '438N', '조정 필요']),
    p('끝'),
  ],
};
/** Renders an editor whose document is readable as window.value. */
const mount = (page, value, props = '', options) => mountPackage(page, `
  const initial = ${JSON.stringify(value)};
  export default function () {
    const [value, setValue] = React.useState(initial);
    window.value = value;
    return <main style={{ display: 'grid', gap: 16 }}>
      <h1>점검 보고</h1>
      <ui.Link href="#before">앞 링크</ui.Link>
      <ui.RichTextEditor label="점검 내용" value={value} onValueChange={next => setValue(next)} ${props} />
      <ui.Link href="#after">뒤 링크</ui.Link>
    </main>;
  }
`, options);
const editor = page => page.getByRole('textbox', { name: '점검 내용' });
const tool = (page, name) => page.getByRole('toolbar').getByRole('button', { name });
const text = page => page.evaluate(() => window.value.blocks.map(block => block.content ? block.content.map(span => span.text).join('') : block.type));
const blocks = page => page.evaluate(() => window.value.blocks);
/** Puts the caret in the text that contains \`needle\`, after it. */
const caretAfter = (page, needle, start = false) => editor(page).evaluate((root, [needle, start]) => {
  root.focus();
  const walker = document.createTreeWalker(root, 4);
  while (walker.nextNode()) {
    const index = walker.currentNode.data.indexOf(needle);
    if (index < 0) continue;
    document.getSelection().collapse(walker.currentNode, start ? index : index + needle.length);
    return;
  }
  throw new Error('No text ' + needle);
}, [needle, start]);
const selectText = (page, needle) => editor(page).evaluate((root, needle) => {
  root.focus();
  const walker = document.createTreeWalker(root, 4);
  while (walker.nextNode()) {
    const index = walker.currentNode.data.indexOf(needle);
    if (index < 0) continue;
    document.getSelection().setBaseAndExtent(walker.currentNode, index, walker.currentNode, index + needle.length);
    return;
  }
}, needle);
const settled = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0))));

test('the editor fits the screen and passes axe in every state', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  const theme = testInfo.project.name.includes('dark') ? 'dark' : 'light';
  // Colors are measured after the switch has faded in.
  const applyTheme = () => page.evaluate(async theme => {
    document.documentElement.dataset.theme = theme;
    await Promise.all(document.getAnimations().map(motion => motion.finished.catch(() => {})));
  }, theme);
  const audit = async state => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth), state).toBeLessThanOrEqual(page.viewportSize().width);
    const { unexpected, incomplete } = await auditAxe(page);
    expect({ unexpected, incomplete }, state).toEqual({ unexpected: [], incomplete: [] });
    await testInfo.attach(state, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
  };
  for (const [state, value, props] of [
    ['content', full, 'helperText="사진은 5MB까지 넣을 수 있습니다."'],
    ['empty with an error', { blocks: [] }, 'required placeholder="점검한 내용을 입력하세요." error="점검 내용을 입력하세요."'],
    ['read-only', full, 'readOnly'],
    ['disabled', full, 'disabled'],
  ]) {
    const errors = await mount(page, value, props);
    await applyTheme();
    await audit(state);
    expect(errors).toEqual([]);
  }
  await mount(page, full);
  await applyTheme();
  for (const name of ['링크', '표 삽입']) {
    await caretAfter(page, '끝');
    await tool(page, name).click();
    const popup = await page.getByRole('dialog').boundingBox();
    expect(popup.x).toBeGreaterThanOrEqual(0);
    expect(popup.x + popup.width).toBeLessThanOrEqual(page.viewportSize().width);
    await audit(name);
    await page.keyboard.press('Escape');
  }
  await editor(page).locator('figure').click();
  await tool(page, '이미지 편집').click();
  await audit('image');
});

test('typing, words, lines and undo work with a real keyboard', async ({ page }) => {
  const errors = await mount(page, { blocks: [] });
  await page.getByText('점검 내용', { exact: true }).click();
  await expect(editor(page)).toBeFocused();
  await page.keyboard.type('hello big world');
  await page.keyboard.press(process.platform === 'darwin' ? 'Alt+Backspace' : 'Control+Backspace');
  expect(await text(page)).toEqual(['hello big ']);
  await page.keyboard.press('Enter');
  await page.keyboard.type('second');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.type('line');
  expect(await text(page)).toEqual(['hello big ', 'second\nline']);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Home');
  await page.keyboard.press('Backspace');
  expect(await text(page)).toEqual(['hello big second\nline']);
  await page.keyboard.type('X');
  expect(await text(page)).toEqual(['hello big Xsecond\nline']);
  for (let step = 0; step < 12; step++) await page.keyboard.press('ControlOrMeta+z');
  expect(await text(page)).toEqual(['']);
  for (let step = 0; step < 12; step++) await page.keyboard.press('ControlOrMeta+Shift+z');
  expect(await text(page)).toEqual(['hello big Xsecond\nline']);
  expect(errors).toEqual([]);
});

test('Korean composed by an input method keeps its place, marks and history', async ({ page }) => {
  const errors = await mount(page, { blocks: [p('앞뒤'), p('둘째')] });
  const ime = await page.context().newCDPSession(page);
  const compose = async (...steps) => {
    for (const step of steps) await ime.send('Input.imeSetComposition', { text: step, selectionStart: step.length, selectionEnd: step.length });
  };
  const settle = value => ime.send('Input.insertText', { text: value });
  await caretAfter(page, '앞');
  await compose('ㅎ', '하', '한');
  expect(await text(page)).toEqual(['앞한뒤', '둘째']);
  await settle('한');
  await compose('ㄱ', '그', '글');
  await settle('글');
  expect(await text(page)).toEqual(['앞한글뒤', '둘째']);
  await expect(editor(page)).toHaveText('앞한글뒤둘째');
  // Bold picked at the caret shows on the syllable while it is composed.
  await page.keyboard.press('ControlOrMeta+b');
  await compose('ㅂ', '바');
  await expect(editor(page).locator('strong')).toContainText('바');
  await settle('바');
  await compose('ㅅ', '사');
  await settle('사');
  expect((await blocks(page))[0].content).toEqual([{ text: '앞한글' }, { text: '바사', bold: true }, { text: '뒤' }]);
  expect(await editor(page).evaluate(root => root.textContent.includes('\u200b'))).toBe(false);
  // Composing over a selection of two paragraphs joins them once.
  await editor(page).evaluate(root => {
    const [first, second] = root.querySelectorAll('p');
    document.getSelection().setBaseAndExtent(first.firstChild, 1, second.firstChild, 1);
  });
  await settled(page);
  await compose('ㅇ', '와');
  await settle('와');
  expect(await text(page)).toEqual(['앞와째']);
  await page.keyboard.type('!');
  expect(await text(page)).toEqual(['앞와!째']);
  // A tool pressed in the middle of a syllable keeps the syllable.
  await compose('ㄷ', '다');
  await tool(page, '글머리 기호 목록').click();
  expect(await text(page)).toEqual(['앞와!다째']);
  expect((await blocks(page))[0].type).toBe('listItem');
  for (let step = 0; step < 10; step++) await page.keyboard.press('ControlOrMeta+z');
  expect(await text(page)).toEqual(['앞뒤', '둘째']);
  expect(errors).toEqual([]);
});

test('formatting keeps the selection, and keyboard users reach every tool and get back', { tag: '@theme' }, async ({ page }) => {
  await mount(page, { blocks: [p('첫 문단'), p('둘째 문단')] });
  await selectText(page, '문단');
  await tool(page, '굵게').click();
  await tool(page, '기울임').click();
  expect(await page.evaluate(() => getSelection().toString())).toBe('문단');
  await expect(tool(page, '굵게')).toHaveAttribute('aria-pressed', 'true');
  expect((await blocks(page))[0].content[1]).toEqual({ text: '문단', bold: true, italic: true });
  await page.keyboard.press('Alt+F10');
  await expect(page.getByRole('toolbar').locator(':focus')).toHaveCount(1);
  await page.keyboard.press('Home');
  await expect(tool(page, '실행 취소')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(tool(page, '문단 종류')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(editor(page)).toBeFocused();
  expect((await blocks(page))[0]).toMatchObject({ type: 'heading', level: 2 });
  expect(await page.evaluate(() => getSelection().toString())).toBe('문단');
  // Tab order: link, one toolbar stop, text, next link. Returning restores the caret.
  await caretAfter(page, '둘째');
  await settled(page);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: '뒤 링크' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(editor(page)).toBeFocused();
  await page.keyboard.type('!');
  expect(await text(page)).toEqual(['첫 문단', '둘째! 문단']);
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('toolbar').locator(':focus')).toHaveCount(1);
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('link', { name: '앞 링크' })).toBeFocused();
});

test('tables work with Tab, arrows and the menu', async ({ page }) => {
  await mount(page, { blocks: [p('')] });
  await editor(page).focus();
  await tool(page, '표 삽입').click();
  const form = page.getByRole('dialog', { name: '표 삽입' });
  await expect(form.getByLabel('행', { exact: true })).toBeFocused();
  await form.getByLabel('행', { exact: true }).fill('2');
  await form.getByLabel('열', { exact: true }).fill('2');
  await form.getByRole('button', { name: '삽입' }).click();
  await expect(editor(page)).toBeFocused();
  for (const word of ['항목', '값', '장력', '438N']) {
    await page.keyboard.type(word);
    await page.keyboard.press('Tab');
  }
  await expect(page.getByRole('link', { name: '뒤 링크' })).toBeFocused();
  expect((await blocks(page))[0]).toEqual(cells(['항목', '값'], ['장력', '438N']));
  await caretAfter(page, '항목', true);
  await page.keyboard.press('ArrowLeft');
  expect((await blocks(page)).map(block => block.type)).toEqual(['paragraph', 'table', 'paragraph']);
  await page.keyboard.type('위');
  await caretAfter(page, '장력');
  await tool(page, '표 편집').click();
  await page.getByRole('menuitem', { name: '아래에 행 추가' }).click();
  await page.keyboard.type('온도');
  expect((await blocks(page))[1].rows.map(row => row[0][0].text)).toEqual(['항목', '장력', '온도']);
  // Cells beyond a narrow screen come into view with the caret.
  await page.setViewportSize({ width: 320, height: 740 });
  await page.evaluate(() => { document.querySelector('[role="textbox"]').style.width = '90px'; });
  await page.keyboard.press('Tab');
  expect(await editor(page).evaluate(root => {
    const cell = root.querySelector('tr:last-child td:last-child').getBoundingClientRect(), view = root.getBoundingClientRect();
    return { scrolled: root.scrollLeft > 0, inside: cell.left < view.right };
  })).toEqual({ scrolled: true, inside: true });
  // Everything selected includes the table.
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Backspace');
  expect(await blocks(page)).toEqual([p('')]);
});

test('images are attached, dropped, described and stepped over', async ({ page }) => {
  await mount(page, { blocks: [p('앞'), p('뒤')] });
  await caretAfter(page, '앞');
  const buffer = Buffer.from(png.split(',')[1], 'base64');
  const chooser = page.waitForEvent('filechooser');
  await tool(page, '이미지 첨부').click();
  await (await chooser).setFiles([{ name: '현장.png', mimeType: 'image/png', buffer }, { name: '명판.png', mimeType: 'image/png', buffer }]);
  await expect(editor(page).locator('img')).toHaveCount(2);
  expect((await blocks(page)).map(block => block.alt ?? block.content[0].text)).toEqual(['앞', '현장', '명판', '뒤']);
  await caretAfter(page, '앞');
  await settled(page);
  await page.keyboard.press('ArrowRight');
  await expect(editor(page).locator('figure').first()).toHaveAttribute('data-selected', 'true');
  await tool(page, '이미지 편집').click();
  await page.getByLabel('대체 텍스트').fill('이음부 사진');
  await page.keyboard.press('Enter');
  await expect(editor(page).getByRole('img', { name: '이음부 사진' })).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Backspace');
  expect((await blocks(page)).map(block => block.alt ?? block.type)).toEqual(['paragraph', '이음부 사진', 'paragraph', 'paragraph']);
  const transfer = await page.evaluateHandle(source => {
    const data = new DataTransfer();
    data.items.add(new File([Uint8Array.from(atob(source.split(',')[1]), letter => letter.charCodeAt(0))], '끌기.png', { type: 'image/png' }));
    return data;
  }, png);
  const box = await editor(page).locator('p').last().boundingBox();
  await editor(page).dispatchEvent('drop', { dataTransfer: transfer, clientX: box.x + 4, clientY: box.y + box.height / 2 });
  await expect(editor(page).getByRole('img', { name: '끌기' })).toBeVisible();
});

test('copy and paste carry formatting without unsafe markup', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await mount(page, full);
  await editor(page).focus();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('ControlOrMeta+x');
  await page.keyboard.press('ControlOrMeta+v');
  expect(await blocks(page)).toEqual(full.blocks);
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await page.evaluate(() => {
    window.attacked = false;
    const data = new DataTransfer();
    data.setData('text/html', '<p onmouseover="window.attacked=true">글<img src="x" onerror="window.attacked=true"><a href="javascript:window.attacked=true">누르기</a></p><script>window.attacked=true</script>');
    document.querySelector('[role="textbox"]').dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  });
  expect(await text(page)).toEqual(['글누르기']);
  await expect(editor(page).locator('a, img, script, [onmouseover]')).toHaveCount(0);
  expect(await page.evaluate(() => window.attacked)).toBe(false);
});

test('long text scrolls inside maxRows and keeps the caret in view', { tag: '@mobile' }, async ({ page }) => {
  await mount(page, { blocks: [p('시작')] }, 'rows={3} maxRows={5}');
  await caretAfter(page, '시작');
  const first = (await editor(page).boundingBox()).height;
  for (let line = 0; line < 12; line++) { await page.keyboard.press('Enter'); await page.keyboard.type(String(line)); }
  const state = await editor(page).evaluate(root => {
    const caret = getSelection().getRangeAt(0).getBoundingClientRect(), view = root.getBoundingClientRect();
    return { height: view.height, inside: caret.top >= view.top && caret.bottom <= view.bottom, scrolled: root.scrollTop > 0 };
  });
  expect(state.height).toBeGreaterThan(first);
  expect(state).toMatchObject({ inside: true, scrolled: true });
});

test('in a dialog Escape releases Tab in a table before it closes the dialog', async ({ page }) => {
  await mountPackage(page, `
    export default function () {
      const [open, setOpen] = React.useState(true);
      return <ui.Dialog open={open} onOpenChange={setOpen} aria-label="점검">
        <ui.RichTextEditor label="점검 내용" defaultValue={${JSON.stringify({ blocks: [cells(['항목', '값']), p('끝')] })}} />
        <ui.Button>저장</ui.Button>
      </ui.Dialog>;
    }
  `);
  const dialog = page.getByRole('dialog', { name: '점검', exact: true });
  await caretAfter(page, '항목');
  await settled(page);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '저장' })).toBeFocused();
  await caretAfter(page, '끝');
  await settled(page);
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.getByRole('dialog', { name: '링크' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: '링크' })).toBeHidden();
  await expect(dialog).toBeVisible();
  await caretAfter(page, '끝');
  await settled(page);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('Tab passes over the links of a disabled editor', async ({ page }) => {
  await mount(page, full, 'disabled');
  await expect(editor(page)).toContainText('점검 기준');
  await page.getByRole('link', { name: '앞 링크' }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: '뒤 링크' })).toBeFocused();
  // Text that scrolls is itself a stop, so the keyboard reaches all of it.
  await page.setViewportSize({ width: 320, height: 740 });
  await expect(editor(page)).toHaveAttribute('tabindex', '0');
  await page.keyboard.press('Shift+Tab');
  await expect(editor(page)).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(editor(page)).not.toHaveAttribute('tabindex');
});

test('a form submits JSON, and an empty required editor takes focus', async ({ page }) => {
  await mountPackage(page, `
    export default function () {
      return <form onSubmit={event => { event.preventDefault(); window.sent = new FormData(event.currentTarget).get('body'); }}>
        <ui.RichTextEditor label="점검 내용" name="body" required />
        <ui.Button type="submit">저장</ui.Button>
      </form>;
    }
  `);
  await page.getByRole('button', { name: '저장' }).click();
  await expect(editor(page)).toBeFocused();
  await expect(page.getByRole('alert')).toHaveText('내용을 입력하세요.');
  await page.keyboard.type('done');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.getByRole('button', { name: '저장' }).click();
  expect(JSON.parse(await page.evaluate(() => window.sent))).toEqual({ blocks: [p('done')] });
});
