const {test,expect} = require('@playwright/test');
const {resolve} = require('node:path');
const {buildSync} = require('../packages/react/node_modules/esbuild');

// Issue #117: Table draws a 1px frame on its scroll viewport and tints the column header.
// The frame takes no layout space and DataGrid draws its own border. Since #201 the side lines
// are opt-in, so these samples set showSideBorders; table-lines.spec.js covers the other combinations.
const fixture = buildSync({
  stdin:{resolveDir:resolve(__dirname,'../packages/react'),contents:`
    import {createElement as h} from 'react';
    import {createRoot} from 'react-dom/client';
    import {Table,TableContainer,TableHeader,TableBody,TableRow,TableHeaderCell,TableCell,DataGrid} from './dist/index.js';
    const head = ['프로젝트','담당','상태','금액'];
    function table(props, rows = 5) {
      return h(Table,props,
        h(TableHeader,null,h(TableRow,null,head.map(text=>h(TableHeaderCell,{key:text,scope:'col'},text)))),
        h(TableBody,null,Array.from({length:rows},(_,i)=>
          h(TableRow,{key:i,'data-selected':i===1?'true':undefined},head.map((text,n)=>h(TableCell,{key:n},text+' '+(i+1)))))));
    }
    const wide = {style:{width:720},showSideBorders:true};
    const columns = head.map((header,i)=>({id:'column-'+i,header,width:180,minWidth:100,accessor:()=>header}));
    const section = (id,child)=>h('section',{id,key:id},child);
    createRoot(document.querySelector('main')).render([
      section('plain',table(wide)),
      section('capped',table({...wide,maxHeight:150},12)),
      section('container',h(TableContainer,{label:'컨테이너'},table(wide))),
      section('nested',h(TableContainer,{label:'높이 제한'},table({...wide,maxHeight:150},12))),
      section('grid',h(DataGrid,{label:'목록',rows:[{id:'a'}],columns,getRowId:row=>row.id,searchable:false,pagination:false,showSideBorders:true})),
      section('sizes',['sm','md','lg'].map(size=>table({key:size,size,'data-size-case':size},2))),
    ]);
  `},bundle:true,write:false,
}).outputFiles[0].text;

async function mount(page,theme){
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${theme}"><head>
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <link rel="stylesheet" href="/packages/react/dist/styles.css">
    <style>body{margin:0;padding:8px;background:var(--ids-canvas)}main{width:min(470px, 92vw);display:grid;gap:16px;grid-template-columns:minmax(0,1fr)}
      section{display:grid;gap:8px;grid-template-columns:minmax(0,1fr)}*,*::before,*::after{transition:none !important}</style>
    </head><body><main></main></body></html>`);
  await page.addScriptTag({content:fixture});
  await expect(page.locator('#sizes table')).toHaveCount(3);
  await page.evaluate(()=>document.fonts.ready);
}

// Resolves tokens to the RGB a screenshot shows, and to the computed color string.
function tokens(page,names){
  return page.evaluate(names=>{
    const probe=document.createElement('span');
    document.body.append(probe);
    const context=new OffscreenCanvas(1,1).getContext('2d',{willReadFrequently:true});
    const result=Object.fromEntries(names.map(name=>{
      probe.style.color=`var(--ids-${name})`;
      const css=getComputedStyle(probe).color;
      context.clearRect(0,0,1,1);
      context.fillStyle=css;
      context.fillRect(0,0,1,1);
      return [name,{css,rgb:Array.from(context.getImageData(0,0,1,1).data).slice(0,3)}];
    }));
    probe.remove();
    return result;
  },names);
}

// RGB of viewport points, read from one screenshot with the page's own canvas.
async function pixels(page,points){
  const png=await page.screenshot({animations:'disabled',caret:'hide'});
  return page.evaluate(async({data,points})=>{
    const image=new Image();
    image.src=`data:image/png;base64,${data}`;
    await image.decode();
    const context=new OffscreenCanvas(image.width,image.height).getContext('2d');
    context.drawImage(image,0,0);
    return Object.fromEntries(Object.entries(points).map(([name,[x,y]])=>
      [name,Array.from(context.getImageData(Math.floor(x),Math.floor(y),1,1).data).slice(0,3)]));
  },{data:png.toString('base64'),points});
}
const near=(actual,expected)=>actual.every((channel,index)=>Math.abs(channel-expected[index])<=3);
function expectColors(actual,expected){
  for(const [name,color] of Object.entries(expected))
    expect(near(actual[name],color.rgb),`${name}: ${actual[name]} should be ${color.css}`).toBe(true);
}

// Rows of the frame box and the y of a header row, a plain row and the selected row.
const geometry=frame=>frame.evaluate(el=>{
  const box=el.getBoundingClientRect();
  const middle=node=>{const rect=node.getBoundingClientRect();return rect.top+rect.height/2;};
  const rows=[...el.querySelectorAll('tbody tr')];
  return {left:box.left,right:box.right,top:box.top,bottom:box.bottom,
    header:middle(el.querySelector('thead tr')),row:middle(rows[2]),selected:middle(rows[1])};
});

test('only the outer table frame follows the control radius @theme @mobile',async({page},info)=>{
  await mount(page,info.project.use.colorScheme);
  await page.locator('main').evaluate(el=>el.style.setProperty('--ids-control-radius','12px'));
  for(const id of ['plain','container']){
    await expect(page.locator(`#${id} .idsTable-scroll`)).toHaveCSS('border-radius','12px');
  }
  for(const id of ['capped','nested']){
    const frame=page.locator(`#${id} .idsTable-viewport`);
    await expect(frame).toHaveCSS('border-radius','12px');
    await expect(frame.locator('> .idsTable-scroll')).toHaveCSS('border-radius','0px');
    expect(await frame.evaluate(el=>getComputedStyle(el,'::after').borderRadius)).toBe('12px');
  }
  await expect(page.locator('#grid .idsDataGrid-root')).toHaveCSS('border-radius','12px');
  await expect(page.locator('#grid .idsDataGrid-viewport')).toHaveCSS('border-radius','0px');
  await expect(page.locator('#grid .idsDataGrid-scroll')).toHaveCSS('border-radius','0px');
});

