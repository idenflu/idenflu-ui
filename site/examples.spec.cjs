const { test, expect } = require('@playwright/test');
const { expectIcon } = require('./tests/icon-shapes.cjs');
const {openDocumentSearch} = require('./document-search.helper.cjs');

test('text fields mark required and optional labels and validate only the required input', {tag:['@mobile','@theme']}, async ({ page }) => {
  await page.goto('/index.html#/components/text-fields');
  const form = page.locator('form').filter({has:page.getByRole('button', {name:'입력 확인', exact:true})});
  const name = form.getByRole('textbox', {name:'이름', exact:true});
  const company = form.getByRole('textbox', {name:'회사명 선택', exact:true});
  const mark = form.locator('.idsField-label .idsField-required');
  await expect(mark).toHaveCount(1);
  await expect(mark).toBeVisible();
  await expect(mark).toHaveText('필수');
  await expect(mark).toHaveAttribute('aria-hidden', 'true');
  await expect(name).toHaveJSProperty('required', true);
  expect(await name.evaluate(input => input.validity.valueMissing)).toBe(true);
  await expect(company).toHaveJSProperty('required', false);
  await name.fill('   ');
  await form.getByRole('button', {name:'입력 확인', exact:true}).click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await expect(form.getByText('이름을 입력해주세요.', {exact:true})).toBeVisible();
  const group = name.locator('..');
  expect(await group.evaluate(element => getComputedStyle(element, '::after').boxShadow)).toContain('2px');
  await expect(name).toHaveCSS('box-shadow', 'none');
  await name.fill('김민수');
  await form.getByRole('button', {name:'입력 확인', exact:true}).click();
  await expect(form.getByRole('status')).toHaveText('김민수 · 회사명: 선택 안 함');
  await expect(company).toHaveValue('');
  await form.getByRole('button', {name:'입력 초기화', exact:true}).click();
  await expect(name).toHaveValue('');
  await expect(name).not.toHaveAttribute('aria-invalid', 'true');
  await expect(form.getByRole('status')).toBeEmpty();
});

test('an invalid grouped TextField uses the danger color for its border and focus ring', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  await page.goto('/index.html#/components/text-fields');
  const email = page.getByRole('textbox', { name: '이메일', exact: true });
  const group = page.locator('.idsField-group').filter({ has: email });
  await email.fill('invalid-email');
  await email.press('Tab');
  await expect(email).toHaveAttribute('aria-invalid', 'true');

  const colors = await group.evaluate(element => {
    const probe = document.createElement('span');
    element.append(probe);
    const resolveColor = token => {
      probe.style.color = `var(${token})`;
      return getComputedStyle(probe).color;
    };
    const result = { danger: resolveColor('--ids-border-danger'), focus: resolveColor('--ids-focus') };
    probe.remove();
    return result;
  });
  await expect(group).toHaveCSS('border-top-color', colors.danger);
  if (await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)) {
    await group.hover();
    await expect(group).toHaveCSS('border-top-color', colors.danger);
  }

  const ring = () => group.evaluate(element => getComputedStyle(element, '::after').boxShadow);
  await email.focus();
  await expect(group).toHaveCSS('border-top-color', colors.danger);
  await expect.poll(ring).toContain(colors.danger);
  await expect(email).toHaveCSS('box-shadow', 'none');

  await email.fill('valid@example.com');
  await expect(email).not.toHaveAttribute('aria-invalid', 'true');
  await expect.poll(ring).toContain(colors.focus);
});

test('NumberField examples support prefix focus, steppers and suffix descriptions', {tag:['@mobile','@theme']}, async ({ page, isMobile }) => {
  await page.goto('/index.html#/components/number-fields');
  const people = page.getByRole('spinbutton', {name:'참여 인원', exact:true});
  const prefix = people.locator('..').locator('.idsField-prefix');
  await expect(prefix).toHaveAttribute('aria-hidden', 'true');
  if (isMobile) await prefix.tap();
  else await prefix.click();
  await expect(people).toBeFocused();
  await people.press('ArrowUp');
  await expect(people).toHaveValue('9');
  await expect(people).toHaveAttribute('aria-valuetext', '9 명');
  const days = page.getByRole('spinbutton', {name:'작업 기간', exact:true});
  await days.press('ArrowDown');
  await expect(days).toHaveValue('2.5');
  await expect(days).toHaveAttribute('aria-valuetext', '2.5');
  await expect(days).toHaveAccessibleDescription(/일/);
  await page.getByRole('button', {name:'작업 기간 증가', exact:true}).click();
  await expect(days).toHaveValue('3.0');
});

