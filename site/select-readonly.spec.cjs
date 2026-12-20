const {test, expect} = require('@playwright/test');

test('read-only select variants keep focus and values without opening', {tag:'@mobile'}, async ({page}) => {
  await page.goto('/index.html#/components/select');
  const controls = [
    page.getByRole('combobox',{name:'읽기 전용 선택: 디자인'}),
    page.getByRole('combobox',{name:'읽기 전용 검색 선택'}),
    page.getByRole('combobox',{name:'읽기 전용 복수 선택: 디자인, 개발'}),
    page.getByRole('combobox',{name:'읽기 전용 태그 선택: 디자인, 개발'}),
  ];
  for (const control of controls) {
    await control.scrollIntoViewIfNeeded();
    await control.focus();
    await expect(control).toBeFocused();
    await expect(control).toHaveAttribute('aria-readonly','true');
    await control.press('ArrowDown');
    await control.click();
    await expect(control).toHaveAttribute('aria-expanded','false');
    const background = await control.evaluate(el => getComputedStyle(el.closest('.idsSelect-root').querySelector('.idsSelect-trigger,.idsSelect-searchControl,.idsSelect-inlineControl')).backgroundColor);
    expect(background).not.toBe('rgba(0, 0, 0, 0)');
  }
  await expect(controls[1]).toHaveValue('디자인');
  await expect(controls[1]).toHaveAttribute('readonly','');
  const inline=controls[3].locator('..');
  await expect(inline.locator('button.idsSelect-tag')).toHaveCount(0);
  // #75: read-only tags drop the clear button with its slot. The open button keeps its box for
  // the label and focus, and only its chevron is hidden.
  const clear = inline.locator('.idsSelect-inlineClear');
  await expect(clear).toBeDisabled();
  await expect(clear).toBeHidden();
  await expect(inline.getByRole('button',{name:'읽기 전용 태그 선택 모두 지우기'})).toHaveCount(0);
  await expect(controls[3]).toBeVisible();
  for (const control of [controls[0], controls[2], controls[3]])
    await expect(control.locator('.idsSelect-chevron')).toBeHidden();
  // The text clear button of the list MultiSelect is not an icon and stays disabled.
  const clearText = controls[2].locator('..').getByRole('button',{name:'모두 지우기',exact:true});
  await expect(clearText).toBeVisible();
  await expect(clearText).toBeDisabled();
});

test('read-only select hides the chevron and keeps the value where the editable field starts it', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto('/index.html#/components/select');
  const start = trigger => trigger.evaluate(node =>
    node.querySelector('.idsSelect-valueText').getBoundingClientRect().left - node.getBoundingClientRect().left);
  for (const suffix of ['기본', '채움']) {
    const trigger = name => page.getByRole('combobox',{name:new RegExp(`^${name} · ${suffix}:`)});
    const readOnly = trigger('공개 범위'), editable = trigger('보관 기간'), disabled = trigger('고정 정렬');
    await readOnly.scrollIntoViewIfNeeded();
    await expect(readOnly).toHaveAttribute('aria-readonly','true');
    await expect(readOnly.locator('.idsSelect-chevron'), `${suffix} 읽기 전용 화살표`).toBeHidden();
    await expect(editable.locator('.idsSelect-chevron'), `${suffix} 편집 화살표`).toBeVisible();
    // Disabled and read-only fields stay distinct: the disabled trigger keeps its dimmed chevron.
    await expect(disabled).toBeDisabled();
    await expect(disabled.locator('.idsSelect-chevron'), `${suffix} 비활성 화살표`).toBeVisible();
    // Same column, same box: the start-aligned value begins at the same point without the chevron.
    const [readOnlyBox, editableBox] = [await readOnly.boundingBox(), await editable.boundingBox()];
    expect(readOnlyBox.x, `${suffix} 트리거 위치`).toBeCloseTo(editableBox.x, 1);
    expect(readOnlyBox.width, `${suffix} 트리거 너비`).toBeCloseTo(editableBox.width, 1);
    expect(readOnlyBox.height, `${suffix} 트리거 높이`).toBeCloseTo(editableBox.height, 1);
    expect(await start(readOnly), `${suffix} 값 시작`).toBeCloseTo(await start(editable), 1);
    await readOnly.focus();
    await expect(readOnly).toBeFocused();
    await expect(readOnly).toHaveAttribute('aria-expanded','false');
  }
});
