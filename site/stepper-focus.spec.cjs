const {test,expect}=require('@playwright/test');

// Issue #60: reaching either end of the stepper example disables the pressed button, so focus moves
// to the new step title instead of falling back to the document body.
const stepper=page=>page.getByRole('list',{name:'프로젝트 생성 단계',exact:true});
const section=page=>page.locator('.idenflu-ui-section').filter({has:stepper(page)});

async function expectTitleFocused(page,name){
  const title=section(page).locator('.step-panel strong');
  await expect(stepper(page).locator('[aria-current="step"]')).toContainText(name);
  await expect(title).toHaveText(name);
  await expect(title).toBeFocused();
  // Keyboard users see where focus went; the title is not added to the Tab sequence.
  expect(await title.evaluate(element=>({
    visible:element.matches(':focus-visible'),
    outline:getComputedStyle(element).outlineStyle,
    tabIndex:element.tabIndex,
  }))).toEqual({visible:true,outline:'solid',tabIndex:-1});
}

function focusPrecedes(page){
  return section(page).locator('.step-panel strong').evaluate(title=>{
    const active=document.activeElement;
    return active!==document.body&&active!==title&&Boolean(title.compareDocumentPosition(active)&Node.DOCUMENT_POSITION_PRECEDING);
  });
}

test('stepper example keeps keyboard focus at the first and last step',{tag:'@mobile'},async({page})=>{
  await page.goto('/index.html#/components/stepper');
  const previous=section(page).getByRole('button',{name:'이전',exact:true});
  const next=section(page).getByRole('button',{name:'다음',exact:true});
  await expect(previous).toBeDisabled();

  // Moving forward: the middle step keeps focus on the button, the last step moves it to the title.
  await next.focus();
  await page.keyboard.press('Enter');
  await expect(stepper(page).locator('[aria-current="step"]')).toContainText('팀원 초대');
  await expect(next).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(next).toBeDisabled();
  await expectTitleFocused(page,'확인');
  await expect(page.locator('body')).not.toBeFocused();

  // Tab continues to the remaining button; Shift+Tab goes back before the step content.
  await page.keyboard.press('Tab');
  await expect(previous).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  expect(await focusPrecedes(page)).toBe(true);
  await page.keyboard.press('Tab');
  await expect(previous).toBeFocused();

  // Moving back: the middle step keeps focus on 이전, the first step moves it to the title.
  await page.keyboard.press('Enter');
  await expect(stepper(page).locator('[aria-current="step"]')).toContainText('팀원 초대');
  await expect(previous).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(previous).toBeDisabled();
  await expectTitleFocused(page,'기본 정보');
  await page.keyboard.press('Tab');
  await expect(next).toBeFocused();
});

test('stepper example moves focus to the title when tapping to either end',{tag:'@mobile'},async({page})=>{
  await page.goto('/index.html#/components/stepper');
  const previous=section(page).getByRole('button',{name:'이전',exact:true});
  const next=section(page).getByRole('button',{name:'다음',exact:true});
  const title=section(page).locator('.step-panel strong');
  await next.click();
  await next.click();
  await expect(next).toBeDisabled();
  await expect(title).toHaveText('확인');
  await expect(title).toBeFocused();
  await previous.click();
  await previous.click();
  await expect(previous).toBeDisabled();
  await expect(title).toHaveText('기본 정보');
  await expect(title).toBeFocused();

  // The copied example applies the same focus handling as the demo.
  const code=page.getByRole('region',{name:'React 사용 예시 코드',exact:true});
  await expect(code).toContainText("import { useLayoutEffect, useRef, useState } from 'react';");
  await expect(code).toContainText('<strong ref={titleRef} tabIndex={-1}>{steps[current]}</strong>');
  await expect(code).toContainText('focusTitle.current = next === 0 || next === steps.length - 1;');
  await expect(code).toContainText('titleRef.current?.focus();');
  await expect(code).toContainText('onClick={() => go(current - 1)}');
  await expect(code).toContainText('onClick={() => go(current + 1)}');
});
