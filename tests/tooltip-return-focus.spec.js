const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `
  const Icon = () => <svg width="16" height="16"><rect width="16" height="16" /></svg>;
  export default function () {
    const [dialog, setDialog] = React.useState(false);
    const [drawer, setDrawer] = React.useState(false);
    const settings = label => <ui.IconButton label={label} tooltip={label + ' 도움말'} tooltipEnterDelay={300} onClick={() => setDialog(true)}><Icon /></ui.IconButton>;
    const confirm = <ui.Dialog open={dialog} onOpenChange={setDialog} size="sm" aria-label="확인">
      <ui.DialogActions><ui.Button onClick={() => setDialog(false)}>취소</ui.Button></ui.DialogActions>
    </ui.Dialog>;
    return <main style={{ padding: 60, display: 'flex', gap: 24 }}>
      {settings('설정')}
      <ui.Button onClick={() => setDrawer(true)}>상세</ui.Button>
      <ui.DropdownMenu label="작업" trigger={<ui.IconButton label="더보기" tooltip="더보기 도움말"><Icon /></ui.IconButton>} onSelect={() => {}}>
        <ui.DropdownMenuItem value="edit">수정</ui.DropdownMenuItem>
      </ui.DropdownMenu>
      <ui.Drawer open={drawer} onOpenChange={setDrawer} aria-label="상세 정보">
        <ui.DrawerContent>{settings('삭제')}</ui.DrawerContent>
        <ui.DrawerActions><ui.Button onClick={() => setDrawer(false)}>닫기</ui.Button></ui.DrawerActions>
        {drawer && confirm}
      </ui.Drawer>
      {!drawer && confirm}
    </main>;
  }
`;
const button = (page, name) => page.getByRole('button', { name, exact: true });
const tooltips = page => page.locator('.idsTooltip-root[data-open="true"]');

test('closing a dialog, drawer or menu with the mouse leaves no tooltip behind', async ({ page }) => {
  const errors = await mountPackage(page, source);
  await button(page, '설정').click();
  await button(page, '취소').click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(button(page, '설정')).toBeFocused();
  await page.mouse.move(700, 600);
  await page.waitForTimeout(400);
  await expect(tooltips(page)).toHaveCount(0);

  // The pointer shows it after the usual delay and hides it again, focused or not.
  await button(page, '설정').hover();
  await expect(tooltips(page)).toHaveCount(0);
  await expect(page.getByRole('tooltip', { name: '설정 도움말' })).toBeVisible();
  await page.mouse.move(700, 600);
  await expect(tooltips(page)).toHaveCount(0);

  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(tooltips(page)).toHaveCount(1);
  await page.keyboard.press('Tab');
  await expect(tooltips(page)).toHaveCount(0);

  await button(page, '더보기').click();
  await page.getByRole('menuitem', { name: '수정' }).click();
  await expect(button(page, '더보기')).toBeFocused();
  await page.mouse.move(700, 600);
  await page.waitForTimeout(100);
  await expect(tooltips(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('one Escape closes a Drawer after a dialog inside it was closed with the mouse', async ({ page }) => {
  await mountPackage(page, source);
  await button(page, '상세').click();
  const drawer = page.getByRole('dialog', { name: '상세 정보' });
  await button(page, '삭제').click();
  await button(page, '취소').click();
  await expect(button(page, '삭제')).toBeFocused();
  await page.mouse.move(100, 600);
  await page.waitForTimeout(400);
  await expect(tooltips(page)).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
});

test('keyboard focus shows the tooltip, also when Escape returns it from a dialog', async ({ page }) => {
  await mountPackage(page, source);
  await page.keyboard.press('Tab');
  await expect(button(page, '설정')).toBeFocused();
  const tooltip = page.getByRole('tooltip', { name: '설정 도움말' });
  await expect(tooltip).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('dialog[open]')).toHaveCount(1);
  await expect(tooltip).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(button(page, '설정')).toBeFocused();
  await expect(tooltip).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(tooltip).toBeHidden();
});
