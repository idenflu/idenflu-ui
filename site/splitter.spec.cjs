const { test, expect } = require('@playwright/test');

test.beforeEach(async ({page}) => {
  await page.goto('/index.html#/components/splitter');
  await expect(page.locator('#splitter-project')).toBeVisible();
});

const separator = page => page.getByRole('separator', {name:'프로젝트 탐색 너비'});
const transparent = 'rgba(0, 0, 0, 0)';
// The dashed line on the start side and the bar in the middle.
const paint = handle => handle.evaluate(element => {
  const style = getComputedStyle(element);
  return {line:style.borderInlineStartColor, bar:getComputedStyle(element, '::before').backgroundColor};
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
  const line = await token(page, '--ids-border-strong');
  const active = {line, bar:await token(page, '--ids-primary')};
  return {rest:{line, bar:await token(page, '--ids-text-secondary')}, hover:active, drag:active};
}
// Everything that draws the handle, to compare it with the width handle of the Playground.
const appearance = handle => handle.evaluate(element => {
  const pick = (style, names) => Object.fromEntries(names.map(name => [name, style[name]]));
  return {
    handle:pick(getComputedStyle(element), ['width','display','alignItems','justifyContent','boxSizing','backgroundColor','cursor','touchAction',
      'borderInlineStartWidth','borderInlineStartStyle','borderInlineStartColor','borderInlineEndWidth','borderTopWidth','borderBottomWidth','boxShadow']),
    bar:pick(getComputedStyle(element, '::before'), ['content','width','height','borderRadius','backgroundColor','backgroundImage','boxShadow']),
    after:getComputedStyle(element, '::after').content, children:element.childElementCount,
  };
});
// Panel and content boxes, to show that a state change moves nothing.
const geometry = page => page.locator('#splitter-project .projectPanels').evaluate(root =>
  [...root.children, ...root.querySelectorAll('button, input')].map(element => {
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

test('the handle looks the same as the width handle of the Playground', {tag:['@mobile','@theme']}, async ({page, isMobile}) => {
  const handle = separator(page);
  await handle.scrollIntoViewIfNeeded();
  const rest = await appearance(handle);
  if (!isMobile) await handle.hover();
  const hover = await appearance(handle);
  await page.goto('/index.html#/playground');
  const reference = page.locator('.preview-width-handle').first();
  await reference.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  expect(rest).toEqual(await appearance(reference));
  expect(rest.handle).toMatchObject({width:'24px', cursor:'col-resize', touchAction:'none', borderInlineStartStyle:'dashed', borderInlineStartWidth:'1px'});
  expect(rest.bar).toMatchObject({width:'4px', height:'32px', borderRadius:'2px'});
  if (isMobile) return;
  await reference.hover();
  expect(hover).toEqual(await appearance(reference));
  expect(hover.bar.backgroundColor).not.toBe(rest.bar.backgroundColor);
});

test('the handle fills the panel height under an unbroken toolbar line',
  {tag:['@mobile','@theme']}, async ({page}) => {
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
    expect(await paint(separator(page))).toEqual((await looks(page)).rest);
  });

test('hover, drag and keyboard focus are marked and settle back without moving content', {tag:['@theme']}, async ({page}) => {
  const handle = separator(page);
  await handle.scrollIntoViewIfNeeded();
  const look = await looks(page);
  expect(look.hover).not.toEqual(look.rest);
  const before = await geometry(page);
  expect(await paint(handle)).toEqual(look.rest);
  await handle.hover();
  expect(await paint(handle)).toEqual(look.hover);
  expect(await geometry(page)).toEqual(before);
  await page.mouse.down();
  await expect(handle).toHaveAttribute('data-dragging','true');
  expect(await paint(handle)).toEqual(look.drag);
  expect(await geometry(page)).toEqual(before);
  // The captured pointer keeps the mark and the cursor away from the handle.
  await page.mouse.move(5, 5);
  expect(await paint(handle)).toEqual(look.drag);
  await expect(handle).toHaveCSS('cursor','col-resize');
  await page.keyboard.press('Escape');
  await expect(handle).not.toHaveAttribute('data-dragging');
  await expectRatio(page,36);
  await page.mouse.up();
  await handle.hover();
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

test('forced colors keep the line, bar, drag and focus visible', {tag:['@theme']}, async ({page}) => {
  await page.emulateMedia({forcedColors:'active'});
  const handle = separator(page);
  await handle.scrollIntoViewIfNeeded();
  const system = await page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.forcedColorAdjust = 'none';
    document.body.append(probe);
    const values = Object.fromEntries(['Canvas','CanvasText','Highlight'].map(name => {
      probe.style.color = name;
      return [name, getComputedStyle(probe).color];
    }));
    probe.remove();
    return values;
  });
  expect(system.CanvasText).not.toBe(system.Canvas);
  expect(await paint(handle)).toEqual({line:system.CanvasText, bar:system.CanvasText});
  await handle.hover();
  expect(await paint(handle)).toEqual({line:system.CanvasText, bar:system.Highlight});
  await page.mouse.down();
  await expect.poll(() => paint(handle)).toEqual({line:system.CanvasText, bar:system.Highlight});
  await page.mouse.up();
  await page.mouse.move(0, 0);
  await page.getByLabel('메모',{exact:true}).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(handle).toHaveCSS('outline-color', system.Highlight);
  expect(await paint(handle)).toEqual({line:system.CanvasText, bar:system.CanvasText});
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

test.describe('collapsing and maximizing panels', () => {
  const key = 'splitter-example:orders';
  const area = page => page.locator('#splitter-collapse');
  const handleOf = page => page.getByRole('separator', {name:'주문 목록 너비'});
  const button = (page, name) => area(page).getByRole('button', {name, exact:true});
  const widths = page => handleOf(page).evaluate(handle => {
    const root = handle.parentElement.getBoundingClientRect().width;
    return [handle.previousElementSibling, handle.nextElementSibling].map(panel => Math.round(100 * panel.getBoundingClientRect().width / (root - 24)));
  });
  const saved = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);

  test('buttons collapse, maximize and restore the last width while the draft and focus survive', {tag:['@mobile','@theme']}, async ({page}) => {
    const handle = handleOf(page);
    await handle.press('ArrowRight');
    const note = page.getByLabel('배송 메모', {exact:true});
    await note.fill('오전 배송');
    await button(page,'서해물류').click();

    await button(page,'목록 접기').press('Enter');
    expect(await widths(page)).toEqual([0,100]);
    await expect(handle).toHaveAttribute('aria-valuenow','0');
    await expect(handle).toBeFocused();
    await expect(note).toHaveValue('오전 배송');
    // Tab goes from the handle to the shown panel, back out before the hidden one.
    await page.keyboard.press('Tab');
    await expect(button(page,'원래 분할로')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(button(page,'기본 배치')).toBeFocused();
    await button(page,'원래 분할로').press('Enter');
    expect(await widths(page)).toEqual([45,55]);
    await expect(button(page,'서해물류')).toHaveAttribute('aria-pressed','true');
    await expect(area(page).getByText('SO-102 · 서해물류')).toBeVisible();

    // Maximizing keeps the pressed button in place and focused in both directions.
    await button(page,'목록 최대화').press('Enter');
    expect(await widths(page)).toEqual([100,0]);
    await expect(note).toBeHidden();
    await expect(button(page,'원래 분할로')).toBeFocused();
    await page.keyboard.press('Enter');
    expect(await widths(page)).toEqual([45,55]);
    await expect(note).toHaveValue('오전 배송');

    await button(page,'상세 접기').click();
    expect(await widths(page)).toEqual([100,0]);
    await handle.dblclick();
    expect(await widths(page)).toEqual([45,55]);
    await expect(handle).toHaveAttribute('aria-valuenow','45');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  });

  test('dragging the edge handle opens a collapsed panel', async ({page}) => {
    const handle = handleOf(page);
    await button(page,'상세 접기').click();
    await handle.scrollIntoViewIfNeeded();
    const box = await handle.boundingBox();
    const root = await handle.evaluate(element => element.parentElement.getBoundingClientRect().width - 24);
    const y = box.y + 20;
    await page.mouse.move(box.x + 12, y);
    await page.mouse.down();
    await page.mouse.move(box.x + 12 - root * .1, y);
    await expect(handle).toHaveAttribute('aria-valuenow','100');
    await page.mouse.move(box.x + 12 - root * .5, y, {steps:8});
    await expect(handle).toHaveAttribute('aria-valuenow','50');
    await page.mouse.up();
    expect(await widths(page)).toEqual([50,50]);
    expect(await saved(page)).toEqual({value:50,collapsed:null});
  });

  test('a reload restores the width and the collapsed panel, and bad values open the defaults', async ({page}) => {
    await handleOf(page).press('End');
    await button(page,'상세 최대화').click();
    expect(await saved(page)).toEqual({value:70,collapsed:'start'});
    await page.reload();
    await expect(handleOf(page)).toHaveAttribute('aria-valuenow','0');
    await button(page,'원래 분할로').click();
    expect(await widths(page)).toEqual([70,30]);
    await button(page,'기본 배치').click();
    expect(await saved(page)).toEqual({value:40,collapsed:null});
    await page.evaluate(key => localStorage.setItem(key, '{broken'), key);
    await page.reload();
    await expect(handleOf(page)).toHaveAttribute('aria-valuenow','40');
  });

  test('blocked storage keeps the panels usable', async ({page}) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(key => {
      for (const name of ['getItem','setItem']) {
        const original = Storage.prototype[name];
        Storage.prototype[name] = function (...args) { if (args[0] === key) throw new DOMException('blocked','SecurityError'); return original.apply(this,args); };
      }
    }, key);
    await page.reload();
    await handleOf(page).press('ArrowRight');
    await expect(handleOf(page)).toHaveAttribute('aria-valuenow','45');
    await button(page,'목록 접기').click();
    await expect(handleOf(page)).toHaveAttribute('aria-valuenow','0');
    expect(errors).toEqual([]);
  });
});
