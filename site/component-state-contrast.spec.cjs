const {test,expect}=require('@playwright/test');
const {packageStyleLinks}=require('../tests/package-styles.cjs');

// #86: the docs settings report the contrast of representative component states with the colors
// the current theme paints, without changing any chosen color.
const storageKey='idenflu-ui-preferences-v1';
const sampleCount=19;

async function openSettings(page) {
  await page.getByRole('button',{name:'화면 조정',exact:true}).click();
  await expect(page.locator('#site-settings-dialog')).toBeVisible();
}
async function closeSettings(page) {
  await page.getByRole('button',{name:'화면 조정 닫기',exact:true}).click();
  await expect(page.locator('#site-settings-dialog')).toBeHidden();
}
async function selectTheme(page,label) {
  const button=page.getByRole('button',{name:label,exact:true});
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed','true');
}
async function changeHex(page,label,value) {
  const field=page.getByRole('textbox',{name:`${label} HEX`,exact:true});
  await field.fill(value);
  await field.press('Enter');
}
async function openReport(page) {
  const details=page.locator('.site-preferences-component-contrast');
  await expect(details).toBeVisible();
  if(!await details.evaluate(element=>element.open)) await details.locator('summary').click();
  await expect(details).toHaveJSProperty('open',true);
  return details;
}
const row=(page,id)=>page.locator(`.site-preferences-contrast-table tr[data-contrast-id="${id}"]`);
const readRows=page=>page.locator('.site-preferences-contrast-table tbody tr').evaluateAll(rows=>Object.fromEntries(rows.map(row=>[row.dataset.contrastId,{
  status:row.dataset.status,
  foreground:row.dataset.foreground,
  background:row.dataset.background,
  ratio:row.dataset.ratio==='' ? null : Number(row.dataset.ratio),
  text:row.textContent,
}])));
const status=page=>page.locator('#site-color-contrast');
const occurrences=(text,part)=>text.split(part).length-1;

const luminance=hex=>[1,3,5].map(index=>parseInt(hex.slice(index,index+2),16)/255)
  .map(value=>value<=0.04045 ? value/12.92 : ((value+0.055)/1.055)**2.4)
  .reduce((sum,value,index)=>sum+value*[0.2126,0.7152,0.0722][index],0);
const ratioOf=(first,second)=>{
  const [light,dark]=[luminance(first),luminance(second)].sort((a,b)=>b-a);
  return (light+0.05)/(dark+0.05);
};

// Runs inside the standalone example. It paints colors the way the report does: the element's
// background over its ancestors until an opaque one, and the visible progress fill over its track.
function readStandalone({id,mode}) {
  const parse=value=>{
    const text=String(value||'').trim();
    let match=/^rgba?\(([^)]+)\)$/i.exec(text);
    if(match) {
      const parts=match[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return [parts[0],parts[1],parts[2],parts.length>3 ? parts[3] : 1];
    }
    match=/^color\(srgb ([^)]+)\)$/i.exec(text);
    if(match) {
      const parts=match[1].split(/[\s/]+/).filter(Boolean).map(Number);
      return [parts[0]*255,parts[1]*255,parts[2]*255,parts.length>3 ? parts[3] : 1];
    }
    return null;
  };
  const over=(front,back)=>[0,1,2].map(index=>front[index]*front[3]+back[index]*(1-front[3])).concat(1);
  const painted=node=>{
    const layers=[];
    for(let current=node;current;current=current.parentElement) {
      const layer=parse(getComputedStyle(current).backgroundColor);
      if(!layer) return null;
      if(layer[3]>0) layers.push(layer);
      if(layer[3]>=1) break;
    }
    if(!layers.length || layers[layers.length-1][3]<1) return null;
    return layers.reduceRight((under,layer)=>over(layer,under));
  };
  const hex=color=>color ? '#'+color.slice(0,3).map(value=>Math.round(value).toString(16).padStart(2,'0')).join('').toUpperCase() : '';
  const element=document.getElementById(id);
  const style=getComputedStyle(element);
  const sides=()=>[hex(painted(element)),hex(painted(element.closest('.site-contrast-field').parentElement))];
  if(mode==='label') {
    const background=painted(element), foreground=parse(style.color);
    return {foreground:hex(foreground[3]<1 ? over(foreground,background) : foreground),background:hex(background)};
  }
  if(mode==='ring') return {foreground:hex(parse((/^(rgba?\([^)]*\)|color\([^)]*\))/i.exec(style.boxShadow)||[])[1])),backgrounds:sides()};
  if(mode==='border') return {foreground:hex(parse(style.borderTopColor)),backgrounds:sides()};
  const fill=style.backgroundImage.match(/rgba?\([^)]+\)|color\([^)]+\)/i);
  return {foreground:hex(parse(fill?.[0])),background:hex(painted(mode==='track' ? element : element.parentElement))};
}

