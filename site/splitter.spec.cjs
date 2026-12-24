const { test, expect } = require('@playwright/test');

test.beforeEach(async ({page}) => {
  await page.goto('/index.html#/components/splitter');
  await expect(page.locator('#splitter-project')).toBeVisible();
});

const separator = page => page.getByRole('separator', {name:'프로젝트 탐색 너비'});
const transparent = 'rgba(0, 0, 0, 0)';
// The painted line above and below the grip, the dots and the grip fill.
const paint = handle => handle.evaluate(element => {
  const before = getComputedStyle(element, '::before'), after = getComputedStyle(element, '::after');
  const grip = element.querySelector('.idsSplitter-grip');
  return {
    line:[before.backgroundColor, after.backgroundColor],
    dot:getComputedStyle(grip, '::before').backgroundImage.match(/(?:rgba?|color)\([^)]*\)/)[0],
    fill:getComputedStyle(grip).backgroundColor,
  };
});
const token = (page, name) => page.evaluate(name => {
  const probe = document.createElement('span');
  probe.style.color = `var(${name})`;
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}, name);
async function looks(page) {
  const colors = {};
  for (const name of ['--ids-border', '--_ids-field-border', '--ids-primary', '--ids-primary-lightest', '--ids-primary-lighter']) colors[name] = await token(page, name);
  const line = color => [color, color];
  return {
    rest:{line:line(colors['--ids-border']), dot:colors['--_ids-field-border'], fill:transparent},
    hover:{line:line(colors['--ids-border']), dot:colors['--ids-primary'], fill:colors['--ids-primary-lightest']},
    drag:{line:line(colors['--ids-primary']), dot:colors['--ids-primary'], fill:colors['--ids-primary-lighter']},
  };
}
// Panel and content boxes, to show that a state change moves nothing.
const geometry = page => page.locator('#splitter-project .projectPanels').evaluate(root =>
  [...root.children, ...root.querySelectorAll('button, input, .idsSplitter-grip')].map(element => {
    const {x, width, height} = element.getBoundingClientRect();
    return [x, width, height];
  }));

async function expectRatio(page, value) {
  const handle = separator(page);
  await expect(handle).toHaveAttribute('aria-valuenow', String(value));
  await expect(handle).toHaveAttribute('aria-valuetext', value + '%');
  await expect(page.locator('#splitter-project').getByText(value + '% / ' + (100-value) + '%', {exact:true})).toBeVisible();
  const actual = await handle.evaluate(element => {
    const left = element.previousElementSibling.getBoundingClientRect();
    const right = element.nextElementSibling.getBoundingClientRect();
    return 100 * left.width / (left.width + right.width);
  });
  expect(actual).toBeCloseTo(value, 1);
}

test('a full-height line and eight centered dots mark the boundary under an unbroken toolbar line',
  {tag:['@mobile','@theme']}, async ({page}) => {
    const handle = separator(page);
    const panels = page.locator('#splitter-project .projectPanels');
    const header = await panels.evaluate(root => {
      const toolbar = root.previousElementSibling;
      const line = toolbar.getBoundingClientRect();
      const body = root.getBoundingClientRect();
      const bar = root.querySelector('[role="separator"]').getBoundingClientRect();
      return {
        border: getComputedStyle(toolbar).borderBottomWidth,
        aligned: line.left === body.left && line.right === body.right && line.bottom === body.top,
        meets: Math.abs(bar.top - line.bottom) < .1 && Math.abs(bar.bottom - body.bottom) < .1,
      };
    });
    expect(header).toEqual({border:'1px', aligned:true, meets:true});
    const nav = panels.getByRole('group', {name:'내용 선택'});
    await expect(nav).toHaveCSS('border-top-width','0px');
    await expect(nav.getByRole('button').first()).toHaveCSS('border-bottom-width','0px');
    const grip = handle.locator('.idsSplitter-grip');
    await expect(grip).toBeEmpty();
    const target = await handle.boundingBox();
    const box = await grip.boundingBox();
    expect(target.width).toBe(24);
    expect([box.width, box.height]).toEqual([12, 32]);
    expect(box.x + box.width / 2).toBeCloseTo(target.x + target.width / 2, 1);
    expect(box.y + box.height / 2).toBeCloseTo(target.y + target.height / 2, 1);
    // Two 1px parts fill the height the grip leaves, so the line never crosses the dots.
    const marks = await handle.evaluate(element => {
      const read = (node, pseudo) => { const {width, height, backgroundSize} = getComputedStyle(node, pseudo); return {width:parseFloat(width), height:parseFloat(height), backgroundSize}; };
      return {parts:[read(element, '::before'), read(element, '::after')], dots:read(element.querySelector('.idsSplitter-grip'), '::before')};
    });
    expect(marks.parts.map(part => part.width)).toEqual([1, 1]);
    expect(marks.parts[0].height).toBeGreaterThan(0);
    expect(marks.parts[0].height).toBeCloseTo(marks.parts[1].height, 1);
    expect(marks.parts[0].height + marks.parts[1].height + box.height).toBeCloseTo(target.height, 1);
    // The narrow grip has two columns and four rows inside the same 24px drag target.
    expect(marks.dots).toEqual({width:8, height:28, backgroundSize:'4px 7px'});
    expect(await paint(handle)).toEqual((await looks(page)).rest);
  });

