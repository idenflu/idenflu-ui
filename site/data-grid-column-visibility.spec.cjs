const { test, expect } = require('@playwright/test');

// #35: every part of a column row toggles that column once and the popover stays open, so
// several columns change in one visit. tests/column-visibility-popover.spec.js checks the
// same contract with only the public package.
const route = '/index.html#/components/data-grid';
// The project grid shows cards on a phone, without headers to check. The large grid has the same columns in a table.
const gridName = isMobile => isMobile ? '대용량 데이터그리드' : '프로젝트 데이터그리드';
const gridOf = (page, isMobile) => page.getByRole('group', {name:gridName(isMobile), exact:true});
// Examples that mount above the large grid would move the points clicked in it.
const settle = async (page, isMobile) => {
  if (isMobile) await expect(page.locator('[data-deferred-example]')).toHaveCount(0, {timeout:30_000});
};
const columns = ['프로젝트', '담당 팀', '담당자', '상태', '진행률', '예산', '마감일'];

async function openColumns(page, isMobile) {
  await settle(page, isMobile);
  const grid = gridOf(page, isMobile);
  const trigger = grid.getByRole('button', {name:'표시 열', exact:true});
  await trigger.click();
  const popover = grid.getByRole('dialog', {name:`${gridName(isMobile)} 표시 열`, exact:true});
  await expect(popover).toBeVisible();
  return {
    grid, trigger, popover,
    row:name => popover.locator('.idsSelection-label').filter({has:page.getByText(name, {exact:true})}),
    checkbox:name => popover.getByRole('checkbox', {name, exact:true}),
    header:name => grid.locator('thead tr').first().locator('th').filter({hasText:name}),
  };
}

// A point in the row after the end of its label text.
async function rowMargin(row) {
  const point = await row.evaluate(label => {
    const range = document.createRange();
    range.selectNodeContents(label.querySelector('.idsSelection-labelText'));
    const textEnd = range.getBoundingClientRect().right;
    const box = label.getBoundingClientRect();
    return {x:box.right - 6, y:box.top + box.height / 2, textEnd};
  });
  expect(point.x - point.textEnd, 'the row reaches past its text').toBeGreaterThan(24);
  return point;
}

const checkedState = popover => popover.getByRole('checkbox').evaluateAll(inputs => inputs.map(input => input.checked));

test('column rows toggle once from the label text or the row margin and the popover stays open', {tag:'@mobile'}, async ({page, isMobile}) => {
  await page.goto(route);
  const {popover, row, checkbox, header} = await openColumns(page, isMobile);
  await expect(popover.getByRole('checkbox')).toHaveCount(columns.length);

  if (!isMobile) {
    const tint = await popover.evaluate(element => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--ids-surface-hover)';
      element.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    });
    const margin = await rowMargin(row('담당 팀'));
    await page.mouse.move(margin.x, margin.y);
    await expect(row('담당 팀')).toHaveCSS('background-color', tint);
    await expect(row('담당자')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  }

  // Label text, then the margin of the next row, without reopening the popover.
  await row('담당 팀').locator('.idsSelection-labelText').click();
  await expect(checkbox('담당 팀')).not.toBeChecked();
  await expect(header('담당 팀')).toHaveCount(0);
  await expect(popover).toBeVisible();
  const ownerMargin = await rowMargin(row('담당자'));
  await page.mouse.click(ownerMargin.x, ownerMargin.y);
  await expect(checkbox('담당자')).not.toBeChecked();
  await expect(header('담당자')).toHaveCount(0);
  await expect(popover).toBeVisible();
  await checkbox('상태').click();
  await expect(checkbox('상태')).not.toBeChecked();
  await expect(header('상태')).toHaveCount(0);
  await expect(popover).toBeVisible();

  // The title, the hint and the gap between rows change nothing.
  const before = await checkedState(popover);
  await popover.getByText('표시할 열', {exact:true}).click();
  await popover.getByText('최소 한 개의 열을 표시합니다.', {exact:true}).click();
  const gap = await row('진행률').evaluate(label => {
    const current = label.closest('.idsSelection-root').getBoundingClientRect();
    const next = label.closest('.idsSelection-root').nextElementSibling.getBoundingClientRect();
    return {x:current.left + current.width / 2, y:(current.bottom + next.top) / 2, size:next.top - current.bottom};
  });
  expect(gap.size).toBeGreaterThan(0);
  await page.mouse.click(gap.x, gap.y);
  expect(await checkedState(popover)).toEqual(before);
  await expect(popover).toBeVisible();

  // Show the columns again from the same rows.
  await row('담당 팀').locator('.idsSelection-labelText').click();
  await page.mouse.click(ownerMargin.x, ownerMargin.y);
  await row('상태').locator('.idsSelection-labelText').click();
  for (const name of ['담당 팀', '담당자', '상태']) {
    await expect(checkbox(name)).toBeChecked();
    await expect(header(name)).toHaveCount(1);
  }
  await expect(popover).toBeVisible();
});

test('the last visible column stays visible from every part of its row', {tag:'@mobile'}, async ({page, isMobile}) => {
  await page.goto(route);
  const {popover, row, checkbox, header} = await openColumns(page, isMobile);
  for (const name of columns.slice(1)) {
    await row(name).locator('.idsSelection-labelText').click();
    await expect(checkbox(name)).not.toBeChecked();
  }
  await expect(popover).toBeVisible();
  const last = checkbox('프로젝트');
  await expect(last).toBeDisabled();
  const margin = await rowMargin(row('프로젝트'));
  await row('프로젝트').locator('.idsSelection-labelText').click({force:true});
  await page.mouse.click(margin.x, margin.y);
  await expect(last).toBeChecked();
  await expect(header('프로젝트')).toHaveCount(1);
  await expect(popover).toBeVisible();
  if (!isMobile) await expect(row('프로젝트')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await row('마감일').locator('.idsSelection-labelText').click();
  await expect(checkbox('마감일')).toBeChecked();
  await expect(last).toBeEnabled();
});

test('the column popover closes from outside, Escape and its button, and the keyboard selects several columns', {tag:'@mobile'}, async ({page, isMobile}) => {
  await page.goto(route);
  await settle(page, isMobile);
  // Make room below the trigger. A tall popup can otherwise open above it,
  // covering the heading that serves as the outside click target.
  await gridOf(page, isMobile).locator('.idsDataGrid-heading').evaluate(heading => {
    window.scrollBy({top:heading.getBoundingClientRect().top - innerHeight / 5, behavior:'instant'});
  });
  let {grid, popover, trigger, checkbox, header} = await openColumns(page, isMobile);
  // The grid count is outside the popover, inside the grid's tabIndex={-1} root.
  await grid.locator('.idsDataGrid-heading span').click();
  await expect(popover).toBeHidden();

  ({popover, trigger, checkbox, header} = await openColumns(page, isMobile));
  await trigger.click();
  await expect(popover).toBeHidden();

  ({popover, trigger, checkbox, header} = await openColumns(page, isMobile));
  await checkbox('담당 팀').focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await expect(checkbox('담당자')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(checkbox('담당 팀')).not.toBeChecked();
  await expect(checkbox('담당자')).not.toBeChecked();
  await expect(header('담당 팀')).toHaveCount(0);
  await expect(header('담당자')).toHaveCount(0);
  await expect(popover).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(popover).toBeHidden();
  await expect(trigger).toBeFocused();
});