test('the frame takes no layout space and appears once per table @theme @mobile',async({page},info)=>{
  await mount(page,info.project.use.colorScheme);
  const color=await tokens(page,['border','border-subtle','surface','text','text-secondary']);
  const box=locator=>locator.evaluate(el=>{
    const style=getComputedStyle(el), after=getComputedStyle(el,'::after'), before=getComputedStyle(el,'::before');
    return {
      borders:[style.borderTopWidth,style.borderRightWidth,style.borderBottomWidth,style.borderLeftWidth],
      padding:[style.paddingTop,style.paddingRight,style.paddingBottom,style.paddingLeft],
      outline:[style.outlineWidth,style.outlineStyle,style.outlineColor,style.outlineOffset],
      after:after.content==='none' ? null : [after.position,after.borderTopWidth,after.borderLeftWidth,after.borderTopColor,after.pointerEvents],
      before:before.content==='none' ? null : before.position,
      width:el.getBoundingClientRect().width, client:el.clientWidth,
    };
  });
  const none=['0px','0px','0px','0px'];
  const main=await page.locator('main').evaluate(el=>el.getBoundingClientRect().width);

  // Standalone and TableContainer viewports: an outline over the edge, no border or padding.
  for(const id of ['plain','container']){
    const scrolls=page.locator(`#${id} .idsTable-scroll`);
    await expect(scrolls).toHaveCount(1);
    const view=await box(scrolls);
    expect(view.borders).toEqual(none);
    expect(view.padding).toEqual(none);
    expect(view.outline).toEqual(['1px','solid',color.border.css,'-1px']);
    expect(view.width).toBeCloseTo(main,1);
    // The table starts at the viewport edge and keeps its own width.
    expect(await scrolls.evaluate(el=>{
      const table=el.querySelector('table').getBoundingClientRect(), own=el.getBoundingClientRect();
      return [table.left-own.left,table.top-own.top,table.width];
    })).toEqual([0,0,720]);
  }

  // A capped table frames the rows and both scrollbars from .idsTable-viewport; its scroll area has no outline.
  // A TableContainer around it leaves the frame to that viewport.
  for(const id of ['capped','nested']){
    const viewport=page.locator(`#${id} .idsTable-viewport`);
    await expect(viewport.locator('.idsTable-scrollbarVertical')).toBeVisible();
    const outer=await box(viewport);
    expect(outer.after).toEqual(['absolute','1px','1px',color.border.css,'none']);
    expect(outer.borders).toEqual(none);
    expect(outer.width).toBeCloseTo(main,1);
    for(const scroll of await page.locator(`#${id} .idsTable-scroll`).all())
      expect((await box(scroll)).outline.slice(0,1)).toEqual(['0px']);
    // The rows and the scrollbar column fill the frame exactly.
    expect(await viewport.evaluate(el=>
      el.querySelector(':scope > .idsTable-scroll').getBoundingClientRect().width+el.querySelector('.idsTable-scrollbarVertical').getBoundingClientRect().width
    )).toBeCloseTo(outer.width,1);
    // The ring layer exists only while the scroll area has keyboard focus.
    expect(outer.before).toBe(null);
  }

  // DataGrid keeps its own border: no outline, no frame layer, the same header tone.
  const grid=page.locator('#grid');
  expect((await box(grid.locator('.idsDataGrid-scroll'))).outline[0]).toBe('0px');
  const gridViewport=await box(grid.locator('.idsDataGrid-viewport'));
  expect([gridViewport.after,gridViewport.before]).toEqual([null,null]);
  // The grid viewport is not a positioned container, so visually hidden text inside it
  // (absolutely positioned) is not laid out against it and cannot grow its scroll area.
  await expect(grid.locator('.idsDataGrid-viewport')).toHaveCSS('position','static');
  await expect(page.locator('#capped .idsTable-viewport')).toHaveCSS('position','relative');
  expect(await grid.locator('.idsDataGrid-viewport').evaluate(el=>
    [...el.querySelectorAll('.idsDataGrid-visuallyHidden')].filter(node=>node.offsetParent===el).length)).toBe(0);
  for(const side of ['left','right']){
    await expect(grid.locator('.idsDataGrid-root')).toHaveCSS(`border-${side}-width`,'1px');
    await expect(grid.locator('.idsDataGrid-root')).toHaveCSS(`border-${side}-color`,color.border.css);
  }
  const gridHeader=grid.locator('thead th').first();
  await expect(gridHeader).toHaveCSS('color',color['text-secondary'].css);
  await expect(gridHeader).toHaveCSS('background-color',color.surface.css);

  // Column headers only: tinted background and primary text, weight 500, no lines between columns.
  const header=page.locator('#plain thead th').nth(1), cell=page.locator('#plain tbody td').nth(1);
  await expect(header).toHaveCSS('background-color',color.surface.css);
  await expect(header).toHaveCSS('color',color.text.css);
  await expect(header).toHaveCSS('font-weight','500');
  await expect(header).toHaveCSS('border-bottom-color',color.border.css);
  await expect(cell).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  await expect(cell).toHaveCSS('border-bottom-color',color['border-subtle'].css);
  for(const item of [header,cell]){
    await expect(item).toHaveCSS('border-left-style','none');
    await expect(item).toHaveCSS('border-right-style','none');
  }
  await expect(page.locator('#plain table')).toHaveCSS('border-radius','0px');

  // SM, MD and LG differ by their cell padding only: 4px, 8px and 12px above and below.
  const rows=await page.locator('#sizes table').evaluateAll(tables=>tables.map(table=>
    ['thead tr','tbody tr'].map(selector=>table.querySelector(selector).getBoundingClientRect().height)));
  for(const part of [0,1]){
    expect(rows[1][part]-rows[0][part]).toBeCloseTo(8,1);
    expect(rows[2][part]-rows[1][part]).toBeCloseTo(8,1);
  }
});

