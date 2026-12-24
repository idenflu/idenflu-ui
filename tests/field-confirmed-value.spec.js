const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// A controlled field keeps what was typed until the new value arrives. Showing the previous
// value in between flickers, and an arrow key pressed then steps from the wrong number.
const fields = [
  ['NumberField', '10', '20', '20'],
  ['DatePicker', '2026-11-02', '20261103', '2026-11-03'],
  ['TimePicker', '09:30', '1000', '10:00'],
  ['DateTimePicker', '2026-11-02T09:30', '2026-11-03 10:00', '2026-11-03 10:00'],
];

for (const [name, value, typed, shown] of fields) {
  test(`${name} never shows the previous value after Enter confirms an edit`, async ({ page }) => {
    const errors = await mountPackage(page, `
      export default function App() {
        const [value, setValue] = React.useState(${JSON.stringify(value)});
        return <ui.${name} label="항목" value={value} onValueChange={setValue} />;
      }
    `);
    const input = page.locator('input:not([type=hidden])').first();
    await input.fill(typed);
    const values = await input.evaluate(async node => {
      node.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      // React applies a key press in a microtask. Anything later could be painted or interrupted by another key.
      for (let turn = 0; turn < 10; turn++) await Promise.resolve();
      const first = node.value;
      await new Promise(done => requestAnimationFrame(() => setTimeout(done)));
      return [first, node.value];
    });
    expect(values).toEqual([shown, shown]);
    expect(errors).toEqual([]);
  });
}
