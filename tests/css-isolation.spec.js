const { test, expect } = require('@playwright/test');
const { addPackageStyles } = require('./package-styles.cjs');
const React = require('../packages/react/node_modules/react');
const { renderToStaticMarkup } = require('../packages/react/node_modules/react-dom/server');

const host = `<style>
  body { font-family:Georgia,serif; font-size:18px; line-height:1.6; color:#353535; background:#fff4e5; }
</style><main id="host">
  <h1>기존 제목</h1><h2>기존 부제목</h2><h3>기존 소제목</h3><p>기존 본문</p>
  <a href="#host">기존 링크</a><ul><li>기존 목록</li></ul>
  <button type="button">기존 버튼</button><input placeholder="기존 입력" />
</main>`;
async function setup(page) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><body>${host}<div id="components" style="width:240px"></div></body></html>`);
}
async function hostMetrics(page) {
  return page.evaluate(() => {
    const props = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'color', 'backgroundColor', 'marginTop', 'marginBottom', 'paddingLeft', 'borderRadius', 'textDecorationLine', 'boxSizing', 'appearance', 'colorScheme'];
    return Object.fromEntries(['html', 'body', ...['h1', 'h2', 'h3', 'p', 'a', 'ul', 'button', 'input'].map(name => `#host ${name}`)].map(selector => {
      const element = document.querySelector(selector), style = getComputedStyle(element);
      return [selector, Object.fromEntries(props.map(prop => [prop, style[prop]]))];
    }));
  });
}
function packageFont(page) {
  return page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.fontFamily = 'var(--font-family-body)';
    document.getElementById('components').append(probe);
    const font = getComputedStyle(probe).fontFamily;
    probe.remove();
    return font;
  });
}

test('component CSS preserves the host page and native controls in both themes', async ({ page }) => {
  await setup(page);
  const before = await hostMetrics(page);
  await addPackageStyles(page);
  expect(await hostMetrics(page)).toEqual(before);
  await page.locator('html').evaluate(element => { element.dataset.theme = 'dark'; });
  expect(await hostMetrics(page)).toEqual(before);
});

test('React components keep their geometry without the optional document reset', async ({ page }) => {
  const { Button, TextField, Card, CardTitle, CardDescription, Tabs } = require('../packages/react/dist/index.cjs');
  await setup(page);
  const before = await hostMetrics(page);
  const markup = renderToStaticMarkup(React.createElement(React.Fragment, null,
    React.createElement(Button, null, '컴포넌트 버튼'),
    React.createElement(TextField, { label: '컴포넌트 입력', defaultValue: '입력값' }),
    React.createElement(Card, null, React.createElement(CardTitle, null, '카드 제목'), React.createElement(CardDescription, null, '카드 본문')),
    React.createElement(Tabs, { label: '컴포넌트 탭', items: [{ value: 'one', label: '첫 탭', content: '탭 내용' }, { value: 'two', label: '둘째 탭', content: '둘째 내용' }] }),
  ));
  const container = page.locator('#components');
  await container.evaluate((element, html) => { element.innerHTML = html; }, markup);
  await addPackageStyles(page);
  const font = await packageFont(page);
  expect(font).toMatch(/Pretendard/);
  const button = container.getByRole('button', { name: '컴포넌트 버튼', exact: true });
  const input = container.getByRole('textbox', { name: '컴포넌트 입력' });
  const tab = container.getByRole('tab', { name: '첫 탭' });
  await expect(button).toHaveClass(/\bidsButton-root\b/);
  await expect(button).toHaveCSS('font-size', '14px');
  await expect(button).toHaveCSS('box-sizing', 'border-box');
  await expect(input).toHaveClass(/\bidsField-input\b/);
  await expect(input).toHaveCSS('box-sizing', 'border-box');
  // Border and padding stay inside the control height and the 240px host column.
  const field = await input.boundingBox();
  expect(field.width).toBeCloseTo(240, 0);
  expect(field.height).toBeCloseTo(36, 0);
  await expect(container.getByRole('tablist', { name: '컴포넌트 탭' })).toHaveCSS('display', 'flex');
  // Native controls do not inherit fonts, so each component sets the package font itself.
  for (const target of [button, input, tab]) await expect(target).toHaveCSS('font-family', font);
  expect(await hostMetrics(page)).toEqual(before);
});