test('side lines stay on the visible edge above the header, shades and selected row @theme @mobile',async({page},info)=>{
  await mount(page,info.project.use.colorScheme);
  const color=await tokens(page,['border','surface','primary','focus']);

  for(const id of ['plain','container']){
    const view=page.locator(`#${id} .idsTable-scroll`);
    await view.scrollIntoViewIfNeeded();
    await page.mouse.move(0,0);
    const max=await view.evaluate(el=>el.scrollWidth-el.clientWidth);
    expect(max).toBeGreaterThan(100);

    // Start of the table: the selected row bar is whole, just inside the line.
    let at=await geometry(view);
    await expect(view).toHaveAttribute('data-scroll-end','true');
    let seen=await pixels(page,{
      leftHeader:[at.left,at.header],leftRow:[at.left,at.row],leftSelected:[at.left,at.selected],
      rightHeader:[at.right-1,at.header],rightRow:[at.right-1,at.row],
      headerSurface:[at.left+3,at.header],barStart:[at.left+1,at.selected],barEnd:[at.left+2,at.selected],afterBar:[at.left+4,at.selected],
    });
    expectColors(seen,{leftHeader:color.border,leftRow:color.border,leftSelected:color.border,rightHeader:color.border,rightRow:color.border,
      headerSurface:color.surface,barStart:color.primary,barEnd:color.primary});
    expect(near(seen.afterBar,color.primary.rgb)).toBe(false);

    // Scrolled to the middle and to the end: both lines stay on the viewport, above either shade.
    for(const offset of [Math.round(max/2),max]){
      await view.evaluate((el,x)=>el.scrollLeft=x,offset);
      await expect(view).toHaveAttribute('data-scroll-start','true');
      const moved=await geometry(view);
      expect([moved.left,moved.right]).toEqual([at.left,at.right]);
      seen=await pixels(page,{leftHeader:[at.left,at.header],leftRow:[at.left,at.row],leftSelected:[at.left,at.selected],
        rightHeader:[at.right-1,at.header],rightRow:[at.right-1,at.row]});
      expectColors(seen,{leftHeader:color.border,leftRow:color.border,leftSelected:color.border,rightHeader:color.border,rightRow:color.border});
    }

    // Keyboard focus replaces the line with the 2px ring, over the header background too.
    await view.evaluate(el=>el.scrollLeft=0);
    await view.focus();
    expect(await view.evaluate(el=>el.matches(':focus-visible'))).toBe(true);
    at=await geometry(view);
    seen=await pixels(page,{ringOuter:[at.left,at.header],ringInner:[at.left+1,at.header],ringTop:[at.left+40,at.top],ringRow:[at.left,at.row],ringEnd:[at.right-1,at.header]});
    expectColors(seen,{ringOuter:color.focus,ringInner:color.focus,ringTop:color.focus,ringRow:color.focus,ringEnd:color.focus});
    await view.blur();
  }
});

