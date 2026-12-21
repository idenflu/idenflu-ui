const {test,expect}=require('@playwright/test');

test('solid badges stay readable, distinct and unclipped across themes and mobile',{tag:['@theme','@mobile']},async({page})=>{
  await page.goto('/index.html#/components/badge');
  const soft=page.getByRole('group',{name:'상태별 배지',exact:true}).locator('.idsBadge-root');
  const solid=page.getByRole('group',{name:'반전 상태별 배지',exact:true}).locator('.idsBadge-root');
  await expect(solid).toHaveText(['대기','진행 중','완료','주의','오류']);
  const palettes=await solid.evaluateAll(elements=>elements.map(element=>{
    const style=getComputedStyle(element),bounds=element.getBoundingClientRect();
    const luminance=color=>color.match(/[\d.]+/g).slice(0,3).map(value=>{
      const channel=Number(value)/255;
      return channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4;
    }).reduce((sum,value,index)=>sum+value*[.2126,.7152,.0722][index],0);
    const a=luminance(style.color),b=luminance(style.backgroundColor);
    return {background:style.backgroundColor,text:style.color,height:bounds.height,contrast:(Math.max(a,b)+.05)/(Math.min(a,b)+.05),visible:bounds.left>=0&&bounds.right<=innerWidth};
  }));
  expect(new Set(palettes.map(item=>item.background)).size).toBe(5);
  expect(new Set(palettes.map(item=>item.text)).size).toBe(1);
  if(await page.locator('html').getAttribute('data-theme')!=='dark'){
    expect(palettes.every(item=>item.text==='rgb(255, 255, 255)')).toBe(true);
  }
  for(let index=0;index<palettes.length;index++){
    const palette=palettes[index];
    expect(palette.contrast).toBeGreaterThanOrEqual(4.5);
    expect(palette.visible).toBe(true);
    expect(palette.background).not.toBe(await soft.nth(index).evaluate(element=>getComputedStyle(element).backgroundColor));
    expect(palette.height).toBe((await soft.nth(index).boundingBox()).height);
  }
  const icons=page.getByRole('group',{name:'아이콘 반전 배지',exact:true}).locator('.idsBadge-root');
  for(const badge of await icons.all()){
    expect(await badge.locator('.idsIcon').evaluate(element=>getComputedStyle(element).color)).toBe(await badge.evaluate(element=>getComputedStyle(element).color));
  }
});

// Late layout above a section can still scroll it, so related boxes are measured in one frame.
const boxesOf = (anchor, selectors) => anchor.evaluate((root, list) => [root, ...list.map(selector => root.querySelector(selector))]
  .map(element => { const { x, y, width, height } = element.getBoundingClientRect(); return { x, y, width, height }; }), selectors);

// The Badge wrapping a target: its anchor span holds the target and an aria-hidden overlay.
const anchorOf = target => target.locator('xpath=ancestor::span[contains(concat(" ", normalize-space(@class), " "), " idsBadge-anchor ")][1]');

