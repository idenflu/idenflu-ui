const {test,expect}=require('@playwright/test');
const { expectIcon, shape, shapes } = require('./tests/icon-shapes.cjs');
const url='/index.html#/foundations/icons';
const equipmentIcons=['activity','agv','amr','conveyor','conveyor-belt','conveyor-chain','conveyor-curve','conveyor-junction','conveyor-roller','emergency-stop','factory','fault','gauge','gear','lift','motor','power','pressure','preventive-maintenance','pump','robot-arm','roller','sensor','sorter','thermometer','valve','vibration','wrench','zap'];
const logisticsIcons=['agv','amr','barcode','cargo-container','conveyor','conveyor-belt','conveyor-chain','conveyor-curve','conveyor-junction','conveyor-roller','forklift','inbound','lift','outbound','package','packing','pallet','picking','platform-cart','qr-code','returns','scan-line','sorter','sorting','storage-rack','truck','warehouse'];
const addedFacilityIcons={
  parts:['motor','sensor','roller','gear','valve','pump'],
  automation:['robot-arm','agv','amr','lift','sorter'],
  conveyors:['conveyor-belt','conveyor-roller','conveyor-chain','conveyor-curve','conveyor-junction'],
  equipment:['forklift','pallet','storage-rack','platform-cart','cargo-container'],
  operations:['inbound','outbound','picking','sorting','packing','returns'],
  maintenance:['emergency-stop','preventive-maintenance','fault','vibration','pressure'],
};
const catalogNames=page=>page.locator('.site-icons button > span:nth-child(2)');
const {themes,transparent,contrast,surface,computed,openInTheme,rest}=require('./tests/computed-colors.cjs');

test('workflow icons retain readable size previews and stay within narrow pages',{tag:['@mobile','@theme']},async({page})=>{
  await page.goto(url);
  const additions=page.locator('#icon-workflow-additions');
  const icons=additions.locator('.idsIcon-root');
  await expect(icons).toHaveCount(24);
  for(const size of [14,16,18,20]) {
    await additions.getByRole('button',{name:`${size}px`,exact:true}).click();
    const rendered=await icons.evaluateAll(nodes=>nodes.map(node=>{const box=node.getBoundingClientRect(),css=getComputedStyle(node);return {width:box.width,height:box.height,drawn:node.childElementCount>0,color:css.color,ink:css.stroke};}));
    for(const icon of rendered) {expect(icon.width).toBe(size);expect(icon.height).toBe(size);expect(icon.drawn).toBe(true);expect(icon.ink).toBe(icon.color);}
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)).toBe(false);
  const search=page.getByRole('searchbox',{name:'아이콘 검색',exact:true});
  await search.fill('pin');await expect(page.locator('.site-icons button > span:nth-child(2)')).toHaveText(['pin','pin-column-end','pin-column-start','pin-off']);
  await search.fill('sun');await expectIcon(page.locator('.site-icons'), 'sun');
});

test('device and equipment icons render at every preview size and fill the equipment category',{tag:['@mobile','@theme']},async({page})=>{
  await page.goto(url);
  const additions=page.locator('#icon-device-additions');
  const icons=additions.locator('.idsIcon-root');
  await expect(icons).toHaveCount(26);
  for(const size of [14,16,18,20]) {
    await additions.getByRole('button',{name:`${size}px`,exact:true}).click();
    const rendered=await icons.evaluateAll(nodes=>nodes.map(node=>{const box=node.getBoundingClientRect(),css=getComputedStyle(node);return {width:box.width,height:box.height,drawn:node.childElementCount>0,color:css.color,ink:css.stroke};}));
    for(const icon of rendered) {expect(icon.width).toBe(size);expect(icon.height).toBe(size);expect(icon.drawn).toBe(true);expect(icon.ink).toBe(icon.color);}
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)).toBe(false);
  const filters=page.getByRole('group',{name:'아이콘 분류',exact:true});
  await expect(filters.getByRole('button',{name:'설비·물류',exact:true})).toHaveCount(0);
  await filters.getByRole('button',{name:'설비',exact:true}).click();
  await expect(page.locator('.site-icons button > span:nth-child(2)')).toHaveText(equipmentIcons);
  await filters.getByRole('button',{name:'물류',exact:true}).click();
  await expect(page.locator('.site-icons button > span:nth-child(2)')).toHaveText(logisticsIcons);
  await page.getByRole('group',{name:'아이콘 분류',exact:true}).getByRole('button',{name:'데이터·화면',exact:true}).click();
  await page.getByRole('searchbox',{name:'아이콘 검색',exact:true}).fill('list-');
  await expect(page.locator('.site-icons button > span:nth-child(2)')).toHaveText(['list-checks','list-expand','list-fold']);
});

