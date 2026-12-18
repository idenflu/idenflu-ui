const {test,expect}=require('@playwright/test');

test('save example keeps keyboard focus on the button after success and failure',{tag:'@mobile'},async({page})=>{
  await page.goto('/index.html#/components/buttons');
  const save=page.getByRole('button',{name:'저장하기',exact:true});
  const status=page.getByRole('status',{name:'저장 상태',exact:true});
  const failure=page.getByRole('checkbox',{name:'실패 응답 재현',exact:true});
  for(const [key,fail,message] of [['Enter',false,'1번 저장했습니다.'],['Space',true,'저장하지 못했습니다. 다시 시도해주세요.']]) {
    await failure.setChecked(fail);
    await save.focus();
    await page.keyboard.press(key);
    await expect(save).toBeDisabled();
    await expect(save).toHaveAttribute('aria-busy','true');
    await expect(status).toHaveText(message);
    await expect(save).toBeEnabled();
    await expect(save).toBeFocused();
  }
  // Moving to another control while saving keeps focus there.
  await save.focus();
  await page.keyboard.press('Enter');
  await expect(save).toBeDisabled();
  await failure.focus();
  await expect(save).toBeEnabled();
  await expect(failure).toBeFocused();
  const code=page.getByRole('region',{name:'저장 버튼 예제 코드',exact:true});
  await expect(code).toContainText('<Checkbox label="실패 응답 재현"');
});