test('Badge overlays a dot and a count on its target, which keeps focus while the alert changes', { tag: ['@theme', '@mobile'] }, async ({ page }) => {
  await page.goto('/index.html#/components/badge');
  const section = page.locator('#badge-anchor');
  const alerts = section.getByRole('button', { name: '알림, 읽지 않은 알림 있음', exact: true });
  await alerts.scrollIntoViewIfNeeded();
  const alertAnchor = anchorOf(section.getByRole('button', { name: /^알림, 읽지 않은 알림/ }));
  const dotOverlay = alertAnchor.locator('.idsBadge-overlay');
  const dot = dotOverlay.locator('.idsBadge-dot');
  await expect(dot).toBeVisible();
  // The overlay is hidden from assistive technology: the button name carries the alert once.
  await expect(dotOverlay).toHaveAttribute('aria-hidden', 'true');
  await expect(dotOverlay).toHaveCSS('pointer-events', 'none');
  await expect(dot).toHaveClass(/idsBadge-danger/);
  const [bellAnchor, bellBox, dotBox] = await boxesOf(alertAnchor, ['button', '.idsBadge-dot']);
  expect(bellBox).toEqual(bellAnchor);
  expect(dotBox.width).toBe(dotBox.height);
  // Default position: the top right corner of the target.
  expect(dotBox.y).toBeCloseTo(bellBox.y);
  expect(dotBox.x + dotBox.width).toBeCloseTo(bellBox.x + bellBox.width);

  const countButton = section.getByRole('button', { name: /배송 알림/ });
  const countAnchor = anchorOf(countButton);
  const countOverlay = countAnchor.locator('.idsBadge-overlay');
  const count = countOverlay.locator('.idsBadge-count');
  await expect(count).toHaveText('3');
  await expect(countOverlay).toHaveAttribute('aria-hidden', 'true');
  await expect(count).toHaveClass(/idsBadge-danger/);
  await expect(count).toHaveClass(/idsBadge-fill/);
  await expect(countButton).toHaveAccessibleName('배송 알림, 3개');
  const [anchorBox, single] = await boxesOf(countAnchor, ['.idsBadge-count']);
  // One digit is a circle. Without an offset a count sits 6px above and 4px outside the corner,
  // so a wide 99+ leaves more of the target visible; the dot above stays on the corner.
  expect(single.width).toBe(single.height);
  expect(single.y).toBeCloseTo(anchorBox.y - 6);
  expect(single.x + single.width).toBeCloseTo(anchorBox.x + anchorBox.width + 4);

  // The dot ignores the pointer, so a click at its center reaches the button underneath.
  // dot={false} keeps the same wrapper and button: the button is not remounted and keeps focus.
  const bellHandle = await alerts.elementHandle();
  await dot.click({ force: true });
  const readAlerts = section.getByRole('button', { name: '알림, 읽지 않은 알림 없음', exact: true });
  await expect(readAlerts).toBeFocused();
  await expect(alertAnchor.locator('.idsBadge-overlay')).toHaveCount(0);
  expect(await readAlerts.evaluate((node, original) => node === original, bellHandle)).toBe(true);
  // Keyboard activation brings the dot back, again without moving focus.
  await page.keyboard.press('Enter');
  await expect(alerts).toBeFocused();
  await expect(dot).toBeVisible();
  expect(await alerts.evaluate((node, original) => node === original, bellHandle)).toBe(true);
  await page.keyboard.press('Space');
  await expect(readAlerts).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(countButton).toBeFocused();
  const countHandle = await countButton.elementHandle();
  await page.keyboard.press('Enter');
  await expect(countButton).toHaveAccessibleName('배송 알림, 124개');
  await expect(countButton).toBeFocused();
  expect(await countButton.evaluate((node, original) => node === original, countHandle)).toBe(true);
  await expect(count).toHaveText('99+');
  // Several characters make a capsule that still ends at the same corner.
  const overflow = await count.boundingBox();
  expect(overflow.width).toBeGreaterThan(single.width);
  expect(overflow.height).toBe(single.height);
  expect(overflow.x + overflow.width).toBeCloseTo(single.x + single.width);
  // 99+ on the 36px button covers less than half of its height.
  const target = await countButton.boundingBox();
  expect(overflow.y + overflow.height - target.y).toBeLessThan(target.height / 2);
});