test('workflow examples cycle sort directions and let keyboard users pin and reset',{tag:'@mobile'},async({page})=>{
  await page.goto(url);
  const example=page.locator('#icon-workflow-examples');
  const sort=example.getByRole('button',{name:'정렬 없음',exact:true});
  await expect(sort.locator('.idsIcon-root')).toHaveCount(0);
  await sort.click();await expectIcon(example.getByRole('button',{name:'오름차순',exact:true}), 'sort-ascending');
  await example.getByRole('button',{name:'오름차순',exact:true}).click();await expectIcon(example.getByRole('button',{name:'내림차순',exact:true}), 'sort-descending');
  const pin=example.getByRole('button',{name:'상단에 고정',exact:true});
  await pin.focus();await pin.press('Space');
  const unpin=example.getByRole('button',{name:'고정 해제',exact:true});
  await expectIcon(unpin, 'pin-off');
  await example.getByRole('button',{name:'정렬·고정 초기화',exact:true}).click();
  await expect(sort).toBeVisible();await expect(pin).toBeVisible();
  await expect(example.getByRole('status')).toContainText('정렬과 고정을 초기화했습니다.');
});

test('theme controls use common sun and moon icons and preserve theme across reloads',{tag:['@mobile','@theme']},async({page})=>{
  await page.goto(url);
  const button=page.locator('.theme-toggle');
  await expect(button.locator('svg.idsIcon-root')).toHaveCount(2);
  expect(await shapes(button)).toEqual([shape('moon'),shape('sun')]);
  const initial=await page.locator('html').getAttribute('data-theme');
  const verify=async theme=>{
    await expect(button.locator(theme==='dark'?'.theme-icon-sun':'.theme-icon-moon')).toBeVisible();
    await expect(button.locator(theme==='dark'?'.theme-icon-moon':'.theme-icon-sun')).toBeHidden();
    await expect(button).toHaveAccessibleName(`${theme==='dark'?'라이트':'다크'} 모드로 전환`);
    expect(await button.locator(theme==='dark'?'.theme-icon-sun':'.theme-icon-moon').evaluate(node=>node.getBoundingClientRect().width)).toBe(18);
  };
  await verify(initial);await button.click();
  const changed=initial==='dark'?'light':'dark';
  await expect(page.locator('html')).toHaveAttribute('data-theme',changed);await verify(changed);
  await page.reload();await verify(changed);
});

test('catalog searches names and both usage examples are available', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto(url);
  const search = page.getByRole('searchbox', {name:'아이콘 검색'});
  await search.fill('CalendarClockIcon');
  await expect(page.locator('.site-icons li')).toHaveCount(1);
  await expect(page.locator('.site-icons li')).toContainText('calendar-clock');
  await expect(page.getByRole('region', {name:'아이콘 사용 예시 코드', exact:true})).toContainText('<SaveIcon />');
  await expect(page.getByRole('region', {name:'동적 Icon 예시 코드',exact:true})).toContainText('@idenflu/idf-ui-react/icons/dynamic');
  await expect(page.getByRole('region', {name:'저장한 이름 확인 예시 코드',exact:true})).toContainText('@idenflu/idf-ui-react/icons/names');
  await expect(page.getByRole('region', {name:'개별 아이콘 컴포넌트 예시 코드', exact:true})).toContainText('SaveIcon');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
});

test('a dynamic icon uses the fallback until the input is a known name', async ({page}) => {
  await page.goto(url);
  const field = page.getByRole('textbox', {name:'아이콘 영문 이름', exact:true});
  const preview = page.getByRole('status', {name:'선택한 아이콘', exact:true});
  await expectIcon(preview, 'save');
  for (const [value, name] of [['add', 'folder'], ['', 'folder'], ['Bell', 'bell']]) {
    await field.fill(value);
    await expectIcon(preview, name);
  }
});