test('Divider is discoverable in Korean and its examples fit the viewport', {tag:'@mobile'}, async ({ page }) => {
  await page.goto('/index.html#/overview');
  const {input:search, documents, sections} = await openDocumentSearch(page);
  await search.fill('구분선');
  await expect(documents).toHaveCount(1);
  await expect(sections).toHaveCount(7);
  await expect(sections.filter({hasText:'열 구분선과 좌우 외곽선'})).toHaveCount(2);
  for (const title of ['기본 구분선', '텍스트 구분선', '세로 구분선']) await expect(sections.filter({hasText:title})).toHaveCount(1);
  await search.press('Enter');
  await expect(page).toHaveURL(/#\/components\/divider$/);
  await expect(page.getByRole('heading', {level:1, name:'Divider', exact:true})).toBeVisible();
  await expect(page.getByRole('separator', {name:'기본 정보', exact:true})).toHaveAttribute('aria-orientation', 'horizontal');
  const vertical = page.getByRole('separator', {name:'담당 팀과 문서 수 구분', exact:true});
  await expect(vertical).toHaveAttribute('aria-orientation', 'vertical');
  const bounds = await vertical.boundingBox();
  expect(bounds.height).toBeGreaterThan(10);
  expect(bounds.width).toBeLessThan(3);
  const labeledVertical = page.locator('[aria-orientation="vertical"]').and(page.getByRole('separator', {name:'또는', exact:true}));
  await expect(labeledVertical).toBeVisible();
  await expect(labeledVertical).toHaveText('또는');
  const lineHeights = await labeledVertical.evaluate(element => ['::before', '::after'].map(pseudo =>
    parseFloat(getComputedStyle(element, pseudo).height),
  ));
  expect(lineHeights[0]).toBeGreaterThan(0);
  expect(lineHeights[1]).toBeGreaterThan(0);
  await expect(page.getByRole('link', {name:'기존 문서 보기', exact:true})).toHaveCount(0);
  const code = page.getByRole('region', {name:'React 사용 예시 코드',exact:true});
  await expect(code).toContainText("import { Box, Divider } from '@idenflu/idf-ui-react'");
  const verticalCode = page.getByRole('region', {name:'세로 구분선 코드',exact:true});
  await expect(verticalCode).toContainText('<Divider orientation="vertical" label="또는" />');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
});

test('save example prevents duplicate clicks and reports completion', async ({ page }) => {
  await page.goto('/index.html#/components/buttons');
  const saving = page.getByRole('button', {name:'저장하기', exact:true});
  const status = page.getByRole('status', {name:'저장 상태', exact:true});
  await saving.click();
  // The example shows progress on the button itself: it keeps its name, ignores clicks and marks itself busy.
  await expect(saving).toBeDisabled();
  await expect(saving).toHaveAttribute('aria-busy', 'true');
  await expect(saving.locator('.idsButton-spinner')).toBeVisible();
  await expect(status).toHaveText('저장하는 중입니다.');
  await saving.dispatchEvent('click');
  await expect(saving).toHaveAttribute('aria-busy', 'true');
  // Completion restores the same button for the next save, and the repeated click did not save twice.
  await expect(saving).toBeEnabled();
  await expect(saving).not.toHaveAttribute('aria-busy', 'true');
  await expect(saving.locator('.idsButton-spinner')).toHaveCount(0);
  await expect(status).toHaveText('1번 저장했습니다.');
  // The copy beside it is the complete module with the same state and handler.
  const code = page.getByRole('region', {name:'저장 버튼 예제 코드', exact:true});
  await expect(code).toContainText('export function SaveButtonExample()');
  await expect(code).toContainText('<Button loading={loading} onClick={save}>');
});

test('required team selection validates, submits and resets', async ({ page }) => {
  await page.goto('/index.html#/components/select');
  const form = page.locator('form').filter({has:page.getByRole('button', {name:'선택 확인', exact:true})});
  const team = form.getByRole('combobox', {name:/^담당 팀:/});
  await form.getByRole('button', {name:'선택 확인', exact:true}).click();
  await expect(team).toBeFocused();
  await expect(form.getByRole('alert')).toHaveText('항목을 선택해주세요.');
  await team.click();
  await form.getByRole('listbox', {name:'담당 팀', exact:true}).getByRole('option', {name:'디자인', exact:true}).click();
  await form.getByRole('button', {name:'선택 확인', exact:true}).click();
  await expect(form.getByRole('status')).toHaveText('담당 팀을 확인했습니다.');
  await form.getByRole('button', {name:'선택 초기화', exact:true}).click();
  await expect(team).toContainText('선택하세요');
  await expect(team).not.toHaveAttribute('aria-invalid', 'true');
  await expect(form.getByRole('status')).toBeEmpty();
});

test('select examples show option descriptions and decorative icons while choosing values', async ({ page }) => {
  await page.goto('/index.html#/components/select');
  const described = page.getByRole('combobox', {name:/^담당 팀 · 설명:/});
  await expect(described.locator('.idsSelect-prefixIcon')).toHaveAttribute('aria-hidden', 'true');
  await expectIcon(described.locator('.idsSelect-prefixIcon'), 'user');
  await described.click();
  const options = page.getByRole('listbox', {name:'담당 팀 · 설명'});
  await expect(options.getByRole('option', {name:/브랜드 디자인/})).toContainText('브랜드의 일관된 인상을 만듭니다.');
  await options.getByRole('option', {name:/브랜드 디자인/}).click();
  await expect(described).toContainText('브랜드 디자인');
  await expectIcon(described.locator('.idsSelect-prefixIcon'), 'user');
  const iconSelect = page.getByRole('combobox', {name:/^보기 방식 · 아이콘:/});
  await expect(iconSelect.locator('.idsSelect-optionIcon')).toHaveAttribute('aria-hidden', 'true');
  await iconSelect.press('ArrowDown');
  await iconSelect.press('ArrowDown');
  await iconSelect.press('Enter');
  await expect(iconSelect).toContainText('격자 보기');
  await expect(iconSelect.locator('.idsSelect-optionIcon')).toHaveAttribute('aria-hidden', 'true');
  // MultiSelect tags show the same decorative icon next to the label; the remove button is separate.
  const icons = page.locator('.idenflu-ui-section').filter({has:page.getByRole('heading', {name:'아이콘이 있는 옵션', exact:true})});
  const tag = icons.locator('.idsSelect-tag').filter({hasText:'격자 보기'});
  await expect(tag.locator('.idsSelect-optionIcon')).toHaveAttribute('aria-hidden', 'true');
  await expectIcon(tag.locator('.idsSelect-optionIcon'), 'grid');
  await tag.getByRole('button', {name:'격자 보기 제거', exact:true}).click();
  await expect(tag).toHaveCount(0);
});

test('project dialog rejects whitespace and creates a named project with dismissible feedback', {tag:'@mobile'}, async ({ page }) => {
  await page.goto('/index.html#/components/dialog');
  const opener = page.getByRole('button', {name:'다이얼로그 열기', exact:true});
  await opener.click();
  const dialog = page.getByRole('dialog', {name:'새 프로젝트', exact:true});
  const name = dialog.getByRole('textbox', {name:'프로젝트 이름', exact:true});
  await expect(dialog).toHaveAccessibleDescription('함께 시작할 프로젝트의 이름을 정해주세요.');
  await expect(name).toBeFocused();
  const header = dialog.locator(':scope > header');
  const close = header.getByRole('button', {name:'새 프로젝트 닫기', exact:true});
  await expect(header.getByRole('heading', {name:'새 프로젝트', level:2})).toBeVisible();
  await expect(close).toHaveClass(/\bidsIconButton-root\b/);
  await expect(dialog.locator('.idsDialog-close')).toHaveCount(0);
  const placement = await header.evaluate(element => {
    const title = element.querySelector('.idsDialog-title').getBoundingClientRect();
    const description = element.querySelector('.idsDialog-title + p').getBoundingClientRect();
    const button = element.querySelector('.idsIconButton-root').getBoundingClientRect();
    return {titleRight:title.right, descriptionRight:description.right, descriptionLeft:description.left, titleLeft:title.left, buttonLeft:button.left, buttonCenter:button.top + button.height / 2, titleCenter:title.top + title.height / 2, square:Math.abs(button.width - button.height)};
  });
  expect(placement.titleRight).toBeLessThanOrEqual(placement.buttonLeft);
  expect(placement.descriptionRight).toBeLessThanOrEqual(placement.buttonLeft);
  expect(placement.descriptionLeft).toBeCloseTo(placement.titleLeft, 0);
  expect(placement.buttonCenter).toBeCloseTo(placement.titleCenter, 0);
  expect(placement.square).toBeLessThan(1);
  await close.click();
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.click();
  await expect(name).toBeFocused();
  await name.fill('   ');
  await dialog.getByRole('button', {name:'만들기', exact:true}).click();
  await expect(dialog.getByText('프로젝트 이름을 입력해주세요.', {exact:true})).toBeVisible();
  await expect(name).toBeFocused();
  await name.fill('  계정 개선  ');
  await dialog.getByRole('button', {name:'만들기', exact:true}).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByText('계정 개선 프로젝트를 만들었습니다.', {exact:true})).toBeVisible();
  const toast = page.locator('.idsToast-root');
  await expect(toast).toContainText('계정 개선 프로젝트가 생성되었습니다.');
  await toast.getByRole('button', {name:'알림 닫기', exact:true}).click();
  await expect(toast).toHaveCount(0);
  await expect(page.getByRole('button', {name:'다이얼로그 열기', exact:true})).toBeFocused();
});