test('one Badge shows a dot, 3 and 99+ and names each alert once', { tag: ['@theme', '@mobile'] }, async ({ page }) => {
  await page.goto('/index.html#/components/badge?section=badge-count');
  const group = page.locator('#badge-count').getByRole('group', { name: '알림 표시 비교', exact: true });
  const buttons = group.getByRole('button');
  await expect(buttons).toHaveCount(4);
  const overlays = group.locator('.idsBadge-anchor > .idsBadge-overlay');
  await expect(overlays).toHaveCount(4);
  for (const overlay of await overlays.all()) await expect(overlay).toHaveAttribute('aria-hidden', 'true');
  await expect(overlays.nth(0).locator('.idsBadge-dot')).toBeVisible();
  await expect(overlays.nth(0)).toHaveText('');
  await expect(overlays.nth(1)).toHaveText('3');
  await expect(overlays.nth(2)).toHaveText('99+');
  await expect(overlays.nth(3)).toHaveText('12');
  // The number is not part of any accessible name twice: the label alone states it.
  await expect(buttons.nth(1)).toHaveAccessibleName('메시지, 읽지 않은 메시지 3개');
  await expect(buttons.nth(2)).toHaveAccessibleName('배송, 처리할 배송 124개');
  // Default is the filled danger; color changes it.
  const fills = await group.locator('.idsBadge-count').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).backgroundColor));
  expect(fills[0]).toBe(fills[1]);
  expect(fills[2]).not.toBe(fills[0]);
  expect(await overlays.nth(0).locator('.idsBadge-dot').evaluate(node => getComputedStyle(node).backgroundColor)).toBe(fills[0]);
  const sizes = await group.locator('.idsBadge-count').evaluateAll(nodes => nodes.map(node => { const { width, height } = node.getBoundingClientRect(); return { width, height }; }));
  expect(sizes[0].width).toBe(sizes[0].height);
  expect(sizes[1].width).toBeGreaterThan(sizes[1].height);
  // count 0 hides only the mark, a count takes variant="default", and count with dot shows a dot.
  const extra = page.locator('#badge-count').getByRole('group', { name: '개수 0과 연한 배지', exact: true });
  const extraAnchors = extra.locator('.idsBadge-anchor');
  await expect(extraAnchors).toHaveCount(3);
  await expect(extra.getByRole('button', { name: '메시지, 읽지 않은 메시지 없음', exact: true })).toBeVisible();
  await expect(extraAnchors.nth(0).locator('.idsBadge-overlay')).toHaveCount(0);
  await expect(extraAnchors.nth(1).locator('.idsBadge-count')).toHaveText('5');
  await expect(extraAnchors.nth(1).locator('.idsBadge-count')).toHaveClass(/idsBadge-default/);
  await expect(extraAnchors.nth(2).locator('.idsBadge-dot')).toBeVisible();
  await expect(extraAnchors.nth(2).locator('.idsBadge-overlay')).toHaveText('');
  // Tab reaches only the targets, in order.
  await buttons.first().focus();
  for (let index = 1; index < 4; index++) {
    await page.keyboard.press('Tab');
    await expect(buttons.nth(index)).toBeFocused();
  }
});

test('Badge offset moves the overlay while the target keeps pointer and keyboard activation', { tag: ['@theme', '@mobile'] }, async ({ page }) => {
  await page.goto('/index.html#/components/badge?section=badge-offset');
  const group = page.locator('#badge-offset').getByRole('group', { name: '배지 위치 비교', exact: true });
  const edges = name => anchorOf(group.getByRole(name.startsWith('김민수') ? 'img' : 'button', { name, exact: true })).evaluate(anchor => {
    const target = anchor.firstElementChild.getBoundingClientRect();
    const mark = anchor.querySelector('.idsBadge-overlay > .idsBadge-root').getBoundingClientRect();
    return { top: mark.top - target.top, right: target.right - mark.right, bottom: target.bottom - mark.bottom };
  });
  // No offset: a count defaults to top -6px and right -4px.
  const base = await edges('기본 위치, 알림 3개');
  expect(base.top).toBeCloseTo(-6);
  expect(base.right).toBeCloseTo(-4);
  // An explicit offset is taken as given, so 0 puts the count on the corner.
  const corner = await edges('모서리 위치, 알림 3개');
  expect(corner.top).toBeCloseTo(0);
  expect(corner.right).toBeCloseTo(0);
  const outside = await edges('바깥쪽 위치, 알림 3개');
  expect(outside.top).toBeCloseTo(-10);
  expect(outside.right).toBeCloseTo(-10);
  const inside = await edges('안쪽 위치, 새 알림 있음');
  expect(inside.top).toBeCloseTo(4);
  expect(inside.right).toBeCloseTo(4);
  const avatar = await edges('김민수, 접속 중');
  expect(avatar.bottom).toBeCloseTo(0);
  expect(avatar.right).toBeCloseTo(0);

  // A click on the moved overlay still lands on the button, and the keyboard order is unchanged.
  const moved = group.getByRole('button', { name: '바깥쪽 위치, 알림 3개', exact: true });
  await moved.evaluate(button => { button.addEventListener('click', () => { button.dataset.clicks = String(Number(button.dataset.clicks || 0) + 1); }); });
  const inner = group.getByRole('button', { name: '안쪽 위치, 새 알림 있음', exact: true });
  await inner.evaluate(button => { button.addEventListener('click', () => { button.dataset.clicks = String(Number(button.dataset.clicks || 0) + 1); }); });
  await anchorOf(inner).locator('.idsBadge-dot').click({ force: true });
  await expect(inner).toHaveAttribute('data-clicks', '1');
  await moved.focus();
  await page.keyboard.press('Enter');
  await expect(moved).toHaveAttribute('data-clicks', '1');
  await page.keyboard.press('Tab');
  await expect(inner).toBeFocused();
});

