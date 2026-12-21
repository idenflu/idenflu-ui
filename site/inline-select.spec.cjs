const { test, expect } = require('@playwright/test');

function taggedSection(page) {
  return page.locator('.idenflu-ui-section').filter({has:page.getByRole('heading',{name:'태그형 복수 선택',exact:true})});
}

test('Select demos compare tag sizes and show editable and read-only summaries', {tag:['@mobile','@theme']}, async ({page, isMobile}) => {
  await page.goto('/index.html#/components/select');
  const sizeSection = page.locator('.idenflu-ui-section').filter({
    has:page.getByRole('heading', {name:'태그 사이즈', exact:true}),
  });
  for (const size of ['SM', 'MD', 'LG']) {
    // Editable tags are closable Chips; read-only tags are display Chips: spans without a button.
    for (const [mode, component, buttons] of [['편집 가능', '.idsSelect-tag.idsChip-closable', 1], ['읽기 전용', 'span.idsSelect-tag.idsChip-root:not(.idsChip-closable)', 0]]) {
      const tag = sizeSection.getByRole('group', {name:`${size} ${mode} 태그 선택 항목`}).locator(component);
      await expect(tag).toHaveAttribute('data-size', size.toLowerCase());
      await expect(tag.getByRole('button')).toHaveCount(buttons);
    }
  }

  const summary = page.locator('.idenflu-ui-section').filter({
    has:page.getByRole('heading', {name:'+N개 축약', exact:true}),
  });
  const tags = summary.getByRole('group', {name:'태그 하나와 개수 선택 항목', exact:true});
  await expect(tags.locator('.idsSelect-tag')).toHaveCount(1);
  const more = tags.getByRole('button', {name:/더 보기$/});
  await expect(more).toHaveText('+2개');
  await more.click();
  const list = summary.getByRole('listbox', {name:'태그 하나와 개수', exact:true});
  await expect(list.getByRole('option', {selected:true})).toHaveCount(3);
  await list.getByRole('option', {name:'마케팅', exact:true}).click();
  await expect(more).toHaveText('+1개');

  const countOnly = summary.getByRole('group', {name:'개수만 표시 선택 항목', exact:true});
  await expect(countOnly.locator('.idsSelect-tag')).toHaveCount(0);
  await expect(countOnly.getByRole('button', {name:/더 보기$/})).toHaveText('+3개');
  // Read-only counts are disclosure buttons that list every value as text without opening the listbox.
  for (const [label, hidden, visible] of [['태그 하나와 개수', 2, 1], ['개수만 표시', 3, 0]]) {
    const field = `${label} · 읽기 전용`;
    const readOnlyTags = summary.getByRole('group', {name:`${field} 선택 항목`, exact:true});
    await expect(readOnlyTags.locator('span.idsSelect-tag.idsChip-root:not(.idsChip-closable)')).toHaveCount(visible);
    await expect(readOnlyTags.getByRole('button')).toHaveCount(1);
    const readOnlyMore = readOnlyTags.getByRole('button', {name:`${field} 선택 항목 ${hidden}개 더 보기`, exact:true});
    await expect(readOnlyMore).toHaveText(`+${hidden}개`);
    await expect(readOnlyMore).toHaveAttribute('aria-expanded', 'false');
    await readOnlyMore.click();
    await expect(readOnlyMore).toHaveAttribute('aria-expanded', 'true');
    const values = summary.getByRole('list', {name:`${field} 선택 항목 3개`, exact:true});
    await expect(values.getByRole('listitem')).toHaveText(['디자인', '개발', '마케팅']);
    await expect(summary.getByRole('listbox', {name:field, exact:true})).toHaveCount(0);
    if (!isMobile) {
      const items = values.getByRole('listitem');
      const start = await items.first().boundingBox();
      const end = await items.last().boundingBox();
      await page.mouse.move(start.x + 2, start.y + start.height / 2);
      await page.mouse.down();
      await page.mouse.move(end.x + end.width - 2, end.y + end.height / 2, {steps:8});
      await page.mouse.up();
      await expect.poll(() => page.evaluate(() => getSelection().toString().replace(/\s+/g, ' ').trim())).toBe('디자인 개발 마케팅');
    }
    await page.keyboard.press('Escape');
    await expect(values).toBeHidden();
    await expect(readOnlyMore).toBeFocused();
    await expect(readOnlyMore).toHaveAttribute('aria-expanded', 'false');
    await expect(readOnlyTags.locator('.idsSelect-tag')).toHaveCount(visible);
  }
});

