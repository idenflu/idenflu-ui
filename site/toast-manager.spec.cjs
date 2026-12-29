const {test,expect}=require('@playwright/test');
const route='/index.html#/components/toast';

function parts(page) {
  const section=page.locator('#toast-manager');
  const actions=section.getByRole('group',{name:'연속 알림 예시',exact:true});
  return {
    section,
    autoClose:section.getByRole('switch',{name:'5초 뒤 자동으로 닫기',exact:true}),
    save:actions.getByRole('button',{name:'저장',exact:true}),
    upload:actions.getByRole('button',{name:'업로드',exact:true}),
    archive:actions.getByRole('button',{name:'보관',exact:true}),
    clear:actions.getByRole('button',{name:'모두 닫기',exact:true}),
    region:page.getByRole('region',{name:'알림',exact:true}),
    toasts:page.locator('.idsToastRegion-root > .idsToast-root'),
  };
}

test('managed toasts stack in order, queue past the limit, update by id and return focus without stealing it',{tag:'@mobile'},async({page})=>{
  await page.goto(route);
  const {section,autoClose,save,upload,archive,clear,region,toasts}=parts(page);
  // On a 320px screen the toasts can cover the page controls, so those are operated from the keyboard.
  const activate=async control=>{await control.focus();await page.keyboard.press('Enter');};
  // Keep every toast until the test closes it.
  await autoClose.uncheck();
  await expect(region).toHaveCount(0);

  await save.focus();
  for(let count=0;count<4;count++) await page.keyboard.press('Enter');
  // Showing a toast never moves focus from the control the user is operating.
  await expect(save).toBeFocused();
  await expect(toasts.locator('.idsToast-message')).toHaveText(['변경사항 1건을 저장했습니다.','변경사항 2건을 저장했습니다.','변경사항 3건을 저장했습니다.']);
  await expect(region).toBeVisible();
  // Each toast announces itself once; the region is a landmark, not a second live region.
  await expect(region).not.toHaveAttribute('aria-live');
  await expect(region.locator('[aria-live], [role="status"], [role="alert"]')).toHaveCount(3);
  await expect(region.getByRole('status')).toHaveCount(3);

  const viewport=page.viewportSize().width;
  let previous=null;
  for(const box of await toasts.evaluateAll(nodes=>nodes.map(node=>{const {x,y,width,height}=node.getBoundingClientRect();return {x,y,width,height};}))) {
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x+box.width).toBeLessThanOrEqual(viewport);
    if(previous)expect(box.y).toBeGreaterThanOrEqual(previous.y+previous.height);
    previous=box;
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)).toBe(false);

  // Closing the first toast brings in the queued fourth one, and focus returns to where it was.
  await toasts.first().getByRole('button',{name:'알림 닫기',exact:true}).click();
  await expect(toasts.locator('.idsToast-message')).toHaveText(['변경사항 2건을 저장했습니다.','변경사항 3건을 저장했습니다.','변경사항 4건을 저장했습니다.']);
  await expect(save).toBeFocused();
  await activate(clear);
  await expect(toasts).toHaveCount(0);
  await expect(region).toHaveCount(0);
  await expect(clear).toBeFocused();

  // The same id updates one toast instead of adding another.
  await activate(upload);
  await activate(upload);
  await expect(toasts).toHaveCount(1);
  await expect(toasts).toHaveAttribute('role','alert');
  await expect(toasts).toHaveText(/파일을 업로드하지 못했습니다\./);
  await toasts.getByRole('button',{name:'다시 시도',exact:true}).click();
  await expect(toasts).toHaveCount(1);
  await expect(toasts).toHaveAttribute('role','status');
  await expect(toasts.locator('.idsToast-message')).toHaveText('다시 시도해 파일을 업로드했습니다.');
  await expect(toasts.getByRole('button',{name:'다시 시도',exact:true})).toHaveCount(0);
  // The focused action disappeared, so focus returns to the control used before entering the toasts.
  await expect(upload).toBeFocused();
  await activate(clear);
  await expect(toasts).toHaveCount(0);

  const archived=section.getByRole('status',{name:'보관 상태',exact:true});
  await activate(archive);
  await expect(archived).toHaveText('보고서 초안 · 보관됨');
  await expect(toasts.locator('.idsToast-message')).toHaveText('보고서 초안을 보관했습니다.');
  await toasts.getByRole('button',{name:'실행 취소',exact:true}).click();
  await expect(archived).toHaveText('보고서 초안 · 목록에 표시 중');
  await expect(toasts).toHaveCount(0);
  await expect(archive).toBeFocused();

  const code=section.getByRole('region',{name:'여러 알림 관리 예제 코드',exact:true});
  await expect(code).toContainText('export function ToastManagerExample()');
  await expect(code).toContainText("<ToastProvider duration={autoClose ? 5000 : null}>");
});

