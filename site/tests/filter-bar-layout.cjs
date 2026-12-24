const { expect } = require('@playwright/test');

// Layout checks shared by the documented FilterBar examples and the same code copied into an app.

const near = (actual, expected, message) =>
  expect(Math.abs(actual - expected), `${message}: ${actual} vs ${expected}`).toBeLessThanOrEqual(1);

// The bar, its real field roots with their controls and the action buttons, in page coordinates.
function measure(form, fieldSelector) {
  return form.evaluate((bar, selector) => {
    const box = node => {
      const {left, right, top, bottom, width, height} = node.getBoundingClientRect();
      return {left, right, top, bottom, width, height};
    };
    return {
      bar: box(bar),
      fields: Array.from(bar.querySelectorAll(selector), field => {
        // The range's two input labels describe the endpoints. The group names the field.
        const range = field.querySelector('.project-period-picker [role="group"][aria-labelledby]');
        const label = range ? document.getElementById(range.getAttribute('aria-labelledby')) : field.querySelector('label');
        const control = range ?? field.querySelector('.project-filter-status, button[role="combobox"]') ??
          field.querySelector('input[type="search"]')?.parentElement ??
          field.querySelector('input:not([type="hidden"])');
        return {...box(field), label: label.textContent, control: box(control)};
      }),
      buttons: Array.from(bar.querySelectorAll('.project-filter-actions > button'), box),
    };
  }, fieldSelector);
}

// Reset and the submit button stay side by side at the end of the bar.
function expectButtonsAtEnd({bar, buttons: [reset, submit]}, message) {
  near(submit.top, reset.top, message + ' buttons on one row');
  expect(submit.left, message).toBeGreaterThan(reset.right);
  near(submit.right, bar.right, message + ' buttons at the end');
}

// Fields of a row start together and their inputs share a line.
function expectRows(rows, message) {
  rows.forEach((row, index) => {
    for (const field of row) {
      near(field.top, row[0].top, `${message} ${field.label} row`);
      near(field.control.bottom, row[0].control.bottom, `${message} ${field.label} input line`);
    }
    if (index) expect(row[0].top, message).toBeGreaterThan(Math.max(...rows[index - 1].map(field => field.bottom)));
  });
}

// The many example puts its fields in one Grid, the only field child of the bar.
const manyGridSelector = '.project-filter-fields > [data-project-filters]';
const manyFieldSelector = manyGridSelector + ' > *';
// columns={{ xs: 1, sm: 2, md: 3 }} at a 16px root font size.
const manyBoundaries = [['320px', 1], ['415px', 1], ['416px', 2], ['639px', 2], ['640px', 3]];

/**
 * Sets the bar's width (null restores it). The Grid reads its own width after layout, so the
 * returned promise waits for the frames in which the observer reports and React commits.
 */
function resizeBar(form, width) {
  return form.evaluate((bar, value) => {
    if (value === null) bar.style.removeProperty('width');
    else bar.style.width = value;
    return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 0))));
  }, width);
}

// The px boundaries above equal 26rem and 40rem only at the default root font size.
async function expectDefaultRootFontSize(page) {
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize),
    '26rem = 416px and 40rem = 640px need a 16px root font size').toBe('16px');
}

/**
 * The many grid fills the bar and takes its columns from its own width: 3 from 40rem, 2 from
 * 26rem, otherwise 1. The period spans two cells whenever there are two, and reset and submit
 * stay together at the end of the line under the fields.
 */
