const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const active = page => page.evaluate(() => document.activeElement === document.body ? 'body' : document.activeElement.textContent || document.activeElement.getAttribute('aria-label'));

const conditional = `
  export default function () {
    const [target, setTarget] = React.useState(null);
    const Panel = window.panel === 'Drawer' ? ui.Drawer : ui.Dialog;
    const close = () => setTarget(null);
    return <main>
      {['설비 1', '설비 2'].map(name => <ui.Button key={name} onClick={() => setTarget(name)}>{name} 수정</ui.Button>)}
      {target && <Panel open closeOnBackdrop onOpenChange={close} aria-label={target}>
        <ui.DialogContent><ui.TextField label="이름" defaultValue={target} /></ui.DialogContent>
        <ui.DialogActions><ui.Button onClick={close}>닫기</ui.Button></ui.DialogActions>
      </Panel>}
    </main>;
  }
`;
for (const panel of ['Dialog', 'Drawer']) {
  for (const strict of [false, true]) {
    test(`a conditionally rendered ${panel} returns focus to its opener${strict ? ' in Strict Mode' : ''}`, async ({ page }) => {
      await page.addInitScript(name => { window.panel = name; }, panel);
      const errors = await mountPackage(page, conditional, { strict });
      const opener = page.getByRole('button', { name: '설비 2 수정' });
      const dialog = page.getByRole('dialog', { name: '설비 2' });
      for (const close of [
        () => page.keyboard.press('Escape'),
        () => page.mouse.click(5, 500),
        () => page.getByRole('button', { name: '닫기' }).click(),
      ]) {
        await opener.press('Enter');
        await expect(dialog).toBeVisible();
        await close();
        await expect(dialog).toHaveCount(0);
        await expect(opener).toBeFocused();
        expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('visible');
      }
      expect(errors).toEqual([]);
    });
  }
}

const popups = `
  export default function () {
    const [open, setOpen] = React.useState(false);
    const close = () => setOpen(false);
    const actions = <ui.DialogActions><ui.Button onClick={close}>닫기</ui.Button></ui.DialogActions>;
    return <main>
      <ui.Popover label="빠른 설정" trigger={<ui.Button>설정</ui.Button>}>
        <ui.Button onClick={() => setOpen(true)}>이름 바꾸기</ui.Button>
        <ui.Popover label="추가 설정" trigger={<ui.Button>추가</ui.Button>}><ui.Button onClick={() => setOpen(true)}>보관</ui.Button></ui.Popover>
      </ui.Popover>
      <ui.DropdownMenu label="작업" trigger={<ui.Button>더보기</ui.Button>} onSelect={() => window.sync ? ReactDOM.flushSync(() => setOpen(true)) : setOpen(true)}>
        <ui.DropdownMenuItem value="rename">이름 바꾸기</ui.DropdownMenuItem>
      </ui.DropdownMenu>
      {window.conditional
        ? open && <ui.Dialog open onOpenChange={close} aria-label="이름">{actions}</ui.Dialog>
        : <ui.Dialog open={open} onOpenChange={close} aria-label="이름">{actions}</ui.Dialog>}
    </main>;
  }
`;
for (const conditionally of [false, true]) {
  test(`a Dialog opened from a popup returns focus to the popup trigger${conditionally ? ' when rendered conditionally' : ''}`, async ({ page }) => {
    await page.addInitScript(value => { window.conditional = value; }, conditionally);
    const errors = await mountPackage(page, `import * as ReactDOM from 'react-dom'; ${popups}`, { strict: true });
    const dialog = page.getByRole('dialog', { name: '이름' });
    const settings = page.getByRole('button', { name: '설정', exact: true });
    const more = page.getByRole('button', { name: '더보기' });

    for (const close of [() => page.keyboard.press('Escape'), () => page.getByRole('button', { name: '닫기' }).click()]) {
      await settings.press('Enter');
      await page.getByRole('button', { name: '이름 바꾸기' }).press('Enter');
      await expect(dialog).toBeVisible();
      await close();
      await expect(settings).toBeFocused();
      await expect(settings).toHaveAttribute('aria-expanded', 'false');

      await settings.press('Enter');
      await page.getByRole('button', { name: '추가' }).press('Enter');
      await page.getByRole('button', { name: '보관' }).press('Enter');
      await expect(dialog).toBeVisible();
      await close();
      await expect(settings).toBeFocused();

      for (const sync of [false, true]) {
        await page.evaluate(value => { window.sync = value; }, sync);
        await more.press('Enter');
        await page.keyboard.press('Enter');
        await expect(dialog).toBeVisible();
        await close();
        await expect(more).toBeFocused();
      }
    }
    expect(errors.filter(text => !text.includes('flushSync'))).toEqual([]);
  });
}

