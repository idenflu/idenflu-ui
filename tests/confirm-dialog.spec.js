const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

test('pending and failed confirmations keep their actions in view @theme @mobile', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await mountPackage(page, `
    export default function App() {
      const [open, setOpen] = React.useState(false);
      const [state, setState] = React.useState('ready');
      window.rejectDeletion = () => setState('failed');
      return <div data-theme="${testInfo.project.use.colorScheme}">
        <ui.Button onClick={() => setOpen(true)}>삭제 요청</ui.Button>
        <ui.ConfirmDialog open={open} onOpenChange={setOpen} destructive
          title="선택한 프로젝트와 관련 문서를 삭제하시겠습니까?"
          description="관리 중인 프로젝트를 삭제하면 복원할 수 없습니다."
          confirmLabel="삭제" pendingLabel="삭제하는 중" pending={state === 'pending'}
          error={state === 'failed' ? '삭제할 수 없습니다. 권한을 확인한 뒤 다시 시도하세요.' : null}
          onConfirm={() => { window.requests = (window.requests || 0) + 1; setState('pending'); }}
        />
      </div>;
    }
  `);
  const opener = page.getByRole('button', { name: '삭제 요청' });
  await opener.focus();
  await page.keyboard.press('Enter');
  const panel = page.getByRole('alertdialog', { name: /프로젝트와 관련 문서/ });
  const cancel = panel.getByRole('button', { name: '취소' });
  await expect(cancel).toBeFocused();
  await expect(panel).toHaveAccessibleDescription(/복원할 수 없습니다/);
  await page.keyboard.press('Tab');
  await expect(panel.getByRole('button', { name: '삭제', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(panel.getByRole('status')).toHaveText('삭제하는 중');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(panel).toBeVisible();
  await expect(cancel).toBeDisabled();
  expect(await page.evaluate(() => window.requests)).toBe(1);
  await page.evaluate(() => window.rejectDeletion());
  const retry = panel.getByRole('button', { name: '다시 시도' });
  await expect(retry).toBeEnabled();
  await expect(panel.getByRole('alert')).toContainText('권한을 확인');
  await expect(retry).toHaveAccessibleDescription(/권한을 확인/);
  for (const item of [cancel, retry]) await expect(item).toBeInViewport({ ratio: 1 });
  expect(await panel.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  expect(await page.evaluate(() => window.requests)).toBe(1);
  expect(errors).toEqual([]);
});