async function expectManyGrid(form, columns, message) {
  const grid = form.locator(manyGridSelector);
  await expect(grid, message + ' one Grid holds the fields').toHaveCount(1);
  await expect.poll(() => grid.evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length),
    {message: message + ' column count'}).toBe(columns);
  const layout = await measure(form, manyFieldSelector);
  const {bar, fields, buttons} = layout;
  const [name, team, status, owner, dates] = fields;
  expect(fields.map(field => field.label), message).toEqual(['프로젝트명', '담당 팀', '상태', '담당자', '기간']);
  near(name.left, bar.left, message + ' grid start');
  if (columns === 3) {
    expectRows([[name, team, status], [owner, dates]], message);
    near(owner.left, name.left, message + ' 담당자 start');
    near(dates.left, team.left, message + ' 기간 start');
    near(status.right, bar.right, message + ' 상태 end');
    near(dates.right, bar.right, message + ' 기간 end');
    for (const field of [team, status, owner]) near(field.width, name.width, message + ' ' + field.label + ' width');
  } else if (columns === 2) {
    expectRows([[name, team], [status, owner], [dates]], message);
    near(status.left, name.left, message + ' 상태 start');
    near(owner.left, team.left, message + ' 담당자 start');
    near(dates.left, bar.left, message + ' 기간 start');
    for (const field of [team, owner, dates]) near(field.right, bar.right, message + ' ' + field.label + ' end');
    for (const field of [team, status, owner]) near(field.width, name.width, message + ' ' + field.label + ' width');
  } else {
    expectRows(fields.map(field => [field]), message);
    for (const field of fields) {
      near(field.left, bar.left, message + ' ' + field.label + ' start');
      near(field.right, bar.right, message + ' ' + field.label + ' end');
    }
  }

  // The Grid takes the whole line of the bar and divides it into equal cells.
  const cells = await grid.evaluate(element => {
    const {left, right, width} = element.getBoundingClientRect();
    const period = element.querySelector(':scope > [data-project-period]');
    const picker = period?.querySelector('.project-period-picker')?.getBoundingClientRect();
    return {
      left, right, width, gap: parseFloat(getComputedStyle(element).columnGap),
      items: element.querySelectorAll(':scope > [data-project-period]').length,
      period: period && {left: period.getBoundingClientRect().left, right: period.getBoundingClientRect().right},
      picker: picker && {left: picker.left, right: picker.right},
    };
  });
  near(cells.left, bar.left, message + ' Grid start');
  near(cells.right, bar.right, message + ' Grid end');
  expect(cells.gap, message + ' Grid gap').toBeGreaterThan(0);
  const cell = (cells.width - (columns - 1) * cells.gap) / columns;
  for (const field of [name, team, status, owner]) near(field.width, cell, message + ' ' + field.label + ' one cell');
  // size={2} is limited to the columns in use: one cell in a single column, otherwise two.
  const span = Math.min(2, columns);
  near(dates.width, span * cell + (span - 1) * cells.gap, message + ' 기간 span ' + span);
  // The period is the only Grid item and its picker fills the spanned cells.
  expect(cells.items, message + ' Grid item count').toBe(1);
  near(cells.picker.left, cells.period.left, message + ' 기간 picker start');
  near(cells.picker.right, cells.period.right, message + ' 기간 picker end');

  // No field leaves the bar or covers another one.
  fields.forEach((field, index) => {
    expect(field.left, message + ' ' + field.label + ' inside start').toBeGreaterThanOrEqual(bar.left - 1);
    expect(field.right, message + ' ' + field.label + ' inside end').toBeLessThanOrEqual(bar.right + 1);
    for (const other of fields.slice(index + 1)) {
      expect(other.left >= field.right - 1 || other.top >= field.bottom - 1,
        `${message} ${field.label} and ${other.label} do not overlap`).toBe(true);
    }
  });

  expectButtonsAtEnd(layout, message);
  expect(buttons[0].top, message + ' actions below').toBeGreaterThan(Math.max(...fields.map(field => field.bottom)));
  near(buttons[1].bottom, buttons[0].bottom, message + ' buttons share a bottom line');
  // Without applied conditions the buttons end the bar; with them the summary follows on its own line.
  const summary = await form.getByRole('group', {name:'적용된 조건', exact:true}).evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top));
  if (summary.length) expect(summary[0], message + ' summary under the actions').toBeGreaterThanOrEqual(buttons[0].bottom);
  else near(buttons[0].bottom, bar.bottom, message + ' buttons at the bottom of the bar');
  return layout;
}

// Both sides of each breakpoint, growing and then shrinking. The bar's own width is restored afterwards.
async function expectManyBoundaries(form, message) {
  for (const [width, columns] of [...manyBoundaries, ...manyBoundaries.slice(0, -1).reverse()]) {
    await resizeBar(form, width);
    await expectManyGrid(form, columns, `${message} bar ${width}`);
  }
  await resizeBar(form, null);
}

/**
 * 조회 adds the applied conditions on a line under the buttons, and 초기화 clears the status
 * selection, the summary and the result. The fields keep their cells through both.
 */
async function expectManySearchAndReset(page, form, output, columns, message) {
  const status = form.getByRole('combobox', {name:/^상태:/});
  const clear = form.getByRole('button', {name:'상태 모두 지우기', exact:true});
  const summary = form.getByRole('group', {name:'적용된 조건', exact:true});
  if (!(await clear.count())) {
    await status.click();
    await page.getByRole('option', {name:'완료', exact:true}).click();
    await status.press('Escape');
  }
  await expect(clear).toBeVisible();
  await form.getByRole('button', {name:'조회', exact:true}).click();
  await expect(summary.getByRole('listitem')).toHaveCount(1);
  await expect(summary.getByRole('listitem')).toContainText('상태 · ');
  await expect(output).toContainText('결과 ');
  await expectManyGrid(form, columns, message + ' after 조회');
  await form.getByRole('button', {name:'초기화', exact:true}).click();
  await expect(summary).toHaveCount(0);
  await expect(clear).toHaveCount(0);
  await expect(status).toHaveAccessibleName('상태: 전체 상태');
  await expect(output).toBeEmpty();
  await expectManyGrid(form, columns, message + ' after 초기화');
}

module.exports = {
  near, measure, expectButtonsAtEnd, expectRows, expectManyGrid, expectManyBoundaries,
  expectManySearchAndReset, expectDefaultRootFontSize, resizeBar, manyGridSelector,
};
