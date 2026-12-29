const { test, expect } = require('@playwright/test');

const route = '/index.html#/components/data-grid';
const exampleFor = page => page.locator('#data-grid-toolbar-demo');
const gridFor = page => exampleFor(page).getByRole('group', {name:'상단 도구 모음 데이터그리드',exact:true});
const search = '상단 도구 예제 검색';
const exportButtons = ['CSV 내보내기','Excel 내보내기'];
const builtins = ['컬럼 필터','촘촘한 행 간격','표시 열',...exportButtons];
const selection = ['선택한 행 내보내기','선택한 행 Excel 내보내기','선택 해제'];
const orders = [
  {label:'기본',idle:[search,...builtins],selected:[search,...selection,...builtins]},
  {label:'컬럼 필터 먼저',idle:['컬럼 필터',search,...builtins.slice(1)],selected:['컬럼 필터',search,...selection,...builtins.slice(1)]},
  {label:'내보내기 먼저',idle:[...exportButtons,search,...builtins.slice(0,3)],selected:[...exportButtons,search,...selection,...builtins.slice(0,3)]},
];
// In a narrow default toolbar both scopes share the export position.
const exportMenu = '내보내기';
const narrowNames = names => [...new Set(names.filter(name => !selection.slice(0,2).includes(name))
  .map(name => exportButtons.includes(name) ? exportMenu : name))];
const toolbarControls = tools => tools.getByRole('searchbox').or(tools.getByRole('button'));
const controlFor = (tools,name) => tools.getByRole(name === search ? 'searchbox' : 'button', {name,exact:true});

async function choose(example, label, option) {
  await example.getByRole('combobox', {name:new RegExp(`^${label}:`)}).click();
  await example.getByRole('listbox', {name:label,exact:true}).getByRole('option', {name:option,exact:true}).click();
}

async function expectOrder(page, tools, names, {keyboard = false} = {}) {
  await expect.poll(() => toolbarControls(tools).evaluateAll(controls => controls.map(control => control.getAttribute('aria-label') || (control.labels?.[0]?.textContent || control.textContent).trim()))).toEqual(names);
  if (!keyboard) return;
  await controlFor(tools,names[0]).focus();
  for (const [index,name] of names.entries()) {
    if (index) await page.keyboard.press('Tab');
    await expect(controlFor(tools,name)).toBeFocused();
  }
}

async function expectMenuFormats(page, tools, selected, formats = ['CSV','Excel']) {
  const name = exportMenu;
  const trigger = controlFor(tools,name);
  await expect(trigger).toHaveAttribute('aria-haspopup','menu');
  await trigger.click();
  const menu = tools.getByRole('menu', {name,exact:true});
  const scopes = selected ? ['검색 결과 전체 3건','선택한 행 1건'] : ['검색 결과 전체 3건'];
  await expect(menu.getByRole('group')).toHaveCount(scopes.length);
  for (const scope of scopes) {
    await expect(menu.getByRole('group', {name:scope,exact:true}).getByRole('menuitem')).toHaveText(formats);
  }
  const box = await menu.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
}

async function expectControlSize(tools, size, minimum = 6) {
  await expect(tools).toHaveAttribute('data-size',size);
  const expected = await tools.evaluate((element, value) => {
    const probe = element.ownerDocument.createElement('span');
    Object.assign(probe.style, {position:'fixed',visibility:'hidden',pointerEvents:'none',width:'0',padding:'0',border:'0',height:`calc(var(--ids-control-base-height) + ${value === "sm" ? -4 : value === "lg" ? 4 : 0}px)`});
    element.append(probe);
    const height = probe.getBoundingClientRect().height;
    probe.remove();
    return height;
  },size);
  expect(expected).toBeGreaterThan(0);
  const controls = await toolbarControls(tools).evaluateAll(elements => elements.map(control => {
    const bounds = (control.closest('.idsField-group') || control).getBoundingClientRect();
    return {name:control.getAttribute('aria-label') || (control.labels?.[0]?.textContent || control.textContent).trim(),height:bounds.height,width:bounds.width,iconOnly:control.classList.contains('idsButton-icon')};
  }));
  expect(controls.length).toBeGreaterThanOrEqual(minimum);
  for (const control of controls) {
    expect(control.height,`${control.name} ${size} height`).toBeCloseTo(expected,0);
    if (control.iconOnly) expect(control.width,`${control.name} stays square`).toBeCloseTo(control.height,0);
  }
  return expected;
}

async function expectNoOverflow(page, tools) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect(await tools.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
}

