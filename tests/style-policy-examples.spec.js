const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');
const { APP, openLooks, show, enter, leave, capture, changedPixels, VISIBLE_PIXELS } = require('./fixtures/style-policy-page.cjs');

test('DataGrid app classes style the selected row and pinned header', { tag: '@smoke' }, async ({ page }) => {
  const errors = await mountPackage(page, `
    export default function () {
      return <ui.DataGrid label="팀" selectable defaultSelectedRowIds={['a']}
        columns={[
          { id: 'id', header: '코드', pinned: 'start', width: 140, accessor: row => row.id },
          { id: 'name', header: '팀명', width: 600, accessor: row => row.name },
        ]}
        rows={[{id:'a', name:'디자인'}, {id:'b', name:'개발'}]} getRowId={row => row.id}
        classNames={{ row: 'team-grid-row', cell: 'team-grid-cell', headerCell: 'team-grid-header' }} />;
    }
  `, { width: '640px' });
  const pinned = page.locator('.team-grid-header[data-pinned="start"]');
  const selected = page.locator('.team-grid-row[data-selected="true"] > .team-grid-cell');
  await expect(selected).toHaveCount(3);
  await expect(pinned).toHaveCSS('position', 'sticky');
  await expect(pinned).toHaveCSS('z-index', '5');
  await page.addStyleTag({ content: `
    .team-grid-row[data-selected="true"] > .team-grid-cell { background: #fef3c7; }
    .team-grid-cell[data-pinned="start"] { font-weight: 600; }
    .team-grid-header[data-pinned="start"] { background: #0f766e; color: white; }
  ` });
  await expect(pinned).toHaveCSS('background-color', 'rgb(15, 118, 110)');
  await expect(pinned).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(selected.and(page.locator('[data-pinned="start"]'))).toHaveCSS('font-weight', '600');
  for (const cell of await selected.all()) {
    await expect(cell).toHaveCSS('background-color', 'rgb(254, 243, 199)');
    await cell.hover();
    await expect(cell).toHaveCSS('background-color', 'rgb(254, 243, 199)');
  }
  await expect(page.locator('.team-grid-row:not([data-selected]) > .team-grid-cell').first())
    .not.toHaveCSS('background-color', 'rgb(254, 243, 199)');
  expect(errors).toEqual([]);
});

const tokens = '--ids-button-bg-hover: #4c1d95; --ids-button-bg-pressed: #3b0764;';
const styles = {
  tokens: `.${APP} { --ids-button-bg: #6d28d9; ${tokens} }`,
  rules: `.${APP} { background: #6d28d9; }
          .${APP}:where(:enabled):hover { background: #4c1d95; }
          .${APP}:where(:enabled):active { background: #3b0764; }`,
  mixed: `.${APP} { background: #6d28d9; ${tokens} }`,
};

for (const [mode, css] of Object.entries(styles)) {
  test(`Button app colors with ${mode} preserve interaction and selection`, async ({ page }) => {
    const errors = await openLooks(page, { css });
    const backgrounds = { rest: 'rgb(109, 40, 217)', hover: 'rgb(76, 29, 149)', pressed: 'rgb(59, 7, 100)' };
    let disabled;
    for (const [state, expected] of Object.entries(backgrounds)) {
      const node = await show(page, 'button');
      await enter(page, node, state);
      await expect(node).toHaveCSS('background-color', mode === 'mixed' ? backgrounds.rest : expected);
      await leave(page, state);

      const inactive = await show(page, 'button', { disabled: true });
      disabled ??= await inactive.evaluate(el => getComputedStyle(el).backgroundColor);
      expect(disabled).not.toBe(backgrounds.rest);
      await inactive.hover({ force: true });
      if (state === 'pressed') await page.mouse.down();
      await expect(inactive).toHaveCSS('background-color', disabled);
      await leave(page, state);
    }
    for (const state of ['hover', 'focus']) {
      const captures = [];
      for (const selected of [false, true]) {
        const node = await show(page, 'button', { 'aria-pressed': selected });
        await enter(page, node, state);
        captures.push(await capture(page, node, 4));
      }
      expect(await changedPixels(page, ...captures), state).toBeGreaterThanOrEqual(VISIBLE_PIXELS);
    }
    expect(errors).toEqual([]);
  });
}
