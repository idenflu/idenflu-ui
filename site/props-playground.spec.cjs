const {test, expect} = require('@playwright/test');

// #131: the Button and Chip props editors keep the preview, the shown code and the clipboard
// on the last choice, and restoring the defaults resets only the editor.
const editor = (page, name) => page.getByRole('group', {name: `${name} 조합 편집기`, exact: true});
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

function controls(page, playground) {
  return {
    // Segmented options are buttons in a group named after the prop; Enter selects one.
    async choose(name, value) {
      const option = playground.getByRole('group', {name, exact: true}).getByRole('button', {name: value, exact: true});
      await option.focus();
      await option.press('Enter');
      await expect(option).toHaveAttribute('aria-pressed', 'true');
      await expect(option).toBeFocused();
    },
    async toggle(name, checked) {
      const control = playground.getByRole('switch', {name, exact: true});
      await control.focus();
      await control.press('Space');
      await expect(control).toBeChecked({checked});
      await expect(control).toBeFocused();
    },
    async copy(code) {
      const block = playground.locator('.idsCodeBlock-root');
      const copy = block.getByRole('button', {name: '코드 복사', exact: true});
      await copy.focus();
      await copy.press('Space');
      await expect(block.getByRole('status')).toHaveText('코드를 복사했습니다.');
      await expect(copy).toBeFocused();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await code.textContent());
    },
    async reset() {
      const reset = playground.getByRole('button', {name: '기본값으로 되돌리기', exact: true});
      await reset.focus();
      await reset.press('Enter');
      await expect(reset).toBeFocused();
      await expect(playground.getByText('기본값입니다.', {exact: true})).toBeVisible();
    },
  };
}

test('Spinner editor keeps the displayed shape and generated props in sync', {tag: ['@mobile', '@theme']}, async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/index.html#/components/spinner?section=spinner-playground-title');
  const playground = editor(page, 'Spinner');
  const preview = playground.getByRole('region', {name:'Spinner 미리보기',exact:true});
  const code = playground.getByRole('region', {name:'Spinner 조합 코드',exact:true});
  const {choose, copy, reset} = controls(page, playground);
  const option = name => playground.getByRole('group', {name, exact:true});
  await expect(code).toContainText('<RingSpinner label="주문 조회 중" />');
  await expect(option('arcLength (%)')).toBeVisible();
  await expect(option('count')).toHaveCount(0);
  await choose('모양','듀얼 링');
  await expect(option('arcLength (%)')).toHaveCount(0);
  await choose('color','글자색');
  await choose('size','xl');
  await choose('thickness (px)','3');
  await choose('track','on');
  await choose('speed (ms)','700');
  await choose('delay (ms)','200');
  await expect(preview.getByRole('status',{name:'주문 조회 중'})).toHaveCSS('height','48px');
  await expect(preview.locator('.idsSpinner-track')).toBeVisible();
  await expect(preview.locator('.idsSpinner-arc')).toHaveCount(2);
  await expect(preview.locator('.idsSpinner-arc').first()).toHaveCSS('stroke-width','3px');
  await expect(code).toContainText('<DualRingSpinner size="xl" color="inherit" speed={700} delay={200} thickness={3} track');
  await copy(code);
  await choose('모양','도트');
  await expect(preview.locator('.idsSpinner-mark')).toHaveCount(3);
  await expect(option('thickness (px)')).toHaveCount(0);
  await expect(option('track')).toHaveCount(0);
  await expect(code).toContainText('<DotsSpinner size="xl" color="inherit" speed={700} delay={200} label="주문 조회 중" />');
  await choose('count','8');
  await choose('dotSize (px)','8');
  await choose('gap (px)','8');
  await choose('animation','bounce');
  await expect(preview.locator('.idsSpinner-mark')).toHaveCount(8);
  await expect(code).toContainText('count={8} dotSize={8} gap={8} animation="bounce"');
  await expect(preview.getByRole('status')).toHaveCSS('width','120px');
  await expect(preview.getByRole('status')).toHaveCSS('height','48px');
  expect(await noOverflow(page)).toBe(true);
  // Options of the previous shape are gone from the controls, the code and the shared link.
  await choose('모양','막대');
  await expect(option('animation')).toHaveCount(0);
  await expect(preview.locator('.idsSpinner-mark')).toHaveCount(3);
  await expect(code).toContainText('<BarsSpinner size="xl" color="inherit" speed={700} delay={200} label="주문 조회 중" />');
  await copy(code);
  const share = playground.getByRole('button', {name:'링크 복사', exact:true});
  await share.press('Enter');
  await expect(playground.getByText('링크를 복사했습니다.', {exact:true})).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  const settings = new URLSearchParams(new URLSearchParams(new URL(link).hash.split('?')[1]).get('props'));
  expect(Object.fromEntries(settings)).toEqual({
    variant:'bars', size:'xl', color:'inherit', speed:'700', delay:'200', count:'3', barWidth:'auto', gap:'auto', radius:'auto',
  });
  await reset();
  await expect(code).toContainText('<RingSpinner label="주문 조회 중" />');
  expect(await noOverflow(page)).toBe(true);
});