test('toolbar sizes apply to built-in controls independently of row density',{tag:'@mobile'}, async ({page,isMobile}) => {
  await page.goto(route);
  const example = exampleFor(page), grid = gridFor(page), tools = grid.locator('.idsDataGrid-tools');
  const row = grid.locator('tbody tr[data-grid-row-id]').first();
  await expect(grid).toHaveAttribute('data-density','compact');
  await expect(grid.locator('table')).toHaveAttribute('data-density','sm');
  const rowHeight = await row.evaluate(element => element.getBoundingClientRect().height);
  const small = await expectControlSize(tools,'sm',isMobile ? 5 : 6);
  await row.getByRole('checkbox').check();
  await expect(grid.getByRole('button', {name:isMobile ? exportMenu : '선택한 행 내보내기',exact:true})).toBeVisible();
  await expectControlSize(tools,'sm');
  const heights = [small];
  for (const [size,label] of [['md','MD'],['lg','LG']]) {
    await choose(example,'상단 도구 크기',label);
    heights.push(await expectControlSize(tools,size));
    await expect(grid).toHaveAttribute('data-density','compact');
    await expect(grid.locator('table')).toHaveAttribute('data-density','sm');
    expect(await row.evaluate(element => element.getBoundingClientRect().height)).toBeCloseTo(rowHeight,0);
    await expect(row.getByRole('checkbox')).toBeChecked();
  }
  expect(heights[0]).toBeLessThan(heights[1]);
  expect(heights[1]).toBeLessThan(heights[2]);
  await grid.getByRole('button', {name:'촘촘한 행 간격',exact:true}).click();
  await expect(grid).toHaveAttribute('data-density','default');
  await expect(grid.locator('table')).toHaveAttribute('data-density','md');
  expect(await row.evaluate(element => element.getBoundingClientRect().height)).toBeGreaterThan(rowHeight);
  await expectControlSize(tools,'lg');
  await choose(example,'상단 도구 크기','SM (기본)');
  await expectControlSize(tools,'sm');
  await expect(grid).toHaveAttribute('data-density','default');
  await expectNoOverflow(page,tools);
});

test('a reordered toolbar keeps Tab order while selection groups appear and disappear', async ({page}) => {
  await page.goto(route);
  const example = exampleFor(page), grid = gridFor(page), tools = grid.locator('.idsDataGrid-tools');
  // Node tests cover order permutations; exercise native Tab navigation once per state.
  const order = orders[2];
  await choose(example,'도구 순서',order.label);
  await expectOrder(page,tools,order.idle,{keyboard:true});
  await grid.locator('tbody tr[data-grid-row-id]').first().getByRole('checkbox').check();
  await expectOrder(page,tools,order.selected,{keyboard:true});
  await grid.getByRole('button', {name:'선택 해제',exact:true}).click();
  await expect(grid.locator('thead').getByRole('checkbox')).toBeFocused();
  await expectOrder(page,tools,order.idle,{keyboard:true});
  await expectNoOverflow(page,tools);
  const density = grid.getByRole('button', {name:'촘촘한 행 간격',exact:true});
  await density.click();
  await expect(density).toHaveAttribute('aria-pressed','false');
  await expect(grid).toHaveAttribute('data-density','default');
  await expect(grid.locator('tbody tr[data-grid-row-id]')).toHaveCount(3);
  await expectOrder(page,tools,order.idle);
});

test('hidden built-in controls stay absent after reordering and large tools fit narrow layouts',{tag:'@mobile'}, async ({page,isMobile}) => {
  await page.goto(route);
  const example = exampleFor(page), grid = gridFor(page), tools = grid.locator('.idsDataGrid-tools');
  await choose(example,'상단 도구 크기','LG');
  await grid.locator('tbody tr[data-grid-row-id]').first().getByRole('checkbox').check();
  const visibilitySettings = ['검색 입력 표시','컬럼 필터 토글 사용','행 밀도 버튼 표시','표시 열 버튼 표시','CSV 버튼 표시','Excel 버튼 표시'];
  const hiddenControls = [search,...builtins,exportMenu,...selection.slice(0,-1)];
  for (const name of visibilitySettings) {
    await example.getByRole('checkbox', {name,exact:true}).uncheck();
  }
  for (const order of orders) {
    await choose(example,'도구 순서',order.label);
    for (const name of hiddenControls) {
      await expect(controlFor(tools,name)).toHaveCount(0);
    }
    await expectOrder(page,tools,order.selected.filter(name => !hiddenControls.includes(name)));
    await expectNoOverflow(page,tools);
  }
  for (const name of visibilitySettings) {
    await example.getByRole('checkbox', {name,exact:true}).check();
  }
  await expectOrder(page,tools,isMobile ? narrowNames(orders[2].selected) : orders[2].selected,{keyboard:isMobile});
  await expectControlSize(tools,'lg');
  await expectNoOverflow(page,tools);
});

