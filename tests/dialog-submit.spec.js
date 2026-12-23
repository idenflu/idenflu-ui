const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `
  export default function () {
    const [open, setOpen] = React.useState(false);
    const [modal, setModal] = React.useState(true);
    const [accept, setAccept] = React.useState(false);
    const dialog = React.useRef(null);
    const Panel = window.panel === 'Drawer' ? ui.Drawer : ui.Dialog;
    window.requests ??= [];
    window.app = { setModal, setAccept, close: () => dialog.current.close() };
    return <main style={{ height: 3000 }}>
      <ui.Button onClick={() => setOpen(true)}>열기</ui.Button>
      <Panel ref={dialog} open={open} modal={modal} aria-label="수정" style={{ height: 260 }}
        onOpenChange={next => { window.requests.push([next, dialog.current.returnValue]); if (accept) setOpen(next); }}>
        <ui.DialogContent>
          <form method="dialog">
            <ui.TextField label="이름" required={window.required} />
            <div style={{ height: 400 }} />
            <ui.Button type="submit" value="ok">확인</ui.Button>
            <ui.Button type="submit" formMethod="dialog">값 없이 확인</ui.Button>
          </form>
        </ui.DialogContent>
      </Panel>
    </main>;
  }
`;
const state = page => page.locator('dialog').evaluate(dialog => ({
  open: dialog.open,
  modal: dialog.matches(':modal'),
  scrollTop: Math.round(dialog.querySelector('.idsDialog-content').scrollTop),
  value: dialog.querySelector('input').value,
  focus: document.activeElement.textContent || document.activeElement.tagName,
  locked: getComputedStyle(document.documentElement).overflow === 'hidden',
}));

for (const panel of ['Dialog', 'Drawer']) {
  for (const modal of [true, false]) {
    test(`a refused method="dialog" submission keeps the ${modal ? '' : 'non-modal '}${panel} as it is`, async ({ page }) => {
      await page.addInitScript(name => { window.panel = name; }, panel);
      const errors = await mountPackage(page, source);
      await page.evaluate(value => window.app.setModal(value), modal);
      const opener = page.getByRole('button', { name: '열기' });
      await opener.press('Enter');
      await page.getByRole('textbox', { name: '이름' }).fill('설비 1');
      const submit = page.getByRole('button', { name: '확인', exact: true });
      await submit.focus();
      const before = await state(page);
      expect(before).toMatchObject({ open: true, modal, value: '설비 1', focus: '확인', locked: modal });
      expect(before.scrollTop).toBeGreaterThan(0);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(100);
      expect(await state(page)).toEqual(before);
      expect(await page.evaluate(() => window.requests)).toEqual([[false, 'ok']]);

      // Accepting the next request closes the panel, its scroll lock, and it opens again.
      await page.evaluate(() => window.app.setAccept(true));
      await submit.click();
      await expect(page.locator('dialog')).toBeHidden();
      expect((await state(page)).locked).toBe(false);
      await expect(opener).toBeFocused();
      expect(await page.evaluate(() => window.requests.length)).toBe(2);
      await opener.click();
      expect(await state(page)).toMatchObject({ open: true, modal, locked: modal });
      expect(errors).toEqual([]);
    });
  }
}

test('invalid fields and cancelled submissions do not ask to close', async ({ page }) => {
  await page.addInitScript(() => { window.required = true; });
  await mountPackage(page, source);
  await page.getByRole('button', { name: '열기' }).click();
  await page.getByRole('button', { name: '확인', exact: true }).click();
  await page.getByRole('textbox', { name: '이름' }).fill('설비 1');
  await page.locator('form').evaluate(form => form.addEventListener('submit', event => event.preventDefault(), { once: true }));
  await page.getByRole('button', { name: '확인', exact: true }).click();
  expect(await page.evaluate(() => window.requests)).toEqual([]);
  await page.getByRole('button', { name: '값 없이 확인' }).click();
  // Like the browser, a submit button without a value leaves returnValue alone.
  expect(await page.evaluate(() => window.requests)).toEqual([[false, '']]);
});

test('a dialog closed by script while the app keeps it open is shown again', async ({ page }) => {
  await mountPackage(page, source);
  await page.getByRole('button', { name: '열기' }).click();
  await page.evaluate(() => window.app.close());
  await expect.poll(() => page.evaluate(() => window.requests.length)).toBe(1);
  await expect.poll(() => state(page)).toMatchObject({ open: true, modal: true, locked: true });
  await page.evaluate(() => window.app.setAccept(true));
  await page.evaluate(() => window.app.close());
  await expect(page.locator('dialog')).toBeHidden();
  await expect.poll(async () => (await state(page)).locked).toBe(false);
  expect(await page.evaluate(() => window.requests.length)).toBe(2);
});
