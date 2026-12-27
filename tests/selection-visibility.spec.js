const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

test('forced colors keep the tab, time and keyboard option distinguishable @theme', async ({ page }) => {
  await page.emulateMedia({forcedColors: 'active', reducedMotion:'reduce'});
  const errors = await mountPackage(page, `
    export default function () {
      return <main>
        <ui.Tabs label="업무" items={[{value:'a', label:'조회'}, {value:'b', label:'등록'}]}/>
        <ui.TimePicker label="시작" defaultValue="09:30" minuteStep={15}/>
        <ui.Select label="팀" options={[{value:'a', label:'서울'}, {value:'b', label:'대전'}]}/>
      </main>
    }
  `);
  await page.getByRole('tab', {name:'등록'}).click();
  const mark = await page.getByRole('tab', {selected:true}).evaluate(tab => {
    const style = getComputedStyle(tab, '::after');
    return [style.height, style.backgroundColor, getComputedStyle(tab).backgroundColor];
  });
  expect(mark[0]).toBe('3px');
  expect(mark[1]).not.toEqual('rgba(0, 0, 0, 0)');
  expect(mark[1]).not.toEqual(mark[2]);
  await page.getByRole('button', {name:'시작 선택 열기'}).click();
  const hour = page.locator('.idsTimePicker-option[aria-selected=true]').first();
  await expect(hour).toBeVisible();
  await expect(hour).toHaveCSS('forced-color-adjust', 'none');
  expect(await hour.evaluate(el => getComputedStyle(el).backgroundColor !== getComputedStyle(el).color)).toBe(true);
  await page.keyboard.press('Escape');
  const trigger = page.getByRole('combobox', {name:'팀'});
  await trigger.press('ArrowDown');
  await trigger.press('ArrowDown');
  const active = page.locator('[role=option][data-active=true]');
  await expect(active).toHaveCSS('outline-style', 'solid');
  await expect(active).toHaveCSS('outline-width', '2px');
  expect(errors).toEqual([]);
});

test('a checked disabled radio has a neutral dot and inline tags fit double-sized text @theme @mobile', async ({ page }) => {
  const errors = await mountPackage(page, `
    export default function () {
      return <main>
        <ui.Radio label="잠김" defaultChecked disabled />
        <ui.MultiSelect label="팀" presentation="inline" options={[{value:'a', label:'서울'}, {value:'b', label:'대전'}]} defaultValue={['a','b']} />
      </main>
    }
  `, {css:'html {font-size: 200%}'});
  const indicator = page.locator('.idsSelection-indicator');
  const dot = await indicator.evaluate(el => {
    const text = document.createElement('span');
    text.style.color = 'var(--ids-text-disabled)';
    el.append(text);
    const neutral = getComputedStyle(text).color;
    text.remove();
    return {neutral, fill: getComputedStyle(el, '::after').backgroundColor};
  });
  expect(dot.fill).toBe(dot.neutral);
  const tags = page.locator('.idsSelect-tags .idsSelect-tagContent');
  await expect(tags.first()).toBeVisible();
  for (const tag of await tags.all()) {
    expect(await tag.evaluate(el => {
      const line = el.getBoundingClientRect();
      const area = el.closest('.idsSelect-tags').getBoundingClientRect();
      return line.top >= area.top && line.bottom <= area.bottom && el.scrollHeight <= el.clientHeight + 1;
    })).toBe(true);
  }
  expect(errors).toEqual([]);
});
