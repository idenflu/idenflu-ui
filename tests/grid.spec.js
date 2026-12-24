const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');
const { addPackageStyles } = require('./package-styles.cjs');

// The published entry and stylesheet, without the docs shell or its layout CSS.
let bundle;
test.beforeAll(() => {
  bundle = buildSync({stdin:{resolveDir:resolve(__dirname,'../packages/react'), loader:'tsx',contents:`
    import * as React from 'react';
    import {createRoot} from 'react-dom/client';
    import {Grid} from './dist/index.js';
    const scales = {xs:1, sm:2, md:3, lg:4, xl:5};
    const tokens = {xs:'space-03', md:'space-04'};
    const lengths = {xs:'var(--ids-space-03)', md:'var(--ids-space-04)'};
    createRoot(document.querySelector('main')).render(<React.StrictMode>
      <Grid id="grid" container columns={scales} gap={12} paddingInline={10} border="2px solid" boxSizing="border-box">
        <Grid id="item" size={scales} rowSpan={{xs:1,md:2}}><input defaultValue="프로젝트" /></Grid>
        <Grid id="clamp" size={10}>기간</Grid>
        <Grid id="full" size="full">전체</Grid>
        <Grid id="inner" container columns={{xs:1,sm:2,md:3}} size={{xs:1,md:2}} gap={0}>
          <Grid id="innerItem" size={{xs:1,sm:2}}>안쪽</Grid>
        </Grid>
      </Grid>
      <Grid id="ratio" container gap={12}>
        <Grid size={{xs:12,md:6}}>A</Grid><Grid size={{xs:12,md:3}}>B</Grid><Grid size={{xs:12,md:3}}>C</Grid>
      </Grid>
      <Grid id="token" container gap="space-03" />
      <Grid id="css" container gap="var(--ids-space-03)" />
      <Grid id="fixed" container gap={12} />
      <Grid id="axis" container gap="1rem" rowGap={{sm:'space-03',lg:20}} columnGap={{md:'1.5rem'}} />
      <Grid id="axisToken" container rowGap="space-03" columnGap="space-04" />
      <Grid id="axisCss" container rowGap="var(--ids-space-03)" columnGap="var(--ids-space-04)" />
      <Grid id="responsiveToken" container gap={tokens} />
      <Grid id="responsiveCss" container gap={lengths} />
      <Grid id="responsiveAxes" container rowGap={tokens} columnGap={tokens} />
      <Grid id="responsiveAxesCss" container rowGap={lengths} columnGap={lengths} />
      <div id="scope"><Grid id="custom" container columns={scales} height={48}>
        <Grid size={scales}>영역</Grid>
      </Grid></div>
      <Grid id="sibling" container columns={scales} height={48}/>
    </React.StrictMode>);
  `},bundle:true,write:false,format:'iife',platform:'browser'}).outputFiles[0].text;
});

const width = (page, value) => page.locator('main').evaluate((el,w) => { el.style.width = w+'px'; },value);
const columns = grid => grid.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
const count = (page, id, n) => expect.poll(() => columns(page.locator('#'+id))).toBe(n);

test.beforeEach(async ({page}) => {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent('<!doctype html><html lang="ko"><body><main style="width:344px"></main></body></html>');
  await addPackageStyles(page);
  await page.evaluate(() => { document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; });
  await page.addScriptTag({content:bundle});
  await expect(page.locator('#grid')).toHaveCSS('display','grid');
});