test('informational and destructive dialogs cancel safely and restore sample data', async ({ page }) => {
  await page.goto('/index.html#/components/dialog');
  const infoTrigger = page.getByRole('button', {name:'안내 열기', exact:true});
  await infoTrigger.click();
  const info = page.getByRole('dialog', {name:'공유 범위 안내', exact:true});
  await expect(info).toHaveAccessibleDescription(/^초대한 팀원만 프로젝트를 볼 수 있습니다\./);
  await expect(info.getByRole('button', {name:'확인', exact:true})).toBeFocused();
  const infoClose = info.locator(':scope > header').getByRole('button', {name:'안내 닫기', exact:true});
  await expect(infoClose).toHaveClass(/\bidsIconButton-root\b/);
  const infoLayout = await info.evaluate(element => {
    const box = node => node.getBoundingClientRect();
    const close = box(element.querySelector(':scope > header .idsIconButton-root'));
    const title = box(element.querySelector(':scope > header .idsDialog-title'));
    return {closeLeft:close.left, titleRight:title.right, closeCenter:close.top + close.height / 2, titleCenter:title.top + title.height / 2, square:Math.abs(close.width - close.height), closeWidth:close.width, dialogWidth:box(element).width};
  });
  expect(infoLayout.titleRight).toBeLessThanOrEqual(infoLayout.closeLeft);
  expect(infoLayout.closeCenter).toBeCloseTo(infoLayout.titleCenter, 0);
  expect(infoLayout.square).toBeLessThan(1);
  expect(infoLayout.closeWidth).toBeLessThan(infoLayout.dialogWidth / 2);
  await page.keyboard.press('Escape');
  await expect(info).toBeHidden();
  await expect(infoTrigger).toBeFocused();
  await infoTrigger.click();
  await expect(info.getByRole('button', {name:'확인', exact:true})).toBeFocused();
  await infoClose.click();
  await expect(info).toBeHidden();
  await expect(infoTrigger).toBeFocused();
  const deleteTrigger = page.getByRole('button', {name:'삭제 확인', exact:true});
  await deleteTrigger.click();
  const confirm = page.getByRole('dialog', {name:'프로젝트를 삭제할까요?', exact:true});
  await expect(confirm.getByRole('button', {name:'취소', exact:true})).toBeFocused();
  await page.mouse.click(4, 4);
  await expect(confirm).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(confirm).toBeHidden();
  await expect(deleteTrigger).toBeFocused();
  await deleteTrigger.click();
  await confirm.getByRole('button', {name:'삭제', exact:true}).click();
  await expect(confirm).toBeHidden();
  await expect(deleteTrigger).toBeDisabled();
  const restore = page.getByRole('button', {name:'다시 추가', exact:true});
  await expect(restore).toBeFocused();
  await restore.click();
  await expect(deleteTrigger).toBeEnabled();
  await expect(page.getByText('샘플 프로젝트 1개', {exact:true})).toBeVisible();
});

