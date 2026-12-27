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