test('hover, drag and keyboard focus look different and settle back without moving content', {tag:['@theme']}, async ({page}) => {
  const handle = separator(page);
  await handle.scrollIntoViewIfNeeded();
  const look = await looks(page);
  expect(new Set(Object.values(look).map(state => JSON.stringify(state))).size).toBe(3);
  const before = await geometry(page);
  expect(await paint(handle)).toEqual(look.rest);
  await handle.hover();
  expect(await paint(handle)).toEqual(look.hover);
  expect(await geometry(page)).toEqual(before);
  await page.mouse.down();
  await expect(handle).toHaveAttribute('data-dragging','true');
  expect(await paint(handle)).toEqual(look.drag);
  expect(await geometry(page)).toEqual(before);
  await page.mouse.up();
  await expect(handle).not.toHaveAttribute('data-dragging');
  expect(await paint(handle)).toEqual(look.hover);
  await page.mouse.move(0, 0);
  expect(await paint(handle)).toEqual(look.rest);
  // The keyboard ring appears on its own, over the neutral marks.
  await page.getByLabel('메모',{exact:true}).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(handle).toBeFocused();
  await expect(handle).toHaveCSS('outline-width','2px');
  await expect(handle).toHaveCSS('outline-color', await token(page, '--ids-focus'));
  expect(await paint(handle)).toEqual(look.rest);
  expect(await geometry(page)).toEqual(before);
});

test('forced colors keep the line, dots, drag and focus visible', {tag:['@theme']}, async ({page}) => {
  await page.emulateMedia({forcedColors:'active'});
  const handle = separator(page);
  await handle.scrollIntoViewIfNeeded();
  const system = await page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.forcedColorAdjust = 'none';
    document.body.append(probe);
    const values = Object.fromEntries(['Canvas','CanvasText','Highlight','HighlightText'].map(name => {
      probe.style.color = name;
      return [name, getComputedStyle(probe).color];
    }));
    probe.remove();
    return values;
  });
  const text = [system.CanvasText, system.CanvasText];
  expect(await paint(handle)).toEqual({line:text, dot:system.CanvasText, fill:system.Canvas});
  await handle.hover();
  expect(await paint(handle)).toEqual({line:text, dot:system.Highlight, fill:system.Canvas});
  await page.mouse.down();
  await expect.poll(() => paint(handle)).toEqual({line:[system.Highlight, system.Highlight], dot:system.HighlightText, fill:system.Highlight});
  await page.mouse.up();
  await page.mouse.move(0, 0);
  await page.getByLabel('메모',{exact:true}).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(handle).toHaveCSS('outline-color', system.Highlight);
  expect(await paint(handle)).toEqual({line:text, dot:system.CanvasText, fill:system.Canvas});
});

test('the example can tint the navigation up to the line and keeps the panels, ratio and draft',
  {tag:['@mobile','@theme']}, async ({page}) => {
    const root = page.locator('#splitter-project .projectPanels');
    const choice = name => page.getByRole('group',{name:'탐색 패널 배경'}).getByRole('button',{name,exact:true});
    const panelFill = () => root.locator(':scope > .idsSplitter-panel').evaluateAll(panels => panels.map(panel => getComputedStyle(panel).backgroundColor));
    const note = page.getByLabel('메모',{exact:true});
    await note.fill('수정 중');
    await separator(page).press('ArrowRight');
    await expect(root).toHaveCSS('background-image','none');
    await choice('옅은 중립색').click();
    await expect(root).toHaveCSS('background-image', /linear-gradient/);
    // The package panels stay transparent; only the example paints a background.
    expect(await panelFill()).toEqual([transparent, transparent]);
    await expectRatio(page,38);
    await expect(note).toHaveValue('수정 중');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
    await choice('배경 없음').click();
    await expect(root).toHaveCSS('background-image','none');
  });

