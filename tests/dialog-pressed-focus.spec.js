const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// Safari draws the focus ring on every element a script focuses and leaves pressed buttons
// without focus, so test:compat repeats these checks there.

const source = `
  window.log = [];
  export default function () {
    const [open, setOpen] = React.useState('');
    const close = () => setOpen('');
    const actions = <ui.DialogActions><ui.Button onClick={close} onFocus={() => window.log.push('focus')} onBlur={() => window.log.push('blur')}>취소</ui.Button></ui.DialogActions>;
    return <ui.Tabs label="설비" defaultValue="list" items={[{ value: 'list', label: '목록', content: <>
      {['Dialog', 'Drawer', '조건부', '입력'].map(name => <ui.Button key={name} onClick={() => setOpen(name)}>{name} 열기</ui.Button>)}
      <ui.Button onClick={() => setTimeout(setOpen, 50, '조건부')}>조회 후 열기</ui.Button>
      <ui.Dialog open={open === 'Dialog'} onOpenChange={close} aria-label="확인">{actions}</ui.Dialog>
      <ui.Drawer open={open === 'Drawer'} onOpenChange={close} aria-label="확인">{actions}</ui.Drawer>
      <ui.Dialog open={open === '입력'} onOpenChange={close} aria-label="확인"><ui.DialogContent><ui.TextField label="이름" /></ui.DialogContent>{actions}</ui.Dialog>
      {open === '조건부' && <ui.Dialog open onOpenChange={close} aria-label="확인">{actions}</ui.Dialog>}
    </> }]} />;
  }
`;
const focus = page => page.evaluate(() => ({ name: document.activeElement.textContent, ring: document.activeElement.matches(':focus-visible') }));

for (const opener of ['Dialog 열기', 'Drawer 열기', '조건부 열기', '조회 후 열기']) {
  test(`${opener}: a press opens and closes the panel without a focus ring`, async ({ page, browserName }) => {
    const errors = await mountPackage(page, source);
    const button = page.getByRole('button', { name: opener });
    const dialog = page.getByRole('dialog', { name: '확인' });
    const cancel = dialog.getByRole('button', { name: '취소' });
    await button.click();
    await expect(cancel).toBeFocused();
    expect(await focus(page)).toEqual({ name: '취소', ring: false });
    // The app hears about the move into the dialog once, and not about the hidden ring.
    expect(await page.evaluate(() => window.log.splice(0))).toEqual(['focus']);
    await cancel.click();
    await expect(dialog).toBeHidden();
    expect(await focus(page)).toEqual({ name: opener, ring: false });
    // Keys bring the ring back on both sides. Firefox waits until Tab moves focus.
    const ring = browserName !== 'firefox';
    await page.keyboard.press('Enter');
    await expect(cancel).toBeFocused();
    expect(await focus(page)).toEqual({ name: '취소', ring });
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    expect(await focus(page)).toEqual({ name: opener, ring });
    expect(errors).toEqual([]);
  });
}

test('a text field that takes focus after a press keeps its ring', async ({ page }) => {
  await mountPackage(page, source);
  await page.getByRole('button', { name: '입력 열기' }).click();
  await expect(page.getByRole('textbox', { name: '이름' })).toBeFocused();
  expect((await focus(page)).ring).toBe(true);
});
