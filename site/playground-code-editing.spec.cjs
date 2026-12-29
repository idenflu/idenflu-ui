const {test, expect} = require('@playwright/test');
const {readFileSync} = require('node:fs');
const {documentEditors, markup, noOverflow, open, sectionId, views, write} = require('./tests/playground.cjs');

// 코드 직접 수정: the code of a props editor opens in a text editor and the preview runs it.
const codeTools = (root, name) => ({
  editor: root.getByRole('textbox', {name: `${name} 코드 편집기`, exact: true}),
  editButton: root.getByRole('button', {name: '코드 직접 수정', exact: true}),
  discard: root.getByRole('button', {name: '되돌리기', exact: true}),
  problem: root.locator('.site-playground-problem'),
});
const start = async (page, context, name = 'Button') => {
  const route = Object.keys(documentEditors).find(route => documentEditors[route].includes(name));
  const playground = await open(page, context, route, name);
  return {
    ...playground,
    ...codeTools(playground.root, name),
  };
};
const component = (body, head = '') => `import { useEffect, useState } from 'react';
import { Button } from '@idenflu/idf-ui-react';
${head}
export function Example() {
  const [count, setCount] = useState(0);
${body}
}`;
for (const name of ['Button', 'DataGrid']) {
  test(`${name} code runs unchanged and shows the same preview`, views, async ({page, context}) => {
    const scripts = new Map();
    page.on('response', async response => {
      if (response.url().endsWith('.js')) scripts.set(response.url(), await response.text().catch(() => ''));
    });
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    const {root, preview, code, editor, editButton, discard, problem} = await start(page, context, name);
    const source = await code.textContent(), before = await markup(preview), box = await preview.boundingBox();
    const loaded = () => [...scripts.values()].filter(text => text.includes('cm-content')).length;
    await page.waitForLoadState('networkidle');
    expect(scripts.size).toBeGreaterThan(0);
    expect(loaded(), 'the editor is not part of the page').toBe(0);

    await editButton.click();
    await expect(editor).toBeFocused();
    await expect.poll(loaded).toBe(1);
    await expect(problem).toBeEmpty();
    expect(await markup(preview)).toBe(before);
    expect((await preview.boundingBox()).width).toBe(box.width);
    await root.getByRole('button', {name: '코드 복사', exact: true}).click();
    await expect(root.getByText('코드를 복사했습니다.', {exact: true})).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(source);
    expect(await noOverflow(page)).toBe(true);

    await page.addScriptTag({content: readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')});
    // The scroller holds the focusable text, whose caret scrolls it, but axe does not count contenteditable.
    const violations = await root.locator('.site-playground-editor').evaluate(async node =>
      (await window.axe.run(node, {resultTypes: ['violations']})).violations
        .flatMap(({id, nodes}) => nodes.map(({html}) => `${id}: ${html}`))
        .filter(result => !/^scrollable-region-focusable: <div tabindex="-1" class="cm-scroller">/.test(result)));
    expect(violations).toEqual([]);
    await discard.click();
    await expect(editButton).toBeFocused();
    expect(errors).toEqual([]);
  });
}

// The playground page compares the previews of every editor, so here the code only has to run.
for (const part of [0, 1]) test(`every component document opens the code of its editors, ${part + 1} of 2`, async ({page}) => {
  test.slow();
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto('/index.html');
  for (const [route, names] of Object.entries(documentEditors).filter((_, index) => index % 2 === part)) {
    for (const name of names) {
      await page.evaluate(hash => { location.hash = hash; }, `#/components/${route}?section=${sectionId(name)}-title`);
      await expect(page.locator(`#${sectionId(name)}-title`)).toBeFocused();
      const root = page.getByRole('group', {name: `${name} 조합 편집기`, exact: true});
      const {editor, editButton, discard, problem} = codeTools(root, name);
      const source = await root.getByRole('region', {name: `${name} 조합 코드`, exact: true}).textContent();
      await editButton.click();
      await expect(editor, name).toBeFocused();
      await expect(editor.locator('.cm-line').first(), name).toHaveText(source.split('\n')[0]);
      await expect(root.locator('.site-playground-preview > *').first(), name).toBeAttached();
      await expect(problem, name).toBeEmpty();
      await discard.click();
      await expect(editButton, name).toBeFocused();
    }
    await expect(page.getByRole('group', {name: / 조합 편집기$/}), route).toHaveCount(names.length);
  }
  expect(errors).toEqual([]);
});

test('TextField takes an icon and text before its value, while TextArea keeps its own props and code', views, async ({page, context}) => {
  const field = await start(page, context, 'TextField');
  const areaRoot = page.getByRole('group', {name: 'TextArea 조합 편집기', exact: true});
  const area = {
    ...codeTools(areaRoot, 'TextArea'),
    required: areaRoot.getByRole('switch', {name: 'required', exact: true}),
    text: areaRoot.getByRole('region', {name: 'TextArea 미리보기', exact: true}).getByRole('textbox', {name: '자기소개'}),
  };
  await field.toggle('required');
  await field.editButton.press('Enter');
  await expect(field.editor).toBeFocused();
  await expect(field.editor).toContainText('<TextField label="닉네임" required');
  const edited = `import { useState } from 'react';
import { TextField } from '@idenflu/idf-ui-react';
import { UserIcon } from '@idenflu/idf-ui-react/icons';

export function Example() {
  const [value, setValue] = useState('1024');
  return <TextField label="사번" prefix={<><UserIcon /> EMP-</>} value={value} onChange={(event) => setValue(event.target.value)} />;
}`;
  await write(page, field.editor, edited);
  const number = field.preview.getByRole('textbox', {name: /사번/});
  await expect(number).toHaveValue('1024');
  await expect(field.preview.getByText('EMP-')).toBeVisible();
  await expect(field.preview.locator('svg')).toBeVisible();
  await expect(field.problem).toBeEmpty();
  await field.root.getByRole('button', {name: '코드 복사', exact: true}).press('Space');
  await expect(field.root.getByText('코드를 복사했습니다.', {exact: true})).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(edited);
  await number.fill('2048');
  await expect(number).toHaveValue('2048');
  expect(await noOverflow(page)).toBe(true);

  // The other editor of the document still follows its own props.
  await expect(area.required).toBeEnabled();
  await area.required.press('Space');
  await expect(area.text).toHaveAttribute('required', '');
  await area.text.fill('소개를 고쳤습니다.');
  await expect(number).toHaveValue('2048');

  // Both can be open at once. Code that fails says so beside itself only.
  await area.editButton.click();
  await expect(area.editor).toContainText('<TextArea label="자기소개" required');
  await write(page, area.editor, component(`  return <Button onClick={() => { throw new Error('저장 실패'); }}>누르면 실패</Button>;`));
  await areaRoot.getByRole('button', {name: '누르면 실패', exact: true}).click();
  await expect(area.problem).toContainText('저장 실패');
  await expect(field.problem).toBeEmpty();
  await expect(number).toHaveValue('2048');

  await field.discard.press('Enter');
  await expect(field.editButton).toBeFocused();
  await expect(field.preview.getByRole('textbox', {name: /닉네임/})).toHaveAttribute('required', '');
  await expect(field.code).toContainText('<TextField label="닉네임" required');
  await expect(area.editor).toContainText('누르면 실패');
  await area.discard.click();
  await expect(area.text).toHaveValue('반갑습니다.');
  await expect(area.required).toBeChecked();
});

test('edits run in the preview, and 되돌리기 returns to the chosen props', views, async ({page, context}) => {
  const playground = await start(page, context);
  const {root, preview, code, editor, editButton, discard, problem} = playground;
  const variant = root.getByRole('combobox', {name: /^variant:/});
  await variant.press('Enter');
  await page.getByRole('option', {name: 'outline', exact: true}).click();
  await expect(variant).toHaveAccessibleName('variant: outline');
  const address = page.url(), source = await code.textContent();
  await editButton.click();
  await expect(preview.getByRole('button', {name: '저장', exact: true})).not.toHaveCSS('box-shadow', 'none');
  for (const control of [variant, root.getByRole('switch', {name: 'disabled'}),
    root.getByRole('button', {name: '기본값으로 되돌리기'}), root.getByRole('button', {name: '링크 복사'})]) await expect(control).toBeDisabled();

  await write(page, editor, component(`  return <>
    <Button onClick={() => setCount(count + 1)}>늘리기</Button>
    <Button variant="soft" onClick={() => setCount(0)}>비우기</Button>
    <output>{count}개</output>
  </>;`));
  await expect(preview.getByRole('status')).toHaveText('0개');
  await preview.getByRole('button', {name: '늘리기', exact: true}).click();
  await expect(preview.getByRole('status')).toHaveText('1개');
  await expect(problem).toBeEmpty();
  // Written code stays on this screen.
  expect(page.url()).toBe(address);
  expect(await page.evaluate(() => JSON.stringify({...localStorage, ...sessionStorage}))).not.toContain('늘리기');

  await discard.click();
  await expect(editButton).toBeFocused();
  await expect(editor).toHaveCount(0);
  await expect(variant).toHaveAccessibleName('variant: outline');
  await expect(preview.getByRole('button', {name: '저장', exact: true})).not.toHaveCSS('box-shadow', 'none');
  expect(await code.textContent()).toBe(source);
  const link = await playground.link();
  expect(decodeURIComponent(link)).toContain('variant=outline');
  expect(link).not.toContain('import');
  // The next edit starts from the props again.
  await editButton.click();
  await expect(preview.getByRole('button', {name: '늘리기', exact: true})).toHaveCount(0);
  await expect(preview.getByRole('button', {name: '저장', exact: true})).toBeVisible();
});

test('errors name their cause and keep the last working preview', async ({page, context}) => {
  const {root, preview, editor, editButton, problem} = await start(page, context);
  await editButton.click();
  const good = component(`  return <Button onClick={() => setCount(count + 1)}>정상 {count}</Button>;`);
  const kept = '마지막으로 정상 실행한 화면을 표시하고 있습니다.';
  const cases = [
    ['문법', component('  return <Button>닫지 않음;'), /^문법 오류 · \d+번째 줄 · /],
    ['허용하지 않은 import', component('  return <p>{map([])}</p>;', "import { map } from 'lodash';"), /^가져오기 오류 · .*사용할 수 없는 경로입니다: lodash\. react, @idenflu\/idf-ui-react/],
    ['없는 이름', component('  return <Buton>저장</Buton>;', "import { Buton } from '@idenflu/idf-ui-react';"), /^가져오기 오류 · .*@idenflu\/idf-ui-react에서 찾을 수 없는 이름입니다: Buton/],
    ['렌더링', component('  return <p>{missing.name}</p>;'), /^실행 오류 · 6번째 줄 · missing is not defined/],
    ['효과', component("  useEffect(() => { throw new Error('효과 실패'); }, []);\n  return <p>효과</p>;"), /^실행 오류 · 6번째 줄 · 효과 실패/],
    ['반복', component('  setCount(count + 1);\n  return null;'), /^실행 오류 · /],
    ['export 없음', 'const value = 1;', /^실행 오류 · 표시할 컴포넌트가 없습니다/],
  ];
  for (const [label, code, message] of cases) {
    await write(page, editor, good);
    await expect(problem, label).toBeEmpty();
    await expect(preview.getByRole('button', {name: '정상 0', exact: true}), label).toBeVisible();
    await write(page, editor, code);
    await expect(problem, label).toHaveText(new RegExp(message.source + '.*' + kept.replace('.', '\\.') + '$', 's'));
    await expect(preview.getByRole('button', {name: '정상 0', exact: true}), label).toBeVisible();
  }

  // A handler fails after the code was shown, so the current preview stays and says so.
  await write(page, editor, component(`  return <Button onClick={() => { throw new Error('저장 실패'); }}>누르면 실패</Button>;`));
  await preview.getByRole('button', {name: '누르면 실패', exact: true}).click();
  await expect(problem).toHaveText('실행 오류 · 6번째 줄 · 저장 실패');
  // A component that fails later starts over.
  await write(page, editor, component(`  if (count > 1) throw new Error('너무 많음');\n  return <Button onClick={() => setCount(count + 1)}>세기 {count}</Button>;`));
  await preview.getByRole('button', {name: '세기 0', exact: true}).click();
  await preview.getByRole('button', {name: '세기 1', exact: true}).click();
  await expect(problem).toContainText('너무 많음');
  await expect(preview.getByRole('button', {name: '세기 0', exact: true})).toBeVisible();

  // The rest of the document keeps working.
  await root.getByRole('button', {name: '되돌리기', exact: true}).click();
  await page.locator('#button-toggle').getByRole('button', {name: '북마크', exact: true}).click();
  await expect(page.locator('#button-toggle').getByRole('button', {name: '북마크', exact: true})).toHaveAttribute('aria-pressed', 'true');
});

test('keyboard enters and leaves the editor, and the way out is written below it', async ({page, context}) => {
  const {root, editor, editButton, discard} = await start(page, context);
  await editButton.focus();
  await page.keyboard.press('Enter');
  await expect(editor).toBeFocused();
  await expect(editor).toHaveAccessibleDescription(/Tab을 누르면 편집기에서 나갑니다/);
  await expect(root.getByText(/Tab을 누르면 편집기에서 나갑니다/)).toBeVisible();
  await page.keyboard.press('Shift+Tab');
  await expect(discard).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(editor).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(editor).not.toBeFocused();
  expect(await root.evaluate(node => node.contains(document.activeElement))).toBe(false);
});

test('Korean composition reaches the preview without losing text or moving the caret', async ({page, context}) => {
  const {preview, editor, editButton} = await start(page, context);
  await editButton.click();
  await write(page, editor, component('  return <Button>저장</Button>;'));
  await expect(preview.getByRole('button', {name: '저장', exact: true})).toBeVisible();
  await editor.evaluate(node => {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      const index = text.data.indexOf('저장');
      if (index >= 0) return getSelection().collapse(text, index + 2);
    }
  });
  const input = await context.newCDPSession(page);
  const compose = async (steps, wait) => {
    for (const text of steps) {
      await input.send('Input.imeSetComposition', {text, selectionStart: text.length, selectionEnd: text.length});
      // Longer than the pause before the code runs, so the preview changes while composing.
      if (wait) await page.waitForTimeout(500);
    }
    await input.send('Input.insertText', {text: steps.at(-1)});
  };
  await compose(['ㅎ', '하', '한'], true);
  await compose(['ㄱ', '그', '글'], false);
  await page.keyboard.type('!');
  await expect(preview.getByRole('button', {name: '저장한글!', exact: true})).toBeVisible();
});

test('a failed download explains itself and can be tried again', async ({page, context}) => {
  const {root, editor, editButton} = await start(page, context);
  await page.waitForLoadState('networkidle');
  await page.route('**/*.js', route => route.abort());
  await editButton.click();
  await expect(root.getByText('편집기를 불러오지 못했습니다. 다시 시도해주세요.', {exact: true})).toBeVisible();
  await expect(editButton).toBeEnabled();
  await page.unroute('**/*.js');
  await editButton.click();
  await expect(editor).toBeFocused();
});