test('Spinner documents each shape and changes a dynamic variant in place', {tag: ['@mobile', '@theme']}, async ({page}) => {
  await page.goto('/index.html#/components/spinner?section=spinner-shape-options-title');
  await expect(page.getByRole('heading', {name:'모양별 속성', exact:true, level:2})).toBeFocused();
  const options = page.locator('#spinner-shape-options');
  await expect(options.getByRole('status', {name:'응답 대기 중', exact:true}).locator('.idsSpinner-mark')).toHaveCount(5);
  await expect(options.getByRole('status', {name:'보고서 저장 중', exact:true}).locator('.idsSpinner-mark').first()).toHaveCSS('border-top-left-radius', '0px');
  // The copy button of the code below has a status of its own, so name the four spinners.
  for (const name of ['목록 조회 중', '파일 동기화 중', '응답 대기 중', '보고서 저장 중']) {
    await expect(options.getByRole('status', {name, exact:true})).toHaveCSS('height', '32px');
  }

  const dynamic = page.locator('#spinner-variant');
  const spinner = dynamic.getByRole('status', {name:'설정한 모양으로 로딩 중', exact:true});
  const element = await spinner.elementHandle();
  for (const [label, variant] of [['도트', 'dots'], ['막대', 'bars'], ['듀얼 링', 'dual'], ['링', 'ring']]) {
    await dynamic.getByRole('button', {name:label, exact:true}).press('Enter');
    await expect(spinner).toHaveClass(new RegExp(`\\bidsSpinner-${variant}\\b`));
    expect(await spinner.evaluate((node, before) => node === before, element)).toBe(true);
  }
  for (const name of ['RingSpinner', 'DualRingSpinner', 'DotsSpinner', 'BarsSpinner', 'Spinner']) {
    await expect(page.locator('#spinner-api').getByRole('table', {name:new RegExp(`^${name} 속성`)})).toBeVisible();
  }
  expect(await noOverflow(page)).toBe(true);
});

test('Button editor applies several props by keyboard and copies the code it shows', {tag: ['@mobile', '@theme']}, async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/index.html#/components/buttons?section=button-playground-title');
  await expect(page.getByRole('heading', {name: '조합 편집기', exact: true})).toBeFocused();
  const playground = editor(page, 'Button');
  const preview = playground.getByRole('region', {name: 'Button 미리보기', exact: true});
  const code = playground.getByRole('region', {name: 'Button 조합 코드', exact: true});
  const button = preview.getByRole('button', {name: '저장', exact: true});
  const status = preview.getByRole('status');
  const {choose, toggle, copy, reset} = controls(page, playground);
  const usage = page.locator('#button-usage').getByRole('button', {name: '저장', exact: true});
  const usageClass = await usage.getAttribute('class');

  await expect(code).toContainText('<Button onClick={() => setCount((value) => value + 1)}>');
  await expect(button).toHaveClass(/\bidsButton-default\b/);
  await expect(button).toHaveAttribute('data-size', 'md');

  const variant = playground.getByRole('combobox', {name: /^variant:/});
  await variant.press('ArrowDown');
  await expect(page.getByRole('option', {name: 'outline', exact: true})).toBeVisible();
  await variant.press('Home');
  await variant.press('ArrowDown');
  await variant.press('ArrowDown');
  await variant.press('Enter');
  await expect(variant).toHaveText('outline');
  await expect(variant).toBeFocused();
  await choose('color', 'danger');
  await choose('size', 'sm');
  await toggle('disabled', true);
  await expect(button).toHaveClass(/\bidsButton-outline\b/);
  await expect(button).toHaveClass(/\bidsButton-danger\b/);
  await expect(button).toHaveAttribute('data-size', 'sm');
  await expect(button).toBeDisabled();
  await expect(code).toContainText('<Button variant="outline" color="danger" size="sm" disabled onClick=');
  await expect(playground.getByText('기본값과 다른 속성 4개', {exact: true})).toBeVisible();
  await copy(code);

  // Choosing a default again leaves the prop out; the last choice is what is copied.
  await variant.press('ArrowDown');
  await variant.press('Home');
  await variant.press('Enter');
  await expect(variant).toHaveText('default');
  await expect(variant).toBeFocused();
  await toggle('disabled', false);
  await expect(button).toHaveClass(/\bidsButton-default\b/);
  await expect(button).toBeEnabled();
  await expect(code).toContainText('<Button color="danger" size="sm" onClick=');
  await expect(code).not.toContainText('variant=');
  await copy(code);
  await button.click();
  await expect(status).toHaveText('1번 눌렀습니다.');

  await reset();
  await expect(playground.getByRole('group', {name: 'size', exact: true}).getByRole('button', {name: 'md', exact: true})).toHaveAttribute('aria-pressed', 'true');
  await expect(playground.getByRole('switch', {name: 'disabled', exact: true})).not.toBeChecked();
  await expect(button).toHaveClass(/\bidsButton-primary\b/);
  await expect(button).toHaveAttribute('data-size', 'md');
  await expect(status).toHaveText('아직 누르지 않았습니다.');
  await expect(code).toContainText('<Button onClick=');
  await copy(code);
  // The other examples on the page keep their own props.
  await expect(usage).toHaveAttribute('class', usageClass);
  expect(await noOverflow(page)).toBe(true);
});