test('text Badge and BadgeAnchor examples keep working in the compatibility sections', { tag: ['@theme'] }, async ({ page }) => {
  await page.goto('/index.html#/components/badge?section=badge-compat');
  await expect(page.locator('#badge-compat').getByRole('region', { name: '이전 사용법과 호환 코드', exact: true })).toContainText('<Badge dot={hasUnread}>');
  const legacy = page.locator('#badge-anchor-compat').getByRole('group', { name: 'BadgeAnchor 예제', exact: true });
  const anchors = legacy.locator('.idsBadgeAnchor-root');
  await expect(anchors).toHaveCount(2);
  await expect(anchors.nth(0).locator('.idsBadge-dot')).toHaveAttribute('aria-hidden', 'true');
  await expect(anchors.nth(1).locator('.idsBadge-pill')).toHaveText('99+');
  await expect(page.getByRole('group', { name: '상태별 배지', exact: true }).locator('.idsBadge-root')).toHaveText(['대기', '진행 중', '완료', '주의', '오류']);
  // The standalone text badges stay spans without the overlay wrapper.
  await expect(page.getByRole('group', { name: '상태별 배지', exact: true }).locator('.idsBadge-anchor')).toHaveCount(0);
});

test('Badge and Alert have separate navigation, demos and React examples', { tag: ['@theme', '@mobile'] }, async ({ page, isMobile }) => {
  const base = '/index.html#/';
  await page.goto(base + 'components/feedback?section=badge-anchor');
  await expect(page).toHaveURL(/components\/badge\?section=badge-anchor$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Badge' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '인라인 알림', exact: true })).toHaveCount(0);
  const code = page.getByRole('region', { name: 'React 사용 예시 코드', exact: true });
  await expect(code).toContainText('export function BadgeExample');
  await expect(code).toContainText('<Badge dot={unread}>');
  await expect(code).toContainText('<Badge count={count} max={99}>');
  await expect(code).not.toContainText('<BadgeAnchor');
  await expect(code).not.toContainText('<Alert');

  if (isMobile) await page.getByRole('button', { name: '메뉴', exact: true }).click();
  const navigation = page.getByRole('navigation', { name: '문서 탐색' });
  await expect(navigation.getByRole('treeitem', { name: 'Badge', exact: true })).toHaveAttribute('href', '#/components/badge');
  await navigation.getByRole('treeitem', { name: 'Alert', exact: true }).click();
  await expect(page).toHaveURL(/components\/alert$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Alert' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '배지 사이즈', exact: true })).toHaveCount(0);
  await expect(code).toContainText('export function AlertExample');
  await expect(code).not.toContainText('<Badge');

  const feedback = page.locator('#alert-live-feedback');
  const success = feedback.getByRole('status').filter({ hasText: '저장 완료' });
  await feedback.getByRole('button', { name: '완료 예시 표시' }).click();
  await expect(success).toBeVisible();
  await feedback.getByRole('button', { name: '오류 예시 표시' }).click();
  await expect(feedback.getByRole('alert')).toContainText('저장 실패');
  await expect(feedback.getByRole('alert').getByRole('button')).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(feedback.getByRole('button', { name: '다시 시도' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(success).toBeVisible();

  await page.goto(base + 'components/accordion');
  await page.locator('summary').filter({ hasText: '어떤 내용을 넣으면 좋을까요?' }).click();
  await page.getByRole('link', { name: 'Alert 예시 보기' }).click();
  await expect(page).toHaveURL(/components\/alert$/);
});