test('a narrow toolbar groups formats and scopes only when there is a choice',{tag:'@mobile-only'}, async ({page}) => {
  await page.goto(route);
  const example = exampleFor(page), grid = gridFor(page), tools = grid.locator('.idsDataGrid-tools');
  const setFormats = async (csv, excel) => {
    await example.getByRole('checkbox', {name:'CSV 버튼 표시',exact:true}).setChecked(csv);
    await example.getByRole('checkbox', {name:'Excel 버튼 표시',exact:true}).setChecked(excel);
  };
  await expectOrder(page,tools,narrowNames(orders[0].idle));
  await expectMenuFormats(page,tools,false);
  const checkbox = grid.locator('tbody tr[data-grid-row-id]').first().getByRole('checkbox');
  await checkbox.check();
  await expectOrder(page,tools,narrowNames(orders[0].selected));
  await expectMenuFormats(page,tools,true);
  for (const format of ['CSV','Excel']) {
    await setFormats(format === 'CSV', format === 'Excel');
    await expectOrder(page,tools,narrowNames(orders[0].selected));
    await expectMenuFormats(page,tools,true,[format]);
    await checkbox.uncheck();
    await expectOrder(page,tools,[search,...builtins.slice(0,3),format + ' 내보내기']);
    await expect(tools.locator('[aria-haspopup="menu"]')).toHaveCount(0);
    await expectNoOverflow(page,tools);
    await checkbox.check();
  }
  await setFormats(true,true);
  await expectOrder(page,tools,narrowNames(orders[0].selected));
  await expectNoOverflow(page,tools);
});

test('CSV and Excel visibility independently controls their full and selected-row export buttons', async ({page}) => {
  await page.goto(route);
  const example = exampleFor(page), grid = gridFor(page), tools = grid.locator('.idsDataGrid-tools');
  const row = grid.locator('tbody tr[data-grid-row-id]').first();
  const formats = [
    {checkbox:'CSV 버튼 표시',button:'CSV 내보내기',selected:'선택한 행 내보내기'},
    {checkbox:'Excel 버튼 표시',button:'Excel 내보내기',selected:'선택한 행 Excel 내보내기'},
  ];
  await choose(example,'도구 순서','내보내기 먼저');
  await choose(example,'상단 도구 크기','LG');
  for (const format of formats) {
    await expect(controlFor(tools,format.button)).toBeVisible();
    await expect(controlFor(tools,format.selected)).toHaveCount(0);
  }
  await expectOrder(page,tools,orders[2].idle);
  await row.getByRole('checkbox').check();
  await expectControlSize(tools,'lg');
  for (const enabled of [[false,true],[true,false],[false,false],[true,true]]) {
    const hidden = [];
    for (const [index,format] of formats.entries()) {
      await example.getByRole('checkbox', {name:format.checkbox,exact:true}).setChecked(enabled[index]);
      if (!enabled[index]) hidden.push(format.button,format.selected);
    }
    for (const [index,format] of formats.entries()) {
      for (const name of [format.button,format.selected]) {
        if (enabled[index]) await expect(controlFor(tools,name)).toBeVisible();
        else await expect(controlFor(tools,name)).toHaveCount(0);
      }
    }
    await expect(row.getByRole('checkbox')).toBeChecked();
    await expect(grid.locator('.idsDataGrid-selectionCount')).toHaveText('1개 선택됨');
    await expectOrder(page,tools,orders[2].selected.filter(name => !hidden.includes(name)));
    await expectNoOverflow(page,tools);
  }
  await expectControlSize(tools,'lg');
  await tools.getByRole('button', {name:'선택 해제',exact:true}).click();
  for (const format of formats) await expect(controlFor(tools,format.selected)).toHaveCount(0);
  await expect(row.getByRole('checkbox')).not.toBeChecked();
  await expect(grid.locator('thead').getByRole('checkbox')).toBeFocused();
  await expectOrder(page,tools,orders[2].idle);
});

