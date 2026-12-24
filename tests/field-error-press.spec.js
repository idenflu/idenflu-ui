const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #156: a press moves focus before the click. An error drawn at that moment pushes the
// button away from the pointer, and the browser drops the click.
const fields = {
  NumberField: { invalid: 'abc', valid: '12', value: '12' },
  DatePicker: { invalid: '2026-13-01', valid: '20261103', value: '2026-11-03' },
  DateRangePicker: { invalid: '2026-13-01', valid: '20261103', value: ['2026-11-03', null] },
  TimePicker: { invalid: '25:00', valid: '0930', value: '09:30' },
  DateTimePicker: { invalid: '2026-13-01 09:30', valid: '2026-11-03 09:30', value: '2026-11-03T09:30' },
  DateTimeRangePicker: { invalid: '2026-13-01 09:30', valid: '2026-11-03 09:30', value: ['2026-11-03T09:30', '2026-11-03T09:30'] },
};
const source = name => `
  window.clicks = [];
  export default function () {
    const [value, setValue] = React.useState(${/Range/.test(name) ? '[null, null]' : 'null'});
    return <form style={{width: 280}} onSubmit={event => event.preventDefault()}>
      <input aria-label="앞 항목" />
      <ui.${name} label="항목" value={value} onValueChange={setValue} />
      <ui.Button style={{display: 'flex', marginTop: 4}} onClick={() => window.clicks.push(value)}>저장</ui.Button>
      <p style={{marginTop: 200}} data-testid="outside">바깥</p>
    </form>;
  }
`;
const clicks = page => page.evaluate(() => window.clicks);
const field = page => page.locator('.idsField-root input:not([type=hidden])').first();
const error = page => page.locator('.idsField-error:not([hidden])');
const center = async locator => {
  const box = await locator.boundingBox();
  return [box.x + box.width / 2, box.y + box.height / 2];
};

for (const [name, { invalid, valid, value }] of Object.entries(fields)) {
  test(`${name} handles one click on the button below while its error appears`, { tag: '@mobile' }, async ({ page, hasTouch }) => {
    const errors = await mountPackage(page, source(name));
    const save = page.getByRole('button', { name: '저장' });
    const press = async () => {
      const [x, y] = await center(save);
      if (hasTouch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y, { delay: 60 });
    };
    await field(page).fill(invalid);
    const before = await save.boundingBox();
    await press();
    await expect.poll(() => clicks(page)).toHaveLength(1);
    await expect(error(page)).toBeVisible();
    await expect(field(page)).toHaveAttribute('aria-invalid', 'true');
    expect((await save.boundingBox()).y, 'the error moves the button').toBeGreaterThan(before.y + 10);

    // The click handler already reads the value typed just before it.
    await field(page).fill(valid);
    if (name === 'DateTimeRangePicker') await page.locator('.idsField-root input:not([type=hidden])').nth(1).fill(valid);
    await press();
    await expect.poll(() => clicks(page)).toHaveLength(2);
    expect((await clicks(page))[1]).toEqual(value);
    await expect(error(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test(`${name} shows its error after a drag, a cancelled press or Tab`, async ({ page }) => {
    await mountPackage(page, source(name));
    const save = page.getByRole('button', { name: '저장' });
    const [x, y] = await center(save);
    const [outsideX, outsideY] = await center(page.getByTestId('outside'));

    await field(page).fill(invalid);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await expect(field(page)).not.toBeFocused();
    await page.waitForTimeout(100);
    await expect(error(page), 'the layout stays still while the button is held').toHaveCount(0);
    await page.mouse.move(outsideX, outsideY, { steps: 5 });
    await expect(error(page)).toHaveCount(0);
    await page.mouse.up();
    await expect(error(page)).toBeVisible();
    expect(await clicks(page)).toEqual([]);

    await field(page).fill('');
    await field(page).fill(invalid);
    await expect(error(page)).toHaveCount(0);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.waitForTimeout(50);
    await expect(error(page)).toHaveCount(0);
    await page.evaluate(() => document.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true })));
    await expect(error(page)).toBeVisible();
    await page.mouse.move(outsideX, outsideY);
    await page.mouse.up();

    await field(page).fill('');
    await field(page).fill(invalid);
    // This timer starts before React handles the event, so an error that waited would come later.
    await page.evaluate(() => {
      document.addEventListener('focusout', () => setTimeout(() => {
        window.shownAtOnce = Boolean(document.querySelector('.idsField-error:not([hidden])'));
      }), { capture: true, once: true });
    });
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('textbox', { name: '앞 항목' })).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.shownAtOnce)).toBe(true);
  });
}

test('an edit, a reset or a new value drops an error that is still waiting', async ({ page }) => {
  await mountPackage(page, `
    export default function () {
      const [value, setValue] = React.useState('1');
      return <form style={{width: 280}}>
        <ui.NumberField label="수량" value={value} onValueChange={setValue} />
        <ui.DatePicker label="날짜" defaultValue="2026-11-02" />
        <button type="button" onPointerDown={event => event.preventDefault()} onPointerUp={() => setValue('5')}>값 바꾸기</button>
        <button type="reset">초기화</button>
      </form>;
    }
  `);
  const number = page.getByRole('spinbutton', { name: '수량' }), date = page.getByRole('textbox', { name: '날짜' });
  await number.fill('abc');
  await page.getByRole('button', { name: '값 바꾸기' }).click();
  await expect(number).toHaveValue('5');
  await page.waitForTimeout(50);
  await expect(error(page)).toHaveCount(0);
  await date.fill('2026-13-01');
  await page.getByRole('button', { name: '초기화' }).click();
  await expect(date).toHaveValue('2026-11-02');
  await page.waitForTimeout(50);
  await expect(error(page)).toHaveCount(0);
});

test('an external error and aria-invalid never wait for the press to end', async ({ page }) => {
  await mountPackage(page, `
    export default function () {
      const [value, setValue] = React.useState('1');
      return <div style={{width: 280}}>
        <ui.NumberField label="수량" value={value} onValueChange={setValue} error={value === '9' ? '재고가 부족합니다.' : undefined} />
        <div data-testid="outside" style={{marginTop: 100, height: 40}}>바깥</div>
      </div>;
    }
  `);
  const input = page.getByRole('spinbutton', { name: '수량' });
  await input.fill('9');
  await page.mouse.move(...await center(page.getByTestId('outside')));
  await page.mouse.down();
  await expect(page.getByText('재고가 부족합니다.')).toBeVisible();
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await page.mouse.up();
});