test('managed toasts close after their duration, pause while hovered or focused and can stay open',async({page})=>{
  await page.clock.install();
  await page.goto(route);
  const {autoClose,save,upload,toasts}=parts(page);
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+100));

  await save.click();
  await expect(toasts).toHaveCount(1);
  await page.clock.runFor(4999);
  await expect(toasts).toHaveCount(1);
  await page.clock.runFor(1);
  await expect(toasts).toHaveCount(0);

  // Hovering keeps the remaining time; leaving resumes from it.
  await save.click();
  await expect(toasts).toHaveCount(1);
  await page.clock.runFor(2000);
  await toasts.hover();
  await page.clock.runFor(10000);
  await expect(toasts).toHaveCount(1);
  await page.mouse.move(0,0);
  await page.clock.runFor(2999);
  await expect(toasts).toHaveCount(1);
  await page.clock.runFor(1);
  await expect(toasts).toHaveCount(0);

  // Keyboard focus inside the toasts pauses them in the same way.
  await save.click();
  await expect(toasts).toHaveCount(1);
  await page.clock.runFor(1000);
  await toasts.getByRole('button',{name:'알림 닫기',exact:true}).focus();
  await page.clock.runFor(10000);
  await expect(toasts).toHaveCount(1);
  await save.focus();
  await page.clock.runFor(3999);
  await expect(toasts).toHaveCount(1);
  await page.clock.runFor(1);
  await expect(toasts).toHaveCount(0);
  await expect(save).toBeFocused();

  // An error that needs action stays until it is handled; a retry uses the default duration again.
  await upload.click();
  await page.clock.runFor(60000);
  await expect(toasts).toHaveCount(1);
  // Use the keyboard so the pointer does not pause the updated toast.
  await toasts.getByRole('button',{name:'다시 시도',exact:true}).focus();
  await page.keyboard.press('Enter');
  await expect(toasts.locator('.idsToast-message')).toHaveText('다시 시도해 파일을 업로드했습니다.');
  await expect(upload).toBeFocused();
  await page.clock.runFor(4999);
  await expect(toasts).toHaveCount(1);
  await page.clock.runFor(1);
  await expect(toasts).toHaveCount(0);

  // Turning auto close off keeps every toast.
  await autoClose.uncheck();
  await save.click();
  await page.clock.runFor(60000);
  await expect(toasts).toHaveCount(1);
});

test('an undo that exists only in the toast stays past the default duration',async({page})=>{
  await page.clock.install();
  await page.goto(route);
  const {section,autoClose,archive,toasts}=parts(page);
  await expect(autoClose).toBeChecked();

  await archive.click();
  await page.mouse.move(0,0);
  await archive.focus();
  await expect(toasts).toHaveCount(1);
  await page.clock.fastForward(60000);
  await expect(toasts).toHaveCount(1);
  await toasts.getByRole('button',{name:'실행 취소',exact:true}).click();
  await expect(section.getByRole('status',{name:'보관 상태',exact:true})).toHaveText('보고서 초안 · 목록에 표시 중');
  await expect(toasts).toHaveCount(0);

  await expect(section.getByRole('region',{name:'여러 알림 관리 예제 코드',exact:true}))
    .toContainText(/message: '보고서 초안을 보관했습니다\.',\s*duration: null,/);
});