test('toast retry, replacement and undo actions update the examples', {tag:'@mobile'}, async ({ page }) => {
  await page.goto('/index.html#/components/toast');
  const errorTrigger = page.getByRole('button', {name:'오류 알림 표시', exact:true});
  await errorTrigger.click();
  const toast = page.locator('.idsToast-root');
  await expect(toast).toHaveAttribute('role', 'alert');
  await expect(errorTrigger).toBeFocused();
  await toast.getByRole('button', {name:'다시 시도', exact:true}).click();
  await expect(toast).toHaveAttribute('role', 'status');
  await expect(toast).toContainText('다시 시도해 변경사항을 저장했습니다.');
  await expect(errorTrigger).toBeFocused();
  const archive = page.getByRole('button', {name:'항목 보관', exact:true});
  await archive.click();
  await expect(toast).toHaveCount(1);
  await expect(toast).toContainText('초안 문서를 보관했습니다.');
  await expect(page.getByText('초안 문서 · 보관됨', {exact:true})).toBeVisible();
  await toast.getByRole('button', {name:'실행 취소', exact:true}).click();
  await expect(toast).toHaveCount(0);
  await expect(page.getByText('초안 문서 · 목록에 표시 중', {exact:true})).toBeVisible();
  await expect(archive).toBeFocused();
  await archive.click();
  await toast.getByRole('button', {name:'알림 닫기', exact:true}).click();
  await expect(toast).toHaveCount(0);
  await expect(page.getByText('초안 문서 · 보관됨', {exact:true})).toBeVisible();
  await expect(archive).toBeFocused();
});

