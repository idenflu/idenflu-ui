const {test,expect}=require('@playwright/test');

const fillGroups=[
  ['선택 토글',['bookmark','star','heart','pin']],
  ['필터 적용',['filter']],
  ['홈·프로젝트 메뉴',['home','dashboard','grid','folder','clock']],
  ['일정·관리 메뉴',['calendar','user','shield-check','settings','bell']],
  ['결과·안내',['info','check-circle','warning','x-circle']],
  ['작업 상태',['pause-circle','minus-circle','ban']],
];
const fillNames=fillGroups.flatMap(([,names])=>names);
const maskOf=locator=>locator.evaluate(node=>getComputedStyle(node).maskImage);

test('the bookmark IconButton switches between Outline and Fill with aria-pressed by mouse and keyboard',{tag:['@theme','@mobile']},async({page})=>{
  await page.goto('/index.html#/components/icon-button');
  const states=page.locator('#icon-button-states');
  const bookmark=states.getByRole('button',{name:'북마크',exact:true});
  const icon=bookmark.locator('.idsIcon-root');
  await expect(bookmark).toHaveAttribute('aria-pressed','false');
  await expect(icon).not.toHaveClass(/idsIcon-fill/);
  const outline=await maskOf(icon);
  expect(outline).toContain('data:image/svg+xml');

  await bookmark.click();
  await expect(bookmark).toHaveAttribute('aria-pressed','true');
  await expect(icon).toHaveClass(/idsIcon-fill/);
  const fill=await maskOf(icon);
  expect(fill).toContain('data:image/svg+xml');
  expect(fill).not.toBe(outline);
  await expect(bookmark).toHaveAccessibleName('북마크');
  await expect(states.getByRole('status').filter({hasText:/^북마크 (저장|해제)됨$/})).toHaveText('북마크 저장됨');

  await bookmark.press('Enter');
  await expect(bookmark).toHaveAttribute('aria-pressed','false');
  expect(await maskOf(icon)).toBe(outline);
  await bookmark.press('Space');
  await expect(bookmark).toHaveAttribute('aria-pressed','true');
  expect(await maskOf(icon)).toBe(fill);

  await states.getByRole('button',{name:'북마크 초기화',exact:true}).click();
  await expect(bookmark).toHaveAttribute('aria-pressed','false');
  await expect(icon).not.toHaveClass(/idsIcon-fill/);
  expect(await maskOf(icon)).toBe(outline);
  await expect(bookmark).toHaveAccessibleName('북마크');
  // The icon stays decorative; the button name and pressed state carry the meaning.
  await expect(icon).toHaveAttribute('aria-hidden','true');
});

test('Foundations compares the 22 Outline and Fill drawings at 16px and 24px in the same color',{tag:['@theme','@mobile']},async({page})=>{
  await page.goto('/index.html#/foundations/icons');
  const section=page.locator('#icon-fill-variants');
  for(const [label,names] of fillGroups) await expect(section.getByRole('region',{name:label,exact:true}).locator('code')).toHaveText(names);
  const pairs=section.locator('.site-icon-pairs');
  for(const name of fillNames) {
    const outline=pairs.locator(`.icon-${name}:not(.idsIcon-fill)`), fill=pairs.locator(`.idsIcon-fill.icon-${name}`);
    await expect(outline).toHaveCount(2);
    await expect(fill).toHaveCount(2);
    for(const index of [0,1]) {
      const size=[16,24][index];
      const [a,b]=await Promise.all([outline.nth(index),fill.nth(index)].map(item=>item.evaluate(node=>{const css=getComputedStyle(node),box=node.getBoundingClientRect();return {mask:css.maskImage,ink:css.backgroundColor,color:css.color,width:box.width,height:box.height};})));
      expect(a.width,name).toBe(size);expect(b.width,name).toBe(size);expect(b.height,name).toBe(size);
      expect(b.mask,name).toContain('data:image/svg+xml');
      expect(b.mask,name).not.toBe(a.mask);
      expect(b.ink,name).toBe(a.ink);
      expect(b.ink,name).toBe(b.color);
      // Rendered pixels differ, so the two drawings stay apart in the current theme.
      expect(Buffer.compare(await outline.nth(index).screenshot(),await fill.nth(index).screenshot()),name).not.toBe(0);
    }
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)).toBe(false);
});

test('the icon list switches to the Fill drawings and shows both forms in the usage code',{tag:'@mobile'},async({page})=>{
  await page.goto('/index.html#/foundations/icons');
  const names=page.locator('.site-icons button > span:nth-child(2)');
  await expect(names).toHaveCount(205);
  const form=page.getByRole('group',{name:'아이콘 형태',exact:true});
  await form.getByRole('button',{name:'Fill',exact:true}).click();
  await expect(form.getByRole('button',{name:'Fill',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(names).toHaveCount(22);
  await expect(page.locator('.site-icons .idsIcon-fill')).toHaveCount(22);
  await expect(page.locator('.site-icon-browser [role=status]')).toContainText('Fill 지원 22개 중 22개');
  await page.getByRole('searchbox',{name:'아이콘 검색',exact:true}).fill('bookmark');
  await expect(names).toHaveText(['bookmark']);
  await page.getByRole('button',{name:'bookmark 사용 코드',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'아이콘 사용 코드'});
  await expect(dialog.getByRole('group',{name:'bookmark Outline과 Fill 비교'}).locator('.idsIcon-root')).toHaveCount(2);
  await expect(dialog).toContainText('<Icon name="bookmark" variant="fill" size={24} />');
  await dialog.getByRole('button',{name:'선택 닫기',exact:true}).click();
  await page.getByRole('searchbox',{name:'아이콘 검색',exact:true}).fill('search');
  await expect(names).toHaveCount(0);
  await page.getByRole('button',{name:'검색 초기화',exact:true}).click();
  await expect(names).toHaveCount(205);
  await expect(page.locator('.site-icons .idsIcon-fill')).toHaveCount(0);
});