test('column filters and selection controls can be revealed and cleared from the toolbar', async ({page}) => {
  await page.goto(route);
  const grid = gridFor(page), tools = grid.locator('.idsDataGrid-tools');
  const filterToggle = tools.getByRole('button', {name:'컬럼 필터',exact:true});
  const nameFilter = grid.getByRole('textbox', {name:'프로젝트 필터',exact:true});
  await expect(filterToggle).toHaveAttribute('aria-pressed','false');
  await expect(nameFilter).toHaveCount(0);
  await expect(tools.getByRole('button', {name:'필터 초기화',exact:true})).toHaveCount(0);
  await filterToggle.focus();
  await filterToggle.press('Space');
  await expect(filterToggle).toHaveAttribute('aria-pressed','true');
  await expect(nameFilter).toBeVisible();
  await nameFilter.fill('디자인');
  await expect(grid.locator('tbody tr[data-grid-row-id]')).toHaveCount(1);
  await expect(grid.locator('tbody')).toContainText('디자인 시스템');
  const reset = tools.getByRole('button', {name:'필터 초기화',exact:true});
  await expect(reset).toBeVisible();
  await expectOrder(page,tools,[search,...builtins,'필터 초기화']);
  await expectControlSize(tools,'sm');
  await reset.click();
  await expect(reset).toHaveCount(0);
  await expect(nameFilter).toHaveValue('');
  await expect(grid.locator('tbody tr[data-grid-row-id]')).toHaveCount(3);
  const row = grid.locator('tbody tr[data-grid-row-id]').first();
  await row.getByRole('checkbox').check();
  for (const name of selection) await expect(controlFor(tools,name)).toBeVisible();
  await expectOrder(page,tools,orders[0].selected);
  const clear = tools.getByRole('button', {name:'선택 해제',exact:true});
  await clear.focus();
  await clear.press('Enter');
  for (const name of selection) await expect(controlFor(tools,name)).toHaveCount(0);
  await expect(row.getByRole('checkbox')).not.toBeChecked();
  await expect(grid.locator('thead').getByRole('checkbox')).toBeFocused();
  await expectOrder(page,tools,orders[0].idle);
  await expectNoOverflow(page,tools);
});

