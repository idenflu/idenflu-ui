const {test,expect} = require('@playwright/test');
const {resolve} = require('node:path');
const {buildSync} = require('../packages/react/node_modules/esbuild');

const fixture = buildSync({
  stdin:{resolveDir:resolve(__dirname,'../packages/react'),contents:`
    import {createElement as h} from 'react';
    import {createRoot} from 'react-dom/client';
    import {Table,TableContainer,TableBody,TableRow,TableCell,DataGrid} from './dist/index.js';
    function table(maxHeight, showSideBorders) {
      return h(Table,{maxHeight,showSideBorders,style:{width:720}},h(TableBody,null,
        Array.from({length:5},(_,i)=>h(TableRow,{key:i},[1,2,3,4].map(n=>
          h(TableCell,{key:n},h('button',null,'항목 '+n)))))));
    }
    const columns = ['이름','분류','시작일','만료일'].map((header,i)=>({
      id:'column-'+i,header,width:180,minWidth:100,accessor:row=>header,pinned:i===0?'start':i===3?'end':undefined,
    }));
    createRoot(document.querySelector('main')).render(h('div',null,
      table(),table(110,true),h(TableContainer,{label:'컨테이너'},table(undefined,true)),
      h(DataGrid,{label:'목록',rows:[{id:'a'}],columns,getRowId:r=>r.id,searchable:false,pagination:false,resizable:true})));
  `},bundle:true,write:false,
}).outputFiles[0].text;

