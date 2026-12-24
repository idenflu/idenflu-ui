const {test,expect}=require('@playwright/test');

test('documented sizes match package-only controls, scaled spacing and changed height',{tag:['@theme','@mobile']},async({page,context})=>{
  await page.goto('/index.html#/foundations/sizes');
  const samples=page.locator('[data-size-example]');
  await expect(samples).toHaveCount(3);
  const fixture=await context.newPage();
  await fixture.goto('/tests/fixtures/blank.html');
  await fixture.addStyleTag({url:'/packages/react/dist/styles.css'});
  await fixture.evaluate(html=>document.body.innerHTML=html,await samples.evaluateAll(els=>els.map(e=>e.outerHTML).join('')));
  const measure=sample=>sample.evaluate(el=>{
    const node=selector=>el.querySelector(selector);
    const height=selector=>node(selector).getBoundingClientRect().height;
    const track=node('.idsSelection-switch .idsSelection-indicator');
    return {button:height('.idsButton-root'),padding:parseFloat(getComputedStyle(node('.idsButton-root')).paddingLeft),
      field:height('.idsField-input'),select:height('.idsSelect-trigger'),icon:height('.idsButton-root .idsIcon-root'),
      track:[track.offsetWidth,track.offsetHeight],thumb:parseFloat(getComputedStyle(track,'::after').width)};
  });
  for(const settings of [null,{spacing:125},{controlHeight:40},null]){
    await page.evaluate(config=>{
      window.IdenfluPreferences.reset();
      if(config)window.IdenfluPreferences.set(config);
    },settings);
    for(const [i,size] of ['sm','md','lg'].entries()){
      const sample=page.locator('[data-size-example="'+size+'"]');
      const table=page.locator('[data-size-row="'+size+'"]');
      const height=(settings?.controlHeight??36)+4*(i-1);
      const padding=(settings?.spacing??100)/100*(8+4*i);
      await expect(table.locator('[data-cell=height]')).toHaveText((32+4*i)+'px');
      await expect(table.locator('[data-cell=padding]')).toHaveText((8+4*i)+'px');
      await expect(sample.locator('[data-size-caption]')).toContainText('높이 '+height+'px · 좌우 패딩 '+padding+'px');
      const actual=await measure(sample);
      const expected={button:height,field:height,select:height,padding,icon:16,track:[28+i*8,16+i*4],thumb:12+i*4};
      expect(actual,size+' '+JSON.stringify(settings)).toEqual(expected);
      if(!settings)expect(await measure(fixture.locator('[data-size-example]').nth(i)),size+' package').toEqual(expected);
    }
  }
  await fixture.close();
});

test('Installation leads to scoped customization examples with isolated defaults',{tag:['@theme','@mobile']},async({page})=>{
  await page.goto('/index.html#/installation');
  await page.locator('.site-install-next a[href="#/customization"]').click();
  for(const [scope,control,property,expected] of [
    ['app','button','border-radius','4px'], ['area','button','height','32px'],
    ['component','button','background-color','rgb(109, 40, 217)'], ['element','.idsSelect-trigger','border-radius','12px'],
  ]){
    const panel=page.locator('[data-customization="'+scope+'"]');
    const get=which=>panel.locator('[data-scope="'+which+'"] '+control).first();
    await expect(get('custom')).toHaveCSS(property,expected);
    await expect(get('default')).not.toHaveCSS(property,expected);
  }
  const examples=page.locator('main pre');
  expect(await examples.count()).toBeGreaterThanOrEqual(9);
  expect((await examples.allTextContents()).join('\n')).not.toMatch(/!important|\.ids[A-Z]/);
});

test('motion comparison respects reduced motion and retains the final state',{tag:['@mobile','@theme']},async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/index.html#/foundations/motion');
  const tracks=page.locator('.foundation-motion-tracks');
  const dot=tracks.locator('.foundation-motion-dot').last();
  const before=await dot.evaluate(e=>e.offsetLeft);
  await page.locator('.foundation-motion-example button').first().click();
  await expect(dot).toHaveCSS('transition-duration','0s');
  await expect.poll(()=>dot.evaluate(e=>e.offsetLeft)).toBeGreaterThan(before);
});

test('Customization scopes the Grid breakpoint to the compact example', {tag:['@theme','@mobile']}, async ({page,isMobile}) => {
  await page.goto('/index.html#/customization?section=customization-grid-title');
  const section = page.locator('#customization-grid');
  const preview = which => section.locator('[data-scope="'+which+'"] .idsGrid-container');
  const columns = which => preview(which).evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
  await expect.poll(() => columns('default')).toBe(1);
  await expect.poll(() => columns('custom')).toBe(isMobile ? 1 : 2);
  const span = preview('custom').locator(':scope > .idsGrid-root');
  await expect(span).toHaveCSS('grid-column-start',isMobile?'span 1':'span 2');
  expect((await span.boundingBox()).width).toBeCloseTo((await preview('custom').boundingBox()).width,0);
  if (!isMobile) expect((await preview('custom').boundingBox()).width).toBeCloseTo((await preview('default').boundingBox()).width,0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(section.locator('pre').first()).toContainText('--ids-grid-breakpoint-sm: 20rem');
  await section.getByRole('link',{name:'Grid API'}).click();
  await expect(page.locator('#grid-api-title')).toBeFocused();
});