test('a capped table keeps one frame around the pinned header and the scrollbars @theme @mobile',async({page},info)=>{
  await mount(page,info.project.use.colorScheme);
  const color=await tokens(page,['border','surface','focus']);

  for(const id of ['capped','nested']){
    const viewport=page.locator(`#${id} .idsTable-viewport`), view=viewport.locator(':scope > .idsTable-scroll');
    await viewport.scrollIntoViewIfNeeded();
    await page.mouse.move(0,0);
    await expect(viewport.locator('.idsTable-scrollbarVertical')).toBeVisible();
    // Rows move under the pinned header; the frame and header stay.
    await view.evaluate(el=>{el.scrollTop=40;el.scrollLeft=60;});
    await expect(view).toHaveAttribute('data-scroll-start','true');
    const at=await geometry(viewport);
    const header=await viewport.locator('thead tr').evaluate(el=>{const rect=el.getBoundingClientRect();return rect.top+rect.height/2;});
    const middle=(at.top+at.bottom)/2;
    const corner=await viewport.locator('.idsTable-scrollbarHeader').evaluate(el=>{
      const rect=el.getBoundingClientRect();
      return [rect.left+rect.width/2,rect.top+rect.height/2];
    });
    expect(header).toBeLessThan(at.top+60);

    let seen=await pixels(page,{
      leftHeader:[at.left,header],leftRow:[at.left,middle],rightHeader:[at.right-1,header],rightRow:[at.right-1,middle],
      top:[at.left+40,at.top],topCorner:[at.right-4,at.top],bottom:[at.left+40,at.bottom-1],aboveScrollbar:corner,
    });
    expectColors(seen,{leftHeader:color.border,leftRow:color.border,rightHeader:color.border,rightRow:color.border,
      top:color.border,topCorner:color.border,bottom:color.border,aboveScrollbar:color.surface});

    // The ring of the scroll area shows over the pinned header and the frame; the scrollbar column keeps the frame.
    await view.focus();
    expect(await view.evaluate(el=>el.matches(':focus-visible'))).toBe(true);
    seen=await pixels(page,{ringOuter:[at.left,header],ringInner:[at.left+1,header],ringTop:[at.left+40,at.top],ringRow:[at.left,middle],frame:[at.right-1,middle]});
    expectColors(seen,{ringOuter:color.focus,ringInner:color.focus,ringTop:color.focus,ringRow:color.focus,frame:color.border});
    await view.blur();
    // Neither layer changes the size of the viewport.
    const after=await geometry(viewport);
    expect([after.left,after.right,after.top,after.bottom]).toEqual([at.left,at.right,at.top,at.bottom]);
  }
});
