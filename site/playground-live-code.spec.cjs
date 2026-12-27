const {test, expect} = require('@playwright/test');
const {readFileSync} = require('node:fs');
const {editor: playgroundEditor, markup, noOverflow, write} = require('./tests/playground.cjs');

// 코드 직접 수정 on the playground page, which offers it for every editor. The errors, the keyboard
// and Korean input are the same as in a document and are covered by playground-code-editing.spec.cjs.
const address = (name, settings = '') => {
  const id = `${name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}-playground-title`;
  return `/index.html#/playground?section=${id}${settings && `&props=${encodeURIComponent(settings)}`}`;
};
const editorNames = [
  ['Checkbox', 'Radio', 'Switch', 'DatePicker', 'DateRangePicker', 'FileUpload', 'FilterBar', 'NumberField', 'Select', 'SearchSelect', 'MultiSelect', 'TextField', 'TextArea'],
  ['Button', 'IconButton', 'Link', 'Badge', 'BarChart', 'LineChart', 'ComboChart', 'PieChart', 'ProportionBar', 'Sparkline', 'Chip', 'DataGrid', 'GanttChart', 'KanbanBoard'],
  ['DescriptionList', 'Heading', 'Text', 'Caption', 'Table', 'TreeGrid', 'Alert', 'Spinner', 'Dialog', 'ConfirmDialog', 'Drawer', 'Tabs'],
];
const start = (page, name) => {
  const playground = playgroundEditor(page, name);
  const {root} = playground;
  const button = text => root.getByRole('button', {name: text, exact: true});
  return {
    ...playground,
    button,
    controls: root.getByRole('group', {name: `${name} 속성`, exact: true}),
    editor: root.getByRole('textbox', {name: `${name} 코드 편집기`, exact: true}),
    editButton: button('코드 직접 수정'),
    discard: button('되돌리기'),
    problem: root.locator('.site-playground-problem'),
    tab: text => root.getByRole('tab', {name: text, exact: true}),
    async pick(next) {
      const picker = page.getByRole('navigation', {name: '컴포넌트 선택', exact: true});
      const toggle = picker.getByRole('button', {name: /^컴포넌트 선택 · /});
      if (await toggle.isVisible()) await toggle.click();
      await picker.getByRole('link', {name: next, exact: true}).press('Enter');
      return start(page, next);
    },
  };
};
const module = (body, head = '') => `import { Button } from '@idenflu/idf-ui-react';
${head}
export function Example() {
  return ${body};
}`;
/** Charts and tables draw again after they measured themselves. */
const settled = async preview => {
  let last;
  await expect.poll(async () => {
    const earlier = last;
    last = await markup(preview);
    return last === earlier;
  }, {intervals: [50, 50, 50, 100]}).toBe(true);
  return last;
};
const stored = page => page.evaluate(() => JSON.stringify([{...localStorage}, {...sessionStorage}, history.state, location.href]));

for (const [index, names] of editorNames.entries()) {
  test(`the code of every editor runs on its own and shows the same preview, ${index + 1} of ${editorNames.length}`, async ({page}) => {
    test.slow();
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.goto(address(names[0]));
    const listed = page.locator('.playground-picker-list a');
    await expect(listed).toHaveCount(editorNames.flat().length);
    expect((await listed.allTextContents()).sort()).toEqual(editorNames.flat().sort());
    // Charts and Spinner draw their first frames over time.
    await page.emulateMedia({reducedMotion: 'reduce'});
    for (const name of names) {
      await page.evaluate(hash => { location.hash = hash; }, address(name).split('#')[1]);
      const {preview, code, controls, editor, editButton, discard, problem, button} = start(page, name);
      await expect(editButton).toBeVisible();
      const same = async values => {
        // The preview starts over, as the code does.
        const before = await settled(preview), source = await code.textContent();
        await editButton.click();
        await expect(editor).toBeFocused();
        await expect(problem, `${name} ${values}`).toBeEmpty();
        await expect.poll(() => markup(preview), `${name} ${values}`).toBe(before);
        await expect(controls).toHaveCount(0);
        await discard.click();
        await expect(editButton).toBeFocused();
        expect(await code.textContent(), name).toBe(source);
      };
      await button('기본값으로 되돌리기').click();
      // The controls give their room to the code, so a width of its own keeps charts and tables comparable.
      await start(page, name).resize('Home');
      await same('defaults');
      // Every control on another value. Changing one may show or hide others, so they are read again.
      const seen = new Set();
      for (;;) {
        const next = (await controls.locator('.site-playground-control').evaluateAll(nodes => nodes.map(node =>
          node.querySelector('[role="switch"], [role="group"], [role="combobox"]')?.getAttribute('aria-label') ?? node.querySelector('label, .site-playground-name')?.textContent)))
          .find(control => !seen.has(control));
        if (next === undefined) break;
        seen.add(next);
        const toggle = controls.getByRole('switch', {name: next, exact: true});
        const group = controls.getByRole('group', {name: next, exact: true});
        if (await toggle.count()) await toggle.press('Space');
        else if (await group.count()) await group.getByRole('button', {pressed: false}).last().click();
        else {
          await controls.getByRole('combobox', {name: next, exact: true}).press('End');
          await page.keyboard.press('Enter');
        }
      }
      await same([...seen].join());
    }
    expect(errors).toEqual([]);
  });
}