test('equipment and logistics additions render 16px and 24px SVGs that stay distinct in both themes',{tag:['@mobile','@theme']},async({page})=>{
  await page.goto(url);
  const additions=page.locator('#icon-facility-logistics-additions');
  for(const [group,names] of Object.entries(addedFacilityIcons)) {
    await expect(additions.locator(`[data-icon-group="${group}"] li code`)).toHaveText(names);
  }
  const items=additions.locator('li[data-icon-name]');
  await expect(items).toHaveCount(32);
  const rendered=await items.evaluateAll(nodes=>nodes.map(node=>{
    const icons=[...node.querySelectorAll('.idsIcon-root')].map(icon=>{const box=icon.getBoundingClientRect(),css=getComputedStyle(icon);return {width:box.width,height:box.height,drawing:icon.innerHTML,color:css.color,ink:css.stroke};});
    return {name:node.dataset.iconName,label:node.querySelector('.site-caption')?.textContent.trim(),icons};
  }));
  const background=await page.locator('body').evaluate(node=>getComputedStyle(node).backgroundColor);
  for(const item of rendered) {
    expect(item.label,item.name).toBeTruthy();
    expect(item.icons.map(icon=>[icon.width,icon.height]),item.name).toEqual([[16,16],[24,24]]);
    for(const icon of item.icons) {expect(icon.drawing,item.name).toBeTruthy();expect(icon.ink,item.name).toBe(icon.color);expect(icon.ink,item.name).not.toBe(background);}
  }
  // Pairs that are easy to confuse must not share a drawing.
  const drawings=Object.fromEntries(rendered.map(item=>[item.name,item.icons[0].drawing]));
  expect(new Set(Object.values(drawings)).size).toBe(32);
  for(const [added,base] of [['conveyor-belt','conveyor'],['packing','package'],['pressure','gauge'],['gear','settings'],['inbound','login'],['outbound','logout']]) expect(drawings[added],added).not.toBe(shape(base));
  const comparisons=page.locator('#icon-facility-logistics-comparisons');
  for(const [label,names] of [['물품과 작업',['package','packing']],['화살표 방향',['inbound','outbound']],['주행 방식',['agv','amr']]]) {
    await expect(comparisons.getByRole('region',{name:label,exact:true}).locator('code')).toHaveText(names);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)).toBe(false);
});

test('catalog filters split equipment and logistics, find Korean words and list each icon once',{tag:['@mobile','@theme']},async({page})=>{
  await page.goto(url);
  const filters=page.getByRole('group',{name:'아이콘 분류',exact:true});
  const search=page.getByRole('searchbox',{name:'아이콘 검색',exact:true});
  const status=page.locator('.site-icon-browser > [role="status"]');
  await expect(catalogNames(page)).toHaveCount(259);
  const all=await catalogNames(page).allTextContents();
  expect(new Set(all).size).toBe(all.length);
  await expect(status).toContainText('전체 259개 중 259개');
  for(const label of ['소통·미디어','물류']) {
    await filters.getByRole('button',{name:label,exact:true}).click();
    await expect(filters.getByRole('button',{name:label,exact:true})).toHaveAttribute('aria-pressed','true');
    const names=await catalogNames(page).allTextContents();
    for(const name of ['barcode','qr-code','scan-line']) expect(names,label).toContain(name);
  }
  await search.fill('바코드');
  await expect(catalogNames(page)).toHaveText(['barcode']);
  await filters.getByRole('button',{name:'설비',exact:true}).click();
  await expect(page.locator('.site-icons')).toHaveCount(0);
  await page.getByRole('button',{name:'검색 초기화',exact:true}).click();
  await expect(search).toHaveValue('');
  await expect(filters.getByRole('button',{name:'전체',exact:true})).toHaveAttribute('aria-pressed','true');
  for(const [query,names] of [
    ['지게차',['forklift']],
    ['입고',['inbound']],
    ['출고',['outbound']],
    ['무인 운반차',['agv']],
    ['컨베이어',['conveyor','conveyor-belt','conveyor-chain','conveyor-curve','conveyor-junction','conveyor-roller']],
    ['ForkliftIcon',['forklift']],
    ['pin',['pin','pin-column-end','pin-column-start','pin-off']],
  ]) {
    await search.fill(query);
    await expect(catalogNames(page),query).toHaveText(names);
  }
  await search.fill('지게차');
  await expect(page.locator('.site-icons li')).toContainText('지게차');
  await expect(status).toContainText('전체 259개 중 1개');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)).toBe(false);
});

test('a selected logistics icon shows its Korean purpose and copies the usage code',{tag:'@mobile'},async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto(url);
  await page.getByRole('searchbox',{name:'아이콘 검색',exact:true}).fill('무인 운반차');
  const card=page.getByRole('button',{name:'agv 사용 코드',exact:true});
  await card.focus();await card.press('Enter');
  const dialog=page.getByRole('dialog',{name:'아이콘 사용 코드'});
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('무인 운반차(AGV)');
  await expect(dialog).toContainText('분류: 설비, 물류');
  const code=dialog.getByRole('region',{name:'React 사용 예시 코드'});
  await expect(code).toContainText('<AgvIcon size={24} />');
  await expect(code).toContainText("import { AgvIcon } from '@idenflu/idf-ui-react/icons';");
  await expect(code).toContainText('label="무인 운반차(AGV)"');
  await dialog.getByRole('button',{name:'코드 복사',exact:true}).click();
  await expect(dialog.getByRole('status').filter({hasText:'코드를 복사했습니다.'})).toBeVisible();
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(await code.locator('code').textContent());
  await dialog.getByRole('button',{name:'선택 닫기',exact:true}).click();
  await expect(dialog).toBeHidden();
});