test('keyboard resize and reset preserve the active page and unsaved edits',
  {tag:['@mobile','@theme']}, async ({page}) => {
    const handle = separator(page);
    await expectRatio(page,36);
    await expect(handle).toHaveAttribute('aria-orientation','vertical');
    await expect(handle).toHaveAttribute('aria-valuemin','28');
    await expect(handle).toHaveAttribute('aria-valuemax','57');
    await page.getByRole('button',{name:'일정',exact:true}).click();
    const note = page.getByLabel('메모',{exact:true});
    await note.fill('수정 중');
    await page.keyboard.press('Shift+Tab');
    await expect(handle).toBeFocused();
    await expect(handle).toHaveCSS('outline-style','solid');
    for (const [key,value] of [['ArrowRight',38],['Home',28],['ArrowLeft',28],['End',57],['ArrowRight',57],['Enter',36]]) {
      await handle.press(key);
      await expectRatio(page,value);
    }
    await handle.press('End');
    await page.getByRole('button',{name:'기본 너비',exact:true}).click();
    await expectRatio(page,36);
    await handle.press('Home');
    await handle.dblclick();
    await expectRatio(page,36);
    for (const width of [320,1440,320]) {
      await page.setViewportSize({width,height:740});
      await expectRatio(page,36);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await expect(note).toHaveValue('수정 중');
      await expect(page.getByRole('button',{name:'일정',exact:true})).toHaveAttribute('aria-current','true');
    }
  });

test('the full height and both 24px edges start a drag that follows the captured pointer', async ({page})=>{
  const handle = separator(page);
  await page.getByRole('button',{name:'일정',exact:true}).click();
  const note = page.getByLabel('메모',{exact:true});
  await note.fill('수정 중');
  await handle.scrollIntoViewIfNeeded();
  for (const [edgeX, edgeY] of [[1,.5],[23,.5],[1,0],[23,1]]) {
    await page.getByRole('button',{name:'기본 너비',exact:true}).click();
    await expectRatio(page,36);
    const {x,y,height} = await handle.boundingBox();
    const startY = y + Math.min(height-1, Math.max(1, height*edgeY));
    await page.mouse.move(x+edgeX,startY);
    await page.mouse.down();
    await page.mouse.move(x+edgeX+400,y+height+20);
    await expectRatio(page,57);
    await expect(handle).toHaveAttribute('data-dragging','true');
    await page.mouse.move(x+edgeX-190,y-10);
    await expectRatio(page,28);
    await page.mouse.up();
    await expect(handle).not.toHaveAttribute('data-dragging');
    await page.mouse.move(x+200,y);
    await expectRatio(page,28);
  }
  await expect(note).toHaveValue('수정 중');
  await expect(page.getByRole('button',{name:'일정',exact:true})).toHaveAttribute('aria-current','true');
});

test('a touch drag from either edge resizes, highlights and releases on cancellation', {tag:['@mobile','@mobile-only']}, async ({page})=>{
  const session = await page.context().newCDPSession(page);
  const handle = separator(page);
  const look = await looks(page);
  const touch = (type, point) => session.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
  for (const [edgeX, edgeY, target, value, finish] of [[2,.1,295,57,'touchCancel'],[22,.9,20,28,'touchEnd']]) {
    // The first drag narrows the detail panel. Its text wraps, so the next
    // touch point can end up below the viewport even though the grip is visible.
    await handle.evaluate(element => element.scrollIntoView({block:'center', behavior:'instant'}));
    const box = await handle.boundingBox();
    const y = box.y + box.height*edgeY;
    expect(await handle.evaluate((el,point) => el.contains(document.elementFromPoint(point.x,point.y)), {x:box.x+edgeX,y})).toBe(true);
    await touch('touchStart',{x:box.x+edgeX,y});
    await touch('touchMove',{x:target,y});
    await expectRatio(page,value);
    expect(await paint(handle)).toEqual(look.drag);
    await touch(finish);
    await expect(handle).not.toHaveAttribute('data-dragging');
    // Touch leaves no hover color behind.
    expect(await paint(handle)).toEqual(look.rest);
    await expectRatio(page,value);
  }
});

test('the master-detail pattern shares the line and keeps its split', {tag:['@theme']}, async ({page})=>{
  await page.goto('/index.html#/patterns/master-detail');
  const handle = page.getByRole('separator',{name:'목록 너비',exact:true});
  await expect(handle).toHaveAttribute('aria-valuenow','40');
  expect(await paint(handle)).toEqual((await looks(page)).rest);
  const edges = await handle.evaluate(element => {
    const box = element.getBoundingClientRect(), root = element.parentElement.getBoundingClientRect();
    return [box.width, box.top - root.top, box.bottom - root.bottom];
  });
  for (const [index, value] of [24,0,0].entries()) expect(edges[index]).toBeCloseTo(value,1);
  await handle.press('ArrowRight');
  await expect(handle).toHaveAttribute('aria-valuenow','45');
  await handle.dblclick();
  await expect(handle).toHaveAttribute('aria-valuenow','40');
});