test('toolbar configuration keeps stable control widths and complete single-line option labels',{tag:'@mobile'}, async ({page}) => {
  await page.goto(route);
  const example = exampleFor(page);
  const settings = example.getByRole('group', {name:'상단 도구 구성',exact:true});
  const controls = settings.getByRole('combobox');
  await expect(controls).toHaveCount(2);
  const widths = await controls.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().width));
  const expectStableWidths = async () => {
    const current = await controls.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().width));
    for (const [index,width] of current.entries()) expect(width).toBeCloseTo(widths[index],1);
    for (const text of await controls.locator('.idsSelect-valueText').evaluateAll(elements => elements.map(element => ({fits:element.scrollWidth <= element.clientWidth})))) {
      expect(text.fits).toBe(true);
    }
  };
  const expectOptionsFit = async (name,labels) => {
    const trigger = settings.getByRole('combobox', {name:new RegExp(`^${name}:`)});
    await trigger.click();
    const optionLabels = settings.getByRole('listbox', {name,exact:true}).locator('.idsSelect-optionLabel');
    await expect(optionLabels).toHaveText(labels);
    const metrics = await optionLabels.evaluateAll(elements => elements.map(element => {
      const range = element.ownerDocument.createRange();
      range.selectNodeContents(element);
      const lines = new Set([...range.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0).map(rect => rect.top));
      const copy = element.closest('.idsSelect-optionCopy');
      return {
        text:element.textContent,
        lines:lines.size,
        labelFits:element.scrollWidth <= element.clientWidth,
        copyFits:copy !== null && copy.scrollWidth <= copy.clientWidth,
      };
    }));
    expect(metrics).toEqual(labels.map(text => ({text,lines:1,labelFits:true,copyFits:true})));
    await expectStableWidths();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await trigger.press('Escape');
    await expect(trigger).toBeFocused();
  };
  await choose(example,'상단 도구 크기','LG');
  await expectStableWidths();
  await expectOptionsFit('상단 도구 크기',['SM (기본)','MD','LG']);
  const orderLabels = orders.map(order => order.label);
  for (const label of orderLabels) {
    await choose(example,'도구 순서',label);
    await expectStableWidths();
    await expectOptionsFit('도구 순서',orderLabels);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('toolbar controls keep their size and selection does not shift wrapped tool rows',{tag:'@mobile'}, async ({page,isMobile}) => {
  await page.goto('/index.html#/components/data-grid');
  const example = page.locator('#data-grid-toolbar-demo');
  const grid = example.getByRole('group', {name:'상단 도구 모음 데이터그리드',exact:true});
  const toolbar = grid.locator('.idsDataGrid-toolbar');
  const tools = grid.locator('.idsDataGrid-tools');
  const activeControls = tools.getByRole('searchbox').or(tools.getByRole('button'));
  const visibilityLabels = [];
  for (const label of ['검색 입력 표시','컬럼 필터 토글 사용','행 밀도 버튼 표시','표시 열 버튼 표시','CSV 버튼 표시','Excel 버튼 표시']) {
    const checkbox = example.getByRole('checkbox', {name:label,exact:true});
    if (label === 'Excel 버튼 표시' && await checkbox.count() === 0) continue;
    await expect(checkbox).toHaveCount(1);
    await checkbox.uncheck();
    visibilityLabels.push(label);
  }
  for (const [size,option] of [['sm','SM (기본)'],['md','MD'],['lg','LG']]) {
    await example.getByRole('combobox', {name:/^상단 도구 크기:/}).click();
    await example.getByRole('listbox', {name:'상단 도구 크기',exact:true}).getByRole('option', {name:option,exact:true}).click();
    await expect(tools).toHaveAttribute('data-size',size);
    await expect(activeControls).toHaveCount(0);
    const expectedHeight = await tools.evaluate((element,value) => {
      const probe = element.ownerDocument.createElement('span');
      Object.assign(probe.style, {position:'fixed',visibility:'hidden',pointerEvents:'none',width:'0',padding:'0',border:'0',height:`calc(var(--ids-control-base-height) + ${value === "sm" ? -4 : value === "lg" ? 4 : 0}px)`});
      element.append(probe);
      const height = probe.getBoundingClientRect().height;
      probe.remove();
      return height;
    },size);
    expect(expectedHeight).toBeGreaterThan(0);
    const measureTools = () => tools.evaluate(element => ({height:element.getBoundingClientRect().height,minHeight:parseFloat(getComputedStyle(element).minHeight)}));
    const empty = await measureTools();
    expect(empty.minHeight).toBeCloseTo(expectedHeight,1);
    expect(empty.height).toBeCloseTo(expectedHeight,1);
    const emptyToolbarHeight = await toolbar.evaluate(element => element.getBoundingClientRect().height);
    for (const label of visibilityLabels) {
      const checkbox = example.getByRole('checkbox', {name:label,exact:true});
      await checkbox.check();
      await expect(activeControls).toHaveCount(1);
      const single = await measureTools();
      expect(single.minHeight,`${size}: ${label}`).toBeCloseTo(expectedHeight,1);
      expect(await activeControls.evaluate(element => (element.closest('.idsField-group') ?? element).getBoundingClientRect().height),`${size}: ${label} control`).toBeCloseTo(expectedHeight,1);
      const singleToolbarHeight = await toolbar.evaluate(element => element.getBoundingClientRect().height);
      if (page.viewportSize().width > 600) {
        expect(single.height,`${size}: ${label}`).toBeCloseTo(expectedHeight,1);
        expect(singleToolbarHeight,`${size}: ${label} toolbar`).toBeCloseTo(emptyToolbarHeight,1);
      }
      const firstRow = grid.locator('tbody tr[data-grid-row-id]').first().getByRole('checkbox');
      await firstRow.check();
      expect(await toolbar.evaluate(element => element.getBoundingClientRect().height),`${size}: ${label} selected toolbar`).toBeCloseTo(singleToolbarHeight,1);
      await firstRow.uncheck();
      expect(await toolbar.evaluate(element => element.getBoundingClientRect().height),`${size}: ${label} cleared toolbar`).toBeCloseTo(singleToolbarHeight,1);
      await checkbox.uncheck();
      await expect(activeControls).toHaveCount(0);
    }
    for (const label of visibilityLabels) await example.getByRole('checkbox', {name:label,exact:true}).check();
    // CSV and Excel share one menu button in the narrow grid.
    await expect(activeControls).toHaveCount(visibilityLabels.length - (isMobile ? 1 : 0));
    const populated = await measureTools();
    expect(populated.minHeight).toBeCloseTo(expectedHeight,1);
    expect(populated.height).toBeGreaterThanOrEqual(expectedHeight);
    expect(await tools.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    for (const label of visibilityLabels) await example.getByRole('checkbox', {name:label,exact:true}).uncheck();
    await expect(activeControls).toHaveCount(0);
  }
});
