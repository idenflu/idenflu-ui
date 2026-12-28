const { test, expect } = require('@playwright/test');
const { auditAxe, axeExceptions } = require('../tests/axe.cjs');
const routes = require('./routes.json').map(item => item.route);

// Every documentation route through the shared document shell. Results are grouped by
// rule so a problem in the shell or a shared example reads as one finding with its routes.
test('documentation routes have no axe violations outside reviewed exceptions', {tag:['@theme','@mobile']}, async ({page}) => {
  test.setTimeout(240000);
  const findings = {}, accepted = new Set();
  const reviewReasons = {};
  let reviewCount = 0;
  for (const route of routes) {
    await page.goto(`/index.html#/${route}`);
    await expect(page.locator(`.route-view[data-route="${route}"]`).first()).toBeVisible();
    await expect(page.locator('main h1').first()).toBeVisible();
    if (route === 'components/data-grid') {
      await expect(page.locator('[data-deferred-example]')).toHaveCount(0, {timeout: 30000});
    }
    await page.evaluate(() => document.fonts.ready);
    const audits = [];
    // Audit the preview separately because axe in the parent document cannot inspect the frame.
    if (route.startsWith('templates/')) {
      const preview = '.template-preview iframe', screen = page.frameLocator(preview);
      await expect(screen.getByRole('heading', {level: 1})).toBeVisible();
      await expect(screen.locator('.idsSkeleton-root')).toHaveCount(0);
      const frame = await (await page.locator(preview).elementHandle()).contentFrame();
      audits.push([`${route} [문서]`, page, {exclude: [preview]}], [`${route} [미리보기]`, frame, {}]);
    } else {
      audits.push([route, page, {}]);
    }
    for (const [place, scope, options] of audits) {
      const result = await auditAxe(scope, options);
      for (const id of Object.keys(result.accepted)) accepted.add(id);
      reviewCount += result.reviewCount;
      for (const [reason, count] of Object.entries(result.reviewReasons)) reviewReasons[reason] = (reviewReasons[reason] ?? 0) + count;
      for (const rule of [...result.unexpected, ...result.incomplete.map(rule => ({...rule, id:`${rule.id} (incomplete)`}))]) {
        findings[rule.id] ??= [];
        findings[rule.id].push(`${place}: ${rule.targets.slice(0, 3).join(' | ')}${rule.targets.length > 3 ? ` (+${rule.targets.length - 3})` : ''}`);
      }
    }
  }
  expect(findings).toEqual({});
  // Exceptions describe current markup; remove an entry once nothing matches it.
  expect(axeExceptions.filter(entry => entry.checks.includes('docs')).map(entry => entry.id).filter(id => !accepted.has(id))).toEqual([]);
  test.info().annotations.push({type:'axe review', description:`${reviewCount} color-contrast results need manual review ${JSON.stringify(reviewReasons)}`});
});
