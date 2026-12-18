const { test, expect } = require('@playwright/test');

const studio = '/index.html';
// Icons paint currentColor as their background, so the icon color is its computed background.
const paint = trigger => trigger.evaluate(element => ({
  label:getComputedStyle(element).color,
  icon:getComputedStyle(element.querySelector('.idsIcon-root')).backgroundColor,
}));

async function open(page, route) {
  await page.goto(`${studio}#/${route}`);
  await expect(page.locator(`[data-route="${route}"]`)).toBeVisible();
  // States are read at their final colors.
  await page.addStyleTag({content:'*, *::before, *::after { transition:none !important; animation:none !important; }'});
}

// #27: the Studio wrapper used to give the settings icon --text-secondary while the outline label turned blue.
test('Popover settings trigger keeps its icon on the label color in each theme and state', async ({ page }) => {
  await open(page, 'components/popover');
  const trigger = page.getByRole('button', {name:'표시 설정', exact:true});
  await expect(trigger.locator(':scope > .idsIcon-root.icon-settings')).toHaveCount(1);
  await expect(trigger.locator('.react-studio-icon-label')).toHaveCount(0);

  for (const theme of ['light', 'dark']) {
    await page.evaluate(value => window.IdenfluTheme.set(value), theme);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await page.mouse.move(0, 0);
    const samples = {rest:await paint(trigger)};
    await trigger.hover();
    samples.hover = await paint(trigger);
    await page.mouse.down();
    samples.pressed = await paint(trigger);
    await page.mouse.up();
    // Releasing the pointer opens the panel, so close it before the next theme.
    await expect(page.getByRole('region', {name:'표시 설정'})).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('region', {name:'표시 설정'})).toBeHidden();
    for (const [state, sample] of Object.entries(samples)) expect(sample.icon, `${theme} ${state}`).toBe(sample.label);
    // Light outline labels darken while pressed; the icon must move with them.
    if (theme === 'light') expect(samples.pressed.label).not.toBe(samples.rest.label);
  }

  // The copied example carries the same icon and import as the demo.
  const section = page.locator('#doc-components-popover-section-4').locator('..');
  const code = await section.locator('.idsCodeBlock-body code').textContent();
  expect(code).toMatch(/^import \{[^}]*\bIcon\b[^}]*\} from '@idenflu\/idf-ui-react';$/m);
  expect(code).toMatch(/<Icon name="settings" \/>\s*표시 설정/);
  expect(code).toContain('export function DisplaySettingsExample()');
});

test('shared Studio icon labels keep the secondary icon color', async ({ page }) => {
  await open(page, 'components/card');
  const title = page.locator('.react-studio-icon-label').filter({hasText:'컴포넌트'}).first();
  const colors = await title.evaluate(element => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--text-secondary)';
    element.append(probe);
    const secondary = getComputedStyle(probe).color;
    probe.remove();
    return {secondary, label:getComputedStyle(element).color, icon:getComputedStyle(element.querySelector('.idsIcon-root')).backgroundColor};
  });
  expect(colors.icon).toBe(colors.secondary);
  expect(colors.icon).not.toBe(colors.label);
});