test('Chip editor adds the state handling of the chosen behavior and restores every value', {tag: ['@mobile', '@theme']}, async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/index.html#/components/chips?section=chip-playground-title');
  const playground = editor(page, 'Chip');
  const preview = playground.getByRole('region', {name: 'Chip 미리보기', exact: true});
  const code = playground.getByRole('region', {name: 'Chip 조합 코드', exact: true});
  const {choose, toggle, copy, reset} = controls(page, playground);
  const status = page.locator('#chip-status');
  await expect(status.locator('.idsChip-root').first()).toBeVisible();
  const statusChips = await status.locator('.idsChip-root').evaluateAll(chips => chips.map(chip => chip.className));

  // A read-only Chip is a span outside the tab order and needs no React state.
  await expect(preview.locator('span.idsChip-root')).toHaveText('디자인');
  await expect(preview.getByRole('button')).toHaveCount(0);
  await expect(code).toContainText('return <Chip>디자인</Chip>;');
  await expect(code).not.toContainText("from 'react'");

  const variant = playground.getByRole('combobox', {name: /^variant/});
  await variant.click();
  await page.getByRole('option', {name:'tintedOutline', exact:true}).click();
  await expect(preview.locator('span.idsChip-root')).toHaveClass(/\bidsChip-tintedOutline\b/);
  await expect(code).toContainText('<Chip variant="tintedOutline">디자인</Chip>');
  await choose('동작', '선택');
  await variant.focus();
  await variant.press('ArrowDown');
  await variant.press('End');
  await variant.press('Enter');
  const color = playground.getByRole('combobox', {name: /^color/});
  await color.focus();
  await color.press('ArrowDown');
  await expect(page.getByRole('option', {name:'success', exact:true})).toBeVisible();
  await color.press('End');
  await color.press('ArrowUp');
  await color.press('ArrowUp');
  await color.press('Enter');
  await expect(color).toContainText('success');
  await choose('shape', 'pill');
  const chip = preview.getByRole('button', {name: '디자인', exact: true});
  await expect(chip).toHaveClass(/\bidsChip-fill\b/);
  await expect(chip).toHaveClass(/\bidsChip-success\b/);
  await expect(chip).toHaveClass(/\bidsChip-pill\b/);
  await expect(chip).toHaveAttribute('aria-pressed', 'false');
  await chip.focus();
  await chip.press('Space');
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  await expect(code).toContainText("import { useState } from 'react';");
  await expect(code).toContainText('<Chip variant="fill" color="success" shape="pill" aria-pressed={pressed} onClick=');
  await copy(code);

  // Removal moves focus to the restore button and back, in the preview and the copied code.
  await choose('동작', '삭제');
  await choose('size', 'lg');
  await expect(code).toContainText("import { useRef, useState } from 'react';");
  await expect(code).toContainText('<Chip variant="fill" color="success" size="lg" shape="pill" closeLabel="디자인 칩 삭제" onClose={toggle} ref={focusAfterToggle}>');
  const remove = preview.getByRole('button', {name: '디자인 칩 삭제', exact: true});
  await remove.focus();
  await remove.press('Enter');
  const restore = preview.getByRole('button', {name: '다시 표시', exact: true});
  await expect(restore).toBeFocused();
  await restore.press('Enter');
  await expect(remove).toBeFocused();
  await toggle('disabled', true);
  await expect(remove).toBeDisabled();
  await expect(code).toContainText('size="lg" shape="pill" disabled closeLabel=');
  await copy(code);

  await reset();
  await expect(playground.getByRole('group', {name: '동작', exact: true}).getByRole('button', {name: '표시', exact: true})).toHaveAttribute('aria-pressed', 'true');
  await expect(variant).toContainText('기본값');
  await expect(color).toContainText('neutral');
  await expect(preview.getByRole('button')).toHaveCount(0);
  await expect(preview.locator('span.idsChip-root')).toHaveClass(/\bidsChip-neutral\b/);
  await expect(code).toContainText('return <Chip>디자인</Chip>;');
  await copy(code);
  // The status chips below are a separate example and keep their props.
  expect(await status.locator('.idsChip-root').evaluateAll(chips => chips.map(chip => chip.className))).toEqual(statusChips);
  expect(await noOverflow(page)).toBe(true);
});

test('the editors keep the numbered addresses of the existing Chip sections', async ({page}) => {
  await page.goto('/index.html#/components/chips?section=doc-components-chips-section-3');
  await expect(page.getByRole('heading', {name: '선택 칩', exact: true, level: 2})).toBeFocused();
  await page.goto('/index.html#/components/chips?section=doc-components-chips-section-9');
  await expect(page.locator('#doc-components-chips-section-9')).toBeFocused();
  const contents = page.getByRole('navigation', {name: '이 페이지 목차', exact: true});
  await expect(contents.getByRole('link', {name: '조합 편집기', exact: true})).toHaveAttribute('href', '#/components/chips?section=chip-playground-title');
});