test('Chip keeps its size and typography without the optional document reset', async ({ page }) => {
  const { Chip } = require('../packages/react/dist/index.cjs');
  await setup(page);
  const markup = renderToStaticMarkup(React.createElement(React.Fragment, null,
    ...['sm', 'md', 'lg'].map(size => React.createElement(Chip, { key: size, size }, size)),
  ));
  const container = page.locator('#components');
  await container.evaluate((element, html) => { element.innerHTML = html; }, markup);
  await addPackageStyles(page);
  const chips = container.getByRole('button');
  await expect(chips.nth(0)).toHaveCSS('height', '20px');
  await expect(chips.nth(1)).toHaveCSS('height', '24px');
  await expect(chips.nth(1)).toHaveCSS('font-size', '13px');
  await expect(chips.nth(2)).toHaveCSS('height', '28px');
});

test('Chip hover shows a border on enabled unpressed actions and a background only on the remove button', { tag: '@theme' }, async ({ page }, testInfo) => {
  const { Chip } = require('../packages/react/dist/index.cjs');
  const colors = ['neutral', 'primary', 'secondary', 'success', 'warning', 'danger'];
  await setup(page);
  const markup = renderToStaticMarkup(React.createElement(React.Fragment, null,
    ...colors.map(color => React.createElement(Chip, { key: color, color }, color)),
    React.createElement(Chip, { closable: true, color: 'primary', onClick() {}, removeLabel: '프로젝트 제거' }, '프로젝트'),
    React.createElement(Chip, { closable: true, color: 'primary', 'aria-pressed': true, removeLabel: '선택 프로젝트 제거' }, '선택 프로젝트'),
    React.createElement(Chip, { color: 'primary', 'aria-pressed': true }, '선택'),
    React.createElement(Chip, { disabled: true, color: 'primary' }, '비활성'),
    React.createElement(Chip, { closable: true, disabled: true, color: 'primary', removeLabel: '비활성 제거' }, '비활성 태그'),
  ));
  const container = page.locator('#components');
  await container.evaluate((element, { markup, theme }) => {
    element.innerHTML = markup;
    element.ownerDocument.documentElement.dataset.theme = theme;
  }, { markup, theme: testInfo.project.use.colorScheme });
  await addPackageStyles(page);

  const appearance = chip => chip.evaluate(element => {
    const style = getComputedStyle(element);
    return { background: style.backgroundColor, text: style.color, shadow: style.boxShadow };
  });
  const expectBorderOnly = async (target, chip) => {
    await page.mouse.move(0, 0);
    const { shadow, ...before } = await appearance(chip);
    const targetBefore = await appearance(target);
    const color = await chip.evaluate(element => getComputedStyle(element).getPropertyValue('--chip-border-hover').trim());
    await target.hover();
    await expect(chip).toHaveCSS('--chip-border', color);
    const { shadow: hoveredShadow, ...after } = await appearance(chip);
    expect(hoveredShadow).not.toBe(shadow);
    expect(after).toEqual(before);
    expect((await appearance(target)).background).toBe(targetBefore.background);
  };

  const button = name => container.getByRole('button', { name, exact: true });
  for (const color of colors) {
    const chip = button(color);
    await expectBorderOnly(chip, chip);
  }
  const label = container.getByText('프로젝트', { exact: true });
  const labelChip = label.locator('..');
  const beforeLabelHover = await appearance(labelChip);
  await expect(button('프로젝트')).toHaveCount(0);
  await label.hover();
  expect(await appearance(labelChip)).toEqual(beforeLabelHover);
  const transparent = 'rgba(0, 0, 0, 0)';
  await expect(button('프로젝트 제거')).toHaveCSS('background-color', transparent);
  await expect(button('프로젝트 제거').locator('svg')).toHaveCSS('background-color', transparent);

  // The round remove button is the hover target; the chip and the icon itself keep their colors.
  for (const name of ['프로젝트 제거', '선택 프로젝트 제거']) {
    await page.mouse.move(0, 0);
    const remove = button(name);
    const icon = remove.locator('svg');
    const chip = remove.locator('..');
    const before = await appearance(chip);
    await expect(remove).toHaveCSS('background-color', transparent);
    const tint = await remove.evaluate(element => {
      const probe = document.createElement('span');
      probe.style.backgroundColor = 'color-mix(in srgb, currentColor 18%, transparent)';
      element.append(probe);
      const background = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return background;
    });
    expect(tint).not.toBe(transparent);
    await remove.hover();
    await expect(remove).toHaveCSS('background-color', tint);
    await expect(icon).toHaveCSS('background-color', transparent);
    expect(await appearance(chip)).toEqual(before);
  }

  const pressed = button('선택');
  const disabled = button('비활성');
  for (const chip of [pressed, disabled]) {
    const before = await appearance(chip);
    await chip.hover();
    expect(await appearance(chip)).toEqual(before);
  }
  const disabledRemove = button('비활성 제거');
  await expect(disabledRemove).toBeDisabled();
  await disabledRemove.hover();
  await expect(disabledRemove).toHaveCSS('background-color', transparent);
  await expect(disabledRemove.locator('svg')).toHaveCSS('background-color', transparent);
});

