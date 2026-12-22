const {test,expect}=require('@playwright/test');

// A close is a request: the memo, the selected tab and focus stay until the user confirms.
test('the confirm-close example keeps a memo when declined and selects the neighbour when confirmed',{tag:'@mobile'},async({page})=>{
  await page.goto('/index.html#/components/tabs');
  const demo=page.locator('#tabs-confirm-close');
  const tab=name=>demo.getByRole('tab',{name,exact:true});
  const close=name=>demo.getByRole('button',{name:`${name} 탭 닫기`,exact:true});
  const memo=demo.getByRole('textbox',{name:'회의 내용',exact:true});
  const dialog=page.getByRole('dialog',{name:'회의 메모를 닫을까요?',exact:true});
  const reopen=demo.getByRole('button',{name:'닫은 메모 다시 열기',exact:true});
  const kept=async()=>{
    await expect(dialog).toBeHidden();
    await expect(tab('회의 메모')).toHaveAttribute('aria-selected','true');
    await expect(memo).toHaveValue('다음 주 일정 확인');
  };

  await expect(reopen).toBeDisabled();
  await memo.fill('다음 주 일정 확인');
  await close('회의 메모').click();
  await expect(dialog).toBeVisible();
  await expect(tab('회의 메모')).toHaveAttribute('aria-selected','true');
  await expect(dialog).toContainText('저장하지 않은 내용은 사라집니다.');
  await expect(dialog.getByRole('button',{name:'계속 작성',exact:true})).toBeFocused();
  expect(await dialog.evaluate(element=>{const box=element.getBoundingClientRect();return box.left>=0&&box.right<=document.documentElement.clientWidth;})).toBe(true);
  await dialog.getByRole('button',{name:'계속 작성',exact:true}).click();
  await kept();
  await expect(memo).toBeFocused();

  await tab('회의 메모').focus();
  await page.keyboard.press('Delete');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await kept();
  await expect(tab('회의 메모')).toBeFocused();

  await page.keyboard.press('Delete');
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button',{name:'저장하지 않고 닫기',exact:true})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(tab('회의 메모')).toHaveCount(0);
  await expect(tab('안내 (고정)')).toHaveAttribute('aria-selected','true');
  await expect(tab('안내 (고정)')).toBeFocused();

  // An empty memo closes at once, and the example can run again without the discarded text.
  await close('배포 메모').click();
  await expect(dialog).toBeHidden();
  await expect(demo.getByRole('tab')).toHaveCount(1);
  await reopen.click();
  await expect(demo.getByRole('tab')).toHaveCount(3);
  await tab('회의 메모').click();
  await expect(memo).toHaveValue('');
});

test('the confirm-close example names the unselected memo and keeps the current tab when it closes',{tag:'@mobile'},async({page})=>{
  await page.goto('/index.html#/components/tabs');
  const demo=page.locator('#tabs-confirm-close');
  const tab=name=>demo.getByRole('tab',{name,exact:true});
  const meeting=demo.getByRole('textbox',{name:'회의 내용',exact:true});
  const release=demo.getByRole('textbox',{name:'배포 내용',exact:true});
  const dialog=page.getByRole('dialog',{name:'배포 메모를 닫을까요?',exact:true});
  const requestClose=async()=>{
    // At 320px the tab may be scrolled out of view, and its close button follows it.
    await tab('배포 메모').scrollIntoViewIfNeeded();
    await demo.getByRole('button',{name:'배포 메모 탭 닫기',exact:true}).click();
    await expect(dialog).toBeVisible();
    await expect(tab('회의 메모')).toHaveAttribute('aria-selected','true');
  };
  await meeting.fill('회의 초안');
  await tab('배포 메모').click();
  await release.fill('배포 초안');
  await tab('회의 메모').click();

  await requestClose();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(tab('배포 메모')).toHaveCount(1);

  await requestClose();
  await dialog.getByRole('button',{name:'저장하지 않고 닫기',exact:true}).click();
  await expect(dialog).toBeHidden();
  await expect(tab('배포 메모')).toHaveCount(0);
  await expect(tab('회의 메모')).toHaveAttribute('aria-selected','true');
  await expect(tab('회의 메모')).toBeFocused();
  await expect(meeting).toHaveValue('회의 초안');
});

test('reopening a closed memo keeps the neighbour that was selected when it closed',{tag:'@mobile'},async({page})=>{
  await page.goto('/index.html#/components/tabs');
  const demo=page.locator('#tabs-confirm-close');
  const tab=name=>demo.getByRole('tab',{name,exact:true});
  await tab('배포 메모').click();
  await demo.getByRole('textbox',{name:'배포 내용',exact:true}).fill('배포 초안');
  await tab('배포 메모').focus();
  await page.keyboard.press('Delete');
  await page.getByRole('dialog',{name:'배포 메모를 닫을까요?',exact:true}).getByRole('button',{name:'저장하지 않고 닫기',exact:true}).click();
  await expect(tab('배포 메모')).toHaveCount(0);
  await expect(tab('회의 메모')).toHaveAttribute('aria-selected','true');
  await expect(tab('회의 메모')).toBeFocused();

  await demo.getByRole('button',{name:'닫은 메모 다시 열기',exact:true}).click();
  await expect(demo.getByRole('tab')).toHaveCount(3);
  await expect(tab('배포 메모')).toHaveAttribute('aria-selected','false');
  await expect(tab('회의 메모')).toHaveAttribute('aria-selected','true');
});
