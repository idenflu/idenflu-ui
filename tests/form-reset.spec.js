const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #150: a click runs microtasks between listeners, so only a real click shows
// whether fields wait for onReset before they return to their defaults.
const source = `
  const options = [{value: 'review', label: '검토 중'}, {value: 'approved', label: '승인 완료'}];
  const tree = [{value: 'hq', label: '본사', children: [{value: 'plan', label: '기획팀'}, {value: 'design', label: '디자인팀'}]}];
  export default function () {
    const [cancel, setCancel] = React.useState(true);
    return <>
      <ui.Checkbox label="초기화 취소" checked={cancel} onChange={event => setCancel(event.currentTarget.checked)} />
      <form aria-label="프로젝트" onReset={event => { if (cancel) event.preventDefault(); }} style={{display: 'grid', gap: 12, maxWidth: 420}}>
        <ui.TextField label="검색어" name="query" type="search" />
        <ui.NumberField label="수량" name="count" defaultValue="1" />
        <ui.Select label="상태" name="status" options={options} defaultValue="review" />
        <ui.MultiSelect label="담당 상태" name="states" options={options} defaultValue={['review']} />
        <ui.TreeSelect label="조직" name="team" items={tree} defaultValue="plan" />
        <ui.DatePicker label="시작일" name="start" />
        <ui.TimePicker label="시각" name="time" defaultValue="09:00" />
        <ui.Segmented label="보기" name="view" options={options} defaultValue="review" />
        <ui.CheckboxGroup label="알림" name="channel" defaultValue={['mail']}>
          <ui.Checkbox label="메일" value="mail" /><ui.Checkbox label="문자" value="sms" />
        </ui.CheckboxGroup>
        <ui.FileUpload label="첨부" name="file" />
        <ui.Button type="reset">초기화</ui.Button>
      </form>
    </>;
  }
`;

const values = page => page.getByRole('form', { name: '프로젝트' }).evaluate(form =>
  Object.fromEntries([...new Set(new FormData(form).keys())].map(key =>
    [key, new FormData(form).getAll(key).map(value => value instanceof File ? value.name : value).join()])));

const initial = { query: '', count: '1', status: 'review', states: 'review', team: 'plan', start: '', time: '09:00', view: 'review', channel: 'mail', file: '' };
const edited = { query: '설비', count: '7', status: 'approved', states: 'review,approved', team: 'design', start: '2026-12-23', time: '10:30', view: 'approved', channel: 'mail,sms', file: 'report.txt' };

async function edit(page) {
  await page.getByRole('searchbox', { name: '검색어' }).fill('설비');
  await page.getByRole('spinbutton', { name: '수량' }).fill('7');
  await page.getByRole('combobox', { name: /^상태/ }).click();
  await page.getByRole('option', { name: '승인 완료' }).click();
  await page.getByRole('combobox', { name: /^담당 상태/ }).click();
  await page.getByRole('option', { name: '승인 완료' }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('combobox', { name: /^조직/ }).click();
  await page.getByRole('treeitem', { name: '디자인팀' }).click();
  await page.getByRole('textbox', { name: '시작일' }).fill('2026-12-23');
  await page.getByLabel('시각', { exact: true }).fill('10:30');
  await page.keyboard.press('Tab');
  await page.getByRole('group', { name: '보기' }).getByRole('button', { name: '승인 완료' }).click();
  await page.getByRole('checkbox', { name: '문자' }).check();
  await page.locator('input[type=file]').setInputFiles({ name: 'report.txt', mimeType: 'text/plain', buffer: Buffer.from('a') });
  await expect.poll(() => values(page)).toEqual(edited);
}

test('a cancelled click on reset keeps every field, and an accepted one restores the defaults', async ({ page }) => {
  const errors = await mountPackage(page, source);
  await edit(page);
  const reset = page.getByRole('button', { name: '초기화', exact: true });
  const clear = page.getByRole('button', { name: '검색어 지우기' });

  await reset.click();
  await page.waitForTimeout(100);
  expect(await values(page)).toEqual(edited);
  await expect(clear).toBeVisible();
  await expect(page.getByRole('combobox', { name: /^상태/ })).toContainText('승인 완료');

  await page.getByRole('checkbox', { name: '초기화 취소' }).uncheck();
  await reset.click();
  await expect.poll(() => values(page)).toEqual(initial);
  await expect(clear).toBeHidden();
  await expect(page.getByRole('combobox', { name: /^상태/ })).toContainText('검토 중');
  expect(errors).toEqual([]);
});

test('a listener on the window can still cancel, and form.reset() keeps working', async ({ page }) => {
  await mountPackage(page, source);
  await page.getByRole('checkbox', { name: '초기화 취소' }).uncheck();
  await edit(page);
  await page.evaluate(() => window.addEventListener('reset', event => event.preventDefault(), { once: true }));
  await page.getByRole('button', { name: '초기화', exact: true }).click();
  await page.waitForTimeout(100);
  expect(await values(page)).toEqual(edited);
  await page.getByRole('form', { name: '프로젝트' }).evaluate(form => form.reset());
  await expect.poll(() => values(page)).toEqual(initial);
});