test('pressed styles apply to ordinary Chip buttons while closable Chip keeps its label colors', { tag: '@theme' }, async ({ page }, testInfo) => {
  const { Chip } = require('../packages/react/dist/index.cjs');
  const palette = { neutral:'--primary-lightest', primary:'--primary', secondary:'--secondary-darkest', success:'--success', warning:'--warning', danger:'--danger' };
  await setup(page);
  const markup = renderToStaticMarkup(React.createElement(React.Fragment, null,
    ...Object.keys(palette).map(color => React.createElement(Chip, { key: color, color, 'aria-pressed': true }, color)),
    React.createElement(Chip, { closable: true, color:'primary', 'aria-pressed': true, removeLabel:'프로젝트 제거' }, '프로젝트'),
    React.createElement(Chip, { disabled: true, color:'primary', 'aria-pressed': true }, '비활성'),
  ));
  const container = page.locator('#components');
  await container.evaluate((element, { markup, theme }) => {
    element.innerHTML = markup;
    element.ownerDocument.documentElement.dataset.theme = theme;
  }, { markup, theme: testInfo.project.use.colorScheme });
  await addPackageStyles(page);
  const tokenColor = (token) => container.evaluate((element, token) => {
    const probe = document.createElement('span');
    probe.style.color = `var(${token})`;
    element.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, token);
  for (const [color, background] of Object.entries(palette)) {
    const chip = container.getByRole('button', {name:color, exact:true});
    await expect(chip).toHaveCSS('background-color', await tokenColor(background));
    await expect(chip).toHaveCSS('color', await tokenColor(color === 'neutral' ? '--primary' : '--text-on-color'));
  }
  const remove = container.getByRole('button', {name:'프로젝트 제거', exact:true});
  const closable = remove.locator('..');
  await expect(closable.getByRole('button')).toHaveCount(1);
  await expect(closable.locator('[aria-pressed]')).toHaveCount(0);
  await expect(closable).toHaveCSS('background-color', await tokenColor('--primary-lightest'));
  await expect(remove.locator('svg')).toHaveCSS('stroke', await tokenColor('--primary'));
  // Disabled wins over pressed so an unavailable selection does not look active.
  const disabled = container.getByRole('button', {name:'비활성', exact:true});
  await expect(disabled).toBeDisabled();
  await expect(disabled).toHaveAttribute('aria-pressed', 'true');
  await expect(disabled).toHaveCSS('background-color', await tokenColor('--surface-disabled'));
  await expect(disabled).toHaveCSS('color', await tokenColor('--text-disabled'));
});

test('document reset is an explicit opt-in for applications adopting the whole system', async ({ page }) => {
  await setup(page);
  await page.addStyleTag({ url: '/packages/react/dist/reset.css' });
  await addPackageStyles(page);
  await expect(page.locator('html')).toHaveCSS('font-size', '14px');
  await expect(page.locator('#host a')).toHaveCSS('text-decoration-line', 'none');
  await expect(page.locator('#host h1')).toHaveCSS('margin-top', '0px');
});

for (const variant of ['default', 'divided']) {
  test(`${variant} dialog sections keep spacing and aligned actions with only package CSS`, {tag:['@theme','@mobile']}, async ({ page }, testInfo) => {
    const { Dialog, DialogTitle, DialogContent, DialogActions, Button } = require('../packages/react/dist/index.cjs');
    await setup(page);
    const before = await hostMetrics(page);
    const markup = renderToStaticMarkup(React.createElement(Dialog, {
      open: false, onOpenChange() {}, variant,
      'aria-labelledby': 'package-dialog-title', 'aria-describedby': 'package-dialog-description',
    },
    React.createElement(DialogTitle, {id:'package-dialog-title'}, '스케줄 관리 닫기'),
    React.createElement(DialogContent, null, React.createElement('p', {id:'package-dialog-description'}, '저장하지 않은 작업 내용이 사라질 수 있습니다.')),
    React.createElement(DialogActions, null,
      React.createElement(Button, {variant:'ghost'}, '취소'),
      React.createElement(Button, {variant:'danger'}, '탭 닫기'),
    )));
    await page.locator('#components').evaluate((element, html) => { element.innerHTML = html; }, markup);
    await addPackageStyles(page);
    await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
    expect(await hostMetrics(page)).toEqual(before);
    await page.locator('dialog').evaluate(element => element.showModal());
    const dialog = page.getByRole('dialog', {name:'스케줄 관리 닫기'});
    await expect(dialog.getByRole('heading', {name:'스케줄 관리 닫기',level:2})).toBeVisible();
    const footer = dialog.locator('.idsDialog-actions');
    await expect(footer).toHaveCSS('display', 'flex');
    await expect(footer).toHaveCSS('justify-content', 'flex-end');
    const geometry = await dialog.evaluate(element => {
      const header = element.querySelector('.idsDialog-title').getBoundingClientRect();
      const text = element.querySelector('.idsDialog-content p').getBoundingClientRect();
      const footer = element.querySelector('.idsDialog-actions');
      const buttons = [...footer.querySelectorAll('button')].map(button => button.getBoundingClientRect());
      const style = getComputedStyle(footer), bounds = footer.getBoundingClientRect();
      return {
        descriptionGap: text.top - header.bottom,
        actionsGap: buttons[0].top - text.bottom,
        buttonGap: buttons[1].left - buttons[0].right,
        alignedRight: bounds.right - parseFloat(style.paddingRight) - parseFloat(style.borderRightWidth) - buttons[1].right,
        headerBorder: getComputedStyle(element.querySelector('.idsDialog-title')).borderBottomWidth,
        footerBorder: style.borderTopWidth,
        overflows: element.scrollWidth > element.clientWidth,
      };
    });
    expect(geometry.descriptionGap).toBeGreaterThanOrEqual(8);
    expect(geometry.actionsGap).toBeGreaterThanOrEqual(16);
    expect(geometry.buttonGap).toBeGreaterThanOrEqual(8);
    expect(Math.abs(geometry.alignedRight)).toBeLessThan(1);
    expect(geometry.headerBorder).toBe(variant === 'divided' ? '1px' : '0px');
    expect(geometry.footerBorder).toBe(variant === 'divided' ? '1px' : '0px');
    expect(geometry.overflows).toBe(false);
    await expect(footer.getByRole('button', {name:'탭 닫기'})).toBeInViewport();
  });
}

test('Tabs use shared control sizing and orientation styles with only package CSS', {tag:['@theme','@mobile']}, async ({page}, testInfo) => {
  const { Tabs } = require('../packages/react/dist/index.cjs');
  await setup(page);
  const items = [
    {value:'one', label:'첫 번째 업무 화면', content:'첫 화면', closable:true},
    {value:'two', label:'두 번째 업무 화면', content:'둘째 화면'},
    {value:'three', label:'비활성', content:'비활성 화면', disabled:true, closable:true},
  ];
  const markup = renderToStaticMarkup(React.createElement(React.Fragment, null,
    ...['horizontal','vertical'].map(orientation => React.createElement(Tabs, {
      key:orientation, orientation, label:orientation, items, onTabClose() {},
    })),
  ));
  const container = page.locator('#components');
  await container.evaluate((element, {markup, theme}) => {
    element.innerHTML = markup;
    document.documentElement.dataset.theme = theme;
  }, {markup, theme:testInfo.project.use.colorScheme});
  await addPackageStyles(page);

  const tokenColor = token => container.evaluate((element, token) => {
    const probe = document.createElement('span');
    probe.style.color = `var(${token})`;
    element.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);
  const horizontal = container.locator('.idsTabs-horizontal');
  const vertical = container.locator('.idsTabs-vertical');
  const list = horizontal.getByRole('tablist');
  const selected = horizontal.getByRole('tab', {selected:true});
  const disabled = horizontal.getByRole('tab', {name:'비활성'});
  await expect(list).toHaveCSS('overflow-x', 'auto');
  expect(await list.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
  await expect(selected).toHaveCSS('min-height', '36px');
  await expect(selected).toHaveCSS('color', await tokenColor('--primary'));
  await expect(disabled).toHaveCSS('color', await tokenColor('--text-disabled'));
  await expect(disabled).toBeDisabled();
  await expect(horizontal.getByRole('button', {name:'비활성 탭 닫기'})).toBeDisabled();
  await expect(horizontal.locator('.idsTabs-panel[hidden]').first()).toBeHidden();
  await expect(vertical).toHaveCSS('display','grid');
  await expect(vertical.getByRole('tablist')).toHaveCSS('flex-direction','column');
  const marker = await vertical.getByRole('tab',{selected:true}).evaluate(element => {
    const style = getComputedStyle(element, '::after');
    return {width:style.width, color:style.backgroundColor};
  });
  expect(marker).toEqual({width:'2px',color:await tokenColor('--primary')});
  await selected.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(selected).toBeFocused();
  await expect(selected).toHaveCSS('box-shadow', `${await tokenColor('--focus')} 0px 0px 0px 2px inset`);
});
