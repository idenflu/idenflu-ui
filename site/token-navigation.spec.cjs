const { test, expect } = require('@playwright/test');
const {openDocumentSearch} = require('./document-search.helper.cjs');

test('the Colors palette shows every numeric primitive with its published value @theme @mobile', async ({page}) => {
  const {color} = require('../packages/react/dist/tokens.json');
  const expected = Object.entries(color)
    .filter(([name]) => /^--ids-color-(?!brand-)[a-z]+-\d+$/.test(name))
    .map(([name, token]) => [name, token.light.value]);
  await page.goto('/index.html#/foundations/colors?section=colors-palette');
  const chips = page.locator('#colors-palette [data-palette-token]');
  await expect(chips).toHaveCount(expected.length);
  const values = await chips.evaluateAll(items => items.map(item =>
    [item.dataset.paletteToken, item.querySelector('small').textContent]));
  expect(values).toEqual(expected);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

test('exact token lookup preserves document results, section links and browser history @mobile', async ({page}) => {
  await page.goto('/index.html#/overview');
  for(const variable of ['--ids-control-base-height','--ids-space-06','--ids-border','--ids-primary-pressed']){
    const {input:search,tokens:result,documents} = await openDocumentSearch(page);
    await search.fill(variable);
    await expect(result).toHaveCount(1);
    await expect(result).toContainText(variable);
    if(variable==='--ids-border') await expect(documents.first()).toBeVisible();
    if(variable==='--ids-space-06') await result.click();
    else await search.press('Enter');
    // Section addresses keep the shared token key, without the CSS prefix.
    const section='token-web-react-'+variable.slice('--ids-'.length);
    await expect(page.locator('#'+section+'-title')).toBeFocused();
    await expect(page).toHaveURL(new RegExp('section='+section+'$'));
    if(variable==='--ids-primary-pressed'){
      // The source trace goes through the package's private values to the pressed state.
      const usage = page.locator('[data-usage="Button"]');
      await expect(usage).toHaveCount(1);
      await usage.locator('summary').press('Enter');
      await expect(usage).toContainText('--ids-primary-pressed');
      await expect(page.locator('.token-source')).not.toContainText(/--_|\.ids[A-Z]/);
      await expect(usage).toContainText(':active');
      await expect(usage.locator('a[href*="/button.css"]').first()).toBeVisible();
    }
    if(variable==='--ids-border'){
      const usage = page.locator('[data-usage="ButtonGroup"]');
      await expect(usage).toHaveCount(1);
      await usage.locator('summary').press('Enter');
      await expect(usage.locator('a[href*="/button-group.css"]').first()).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
      await usage.getByRole('link',{name:'ButtonGroup',exact:true}).press('Enter');
      await expect(page).toHaveURL(/components\/button-group$/);
      await page.getByRole('link',{name:'상태 비교',exact:true}).first().press('Enter');
      await expect(page.locator('#states-compare')).toBeVisible();
      await page.goBack();
      await expect(page).toHaveURL(/components\/button-group$/);
      await page.goBack();
      await expect(page.locator('#'+section+'-title')).toBeVisible();
    }
    await page.goBack();
    await expect(page).toHaveURL(/#\/overview$/);
  }
  const {dialog,input:search,tokens,documents} = await openDocumentSearch(page);
  await search.fill('--missing-token-x');
  await expect(tokens).toHaveCount(0);
  await expect(dialog.getByRole('status')).toContainText('--ids-primary-pressed처럼 전체 CSS 변수 이름');
  await search.fill('버튼');
  await expect(tokens).toHaveCount(0);
  await expect(documents.filter({hasText:/^ButtonComponents/})).toHaveCount(1);
});

test('state comparisons keep real and fixed states separate, including theme frames @mobile @theme', async ({page})=>{
  await page.goto('/index.html#/foundations/states?section=states-compare');
  const section=page.locator('#states-compare');
  const controls=section.locator('.site-compare-controls');
  const axis=name=>controls.getByRole('button',{name,exact:true});
  await expect(section.locator('.site-compare-column')).toHaveCount(3);
  await axis('색상').press('Enter');
  await expect(section.locator('[data-compare-value="danger"]')).toBeVisible();
  const select=controls.getByRole('combobox').first();
  await select.press('Enter');
  await page.getByRole('option',{name:'ButtonGroup',exact:true}).press('Enter');
  await axis('테마').press('Enter');
  for(const theme of ['light','dark']){
    const frame=section.frameLocator('[data-compare-theme="'+theme+'"]');
    const fixed=frame.locator('[data-compare-state="pressed"] .idsButton-root').first();
    const live=frame.locator('[data-compare-live] .idsButton-root').first();
    await expect(fixed).toBeVisible();
    await expect(fixed.locator('xpath=ancestor::*[@inert]')).toHaveCount(1);
    await expect(frame.locator('html')).toHaveAttribute('data-theme',theme);
    await live.press('Enter');
    await expect(frame.locator('.site-compare-feedback')).not.toBeEmpty();
    if(page.viewportSize().width < 600) continue;
    await live.blur();
    const paint=el=>el.evaluate(e=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor,getComputedStyle(e).boxShadow]);
    for(const state of ['hover','pressed','focus']){
      const preview=frame.locator('[data-compare-state="'+state+'"] .idsButton-root').first();
      if(state==='hover') await live.hover();
      if(state==='pressed') await page.mouse.down();
      if(state==='focus'){
        await page.mouse.up(); await page.mouse.move(1,1);
        await live.press('Tab'); await page.keyboard.press('Shift+Tab');
      }
      await expect.poll(()=>paint(live),{message:theme+' '+state}).toEqual(await paint(preview));
    }
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  await axis('비교 초기화').press('Enter');
  await expect(section.locator('iframe')).toHaveCount(0);
  await expect(section.locator('[data-compare-value="sm"]')).toBeVisible();
});
