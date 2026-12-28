const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `
  import { XIcon } from './dist/icons/index.js';
  export default function () {
    const { drawer, size, title, description, tooltip } = window.example;
    const Panel = drawer ? ui.Drawer : ui.Dialog;
    const Title = drawer ? ui.DrawerTitle : ui.DialogTitle;
    return <Panel defaultOpen aria-label="설정">
      <header>
        <div><Title>{title}</Title>{description && <p>{description}</p>}</div>
        <ui.Button variant="outline">도움말</ui.Button>
        <ui.IconButton label="고정"><XIcon /></ui.IconButton>
        <ui.IconButton data-dialog-close="true" size={size} tooltip={tooltip} label="닫기"><XIcon /></ui.IconButton>
      </header>
      <ui.DialogContent>본문</ui.DialogContent>
    </Panel>;
  }
`;

const long = '여러 줄로 이어지는 긴 프로젝트 설정 제목입니다 '.repeat(4);

const cases = [
  ['a short title', { title: '설정' }],
  ['a wrapping title with a description', { title: long, description: '기본 정보를 수정합니다.' }],
  ['a small button', { title: '설정', size: 'sm' }],
  ['a large button with a tooltip', { title: '설정', size: 'lg', tooltip: true }],
  ['a drawer', { drawer: true, title: long, description: '기본 정보를 수정합니다.' }],
];

for (const width of [1024, 320]) {
  for (const [name, example] of cases) {
    test(`the header close button follows the first title line: ${name} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript(value => { window.example = value; }, example);
      const errors = await mountPackage(page, source);
      const close = page.getByRole('button', { name: '닫기', exact: true });
      await expect(close).toBeVisible();

      const measured = await close.evaluate(button => {
        const header = button.closest('header');
        const title = header.querySelector('h2');
        const range = document.createRange();
        range.selectNodeContents(title);
        const line = range.getClientRects()[0];
        const box = button.getBoundingClientRect();
        const probe = document.createElement('span');
        probe.style.color = 'var(--ids-text-secondary)';
        header.append(probe);
        const secondary = getComputedStyle(probe).color;
        probe.remove();
        const action = header.querySelector('.idsButton-outline');
        return {
          offset: Math.abs(line.top + line.height / 2 - (box.top + box.height / 2)),
          color: getComputedStyle(button).color,
          secondary,
          size: [box.width, box.height],
          layout: [button.offsetWidth, button.offsetHeight],
          inside: box.top >= header.getBoundingClientRect().top && box.right <= header.getBoundingClientRect().right,
          action: [getComputedStyle(action).translate, getComputedStyle(action).color === secondary],
        };
      });
      expect(measured.offset).toBeLessThanOrEqual(1.5);
      expect(measured.color).toBe(measured.secondary);
      // Only the position changes: the pointer target keeps its size and stays in the header.
      expect(measured.size).toEqual(measured.layout);
      expect(measured.inside).toBe(true);
      // Other header actions are left alone.
      expect(measured.action).toEqual(['none', false]);

      await close.focus();
      await expect(close).toBeFocused();
      expect(errors).toEqual([]);
    });
  }
}

// An unmarked ghost button is an action, even as the last XIcon button of the header.
for (const drawer of [false, true]) {
  test(`${drawer ? 'Drawer' : 'Dialog'} leaves unmarked ghost buttons and the title alone`, async ({ page }) => {
    await page.addInitScript(value => { window.example = value; }, { drawer });
    await mountPackage(page, `
      import { XIcon } from './dist/icons/index.js';
      export default function () {
        const Panel = window.example.drawer ? ui.Drawer : ui.Dialog;
        return <Panel defaultOpen aria-label="설정">
          <header><ui.DialogTitle>설정</ui.DialogTitle><ui.IconButton color="primary" label="지우기"><XIcon /></ui.IconButton></header>
          <ui.DialogContent><ui.IconButton color="primary" label="본문 지우기" data-dialog-close="true"><XIcon /></ui.IconButton></ui.DialogContent>
        </Panel>;
      }
    `);
    for (const name of ['지우기', '본문 지우기']) {
      const styles = await page.getByRole('button', { name, exact: true }).evaluate(button => {
        const probe = document.createElement('span');
        probe.style.color = 'var(--ids-primary)';
        button.parentElement.append(probe);
        const primary = getComputedStyle(probe).color;
        probe.remove();
        return { translate: getComputedStyle(button).translate, color: getComputedStyle(button).color, primary };
      });
      expect(styles.translate, name).toBe('none');
      expect(styles.color, name).toBe(styles.primary);
    }
  });
}