async function mount(page,theme){
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${theme}"><head>
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <link rel="stylesheet" href="/packages/react/dist/styles.css">
    <style>body{margin:0;background:var(--ids-canvas)}main{width:min(470px, 92vw)}main>div{display:grid;gap:8px;grid-template-columns:minmax(0,1fr)}</style>
    </head><body><main></main></body></html>`);
  await page.addScriptTag({content:fixture});
  const views=page.locator('.idsTable-scroll');
  await expect(views).toHaveCount(4);
  return views;
}
const edges = async view => view.evaluate(el=>['start','end'].map(side=>el.hasAttribute('data-scroll-'+side)));
const shift = (view, offset)=>view.evaluate((el,x)=>el.scrollLeft=x,offset);
// With showSideBorders, Table draws 1px side lines over the viewport edge and the shades start inside them (#117, #201).
const frameWidth = view=>view.evaluate(el=>parseFloat(getComputedStyle(el).getPropertyValue('--_ids-table-frame-width'))||0);
const shade = (view,pseudo)=>view.evaluate((el,pseudo)=>{
  const style=getComputedStyle(el,pseudo);
  return {left:parseFloat(style.insetInlineStart),paint:style.backgroundImage,content:style.content,
    duration:style.transitionDuration,events:style.pointerEvents, width:parseFloat(style.width)};
},pseudo);

test('table and grid shades follow actual overflow, direction, resize and forced colors @mobile @theme',async({page},info)=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  const views=await mount(page,info.project.use.colorScheme);
  for(const direction of [1,-1]){
    await page.locator('main').evaluate((el,d)=>el.dir=d===1?'ltr':'rtl',direction);
    for(const view of await views.all()){
      await shift(view,0);
      await expect.poll(()=>edges(view)).toEqual([false,true]);
      const end=await shade(view,'::after');
      expect(end.paint).toContain('linear-gradient');
      expect(end.width).toBe(32);
      expect(end.events).toBe('none');
      expect(end.duration).toBe('0s');
      const width=await view.evaluate(el=>el.clientWidth);
      const frame=await frameWidth(view);
      expect(frame).toBe(await view.evaluate(el=>el.querySelector('.idsTable-sideBorders')) ? 1 : 0);
      const pinnedEnd=await view.locator('tbody [data-pinned="end"]').evaluateAll(cells=>
        cells[0] && getComputedStyle(cells[0]).position==='sticky' ? cells[0].getBoundingClientRect().width : 0);
      expect(end.left+end.width).toBeCloseTo(width-Math.max(pinnedEnd,frame),0);
      expect(await view.evaluate(el=>parseFloat(getComputedStyle(el).scrollPaddingInlineEnd))).toBe(pinnedEnd+end.width+2);
      await shift(view,direction*100);
      await expect.poll(()=>edges(view)).toEqual([true,true]);
      const start=await shade(view,'::before');
      expect(start.paint).toContain('linear-gradient');
      expect(start.width).toBe(end.width);
      const sticky=await view.locator('tbody .idsDataGrid-pinned').first().evaluateAll(cells=>
        cells[0] && getComputedStyle(cells[0]).position==='sticky' ? cells[0].getBoundingClientRect().width : 0);
      expect(start.left).toBeCloseTo(Math.max(sticky,frame),0);
      // Reserve the 2px ring only while keyboard focus is visible. The scroll
      // position, content size and padding for keyboard targets must stay stable.
      const metrics=()=>view.evaluate(el=>[el.scrollLeft,el.scrollWidth,el.scrollHeight,
        getComputedStyle(el).scrollPaddingInlineStart,getComputedStyle(el).scrollPaddingInlineEnd]);
      const before=await metrics();
      await view.focus();
      expect(await view.evaluate(el=>el.matches(':focus-visible'))).toBe(true);
      const focusedEnd=await shade(view,'::after');
      expect(focusedEnd.left+focusedEnd.width).toBeCloseTo(width-Math.max(pinnedEnd,2),0);
      expect((await shade(view,'::before')).left).toBeCloseTo(sticky||2,0);
      expect(await metrics()).toEqual(before);
      await view.blur();
      const blurredEnd=await shade(view,'::after');
      expect(blurredEnd.left+blurredEnd.width).toBeCloseTo(width-Math.max(pinnedEnd,frame),0);
      expect((await shade(view,'::before')).left).toBeCloseTo(Math.max(sticky,frame),0);
      expect(await metrics()).toEqual(before);
      const max=await view.evaluate(el=>el.scrollWidth-el.clientWidth);
      await shift(view,direction*(max-1));
      await expect.poll(()=>edges(view)).toEqual([true,false]);
      await shift(view,0);
      await expect.poll(()=>edges(view)).toEqual([false,true]);
    }
  }
  await page.locator('main').evaluate(el=>{el.dir='ltr';el.style.width='1050px';});
  for(const view of await views.all()) await expect.poll(()=>edges(view)).toEqual([false,false]);
  await page.locator('main').evaluate(el=>el.style.width='288px');
  await page.emulateMedia({forcedColors:'active'});
  for(const view of await views.all()){
    await expect.poll(()=>edges(view)).toEqual([false,true]);
    expect((await shade(view,'::after')).content).toBe('none');
    await shift(view,10000);
    await expect.poll(()=>edges(view)).toEqual([true,false]);
  }
});

test('both edges fade to white in light areas and black in dark areas, including nested themes', async({page})=>{
  const views=await mount(page,'light');
  const gradients=async()=>{
    const found=[];
    for(const view of await views.all()){
      await shift(view,100);
      await expect.poll(()=>edges(view)).toEqual([true,true]);
      for(const pseudo of ['::before','::after']) found.push((await shade(view,pseudo)).paint);
    }
    return new Set(found);
  };
  const fade=rgba=>new Set([`linear-gradient(to right, rgba(${rgba}) 8px, rgba(0, 0, 0, 0))`]);
  const light=fade('255, 255, 255, 0.36');
  const dark=fade('0, 0, 0, 0.32');
  expect(await gradients()).toEqual(light);
  await page.locator('main').evaluate(el=>el.dataset.theme='dark');
  expect(await gradients()).toEqual(dark);
  await page.locator('main > div').evaluate(el=>el.dataset.theme='light');
  expect(await gradients()).toEqual(light);
  await page.locator('main > div').evaluate(el=>delete el.dataset.theme);
  await page.locator('main').evaluate(el=>delete el.dataset.theme);
  // An app can also mark only the scroll area itself as dark.
  await views.first().evaluate(el=>el.dataset.theme='dark');
  expect((await shade(views.first(),'::after')).paint).toContain('rgba(0, 0, 0, 0.32)');

  // Text must keep 4.5:1 contrast at the strongest point of the fade.
  const contrast=await page.evaluate(()=>{
    const canvas=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    const luminance=(layers)=>{
      canvas.clearRect(0,0,1,1);
      for(const color of layers){ canvas.fillStyle=color; canvas.fillRect(0,0,1,1); }
      const [r,g,b]=[...canvas.getImageData(0,0,1,1).data].slice(0,3).map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4);
      return .2126*r+.7152*g+.0722*b;
    };
    return ['light','dark'].map(theme=>{
      const area=document.createElement('div');
      area.dataset.theme=theme;
      area.innerHTML='<div class="idsTable-scroll"><i style="color:var(--ids-text);background:var(--ids-canvas)"></i><i style="color:var(--ids-text);background:var(--ids-surface-selected)"></i></div>';
      document.body.append(area);
      const fade=getComputedStyle(area.firstChild).getPropertyValue('--_ids-table-scroll-fade');
      const ratios=[...area.querySelectorAll('i')].map(cell=>{
        const {color,backgroundColor}=getComputedStyle(cell);
        const [low,high]=[luminance([backgroundColor,color,fade]),luminance([backgroundColor,fade])].sort((a,b)=>a-b);
        return (high+.05)/(low+.05);
      });
      area.remove();
      return Math.min(...ratios);
    });
  });
  for(const ratio of contrast) expect(ratio).toBeGreaterThanOrEqual(4.5);
});

test('keyboard navigation and touch can reach the last column @mobile',async({page,isMobile})=>{
  const views=await mount(page,'light');
  const table=views.first();
  await table.focus();
  for(let i=0;i<4;i++) await page.keyboard.press('Tab');
  const last=table.getByRole('button',{name:'항목 4'}).first();
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport({ratio:1});
  if(!isMobile) return;
  const client=await page.context().newCDPSession(page);
  for(const view of await views.all()){
    await view.scrollIntoViewIfNeeded();
    await shift(view,0);
    await expect.poll(()=>edges(view)).toEqual([false,true]);
    const {x,y,width,height}=await view.boundingBox();
    const touch=(type,offset)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+width*offset,y:y+height/2}]});
    for(let i=0;i<5 && (await edges(view))[1];i++){
      await touch('touchStart',.9);
      for(let j=8;j>=1;j--) await touch('touchMove',j/10);
      await touch('touchEnd');
    }
    await expect.poll(()=>edges(view)).toEqual([true,false]);
  }
});