test('the content box drives spans, nested containers and full rows without replacing inputs @theme', async ({page}) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const input = page.locator('#item input');
  await input.fill('입력 중');
  const original = await input.elementHandle();
  const grid = page.locator('#grid');
  for (const [content,n] of [[320,1],[415.75,1],[416,2],[639.75,2],[640,3],[959.75,3],[960,4],[1279.75,4],[1280,5],[640,3],[320,1]]) {
    await width(page,content+24);
    await count(page,'grid',n);
    await expect(page.locator('#item')).toHaveCSS('grid-column-start','span '+n);
    await expect(page.locator('#item')).toHaveCSS('grid-row-start','span '+(n>=3?2:1));
    for (const id of ['item','clamp','full']) expect((await page.locator('#'+id).boundingBox()).width).toBeCloseTo(content,0);
    const inner = page.locator('#inner');
    const innerWidth = (await inner.boundingBox()).width;
    const span = n>=3?2:1;
    expect(innerWidth).toBeCloseTo((content+12)*span/n-12,0);
    const innerColumns = innerWidth>=640?3:innerWidth>=416?2:1;
    await count(page,'inner',innerColumns);
    await expect(page.locator('#innerItem')).toHaveCSS('grid-column-start','span '+Math.min(innerColumns,2));
    expect(await grid.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('입력 중');
    expect(await input.evaluate((el,before)=>el===before,original)).toBe(true);
  }
  await width(page,640);
  await count(page,'ratio',12);
  const cells = page.locator('#ratio > *');
  await expect(cells.first()).toHaveCSS('grid-column-start','span 6');
  for (const [index,span] of [[0,6],[1,3],[2,3]]) {
    expect((await cells.nth(index).boundingBox()).width).toBeCloseTo(652*span/12-12,0);
  }
  expect(errors).toEqual([]);
});

test('token and variable gaps scale together, pixel gaps and axis overrides remain independent @theme', async ({page}) => {
  for (const unit of [4,8]) {
    await page.evaluate(value => document.documentElement.style.setProperty('--ids-space-unit',value+'px'),unit);
    for (const w of [320,416,640,960]) {
      await width(page,w);
      for (const id of ['token','css']) await expect(page.locator('#'+id)).toHaveCSS('gap',3*unit+'px');
      for (const id of ['axisToken','axisCss']) {
        await expect(page.locator('#'+id)).toHaveCSS('row-gap',3*unit+'px');
        await expect(page.locator('#'+id)).toHaveCSS('column-gap',4*unit+'px');
      }
      for (const id of ['responsiveToken','responsiveCss','responsiveAxes','responsiveAxesCss']) {
        await expect(page.locator('#'+id)).toHaveCSS('gap',(w<640?3:4)*unit+'px');
      }
      await expect(page.locator('#fixed')).toHaveCSS('gap','12px');
      await expect(page.locator('#axis')).toHaveCSS('row-gap',(w>=960?20:w>=416?3*unit:16)+'px');
      await expect(page.locator('#axis')).toHaveCSS('column-gap',w>=640?'24px':'16px');
    }
  }
});

test('root and scoped breakpoint overrides react at constant width and height @theme', async ({page}) => {
  await width(page,450);
  await count(page,'custom',2);
  await page.evaluate(() => document.documentElement.style.fontSize = '20px');
  await count(page,'custom',1);
  await page.evaluate(() => document.documentElement.style.setProperty('--ids-grid-breakpoint-sm','420px'));
  await count(page,'custom',2);
  await count(page,'sibling',2);
  await page.addStyleTag({content:'.wide { --ids-grid-breakpoint-sm: 24rem; --ids-grid-breakpoint-md: 30rem; --ids-grid-breakpoint-lg: 40rem; --ids-grid-breakpoint-xl: 48rem; }'});
  await page.locator('#scope').evaluate(el=>el.classList.add('wide'));
  await count(page,'custom',1);
  await count(page,'sibling',2);
  for (const [w,n] of [[480,2],[600,3],[800,4],[960,5]]) {
    await width(page,w);
    await count(page,'custom',n);
    await expect(page.locator('#custom > div')).toHaveCSS('grid-column-start','span '+n);
  }
  await page.locator('#scope').evaluate(el=>el.style.setProperty('--ids-grid-breakpoint-sm','900px'));
  await count(page,'custom',3);
  await page.locator('#scope').evaluate(el=>el.style.setProperty('--ids-grid-breakpoint-sm','invalid'));
  await count(page,'custom',5);
});
