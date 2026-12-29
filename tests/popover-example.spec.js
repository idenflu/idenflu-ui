const { test, expect } = require('@playwright/test');

const site = '/index.html';
// Outline icons paint their strokes with currentColor.
const paint = trigger => trigger.evaluate(element => ({
  label:getComputedStyle(element).color,
  icon:getComputedStyle(element.querySelector('svg.idsIcon-root')).stroke,
}));

async function open(page, route) {
  await page.goto(`${site}#/${route}`);
  await expect(page.locator(`[data-route="${route}"]`)).toBeVisible();
  // States are read at their final colors.
  await page.addStyleTag({content:'*, *::before, *::after { transition:none !important; animation:none !important; }'});
}

// #27: the docs site wrapper used to give the settings icon --ids-text-secondary while the outline label turned blue.
test('Popover settings trigger keeps its icon on the label color in each theme and state', async ({ page }) => {
  await open(page, 'components/popover');
  const trigger = page.getByRole('button', {name:'표시 설정', exact:true});
  await expect(trigger.locator(':scope > svg.idsIcon-root[aria-hidden="true"]')).toHaveCount(1);
  await expect(trigger.locator('.site-icon-label')).toHaveCount(0);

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
    await expect(page.getByRole('dialog', {name:'표시 설정'})).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', {name:'표시 설정'})).toBeHidden();
    for (const [state, sample] of Object.entries(samples)) expect(sample.icon, `${theme} ${state}`).toBe(sample.label);
    // Light outline labels darken while pressed; the icon must move with them.
    if (theme === 'light') expect(samples.pressed.label).not.toBe(samples.rest.label);
  }

  // The copied example carries the same icon and import as the demo.
  const section = page.locator('#doc-components-popover-section-4').locator('..');
  const code = await section.locator('.idsCodeBlock-body code').textContent();
  expect(code).toMatch(/^import \{[^}]*\bSettingsIcon\b[^}]*\} from '@idenflu\/idf-ui-react\/icons';$/m);
  expect(code).toMatch(/<SettingsIcon \/>\s*표시 설정/);
  expect(code).toContain('export function DisplaySettingsExample()');
});

test('Popover settings are committed by Apply and discarded by every other way of closing', async ({ page }) => {
  await open(page, 'components/popover');
  const trigger = page.getByRole('button', {name:'표시 설정', exact:true});
  const panel = page.getByRole('dialog', {name:'표시 설정'});
  const description = panel.getByRole('checkbox', {name:'설명', exact:true});
  const result = page.locator('section').filter({has:trigger}).locator('p.component-helper[role=status]');
  const closers = {
    cancel:() => panel.getByRole('button', {name:'취소', exact:true}).click(),
    escape:() => page.keyboard.press('Escape'),
    outside:() => page.mouse.click(page.viewportSize().width - 2, page.viewportSize().height - 2),
    trigger:() => trigger.click(),
  };
  for (const [name, close] of Object.entries(closers)) {
    await trigger.click();
    await description.uncheck();
    await close();
    await expect(panel, name).toBeHidden();
    await expect(result, name).toHaveText('설명과 상태 표시 중');
    await trigger.click();
    await expect(description, name).toBeChecked();
    await page.keyboard.press('Escape');
  }

  // Apply works from the keyboard, keeps the value and returns focus to the trigger.
  await trigger.click();
  await description.uncheck();
  await panel.getByRole('button', {name:'적용', exact:true}).press('Enter');
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(result).toHaveText('상태 표시 중');
  await trigger.click();
  await expect(description).not.toBeChecked();
});

test('shared docs site icon labels keep the secondary icon color', async ({ page }) => {
  await open(page, 'components/card');
  const title = page.locator('.site-icon-label').filter({hasText:'컴포넌트'}).first();
  const colors = await title.evaluate(element => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--ids-text-secondary)';
    element.append(probe);
    const secondary = getComputedStyle(probe).color;
    probe.remove();
    return {secondary, label:getComputedStyle(element).color, icon:getComputedStyle(element.querySelector('svg.idsIcon-root')).stroke};
  });
  expect(colors.icon).toBe(colors.secondary);
  expect(colors.icon).not.toBe(colors.label);
});
