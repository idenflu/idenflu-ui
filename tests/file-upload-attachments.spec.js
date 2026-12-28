const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

test('stored and new namesakes stay distinct through form submission, restoration and reset @theme @mobile', async ({ page }) => {
  const errors = await mountPackage(page, `
    const original = [{ id: 'order.csv-0', name: 'order.csv', size: 2, description: '기존 주문' }];
    export default function App() {
      const [stored, setStored] = React.useState(original);
      window.restore = () => setStored(original);
      return <form>
        <ui.FileUpload label="주문 내역" name="orders" required multiple append
          maxFiles={2} maxTotalSizeBytes={6} invalidFileBehavior="keep" attachments={stored}
          onAttachmentRemove={item => setStored(items => items.filter(a => a.id !== item.id))}
        />
        <button type="reset">선택 초기화</button>
      </form>;
    }
  `);
  const input = page.locator('input[type=file]');
  const remove = page.getByRole('button', { name: '저장된 order.csv 삭제' });
  const file = { name: 'order.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b\n') };
  const submitted = () => input.evaluate(node =>
    new FormData(node.form).getAll(node.name).map(file => [file.name, file.size])
  );
  await expect(remove).toHaveAccessibleDescription(/기존 주문/);
  await input.setInputFiles(file);
  await expect(page.getByRole('listitem')).toHaveCount(2);
  expect(await submitted()).toEqual([['order.csv', 4]]);
  await remove.press('Enter');
  await expect(input).toBeFocused();
  await expect(page.getByRole('listitem')).toHaveCount(1);
  expect(await submitted()).toEqual([['order.csv', 4]]);
  await input.setInputFiles({ ...file, name: 'new.csv', buffer: Buffer.from('2') });
  await page.evaluate(() => window.restore());
  await expect(remove).toBeFocused();
  await expect.poll(() => input.evaluate(node => node.form.checkValidity())).toBe(false);
  expect(await submitted()).toEqual([['order.csv', 4], ['new.csv', 1]]);
  await page.getByRole('button', { name: '선택 초기화' }).click();
  await expect(page.getByRole('listitem')).toHaveCount(1);
  expect(await input.evaluate(node => node.files.length)).toBe(0);
  expect(await input.evaluate(node => node.form.checkValidity())).toBe(true);
  await remove.press('Enter');
  await expect(input).toBeFocused();
  expect(await input.evaluate(node => node.validity.valueMissing)).toBe(true);
  expect(errors).toEqual([]);
});

test('the native file chooser submits edited contents when the path stays the same', async ({ page }, testInfo) => {
  const { writeFile } = require('node:fs/promises');
  const path = testInfo.outputPath('report.txt');
  const errors = await mountPackage(page, `
    export default function () {
      return <form><ui.FileUpload label="보고서" name="file"/></form>;
    }
  `);
  const input = page.locator('input[type=file]');
  for (const text of ['first', 'updated']) {
    await writeFile(path, text);
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), input.click()]);
    await chooser.setFiles(path);
    await expect.poll(() => input.evaluate(el => new FormData(el.form).get('file').text())).toBe(text);
  }
  expect(errors).toEqual([]);
});

test('a narrow panel lists selected files below the button, with or without attachments', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  const long = '2026년_하반기_물류센터_설비_점검_결과_보고서_최종_수정본_관리자_확인용.pdf';
  const errors = await mountPackage(page, `
    const file = new File(['1'], ${JSON.stringify(long)});
    export default function () {
      const [width, setWidth] = React.useState(800);
      window.setPanelWidth = setWidth;
      return <div style={{ width }}>
        <ui.FileUpload label="일반" files={[file]} />
        <ui.FileUpload label="첨부" files={[file]} attachments={[]} />
      </div>;
    }
  `);
  const layout = () => page.locator('.idsFileUpload-dropzone').evaluateAll(nodes => nodes.map(node => {
    const box = selector => node.querySelector(selector).getBoundingClientRect();
    const zone = node.getBoundingClientRect(), picker = box('.idsFileUpload-picker'), list = box('ul');
    const name = box('strong'), remove = box('li button'), divider = box('.idsFileUpload-divider');
    return {
      below: list.top >= picker.bottom,
      divider: divider.width > 0,
      inside: node.scrollWidth <= node.clientWidth && remove.right <= zone.right,
      apart: name.right <= remove.left,
      removeSize: [remove.width, remove.height],
    };
  }));
  const expected = below => Array(2).fill({ below, divider: !below, inside: true, apart: true, removeSize: [32, 32] });
  await expect.poll(layout).toEqual(expected(false));
  // The panel decides, not the 1000px screen.
  for (const width of [560, 358, 240]) {
    await page.evaluate(value => window.setPanelWidth(value), width);
    await expect.poll(layout, `${width}px`).toEqual(expected(true));
  }
  await page.getByRole('button', { name: `${long} 제거` }).first().focus();
  await expect(page.getByRole('button', { name: `${long} 제거` }).first()).toBeFocused();
  expect(errors).toEqual([]);
});
