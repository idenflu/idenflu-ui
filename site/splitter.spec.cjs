const { test, expect } = require('@playwright/test');

test.beforeEach(async ({page}) => {
  await page.goto('/index.html#/components/splitter');
  await expect(page.locator('#splitter-project')).toBeVisible();
});

const separator = page => page.getByRole('separator', {name:'프로젝트 탐색 너비'});
async function expectGripColors(handle, active) {
  const grip = handle.locator('.idsSplitter-grip');
  const colors = await grip.evaluate((element, active) => {
    const probe = document.createElement('span');
    probe.style.color = active ? 'var(--primary)' : 'var(--text-muted)';
    probe.style.borderColor = active ? 'var(--primary)' : 'var(--border-strong)';
    probe.style.backgroundColor = active ? 'var(--surface-selected)' : 'var(--surface)';
    element.append(probe);
    const {color, borderTopColor, backgroundColor} = getComputedStyle(probe);
    probe.remove();
    return {color, borderTopColor, backgroundColor};
  }, active);
  await expect(grip).toHaveCSS('color', colors.color);
  await expect(grip).toHaveCSS('border-top-color', colors.borderTopColor);
  await expect(grip).toHaveCSS('background-color', colors.backgroundColor);
}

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

test('the toolbar rule spans both panels and the grip sits on the divider',
  {tag:['@mobile','@theme']}, async ({page}) => {
    const handle = separator(page);
    const panels = page.locator('#splitter-project .projectPanels');
    const header = await panels.evaluate(root => {
      const toolbar = root.previousElementSibling;
      const line = toolbar.getBoundingClientRect();
      const body = root.getBoundingClientRect();
      return {
        border: getComputedStyle(toolbar).borderBottomWidth,
        aligned: line.left === body.left && line.right === body.right && line.bottom === body.top,
      };
    });
    expect(header).toEqual({border:'1px', aligned:true});
    const nav = panels.getByRole('group', {name:'내용 선택'});
    await expect(nav).toHaveCSS('border-top-width','0px');
    await expect(nav.getByRole('button').first()).toHaveCSS('border-bottom-width','0px');
    const grip = handle.locator('.idsSplitter-grip');
    await expect(grip).toHaveCSS('border-top-width','1px');
    const target = await handle.boundingBox();
    const box = await grip.boundingBox();
    const icon = await grip.locator('.idsIcon-root').boundingBox();
    expect(target.width).toBe(24);
    expect(box.width).toBe(12);
    expect(box.height).toBe(38);
    expect(icon.x + icon.width / 2).toBeCloseTo(box.x + box.width / 2, 1);
    expect(box.x + box.width / 2).toBeCloseTo(target.x + target.width / 2, 1);
    expect(box.y + box.height / 2).toBeCloseTo(target.y + target.height / 2, 1);
  });

test('the grip highlights on hover and returns to neutral on pointer exit', {tag:['@theme']}, async ({page}) => {
  const handle = separator(page);
  await expectGripColors(handle, false);
  await handle.hover();
  await expectGripColors(handle, true);
  await page.mouse.move(0, 0);
  await expectGripColors(handle, false);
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
    await expectGripColors(handle, true);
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

test('mouse capture follows the pointer outside the grip and releases on pointerup', async ({page})=>{
  const handle = separator(page);
  await handle.scrollIntoViewIfNeeded();
  const {x,y,height} = await handle.boundingBox();
  // The transparent edge outside the visible grip still starts a drag.
  await page.mouse.move(x+1,y+height/2);
  await page.mouse.down();
  await page.mouse.move(x+400,y+height);
  await expectRatio(page,57);
  await page.mouse.move(x-190,y-10);
  await expectRatio(page,28);
  await page.mouse.up();
  await page.mouse.move(x+200,y);
  await expectRatio(page,28);
});

test('a touch drag resizes and releases on cancellation', {tag:['@mobile','@mobile-only']}, async ({page})=>{
  const session = await page.context().newCDPSession(page);
  const handle = separator(page);
  await handle.scrollIntoViewIfNeeded();
  const touch = (type, point) => session.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
  for (const [target, value, finish] of [[295,57,'touchCancel'],[20,28,'touchEnd']]) {
    const box = await handle.boundingBox();
    const y = box.y + box.height/2;
    await touch('touchStart',{x:box.x+box.width/2,y});
    await touch('touchMove',{x:target,y});
    await expectRatio(page,value);
    await touch(finish);
    await expectRatio(page,value);
  }
});