test('written code shows at once beside the editor, in the theme of the preview', {tag: ['@mobile', '@theme']}, async ({page}) => {
  await page.goto(address('Badge'));
  const {root, preview, editor, editButton, problem, discard} = start(page, 'Badge');
  await editButton.click();
  await write(page, editor, module('<Button variant="outline">바로 보이는 버튼</Button>'));
  const button = preview.getByRole('button', {name: '바로 보이는 버튼', exact: true});
  await expect(button).toBeVisible({timeout: 1500});
  await expect(problem).toBeEmpty();
  // One screen holds the result and the code being written.
  await preview.evaluate(node => scrollTo(0, scrollY + node.getBoundingClientRect().top - 130));
  await expect(button).toBeInViewport({ratio: 1});
  await expect(editor.locator('.cm-line').first()).toBeInViewport();
  const [shown, written] = [await preview.boundingBox(), await editor.boundingBox()];
  if (page.viewportSize().width >= 1360) expect(written.x).toBeGreaterThan(shown.x + shown.width);
  else expect(written.y).toBeGreaterThan(shown.y + shown.height);
  expect(await noOverflow(page)).toBe(true);

  const site = await button.evaluate(node => getComputedStyle(node).color);
  await page.getByRole('group', {name: '미리보기 테마', exact: true}).getByRole('button', {name: '내 테마 다크', exact: true}).press('Enter');
  // The color follows the theme with a transition, so the end of it is compared.
  const ended = () => button.evaluate(async node => {
    await Promise.all(node.getAnimations().map(animation => animation.finished));
    return getComputedStyle(node).color;
  });
  const dark = await ended();
  await page.getByRole('group', {name: '미리보기 테마', exact: true}).getByRole('button', {name: '내 테마 라이트', exact: true}).press('Enter');
  const light = await ended();
  expect(light).not.toBe(dark);
  expect([dark, light]).toContain(site);

  await page.addScriptTag({content: readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')});
  const violations = await root.evaluate(async node => (await window.axe.run(node, {resultTypes: ['violations']})).violations
    .flatMap(({id, nodes}) => nodes.map(({html}) => `${id}: ${html}`))
    // The scroller holds the focusable text, whose caret scrolls it, but axe does not count contenteditable.
    .filter(result => !/^scrollable-region-focusable: <div tabindex="-1" class="cm-scroller">/.test(result)));
  expect(violations).toEqual([]);
  await expect(editor).toHaveAccessibleDescription(/직접 작성했거나 내용을 확인한 코드만 입력하세요/);
  await discard.click();
  await expect(button).toHaveCount(0);
  await expect(editButton).toBeFocused();
});

test('written code stays while the states or another component is shown, and never leaves this screen', {tag: ['@mobile']}, async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(address('Button', 'variant=soft&color=primary&size=md&disabled=false&loading=false'));
  const {root, preview, editor, editButton, tab, button, pick, problem, code} = start(page, 'Button');
  await editButton.click();
  await write(page, editor, module('<Button data-mine="1">비밀 문구 하나</Button>'));
  const mine = preview.locator('[data-mine]');
  await expect(mine).toBeVisible();
  await button('코드 복사').click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('비밀 문구 하나');

  await tab('상태 비교').press('Enter');
  const comparison = page.locator('.playground-states');
  await expect(comparison).toContainText('직접 고친 코드는 비교에 넣지 않습니다.');
  // The comparison shows the chosen props, not the code.
  await expect(comparison).toContainText('color primary · size md');
  await expect(comparison).not.toContainText('비밀 문구 하나');
  await button('비교 링크 복사').click();
  await expect(comparison.getByText('링크를 복사했습니다.', {exact: true})).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(decodeURIComponent(link)).not.toContain('비밀');
  await tab('속성과 코드').press('Enter');
  await expect(editor).toContainText('비밀 문구 하나');
  await expect(mine).toBeVisible();

  // Code that does not run is kept too, with the last screen that did.
  await write(page, editor, module('<Button data-mine="2">비밀 문구 둘'));
  await expect(problem).toContainText('마지막으로 정상 실행한 화면을 표시하고 있습니다.');
  await expect(mine).toHaveAttribute('data-mine', '1');
  const next = await pick('Badge');
  await expect(next.editButton).toBeVisible();
  await expect(next.editor).toHaveCount(0);
  await next.pick('Button');
  // Coming back shows the props. The code runs again only when the reader asks for it.
  await expect(preview.getByRole('button', {name: '저장', exact: true})).toBeVisible();
  await expect(mine).toHaveCount(0);
  await button('이어서 수정').click();
  await expect(editor).toContainText('비밀 문구 둘');
  await expect(problem).toContainText('문법 오류');
  await expect(mine).toHaveAttribute('data-mine', '1');
  expect(await stored(page)).not.toContain('비밀');

  await button('되돌리기').click();
  await expect(preview.getByRole('button', {name: '저장', exact: true})).toBeVisible();
  await expect(editButton).toBeFocused();
  await expect(button('이어서 수정')).toHaveCount(0);
  await expect(code).toContainText('variant="soft"');

  // Starting over is a choice of its own, and Back keeps written code as well.
  await editButton.click();
  await write(page, editor, module('<Button data-mine="3">비밀 문구 셋</Button>'));
  await expect(mine).toHaveAttribute('data-mine', '3');
  await expect((await pick('Badge')).editButton).toBeVisible();
  await page.goBack();
  await expect(button('이어서 수정')).toBeVisible();
  await button('고친 코드를 버리고 새로 수정').click();
  await expect(editor).toContainText('variant="soft"');
  await expect(mine).toHaveCount(0);
  await write(page, editor, module('<Button data-mine="4">비밀 문구 넷</Button>'));
  await expect(mine).toHaveAttribute('data-mine', '4');
  await page.reload();
  await expect(root.getByRole('button', {name: '코드 직접 수정', exact: true})).toBeVisible();
  await expect(button('이어서 수정')).toHaveCount(0);
  expect(await stored(page)).not.toContain('비밀');
});

test('an address cannot run code, and opening an editor downloads no compiler', async ({page}) => {
  const scripts = [];
  page.on('response', async response => {
    if (response.url().endsWith('.js')) scripts.push(await response.text().catch(() => ''));
  });
  const attack = "import {Button} from '@idenflu/idf-ui-react'; window.ran = true; export function Example() { return null; }";
  await page.goto(`${address('Button', `variant=outline&code=${encodeURIComponent(attack)}&_code=${encodeURIComponent(attack)}&_view=code`)}&code=${encodeURIComponent(attack)}`);
  const {root, editor, editButton, code} = start(page, 'Button');
  await expect(code).toContainText('variant="outline"');
  await page.waitForLoadState('networkidle');
  await expect(editor).toHaveCount(0);
  expect(await page.evaluate(() => window.ran)).toBeUndefined();
  expect(scripts.length).toBeGreaterThan(0);
  expect(scripts.filter(text => text.includes('cm-content'))).toEqual([]);
  await editButton.click();
  await expect(editor).toBeFocused();
  await expect(editor).not.toContainText('window.ran');
  await expect(root.getByText('이 페이지의 권한으로 바로 실행됩니다.')).toBeVisible();
  expect(scripts.filter(text => text.includes('cm-content')).length).toBeGreaterThan(0);
});

test('a loop that never ends reports itself and the page keeps working', async ({page}) => {
  await page.goto(address('Switch'));
  const {preview, editor, editButton, problem} = start(page, 'Switch');
  await editButton.click();
  await write(page, editor, module('<Button>정상 화면</Button>'));
  await expect(preview.getByRole('button', {name: '정상 화면', exact: true})).toBeVisible();
  await write(page, editor, `import { Button } from '@idenflu/idf-ui-react';

export function Example() {
  let count = 0;
  while (count >= 0) count++;
  return <Button>{count}</Button>;
}`);
  await expect(problem).toContainText('반복이 1초 넘게 끝나지 않아 실행을 멈췄습니다.', {timeout: 15_000});
  await expect(preview.getByRole('button', {name: '정상 화면', exact: true})).toBeVisible();
  await write(page, editor, module('<Button>고친 화면</Button>'));
  await expect(preview.getByRole('button', {name: '고친 화면', exact: true})).toBeVisible();
  await expect(problem).toBeEmpty();
});
