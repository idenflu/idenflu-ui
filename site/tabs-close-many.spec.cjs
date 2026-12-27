const {test,expect}=require('@playwright/test');

const open=async page=>{
  await page.goto('/index.html#/components/tabs');
  const demo=page.locator('#tabs-close-many');
  const menu=demo.getByRole('dialog',{name:'전체 탭',exact:true});
  const trigger=demo.getByRole('button',{name:'전체 탭',exact:true});
  return {
    demo,trigger,
    tab:name=>demo.getByRole('tab',{name,exact:true}),
    memo:name=>demo.getByRole('textbox',{name:`${name} 내용`,exact:true}),
    run:async name=>{await trigger.click();await menu.getByRole('button',{name,exact:true}).click();await expect(menu).toBeHidden();},
    dialog:count=>page.getByRole('dialog',{name:`탭 ${count}개를 닫을까요?`,exact:true}),
  };
};

// Issue #256: one confirmation covers every unsaved memo, and nothing closes until it is approved.
test('closing every memo asks once, keeps the drafts when declined and leaves the pinned tab when approved',{tag:'@mobile'},async({page})=>{
  const {demo,trigger,tab,memo,run,dialog}=await open(page);
  await memo('배포 메모').fill('배포 초안');
  await tab('회의 메모').click();
  await memo('회의 메모').fill('회의 초안');

  await run('모두 닫기');
  await expect(dialog(2)).toContainText('회의 메모, 배포 메모');
  await expect(dialog(2).getByRole('button',{name:'계속 작성',exact:true})).toBeFocused();
  await dialog(2).getByRole('button',{name:'계속 작성',exact:true}).click();
  await expect(dialog(2)).toBeHidden();
  await expect(demo.getByRole('tab')).toHaveCount(4);
  await expect(tab('회의 메모')).toHaveAttribute('aria-selected','true');
  await expect(memo('회의 메모')).toHaveValue('회의 초안');
  await expect(trigger).toBeFocused();

  await run('모두 닫기');
  await dialog(2).getByRole('button',{name:'저장하지 않고 닫기',exact:true}).click();
  await expect(dialog(2)).toBeHidden();
  await expect(demo.getByRole('tab')).toHaveText(['홈 (고정)','보관 메모']);
  await expect(tab('홈 (고정)')).toHaveAttribute('aria-selected','true');
  await expect(tab('홈 (고정)')).toBeFocused();

  await run('닫은 탭 다시 열기');
  await expect(demo.getByRole('tab')).toHaveCount(4);
  await tab('회의 메모').click();
  await expect(memo('회의 메모')).toHaveValue('');
});

test('closing the other memos keeps the selected draft and skips the confirmation when nothing is lost',{tag:'@mobile'},async({page})=>{
  const {demo,tab,memo,run,dialog}=await open(page);
  await memo('배포 메모').fill('배포 초안');
  await run('다른 탭 닫기');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(demo.getByRole('tab')).toHaveText(['홈 (고정)','배포 메모','보관 메모']);
  await expect(tab('배포 메모')).toBeFocused();
  await expect(memo('배포 메모')).toHaveValue('배포 초안');

  // The close button of one tab goes through the same confirmation.
  await demo.getByRole('button',{name:'배포 메모 탭 닫기',exact:true}).click();
  await expect(dialog(1)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tab('배포 메모')).toHaveCount(1);
  await expect(memo('배포 메모')).toHaveValue('배포 초안');
});

// Issue #255: an app action runs for the selected tab and does not switch tabs.
test('the copy action reports the address of the selected tab',async({page})=>{
  await page.addInitScript(()=>{
    window.copied=[];
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.copied.push(text);}}});
  });
  await page.goto('/index.html#/components/tabs');
  const demo=page.locator('#tabs-menu-items');
  await demo.getByRole('tab',{name:'멤버',exact:true}).click();
  await demo.getByRole('button',{name:'전체 탭',exact:true}).click();
  await expect(demo.getByRole('button',{name:'공유 (준비 중)',exact:true})).toBeDisabled();
  await demo.getByRole('button',{name:'탭 주소 복사',exact:true}).click();
  await expect(demo.getByRole('status').filter({hasText:'멤버 탭'})).toHaveText('멤버 탭의 주소를 복사했습니다.');
  expect(await page.evaluate(()=>window.copied.map(text=>new URL(text).searchParams.get('tab')))).toEqual(['members']);
  await expect(demo.getByRole('tab',{name:'멤버',exact:true})).toHaveAttribute('aria-selected','true');
  await page.goto(await page.evaluate(()=>window.copied[0]));
  await expect(demo.getByRole('tab',{name:'멤버',exact:true})).toHaveAttribute('aria-selected','true');
});
