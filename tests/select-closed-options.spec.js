const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #187: a table with a Select in each row held every option of every closed list.
const list = 'const list = count => Array.from({length: count}, (_, index) => ({value: `v${index}`, label: `항목 ${index}`}));';
const kinds = {
  Select: { element: 'ui.Select', value: "'v250'" },
  SearchSelect: { element: 'ui.SearchSelect', value: "'v250'" },
  MultiSelect: { element: 'ui.MultiSelect searchable showSelectAll', value: "['v250']" },
  'inline MultiSelect': { element: 'ui.MultiSelect presentation="inline"', value: "['v250']" },
  TreeSelect: { element: 'ui.TreeSelect', value: "'v250'", items: 'items', row: '[role=treeitem]', selected: '[aria-current]' },
};
const combobox = page => page.locator('.idsSelect-trigger, .idsSelect-searchInput, .idsSelect-inlineTrigger');

for (const [name, { element, value, items = 'options', row = '[role=option]', selected = '[aria-selected=true]' }] of Object.entries(kinds)) {
  test(`${name} renders its options only while the list is open`, async ({ page }) => {
    const errors = await mountPackage(page, `
      ${list}
      window.rendered = 0;
      export default function () {
        const [count, setCount] = React.useState(260);
        window.setCount = setCount;
        return <${element} label="항목" ${items}={list(count)} defaultValue={${value}}
          ${row === '[role=option]' ? 'renderOption={option => { window.rendered++; return option.label; }}' : ''} />;
      }
    `, { width: '320px' });
    const elements = () => page.evaluate(() => document.querySelectorAll('.idsSelect-field *').length);
    const control = combobox(page), popup = page.locator('.idsSelect-popup');
    const closed = await elements();
    expect(await page.evaluate(() => window.rendered), 'renderOption waits for the list').toBe(0);
    await page.evaluate(() => window.setCount(2600));
    expect(await elements(), 'ten times the options').toBe(closed);
    await expect(page.locator(row)).toHaveCount(0);
    // The reference stays valid while the list is closed.
    expect(await control.evaluate(node => Boolean(document.getElementById(node.getAttribute('aria-controls'))))).toBe(true);

    await control.click();
    await expect(page.locator(row)).toHaveCount(2600);
    const current = page.locator(`${row}${selected}`);
    await expect(current).toHaveText('항목 250');
    await expect(current).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await expect(popup).toBeHidden();
    expect(await elements(), 'closed again').toBe(closed);
    expect(errors).toEqual([]);
  });
}

test('the list takes its final place in the first frame of every opening', async ({ page }) => {
  await mountPackage(page, `
    ${list}
    const options = [...list(300), {value: 'long', label: '필드보다 넓은 목록을 만드는 이름이 긴 항목'}];
    export default () => <main>
      <ui.Select label="고정 위치" options={options} defaultValue="v250" />
      <ui.Select label="필드 기준" options={options} defaultValue="v250" popupStrategy="absolute" />
      <ui.MultiSelect label="여러 값" options={options} defaultValue={['v250']} searchable />
    </main>;
  `, { width: '180px' });
  for (const name of ['고정 위치', '필드 기준', '여러 값']) {
    const control = page.getByRole('combobox', { name: new RegExp(`^${name}: `) });
    const open = () => control.evaluate(async node => {
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
      const popup = node.closest('.idsSelect-root').querySelector('.idsSelect-popup');
      const list = popup.querySelector('.idsSelect-options');
      node.click();
      const frames = [];
      for (let index = 0; index < 6; index++) {
        await frame();
        const box = popup.getBoundingClientRect();
        frames.push([box.left, box.top, box.width, box.height, list.scrollTop].map(value => Math.round(value * 10) / 10).join(' '));
      }
      return { frames: [...new Set(frames)], wider: popup.offsetWidth > node.offsetWidth };
    });
    const first = await open();
    expect(first.frames, `${name} first opening`).toHaveLength(1);
    expect(first.wider, `${name} still grows with its longest option`).toBe(true);
    await page.keyboard.press('Escape');
    expect((await open()).frames, `${name} second opening`).toEqual(first.frames);
    await page.keyboard.press('Escape');
  }
});

test('a closed list keeps form values, validation, reset and keyboard opening', async ({ page }) => {
  const errors = await mountPackage(page, `
    ${list}
    const options = list(300);
    export default () => <form>
      <ui.Select label="담당" name="owner" options={options} defaultValue="v120" />
      <ui.MultiSelect label="태그" name="tags" options={options} defaultValue={['v7', 'v250']} />
      <ui.SearchSelect label="서버" name="remote" searchMode="server" options={options.slice(0, 20)}
        selectedOptions={[{value: 'v290', label: '저장한 항목'}]} defaultValue="v290" />
      <ui.Select label="필수" name="required" options={options} required />
    </form>;
  `, { width: '320px' });
  const form = page.locator('form');
  const submitted = () => form.evaluate(node => [...new FormData(node)].map(entry => entry.join('=')));
  const valid = () => form.evaluate(node => node.checkValidity());
  const field = name => page.getByRole('combobox', { name: new RegExp(`^${name}: `) });
  const initial = ['owner=v120', 'tags=v7', 'tags=v250', 'remote=v290', 'required='];
  expect(await submitted()).toEqual(initial);
  expect(await valid()).toBe(false);
  await expect(page.getByRole('alert')).toHaveText(/선택/);

  // An arrow key opens the list at the selection and the next one moves from there.
  await field('담당').focus();
  await page.keyboard.press('ArrowDown');
  const active = () => field('담당').evaluate(node => document.getElementById(node.getAttribute('aria-activedescendant'))?.textContent);
  expect(await active()).toBe('항목 120');
  await page.keyboard.press('ArrowDown');
  expect(await active()).toBe('항목 121');
  await page.keyboard.press('Enter');
  await field('필수').focus();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  expect(await submitted()).toEqual(['owner=v121', 'tags=v7', 'tags=v250', 'remote=v290', 'required=v299']);
  expect(await valid()).toBe(true);

  await form.evaluate(node => node.reset());
  expect(await submitted()).toEqual(initial);
  await expect(field('담당')).toHaveText('항목 120');
  expect(errors).toEqual([]);
});