const nested = `
  export default function () {
    const [first, setFirst] = React.useState(false);
    const [second, setSecond] = React.useState(false);
    const [rows, setRows] = React.useState(['설비 1', '설비 2']);
    const heading = React.useRef(null);
    const closeAll = () => { setSecond(false); setFirst(false); };
    const Show = ({ when, ...props }) => window.conditional ? when && <ui.Dialog open {...props} /> : <ui.Dialog open={when} {...props} />;
    window.closeAll = closeAll;
    const confirm = Show({ when: second, onOpenChange: setSecond, 'aria-label': '확인', children: <ui.DialogActions>
      <ui.Button onClick={() => setSecond(false)}>취소</ui.Button><ui.Button onClick={closeAll}>모두 닫기</ui.Button>
      <ui.Button onClick={() => { closeAll(); setRows([]); }}>삭제</ui.Button>
      <ui.Button onClick={() => { closeAll(); setTimeout(() => heading.current.focus()); }}>제목으로</ui.Button>
    </ui.DialogActions> });
    return <main>
      <h1 ref={heading} tabIndex={-1}>설비</h1>
      {rows.map(name => <ui.Button key={name} onClick={() => setFirst(true)}>{name}</ui.Button>)}
      {!window.inside && window.confirmFirst && confirm}
      {Show({ when: first, onOpenChange: setFirst, 'aria-label': '상세', children: <>
        <ui.DialogContent><ui.Button onClick={() => setSecond(true)}>삭제 확인</ui.Button></ui.DialogContent>
        {window.inside && confirm}
      </> })}
      {!window.inside && !window.confirmFirst && confirm}
    </main>;
  }
`;
for (const [name, setup] of Object.entries({
  'siblings': {}, 'siblings in reverse order': { confirmFirst: true }, 'one inside the other': { inside: true },
  'conditional siblings': { conditional: true }, 'conditional siblings in reverse order': { conditional: true, confirmFirst: true },
  'conditional, one inside the other': { conditional: true, inside: true },
})) {
  test(`stacked dialogs return focus step by step and together: ${name}`, async ({ page }) => {
    await page.addInitScript(value => Object.assign(window, value), setup);
    const errors = await mountPackage(page, nested, { strict: true });
    const opener = page.getByRole('button', { name: '설비 1' });
    const inner = page.getByRole('button', { name: '삭제 확인' });
    const open = async () => {
      await opener.press('Enter');
      await inner.press('Enter');
      await expect(page.getByRole('dialog', { name: '확인' })).toBeVisible();
    };
    await open();
    await page.keyboard.press('Escape');
    await expect(inner).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();
    await open();
    await page.getByRole('button', { name: '모두 닫기' }).click();
    await expect(opener).toBeFocused();
    // The app's own choice wins, and a removed opener leaves focus alone.
    await open();
    await page.getByRole('button', { name: '제목으로' }).click();
    await expect(page.getByRole('heading', { name: '설비' })).toBeFocused();
    await open();
    await page.getByRole('button', { name: '삭제', exact: true }).click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect.poll(() => active(page)).toBe('body');
    expect(errors).toEqual([]);
  });
}

test('focus the app moves in an effect or outside a non-modal Dialog is kept', async ({ page }) => {
  await mountPackage(page, `
    export default function () {
      const [open, setOpen] = React.useState(false);
      const [effect, setEffect] = React.useState(true);
      const search = React.useRef(null), was = React.useRef(false);
      React.useEffect(() => { if (was.current && !open && effect) search.current.focus(); was.current = open; }, [open, effect]);
      return <main>
        <ui.Button onClick={() => setOpen(true)}>열기</ui.Button>
        <ui.TextField ref={search} label="검색" />
        <ui.Button onClick={() => { setEffect(false); setOpen(false); }}>밖에서 닫기</ui.Button>
        {open && <ui.Dialog open modal={effect} onOpenChange={setOpen} aria-label="도움말" style={{ top: 200, margin: 0 }}><ui.Button onClick={() => setOpen(false)}>닫기</ui.Button></ui.Dialog>}
      </main>;
    }
  `, { strict: true });
  await page.getByRole('button', { name: '열기' }).press('Enter');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('textbox', { name: '검색' })).toBeFocused();
  await page.waitForTimeout(50);
  await expect(page.getByRole('textbox', { name: '검색' })).toBeFocused();
});