test('Select shows the field focus ring only when its input or trigger has focus', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto('/index.html#/components/select');
  const section = taggedSection(page);
  await section.getByRole('button', {name:'태그형 복수 선택 10개 모두 선택', exact:true}).click();
  const trigger = section.getByRole('combobox', {name:/^참여 팀:/});
  const frame = trigger.locator('..');
  const ring = locator => locator.evaluate(element => getComputedStyle(element, '::after').boxShadow);
  await trigger.focus();
  await expect.poll(() => ring(frame)).not.toBe('none');

  const clear = frame.getByRole('button', {name:'참여 팀 모두 지우기', exact:true});
  const more = frame.getByRole('button', {name:/더 보기$/});
  const lastTagRemove = frame.getByRole('button', {name:/ 제거$/}).last();
  for (const action of [clear, more, lastTagRemove]) {
    await page.keyboard.press('Shift+Tab');
    await expect(action).toBeFocused();
    await expect.poll(() => ring(frame)).toBe('none');
  }
  await expect(lastTagRemove).toHaveCSS('outline-style','solid');

  await trigger.press('ArrowDown');
  const popup = frame.locator('..').locator('.idsSelect-popup');
  const search = popup.getByRole('combobox', {name:'참여 팀 검색', exact:true});
  const searchFrame = search.locator('..');
  await expect(search).toBeFocused();
  await expect.poll(() => ring(frame)).toBe('none');
  await expect.poll(() => ring(searchFrame)).not.toBe('none');
  await search.fill('개');
  const clearSearch = popup.getByRole('button', {name:'검색어 지우기', exact:true});
  await clearSearch.focus();
  await expect.poll(() => ring(searchFrame)).toBe('none');
  await expect(clearSearch).not.toHaveCSS('box-shadow','none');
});

test('inline MultiSelect opens from the full empty area and preserves search and keyboard selection', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto('/index.html#/components/select');
  const section = taggedSection(page);
  for (const searchable of [true,false]) {
    const label = searchable ? '참여 팀' : '검색 없는 태그 선택';
    const trigger = section.getByRole('combobox',{name:new RegExp(`^${label}:`)});
    const control = trigger.locator('..');
    const tags = control.locator('.idsSelect-tags');
    const popup = control.locator('..').locator('.idsSelect-popup');
    const box = await tags.boundingBox();
    await tags.click({position:{x:box.width-8,y:box.height/2}});
    await expect(trigger).toHaveAttribute('aria-expanded','true');
    const focused = searchable ? popup.getByRole('combobox',{name:`${label} 검색`,exact:true}) : trigger;
    await expect(focused).toBeFocused();
    if (searchable) await focused.fill('개');
    const active = await focused.getAttribute('aria-activedescendant');
    await tags.click({position:{x:box.width-8,y:box.height/2}});
    await expect(trigger).toHaveAttribute('aria-expanded','true');
    await expect(focused).toBeFocused();
    await expect(focused).toHaveAttribute('aria-activedescendant',active);
    if (searchable) await expect(focused).toHaveValue('개');
    else await focused.press('ArrowDown');
    await focused.press('Enter');
    await expect(control.getByRole('button',{name:'개발 제거',exact:true})).toBeVisible();
    await focused.press('Escape');
    await expect(trigger).toHaveAttribute('aria-expanded','false');
    await expect(trigger).toBeFocused();
    await tags.click({position:{x:box.width-8,y:box.height/2}});
    await expect(trigger).toHaveAttribute('aria-expanded','true');
    if (searchable) await expect(focused).toHaveValue('');
    await page.getByRole('heading',{name:'태그형 복수 선택',exact:true}).click();
    await expect(trigger).toHaveAttribute('aria-expanded','false');
    expect(await control.evaluate(node => getComputedStyle(node).cursor)).toBe('pointer');
  }
});

test('inline MultiSelect removal, reset and caret clicks do not also activate the empty area', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto('/index.html#/components/select');
  const section = taggedSection(page);
  const trigger = section.getByRole('combobox',{name:/^참여 팀:/});
  const control = trigger.locator('..');
  await control.locator('.idsSelect-tag .idsSelect-tagLabel').click();
  await expect(control.getByRole('button',{name:'디자인 제거',exact:true})).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded','false');
  const remove = control.getByRole('button',{name:'디자인 제거',exact:true});
  await remove.focus();
  await remove.press('Enter');
  await expect(trigger).toBeFocused();
  await expect(control.locator('.idsSelect-tag')).toHaveCount(0);
  await expect(trigger).toHaveAttribute('aria-expanded','false');
  await control.locator('.idsSelect-placeholder').click();
  await expect(trigger).toHaveAttribute('aria-expanded','true');
  await control.locator('..').getByRole('option',{name:'개발',exact:true}).click();
  await control.locator('..').getByRole('combobox',{name:'참여 팀 검색',exact:true}).press('Escape');
  await control.getByRole('button',{name:'참여 팀 모두 지우기',exact:true}).locator('.idsSelect-clearIcon').click();
  await expect(control.locator('.idsSelect-tag')).toHaveCount(0);
  await expect(trigger).toHaveAttribute('aria-expanded','false');
  await trigger.locator('.idsSelect-chevron').click();
  await expect(trigger).toHaveAttribute('aria-expanded','true');
  await trigger.locator('.idsSelect-chevron').click();
  await expect(trigger).toHaveAttribute('aria-expanded','false');
});