test('project tabs skip unavailable categories during keyboard navigation', async ({ page }) => {
  await page.goto('/index.html#/components/tabs');
  const tabs = page.getByRole('tablist', {name:'프로젝트 분류', exact:true});
  const active = tabs.getByRole('tab', {name:'진행 중 · 3', exact:true});
  const completed = tabs.getByRole('tab', {name:'완료 · 2', exact:true});
  await expect(tabs.getByRole('tab', {name:'보관됨', exact:true})).toBeDisabled();
  await active.focus();
  await active.press('ArrowRight');
  await expect(completed).toBeFocused();
  await expect(completed).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', {name:'완료 · 2', exact:true})).toContainText('계정 설정과 알림 개선 작업을 완료했습니다.');
  await completed.press('Home');
  await expect(active).toBeFocused();
  await expect(active).toHaveAttribute('aria-selected', 'true');
});

test('horizontal tab overflow keeps the list height and the last tab reachable', {tag:'@mobile'}, async ({ page }) => {
  await page.goto('/index.html#/components/tabs');
  const list = page.getByRole('tablist', {name:'프로젝트 분류', exact:true});
  const first = list.getByRole('tab', {name:'진행 중 · 3', exact:true});
  const last = list.getByRole('tab', {name:'완료 · 2', exact:true});
  const height = await list.evaluate(async element => {
    await document.fonts.ready;
    element.style.maxWidth = 'none';
    element.style.width = 'max-content';
    return element.getBoundingClientRect().height;
  });
  const overflow = await list.evaluate(async element => {
    const tabs = [...element.querySelectorAll('[role="tab"]')];
    element.style.width = `${Math.ceil(Math.max(...tabs.map(tab => tab.getBoundingClientRect().width))) + 2}px`;
    // Let the selected-tab resize observer finish before testing manual scrolling.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return {height: element.getBoundingClientRect().height, distance: element.scrollWidth - element.clientWidth};
  });
  expect(overflow.distance).toBeGreaterThan(0);
  expect(overflow.height).toBe(height);
  await expect(list).toHaveCSS('scrollbar-width', 'none');

  await list.evaluate(element => element.scrollBy({left: 40}));
  await expect.poll(() => list.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  await expect(first).toHaveAttribute('aria-selected', 'true');

  await first.focus();
  await first.press('End');
  await expect(last).toBeFocused();
  await expect(last).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => list.evaluate(element => {
    const bounds = element.getBoundingClientRect();
    const selected = element.querySelector('[aria-selected="true"]').getBoundingClientRect();
    return selected.left >= bounds.left - 1 && selected.right <= bounds.right + 1;
  })).toBe(true);
});