test('equipment status changes keep the equipment icons and copy a complete example',{tag:['@mobile','@theme']},async({page})=>{
  await page.goto(url);
  const section=page.locator('#icon-facility-status');
  const rows=section.locator('[data-equipment]');
  await expect(rows).toHaveCount(3);
  const kinds=['conveyor-belt','agv','sorter'];
  for(const [status,icon,badge] of [['고장','fault','idsChip-danger'],['예방 정비','preventive-maintenance','idsChip-warning'],['비상 정지','emergency-stop','idsChip-fill'],['가동','activity','idsChip-success']]) {
    await section.getByRole('button',{name:status,exact:true}).click();
    await expect(section.locator('p[role="status"]')).toHaveText(`3개 설비 · ${status}`);
    for(let index=0;index<3;index++) {
      const row=rows.nth(index);
      await expectIcon(row.locator('.site-row'), kinds[index]);
      await expect(row.locator('.idsChip-root')).toHaveText(status);
      await expect(row.locator('.idsChip-root')).toHaveClass(new RegExp(badge));
      await expectIcon(row.locator('.idsChip-root'), icon);
    }
  }
  const code=section.getByRole('region',{name:'설비 상태 아이콘 예시 코드'});
  await expect(code).toContainText("export function EquipmentStatusExample()");
  await expect(code).toContainText('<AgvIcon size={20} />');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)).toBe(false);
});

// Button colors transition. Wait until no transition is left on the filters so only final colors are read.
// A transition replaced by a later state change rejects as cancelled; the next pass waits for its replacement.
const settled=locator=>locator.evaluate(async root=>{
  for(let running=root.getAnimations({subtree:true});running.length;running=root.getAnimations({subtree:true}))
    await Promise.all(running.map(animation=>animation.finished.catch(()=>{})));
});

test('only the current icon category looks selected once pointer and focus leave, apart from hover and focus, in both themes',{tag:'@mobile'},async({page,isMobile})=>{
  const filters=page.getByRole('group',{name:'아이콘 분류',exact:true});
  const button=label=>filters.getByRole('button',{name:label,exact:true});
  const look=label=>computed(button(label)).then(({background,color,shadow})=>({background,color,shadow}));
  for(const colorScheme of themes) {
    await openInTheme(page,colorScheme,url);
    const canvas=await surface(filters,'--ids-canvas');
    const states=[];
    for(const [label,other] of [['전체','탐색·화살표'],['탐색·화살표','전체']]) {
      const context=`${colorScheme} ${label}`;
      if(label!=='전체')await button(label).click();
      await rest(page);
      await expect(filters.locator('[aria-pressed="true"]')).toHaveCount(1);
      await expect(button(label)).toHaveAttribute('aria-pressed','true');
      await settled(filters);
      const selected=await look(label),resting=await look(other);
      expect(selected.background,context).not.toBe(transparent);
      expect(selected.background,context).not.toBe(resting.background);
      expect(contrast(selected.color,selected.background),context).toBeGreaterThanOrEqual(4.5);
      expect(contrast(resting.color,resting.background===transparent?canvas:resting.background),context).toBeGreaterThanOrEqual(4.5);
      // Every other category shares the resting look, so only one reads as selected.
      const others=await filters.locator('[aria-pressed="false"]').evaluateAll(nodes=>nodes.map(node=>{const css=getComputedStyle(node);return `${css.backgroundColor}|${css.color}|${css.boxShadow}`;}));
      expect(new Set(others).size,context).toBe(1);
      const count=await page.locator('.site-icons li').count();
      await expect(page.locator('.site-icon-browser > [role="status"]')).toContainText(new RegExp(`전체 \\d+개 중 ${count}개`));
      states.push({selected,resting});
    }
    // The selected look follows the selection, not the label.
    expect(states[1],colorScheme).toEqual(states[0]);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),colorScheme).toBe(false);
    if(isMobile)continue;
    const [{selected,resting}]=states;
    await button('전체').hover();
    await settled(filters);
    await expect.poll(()=>look('전체').then(style=>style.background),colorScheme).not.toBe(resting.background);
    expect((await look('전체')).background,colorScheme).not.toBe(selected.background);
    await rest(page);
    await button('탐색·화살표').focus();
    await page.keyboard.press('Tab');
    await expect(button('파일·편집')).toBeFocused();
    await expect(button('파일·편집')).toHaveAttribute('aria-pressed','false');
    await settled(filters);
    const focused=await look('파일·편집');
    expect(focused.shadow,colorScheme).not.toBe(resting.shadow);
    expect(focused.background,colorScheme).not.toBe(selected.background);
  }
});

test('bookmark toggle keeps its visible label as its name and reports the state with aria-pressed', async ({page}) => {
  await page.goto(url);
  const toggle = page.getByRole('button', {name:'북마크', exact:true});
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle).toHaveText('북마크');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
});
