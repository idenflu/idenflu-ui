const {test,expect}=require('@playwright/test');
const { expectIcon, shape, shapes } = require('./tests/icon-shapes.cjs');

const fillGroups=[
  ['선택 토글',['bookmark','star','heart','pin']],
  ['필터 적용',['filter']],
  ['홈·프로젝트 메뉴',['home','dashboard','grid','folder','clock']],
  ['일정·관리 메뉴',['calendar','user','shield-check','settings','bell']],
  ['결과·안내',['info','check-circle','warning','x-circle']],
  ['작업 상태',['pause-circle','minus-circle','ban']],
];
const fillNames=fillGroups.flatMap(([,names])=>names);

test('the bookmark IconButton switches between Outline and Fill with aria-pressed by mouse and keyboard',{tag:['@theme','@mobile']},async({page})=>{
  await page.goto('/index.html#/components/icon-button');
  const states=page.locator('#icon-button-states');
  const bookmark=states.getByRole('button',{name:'북마크',exact:true});
  const icon=bookmark.locator('.idsIcon-root');
  await expect(bookmark).toHaveAttribute('aria-pressed','false');
  await expectIcon(bookmark, 'bookmark');

  await bookmark.click();
  await expect(bookmark).toHaveAttribute('aria-pressed','true');
  await expectIcon(bookmark, 'bookmark', true);
  await expect(bookmark).toHaveAccessibleName('북마크');
  await expect(states.getByRole('status').filter({hasText:/^북마크 (저장|해제)됨$/})).toHaveText('북마크 저장됨');

  await bookmark.press('Enter');
  await expect(bookmark).toHaveAttribute('aria-pressed','false');
  await expectIcon(bookmark, 'bookmark');
  await bookmark.press('Space');
  await expect(bookmark).toHaveAttribute('aria-pressed','true');
  await expectIcon(bookmark, 'bookmark', true);

  await states.getByRole('button',{name:'북마크 초기화',exact:true}).click();
  await expect(bookmark).toHaveAttribute('aria-pressed','false');
  await expectIcon(bookmark, 'bookmark');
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
    const pair=pairs.locator('li').filter({has:page.locator('code',{hasText:new RegExp('^'+name+'$')})});
    const forms=pair.locator('.site-icon-variant-pair');
    const outline=forms.first().locator('svg'), fill=forms.last().locator('svg');
    expect(await shapes(forms.first())).toEqual([shape(name),shape(name)]);
    expect(await shapes(forms.last())).toEqual([shape(name,true),shape(name,true)]);
    for(const index of [0,1]) {
      const size=[16,24][index];
      const [a,b]=await Promise.all([outline.nth(index),fill.nth(index)].map(item=>item.evaluate(node=>{
        const css=getComputedStyle(node),box=node.getBoundingClientRect();
        return {ink:css.stroke,color:css.color,width:box.width,height:box.height};
      })));
      for (const drawing of [a,b]) {
        expect(drawing.width,name).toBe(size);
        expect(drawing.height,name).toBe(size);
        expect(drawing.ink,name).toBe(drawing.color);
      }
      expect(b.ink,name).toBe(a.ink);
      // Rendered pixels differ, so the two drawings stay apart in the current theme.
      expect(Buffer.compare(await outline.nth(index).screenshot(),await fill.nth(index).screenshot()),name).not.toBe(0);
    }
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)).toBe(false);
});

test('the icon list compares both drawings and copies the selected Fill component',{tag:'@mobile'},async({page})=>{
  await page.goto('/index.html#/foundations/icons');
  const names=page.locator('.site-icons button > span:nth-child(2)');
  await expect(names).toHaveCount(205);
  const form=page.getByRole('group',{name:'아이콘 형태',exact:true});
  await form.getByRole('button',{name:'Fill',exact:true}).click();
  await expect(form.getByRole('button',{name:'Fill',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(names).toHaveCount(22);
  expect(await shapes(page.locator('.site-icons'))).toEqual([...fillNames].sort().map(name=>shape(name,true)));
  await expect(page.locator('.site-icon-browser [role=status]')).toContainText('Fill 지원 22개 중 22개');
  await page.getByRole('searchbox',{name:'아이콘 검색',exact:true}).fill('BookmarkFillIcon');
  await expect(names).toHaveText(['bookmark']);
  await page.getByRole('button',{name:'bookmark 사용 코드',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'아이콘 사용 코드'});
  await expect(dialog.getByRole('group',{name:'bookmark Outline과 Fill 비교'}).locator('.idsIcon-root')).toHaveCount(2);
  await expect(dialog).toContainText("import { BookmarkFillIcon } from '@idenflu/idf-ui-react/icons';");
  await expect(dialog).toContainText('<BookmarkFillIcon size={24} />');
  await dialog.getByRole('button',{name:'선택 닫기',exact:true}).click();
  await page.getByRole('searchbox',{name:'아이콘 검색',exact:true}).fill('search');
  await expect(names).toHaveCount(0);
  await page.getByRole('button',{name:'검색 초기화',exact:true}).click();
  await expect(names).toHaveCount(205);
  await expectIcon(page.getByRole('button',{name:'bookmark 사용 코드',exact:true}), 'bookmark');
});