test('scrollable tabs example fills its parent and overflows without resizing the list', {tag:'@mobile'}, async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({width:2200, height:1000});
  await page.goto('/index.html#/components/tabs');
  const list = page.getByRole('tablist', {name:'가로 스크롤 탭 예제', exact:true});
  const first = list.getByRole('tab', {name:'전체 프로젝트', exact:true});
  const last = list.getByRole('tab', {name:'활동 기록', exact:true});
  await expect(list.getByRole('tab')).toHaveCount(14);
  await expect.poll(() => list.evaluate(element => {
    const root = element.closest('.site-tabs-overflow');
    // The preview around the tabs has its own padding.
    const parent = getComputedStyle(root.parentElement);
    const parentWidth = root.parentElement.clientWidth - parseFloat(parent.paddingLeft) - parseFloat(parent.paddingRight);
    const list = element.getBoundingClientRect();
    const trigger = root.querySelector('button[aria-label="전체 탭"]')?.getBoundingClientRect();
    if (!trigger?.width) return Infinity;
    // Touch screens hide the scroll buttons, which then take no room.
    const [previous, next] = [...root.querySelectorAll('.example-tab-step')].map(layer => layer.getBoundingClientRect().width);
    return Math.max(Math.abs(list.right + next - trigger.left), Math.abs(previous + list.width + next + trigger.width - parentWidth));
  })).toBeLessThan(1);
  await expect.poll(() => list.evaluate(element => element.scrollWidth - element.clientWidth)).toBeGreaterThan(0);
  await expect(list).toHaveCSS('scrollbar-width', 'none');
  await list.evaluate(async element => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    element.scrollBy({left:40});
  });
  await expect.poll(() => list.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  await expect(first).toHaveAttribute('aria-selected', 'true');
  await first.focus();
  await first.press('End');
  await expect(last).toBeFocused();
  await expect(last).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => list.evaluate(element => {
    const bounds = element.getBoundingClientRect();
    const selected = element.querySelector('[aria-selected="true"]').getBoundingClientRect();
    return selected.left >= bounds.left - 1 && selected.right <= bounds.right + 1;
  })).toBe(true);
  await expect(page.getByRole('tabpanel', {name:'활동 기록', exact:true})).toContainText('활동 기록 화면입니다.');
});