/**
 * Builds a standalone page from the package styles and the CSS the settings copy, then hovers,
 * presses and focuses real controls in it.
 */
async function measureStandalone(page,theme) {
  // Keep the actual package markup before closing the dialog unmounts the samples.
  const samples=await page.locator('.site-contrast-samples').evaluate(root=>{
    const controls=[
      ['primary','button-primary-hover'],['danger','button-danger-hover'],['outline','button-outline-hover'],
      ['group','group-primary-hover','.site-preview-group'],
      ['field','field-focus','.site-contrast-field'],['error','field-error','.site-contrast-field'],
      ['progress','progress-primary-track'],
    ];
    return controls.map(([id,name,wrapper])=>{
      const selector=`[data-contrast="${name}"]`;
      const element=root.querySelector(selector);
      const sample=(wrapper ? element.closest(wrapper) : element).cloneNode(true);
      const target=wrapper ? sample.querySelector(selector) : sample;
      target.id=id;
      if(id==='group') sample.querySelector('[data-contrast="group-danger-hover"]').id='group-danger';
      for(const control of [sample,...sample.querySelectorAll('button,input')])
        control.classList.remove('site-state-preview-hover','site-state-preview-pressed','site-state-preview-focus');
      return sample.outerHTML;
    }).join('');
  });
  await closeSettings(page);
  await page.evaluate(async ({links,theme,samples})=>{
    const frame=document.createElement('iframe');
    frame.id='standalone-contrast';
    frame.name='standalone-contrast';
    frame.style.cssText='position:fixed;left:0;top:0;width:480px;height:560px;border:0;z-index:2147483647';
    const loaded=new Promise(resolve=>frame.addEventListener('load',resolve,{once:true}));
    frame.srcdoc=`<!doctype html><html lang="ko" data-theme="${theme}"><head>${links}<style>${window.IdenfluPreferences.cssText()}
      * { transition: none !important; }</style></head>
      <body style="margin:0;padding:24px;display:grid;gap:12px;justify-items:start;background:var(--ids-canvas)">
        ${samples}
      </body></html>`;
    document.body.append(frame);
    await loaded;
    for(const link of frame.contentDocument.querySelectorAll('link[rel="stylesheet"]')) {
      if(!link.sheet?.cssRules.length) throw new Error(`Package stylesheet did not load: ${link.href}`);
    }
  },{links:packageStyleLinks,theme,samples});
  const frame=page.frame('standalone-contrast');
  const read=(id,mode)=>frame.evaluate(readStandalone,{id,mode});
  const away=()=>page.mouse.move(470,550);
  const result={};
  for(const [id,key] of [
    ['primary','button-primary'],['danger','button-danger'],['outline','button-outline'],
    ['group','group-primary'],['group-danger','group-danger'],
  ]) {
    await away();
    await frame.locator(`#${id}`).hover();
    result[`${key}-hover`]=await read(id,'label');
    await page.mouse.down();
    result[`${key}-pressed`]=await read(id,'label');
    await page.mouse.up();
  }
  await away();
  await frame.locator('#field').focus();
  await expect.poll(()=>frame.locator('#field').evaluate(element=>element.matches(':focus-visible'))).toBe(true);
  result['field-focus']=await read('field','ring');
  result['field-error']=await read('error','border');
  result['progress-primary-track']=await read('progress','track');
  result['progress-primary-canvas']=await read('progress','canvas');
  await page.evaluate(()=>document.getElementById('standalone-contrast').remove());
  return result;
}

