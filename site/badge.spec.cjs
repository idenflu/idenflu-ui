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

test('BadgeAnchor overlays dots and counts while the icon button handles focus and activation', { tag: ['@theme', '@mobile'] }, async ({ page }) => {
  await page.goto('/index.html#/components/badge');
  const section = page.locator('#badge-anchor');
  // The site demo anchors each badge on the whole IconButton: the dot sits 2px inside
  // the top-right corner ({ top: 2, right: 2 }) and the count sticks out 2px ({ top: -2, right: -2 }).
  const alerts = section.getByRole('button', { name: '알림, 읽지 않은 알림 있음', exact: true });
  const alertAnchor = section.locator('.idsBadgeAnchor-root').filter({ has: page.getByRole('button', { name: /^알림, 읽지 않은 알림/ }) });
  await alerts.scrollIntoViewIfNeeded();
  const dot = alertAnchor.locator('.idsBadge-dot');
  await expect(dot).toBeVisible();
  await expect(dot).toHaveAttribute('aria-hidden', 'true');
  const [bellBox, alertsBox, dotBox] = await boxesOf(alertAnchor, ['button', '.idsBadge-dot']);
  expect(bellBox).toEqual(alertsBox);
  expect(dotBox.width).toBe(6);
  expect(dotBox.height).toBe(6);
  expect(dotBox.y).toBeCloseTo(bellBox.y + 2);
  expect(dotBox.x + dotBox.width).toBeCloseTo(bellBox.x + bellBox.width - 2);

  const countButton = section.getByRole('button', { name: /배송 알림/ });
  const countAnchor = section.locator('.idsBadgeAnchor-root').filter({ has: page.getByRole('button', { name: /배송 알림/ }) });
  const count = countAnchor.locator('.idsBadge-rounded');
  await expect(count).toHaveText('3');
  await expect(count).toHaveAttribute('aria-hidden', 'true');
  const [anchorBox, single] = await boxesOf(countAnchor, ['.idsBadge-rounded']);
  expect(single.width).toBe(single.height);
  expect(single.y).toBeCloseTo(anchorBox.y - 2);
  expect(single.x + single.width).toBeCloseTo(anchorBox.x + anchorBox.width + 2);

  // The dot ignores the pointer, so a click at its current center must reach the button underneath.
  await dot.click({ force: true });
  const readAlerts = section.getByRole('button', { name: '알림, 읽지 않은 알림 없음', exact: true });
  await expect(readAlerts).toBeFocused();
  await expect(alertAnchor.locator('.idsBadge-dot')).toHaveCount(0);

  await page.keyboard.press('Tab');
  await expect(countButton).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(countButton).toHaveAccessibleName('배송 알림, 124개');
  await expect(count).toHaveText('99+');
  const overflow = await count.boundingBox();
  expect(overflow.width).toBeGreaterThan(single.width);
  expect(overflow.x + overflow.width).toBeCloseTo(single.x + single.width);
});

test('Badge and Alert have separate navigation, demos and React examples', { tag: ['@theme', '@mobile'] }, async ({ page, isMobile }) => {
  const base = '/index.html#/';
  await page.goto(base + 'components/feedback?section=badge-anchor');
  await expect(page).toHaveURL(/components\/badge\?section=badge-anchor$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Badge' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '인라인 알림', exact: true })).toHaveCount(0);
  const code = page.getByRole('region', { name: 'React 사용 예시 코드', exact: true });
  await expect(code).toContainText('export function BadgeExample');
  await expect(code).toContainText('<BadgeAnchor');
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