test('vertical tabs keep their side by side layout and support keyboard navigation', {tag:'@mobile'}, async ({ page }) => {
  await page.goto('/index.html#/components/tabs');
  const list = page.getByRole('tablist', {name:'워크스페이스 세로 설정', exact:true});
  await expect(list).toHaveAttribute('aria-orientation', 'vertical');
  const general = list.getByRole('tab', {name:'기본 정보', exact:true});
  const notifications = list.getByRole('tab', {name:'알림', exact:true});
  const members = list.getByRole('tab', {name:'멤버', exact:true});
  const container = list.locator('..');
  const panel = container.getByRole('tabpanel', {name:'기본 정보', exact:true});
  const listBounds = await list.boundingBox();
  const panelBounds = await panel.boundingBox();
  const generalBounds = await general.boundingBox();
  const notificationsBounds = await notifications.boundingBox();
  expect(panelBounds.x).toBeGreaterThanOrEqual(listBounds.x + listBounds.width);
  expect(Math.abs(listBounds.y - panelBounds.y)).toBeLessThan(2);
  expect(notificationsBounds.y).toBeGreaterThanOrEqual(generalBounds.y + generalBounds.height);
  await expect(list.getByRole('tab', {name:'보안', exact:true})).toBeDisabled();
  const name = panel.getByRole('textbox', {name:'워크스페이스 이름', exact:true});
  await name.fill('작성 중인 워크스페이스');
  await general.focus();
  await general.press('ArrowDown');
  await expect(notifications).toBeFocused();
  await expect(container.getByRole('tabpanel', {name:'알림', exact:true})).toBeVisible();
  await notifications.press('ArrowDown');
  await expect(members).toBeFocused();
  await expect(members).toHaveAttribute('aria-selected', 'true');
  await members.press('ArrowDown');
  await expect(general).toBeFocused();
  await expect(name).toHaveValue('작성 중인 워크스페이스');
  await general.press('End');
  await expect(members).toBeFocused();
  await members.press('Home');
  await expect(general).toBeFocused();
  await general.press('ArrowUp');
  await expect(members).toBeFocused();
  await members.press('Home');
  await general.press('Tab');
  await expect(panel).toBeFocused();
  expect(await container.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await expect(page.getByRole('region', {name:'세로 탭 예제 코드',exact:true})).toContainText('orientation="vertical"');
});

test('file example rejects unsupported types and displays removable PDF selection', async ({ page }) => {
  await page.goto('/index.html#/components/file-upload');
  const section = page.locator('.idenflu-ui-section').filter({has:page.getByRole('heading', {name:'파일 선택', exact:true})});
  const upload = section.getByLabel(/^첨부 파일/);
  // Other sections of the page have their own file lists.
  const list = section.getByRole('list', {name:'선택한 파일'});
  await upload.setInputFiles({name:'notes.txt', mimeType:'text/plain', buffer:Buffer.from('unsupported')});
  await expect(page.getByRole('alert')).toHaveText('지원하지 않는 파일 형식입니다.');
  await expect(upload).toHaveValue('');
  await upload.setInputFiles({name:'guide.pdf', mimeType:'application/pdf', buffer:Buffer.alloc(2048)});
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(list).toContainText('guide.pdf');
  // The example's feedback line; the section's CodeBlock has its own copy status.
  const feedback = section.locator('p[role="status"]');
  await expect(feedback).toContainText('크기: 2.0 KB');
  await list.getByRole('button', {name:'guide.pdf 제거', exact:true}).click();
  await expect(list).toHaveCount(0);
  await expect(feedback).toContainText('선택한 파일이 없습니다.');
  await expect(page.getByLabel('비활성 첨부 파일', {exact:true})).toBeDisabled();
});

test('document contents omit titles belonging to closed dialogs', async ({ page }) => {
  await page.goto('/index.html#/components/drawer');
  const contents = page.getByRole('navigation', {name:'이 페이지 목차', exact:true});
  await expect(contents.getByRole('link', {name:'설정 편집', exact:true})).toBeVisible();
  await expect(contents.getByRole('link', {name:'프로젝트 설정', exact:true})).toHaveCount(0);
  await page.goto('/index.html#/components/dialog');
  await expect(page.getByRole('heading', {level:1})).toHaveText('Dialog');
  await expect(contents.getByRole('link', {name:'다이얼로그', exact:true})).toBeVisible();
  await expect(contents.getByRole('link', {name:'새 프로젝트', exact:true})).toHaveCount(0);
});