/** The report shows what a standalone page with the copied CSS paints in real interaction. */
async function expectStandaloneMatch(page,theme,name) {
  await openReport(page);
  await expect(page.locator('.site-preferences-component-contrast')).toHaveAttribute('data-measured-theme',theme);
  const rows=await readRows(page);
  const standalone=await measureStandalone(page,theme);
  for(const id of Object.keys(standalone)) {
    if(id==='field-focus'||id==='field-error') continue;
    expect({foreground:rows[id].foreground,background:rows[id].background},`${name} ${id}`).toEqual(standalone[id]);
    expect(rows[id].ratio,`${name} ${id} ratio`).toBeCloseTo(ratioOf(standalone[id].foreground,standalone[id].background),1);
  }
  for(const id of ['field-focus','field-error']) {
    expect(rows[id].foreground,`${name} ${id}`).toBe(standalone[id].foreground);
    expect(standalone[id].backgrounds,`${name} ${id} background`).toContain(rows[id].background);
  }
  await openSettings(page);
  await openReport(page);
  return rows;
}

test.beforeEach(async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/index.html#/foundations/colors');
  await expect(page.locator('[data-route="foundations/colors"]')).toBeVisible();
  await openSettings(page);
  await selectTheme(page,'라이트');
});

test('default colors pass every measured state in both themes and match a standalone page',async({page})=>{
  for(const [label,theme] of [['라이트','light'],['다크','dark']]) {
    await selectTheme(page,label);
    const details=await openReport(page);
    await expect(details).toHaveAttribute('data-measured-theme',theme);
    await expect(details.locator('summary')).toContainText(`${label} · 통과 ${sampleCount-1} · 미달 0 · 측정 불가 0 · 예외 1`);
    await expect(page.getByRole('table',{name:`컴포넌트 상태별 대비, ${label} 테마`,exact:true})).toBeVisible();
    const rows=await readRows(page);
    expect(Object.keys(rows)).toHaveLength(sampleCount);
    for(const [id,result] of Object.entries(rows)) {
      if(id==='button-disabled') continue;
      expect(result.status,`${theme} ${id}`).toBe('pass');
      expect(result.foreground,`${theme} ${id}`).toMatch(/^#[0-9A-F]{6}$/);
      expect(result.background,`${theme} ${id}`).toMatch(/^#[0-9A-F]{6}$/);
    }
    // The disabled label is an exception, reported apart and never counted as a pass.
    expect(rows['button-disabled'].status).toBe('exempt');
    expect(rows['button-disabled'].text).toContain('예외 · WCAG 1.4.3은 비활성 컨트롤의 글자를 대비 기준에서 제외합니다.');
    // Text and meaningful boundaries keep separate criteria.
    expect(rows['button-primary-hover'].text).toContain('일반 글자 4.5:1');
    expect(rows['field-focus'].text).toContain('의미 있는 경계 3:1');
    expect(rows['progress-primary-track'].text).toContain('채움');
    await expect(status(page)).not.toContainText('컴포넌트 상태');
    await expectStandaloneMatch(page,theme,`${theme} default`);
  }
});

test('problematic colors are reported per state with their pairs and announced once',async({page})=>{
  // Only a filled Button uses the corrected on-fill label. Outline and grouped actions
  // draw the selected accent on their own surfaces, including the pressed accent.
  await changeHex(page,'Primary','#ffeb3b');
  const details=await openReport(page);
  await expect(row(page,'progress-primary-track')).toHaveAttribute('data-status','fail');
  let rows=await readRows(page);
  expect(rows['progress-primary-track']).toMatchObject({foreground:'#FFEB3B',background:'#CFCFCF'});
  expect(rows['progress-primary-track'].ratio).toBeLessThan(3);
  expect(rows['progress-primary-track'].text).toContain('의미 있는 경계 3:1');
  expect(rows['progress-primary-track'].text).toMatch(/1\.\d\d:1/);
  expect(rows['button-outline-hover']).toMatchObject({status:'fail',foreground:'#FFEB3B'});
  expect(rows['button-outline-hover'].text).toContain('일반 글자 4.5:1');
  expect(rows['field-focus']).toMatchObject({status:'fail',foreground:'#FFEB3B',background:'#FFFFFF'});
  expect(rows['group-primary-hover']).toMatchObject({status:'fail',foreground:'#FFEB3B',background:'#E8E8E8'});
  expect(rows['group-primary-pressed']).toMatchObject({status:'fail',foreground:'#BBAD32',background:'#DCDCDC'});
  for(const id of ['button-primary-hover','button-primary-pressed','progress-track','progress-canvas'])
    expect(rows[id].status,id).toBe('pass');
  // The same yellow on the white Canvas is already the 링크 / 배경 warning.
  for(const id of ['progress-primary-canvas','field-focus']) {
    expect(rows[id].status,id).toBe('fail');
    expect(rows[id].text,id).toContain('‘링크 / 배경’ 경고와 같은 색 조합');
  }
  await expect(details.locator('summary')).toContainText('예외 1');
  const announced=await status(page).textContent();
  expect(announced).toContain('링크 / 배경');
  expect(announced).toContain('컴포넌트 상태의 대비가 기준보다 낮은 조합이 있습니다.');
  expect(occurrences(announced,'Progress primary 채움 / 트랙')).toBe(1);
  expect(occurrences(announced,'Button primary 외곽선 호버')).toBe(1);
  expect(occurrences(announced,'ButtonGroup primary 호버')).toBe(1);
  expect(occurrences(announced,'ButtonGroup primary 눌림')).toBe(1);
  expect(announced).not.toContain('Progress primary 채움 / 배경');
  expect(announced).not.toContain('TextField 포커스 링');
  expect(occurrences(announced,'컴포넌트 상태의 대비가 기준보다 낮은 조합이 있습니다.')).toBe(1);
  // The report never moves a chosen color.
  expect(await page.evaluate(()=>window.IdenfluPreferences.get().colors)).toEqual({light:{'--ids-primary':'#ffeb3b'}});
  await expect(page.getByRole('textbox',{name:'Primary HEX',exact:true})).toHaveValue('#ffeb3b');
  await expectStandaloneMatch(page,'light','light Primary #ffeb3b');

  // Light Danger keeps the chosen error boundary while the filled button uses its corrected colors.
  await changeHex(page,'Danger','#ff99aa');
  await expect(row(page,'field-error')).toHaveAttribute('data-status','fail');
  rows=await readRows(page);
  expect(rows['field-error']).toMatchObject({foreground:'#FF99AA',background:'#FFFFFF'});
  expect(rows['field-error'].ratio).toBeLessThan(3);
  expect(rows['field-error'].text).not.toContain('경고와 같은 색 조합');
  await expect(status(page)).toContainText('TextField 오류 테두리');
  await expectStandaloneMatch(page,'light','light Primary #ffeb3b Danger #ff99aa');
  await page.getByRole('button',{name:'Danger 색상 초기화',exact:true}).click();
  await page.getByRole('button',{name:'Primary 색상 초기화',exact:true}).click();
  await expect(row(page,'field-error')).toHaveAttribute('data-status','pass');

  // A white Text Primary: the selected DataGrid row keeps --ids-text on its selected background.
  await changeHex(page,'Text Primary','#ffffff');
  await expect(row(page,'grid-selected')).toHaveAttribute('data-status','fail');
  rows=await readRows(page);
  expect(rows['grid-selected'].foreground).toBe('#FFFFFF');
  expect(rows['grid-selected'].text).toContain('선택 배경');
  await expect(status(page)).toContainText('본문 / 배경: 1.00:1');
  await expect(status(page)).toContainText('DataGrid 선택 행');
  await page.getByRole('button',{name:'Text Primary 색상 초기화',exact:true}).click();
  await expect(row(page,'grid-selected')).toHaveAttribute('data-status','pass');

  // A dark Primary close to the dark track.
  await selectTheme(page,'다크');
  await changeHex(page,'Primary','#333333');
  await expect(row(page,'progress-primary-track')).toHaveAttribute('data-status','fail');
  rows=await readRows(page);
  expect(rows['progress-primary-track']).toMatchObject({foreground:'#333333',background:'#4F4F4F'});
  await expect(details).toHaveAttribute('data-measured-theme','dark');
  await expect(status(page)).toContainText('Progress primary 채움 / 트랙');
  await expectStandaloneMatch(page,'dark','dark Primary #333333');
});

test('saved colors are measured again after reload and the defaults return after reset',async({page})=>{
  await changeHex(page,'Primary','#ffeb3b');
  await selectTheme(page,'다크');
  await changeHex(page,'Primary','#333333');
  await openReport(page);
  await expect(row(page,'progress-primary-track')).toHaveAttribute('data-status','fail');
  const dark=await readRows(page);
  const saved=await page.evaluate(key=>localStorage.getItem(key),storageKey);

  await page.reload();
  await expect(page.locator('[data-route="foundations/colors"]')).toBeVisible();
  await openSettings(page);
  await expect(page.getByRole('button',{name:'다크',exact:true})).toHaveAttribute('aria-pressed','true');
  await openReport(page);
  await expect(row(page,'progress-primary-track')).toHaveAttribute('data-status','fail');
  expect(await readRows(page)).toEqual(dark);
  await selectTheme(page,'라이트');
  await expect(row(page,'progress-primary-track')).toHaveAttribute('data-foreground','#FFEB3B');
  expect(await page.evaluate(key=>localStorage.getItem(key),storageKey)).toBe(saved);

  await page.getByRole('button',{name:'초기화',exact:true}).click();
  await expect(row(page,'progress-primary-track')).toHaveAttribute('data-status','pass');
  const rows=await readRows(page);
  expect(Object.values(rows).filter(result=>result.status==='fail')).toEqual([]);
  await expect(status(page)).not.toContainText('컴포넌트 상태');
  await selectTheme(page,'다크');
  await expect(row(page,'progress-primary-track')).toHaveAttribute('data-status','pass');
});

test('forced colors and unmeasurable colors are not counted as passing',async({page})=>{
  const details=await openReport(page);
  await page.emulateMedia({forcedColors:'active'});
  await expect(details.locator('summary')).toContainText(`통과 0 · 미달 0 · 측정 불가 0 · 예외 0 · 판정 안 함 ${sampleCount}`);
  await expect(details).toContainText('고대비 모드에서는 시스템 색상으로 표시되므로 대비를 판정하지 않습니다.');
  const forced=await readRows(page);
  for(const [id,result] of Object.entries(forced)) {
    expect(result.status,id).toBe('forced');
    expect(result.text,id).toContain('판정 안 함 · 고대비 모드');
  }
  await page.emulateMedia({forcedColors:'none'});
  await expect(details.locator('summary')).toContainText(`통과 ${sampleCount-1}`);

  // A color format the report cannot read, such as oklch(), is unmeasured rather than passed.
  await page.evaluate(()=>{
    const style=document.createElement('style');
    style.id='contrast-unmeasured';
    style.textContent='.site-contrast-samples [data-contrast="progress-track"] { background-image: linear-gradient(oklch(0.6 0.1 250), oklch(0.6 0.1 250)); }';
    document.head.append(style);
    document.dispatchEvent(new CustomEvent('preferenceschange',{detail:{values:window.IdenfluPreferences.get(),saved:true,reason:'load'}}));
  });
  await expect(row(page,'progress-track')).toHaveAttribute('data-status','unmeasured');
  await expect(row(page,'progress-track')).toHaveAttribute('data-ratio','');
  await expect(row(page,'progress-track')).toContainText('측정 불가 · 통과로 세지 않음');
  await expect(details.locator('summary')).toContainText(`통과 ${sampleCount-2} · 미달 0 · 측정 불가 1 · 예외 1`);
  await page.evaluate(()=>{
    document.getElementById('contrast-unmeasured').remove();
    document.dispatchEvent(new CustomEvent('preferenceschange',{detail:{values:window.IdenfluPreferences.get(),saved:true,reason:'load'}}));
  });
  await expect(row(page,'progress-track')).toHaveAttribute('data-status','pass');
});
