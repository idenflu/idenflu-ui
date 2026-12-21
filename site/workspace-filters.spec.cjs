const { test, expect } = require('@playwright/test');

const sample = '/index.html?layout=sidebar';
const activePanel = page => page.locator('.layout-workspace-tabs > .idsTabs-panel:not([hidden])');

test('project results keep their applied conditions while the next query is edited', async ({ page }) => {
  await page.goto(sample);
  const panel = activePanel(page);
  const filters = panel.getByRole('search', { name: '프로젝트 필터 검색' });
  const keyword = filters.getByRole('searchbox', { name: '프로젝트명 / ID' });
  const submit = filters.getByRole('button', { name: '검색', exact: true });
  const rows = panel.locator('tbody tr[data-grid-row-id]');
  await keyword.fill('PRJ-00');
  const team = filters.getByRole('combobox', { name: /^담당 팀/ });
  await team.click();
  await team.press('ArrowDown');
  await team.press('Enter');
  await expect(team).toHaveAccessibleName(/프로덕트 디자인/);
  await expect(submit).toBeEnabled();
  await filters.getByRole('combobox', { name: /^프로젝트 상태/ }).click();
  await filters.getByRole('option', { name: '진행 중', exact: true }).click();
  await page.keyboard.press('Escape');
  await keyword.press('Enter');
  await expect(submit).toBeDisabled();
  await expect(submit).toBeEnabled();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toHaveAttribute('data-grid-row-id', 'PRJ-001');

  // Editing a field must not replace either the results or their applied conditions.
  await team.click();
  await filters.getByRole('option', { name: '플랫폼 개발' }).click();
  const applied = filters.getByRole('group', { name: '적용된 조건' });
  const appliedTeam = applied.getByRole('button', { name: /프로덕트 디자인/ });
  await expect(appliedTeam).toBeVisible();
  await expect(rows.first()).toHaveAttribute('data-grid-row-id', 'PRJ-001');
  await applied.getByRole('button', { name: /진행 중/ }).press('Enter');
  await expect(panel.locator('tr[data-grid-row-id="PRJ-002"]')).toBeVisible();
  await expect(panel.locator('tr[data-grid-row-id="PRJ-003"]')).toHaveCount(0);
  await expect(appliedTeam).toBeVisible();
  await expect(team).toHaveAccessibleName(/플랫폼 개발/);
  await expect(keyword).toHaveValue('PRJ-00');
  await filters.getByRole('button', { name: '초기화', exact: true }).click();
  await expect(keyword).toHaveValue('');
  await expect(appliedTeam).toHaveCount(0);
  await expect(rows).toHaveCount(0);
});

test('member search applies immediately and the last condition can be removed by keyboard', async ({ page }) => {
  await page.goto(sample);
  await page.locator('.layout-tree-navigation:visible').getByRole('treeitem', { name: '멤버 관리', exact: true }).click();
  const panel = activePanel(page);
  const keyword = panel.getByRole('searchbox', { name: '멤버 검색' });
  const rows = panel.locator('tbody tr');
  await keyword.fill('minsu@example.com');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('김민수');
  const remove = panel.getByRole('button', { name: /minsu@example\.com/ });
  await remove.press('Enter');
  await expect(keyword).toHaveValue('');
  await expect(rows.nth(1)).toBeVisible();
  await expect(panel.locator('.idsFilterBar-root:focus-within')).toHaveCount(1);
});
