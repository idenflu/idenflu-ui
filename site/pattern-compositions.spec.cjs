const { test, expect } = require('@playwright/test');
const {openDocumentSearch} = require('./document-search.helper.cjs');
const { auditAxe } = require('../tests/axe.cjs');
const { compositions } = require('./tests/composition-actions.cjs');
const { render } = require('./tests/copied-app.cjs');

const overview = '/index.html#/patterns/overview';
const card = (page, id) => page.locator(`[data-composition="${id}"]`);
const viewer = (page, title) => page.getByRole('dialog', {name:title, exact:true});
const openButton = (page, {id, title}, name = '전체 화면으로 열기') =>
  card(page, id).getByRole('button', {name:`${title} ${name}`, exact:true});

async function expectNoPageOverflow(page) {
  const [scroll, width] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  expect(scroll).toBeLessThanOrEqual(width);
}

/**
 * The panel fills the content area of the covered document. The layer reserves a scrollbar
 * gutter, which Chromium still counts in clientWidth but not in the root box; that strip shows
 * the same background and no document content.
 */
async function expectCovered(dialog) {
  const {box, content, height, exposed, panel, gutter} = await dialog.evaluate(node => {
    const root = document.documentElement;
    const content = root.getBoundingClientRect();
    const {left, right, top, bottom} = node.getBoundingClientRect();
    // Both edges, evenly spaced points between them, and the middle and end of the gutter.
    const columns = Array.from({length:13}, (_, index) => content.left + (content.width - 1) * index / 12);
    if (innerWidth > content.right) columns.push((content.right + innerWidth) / 2, innerWidth - 1);
    const exposed = [];
    for (const x of columns) for (let row = 0; row <= 8; row++) {
      const y = (innerHeight - 1) * row / 8;
      const hit = document.elementFromPoint(x, y);
      const emptyGutter = x >= content.right && (!hit || hit === root);
      if (!node.contains(hit) && !emptyGutter) exposed.push(`${Math.round(x)},${Math.round(y)} ${hit?.tagName}.${hit?.className}`);
    }
    const background = element => getComputedStyle(element).backgroundColor;
    // The page background is the root element's, or the body's when the root has none.
    const gutter = background(root) === 'rgba(0, 0, 0, 0)' ? background(document.body) : background(root);
    return {box:{left, right, top, bottom}, content:{left:content.left, right:content.right}, height:innerHeight, exposed, panel:background(node), gutter};
  });
  expect(box).toEqual({...content, top:0, bottom:height});
  expect(exposed).toEqual([]);
  expect(panel).not.toBe('rgba(0, 0, 0, 0)');
  expect(gutter).toBe(panel);
}

test('ten layouts are compared side by side with a schematic, their parts and the behavior to try', {tag:['@mobile','@theme']}, async ({page}, info) => {
  await page.goto(overview);
  const section = page.locator('#patterns-overview-compositions');
  await expect(section.locator('[data-composition] h3')).toHaveText(compositions.map(item => item.title));
  // No screen runs until it is opened.
  await expect(section.locator('table, form')).toHaveCount(0);
  for (const {id, title} of compositions) {
    const item = card(page, id);
    await expect(item.locator('.composition-card-layout')).toContainText('+');
    await expect(item.locator('.composition-card-action')).toContainText(/다\.$/);
    // Every region keeps a visible size, and its name is not cut off.
    for (const block of await item.locator('.composition-block').all()) {
      const box = await block.boundingBox();
      expect(box.width, title).toBeGreaterThan(40);
      expect(box.height, title).toBeGreaterThan(20);
      const [scroll, client] = await block.locator('.composition-block-label').evaluate(node => [node.scrollWidth, node.clientWidth]);
      expect(scroll, `${title} ${await block.textContent()}`).toBeLessThanOrEqual(client);
    }
    const [scroll, client] = await item.evaluate(node => [node.scrollWidth, node.clientWidth]);
    expect(scroll, title).toBeLessThanOrEqual(client);
  }
  await expectNoPageOverflow(page);
  await section.screenshot({path:info.outputPath('compositions.png')});
});

test('opening a layout stands out over its code without a filled button, and closing returns to it', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto(overview);
  const buttons = page.locator('#patterns-overview-compositions').getByRole('button');
  await expect(buttons).toHaveCount(compositions.length * 2);
  await page.mouse.move(0, 0);
  for (const button of await buttons.all()) await expect(button).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const item = compositions[0];
  const open = openButton(page, item), code = openButton(page, item, '코드 보기');
  // The first action has an edge. The second one has neither an edge nor the same color.
  const look = button => button.evaluate(node => [getComputedStyle(node).boxShadow, getComputedStyle(node).color]);
  const [openLook, codeLook] = [await look(open), await look(code)];
  expect(openLook[0]).not.toBe('none');
  expect(codeLook[0]).not.toBe(openLook[0]);
  expect(codeLook[1]).not.toBe(openLook[1]);
  for (const button of [open, code]) {
    await button.click();
    await viewer(page, item.title).getByRole('button', {name:'전체 화면 닫기', exact:true}).click();
    await expect(page.locator('.composition-viewer')).toHaveCount(0);
    await expect(button).toBeFocused();
  }
});

test('a card address and the document search lead to one layout', {tag:'@mobile'}, async ({page, isMobile}) => {
  const {id, title} = compositions[7];
  await page.goto(`${overview}?section=${id}`);
  await expect(page.locator('#' + id)).toBeFocused();
  await expect(page.locator('#' + id)).toBeInViewport();
  const {input, sections} = await openDocumentSearch(page);
  await input.fill(title);
  await sections.filter({hasText:title}).first().click();
  await expect(page).toHaveURL(new RegExp(`section=${id}$`));
  await expect(page.locator('#' + id)).toBeFocused();
});

for (const composition of compositions) {
  const {id, title, run, layout} = composition;
  test(`${title}: the full screen and the copied app show the same layout and behavior`, {tag:['@mobile','@theme']}, async ({page, context}, info) => {
    await context.grantPermissions(['clipboard-read','clipboard-write']);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const wide = page.viewportSize().width > 900;
    await page.goto(overview);
    await openButton(page, composition).click();
    const dialog = viewer(page, title);
    await expect(dialog).toBeFocused();
    await expectCovered(dialog);
    const screen = dialog.getByRole('tabpanel', {name:'화면', exact:true});
    await layout?.(screen, wide);
    await run(screen, page);
    await expectNoPageOverflow(page);
    expect(await dialog.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0);
    await dialog.screenshot({path:info.outputPath('screen.png')});

    // The components and the code are in one place.
    await dialog.getByRole('tab', {name:'컴포넌트와 코드', exact:true}).click();
    const components = dialog.getByRole('list', {name:'사용한 컴포넌트', exact:true}).getByRole('link');
    expect(await components.count()).toBeGreaterThanOrEqual(5);
    await dialog.getByRole('button', {name:'코드 복사', exact:true}).click();
    await expect(dialog.getByText('코드를 복사했습니다.', {exact:true})).toBeVisible();
    const code = await page.evaluate(() => navigator.clipboard.readText());
    expect(code).toBe(await dialog.getByRole('region', {name:`${title} React 코드`, exact:true}).textContent());
    expect(code).toContain("import '@idenflu/idf-ui-react/styles.css';");
    expect(code).not.toMatch(/from ['"]\./);

    await render(page, code);
    const app = page.locator('main');
    await layout?.(app, wide);
    await run(app, page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
    await page.screenshot({path:info.outputPath('copied.png'), fullPage:true});
    expect(errors).toEqual([]);
  });
}

test('the order total sits beside its basis with room, and above a full width button without', {tag:['@mobile','@theme']}, async ({page}, info) => {
  const composition = compositions.find(item => item.id === 'composition-order-form');
  await page.setViewportSize({width:900, height:900});
  await page.goto(overview);
  await openButton(page, composition).click();
  const screen = viewer(page, composition.title).getByRole('tabpanel', {name:'화면', exact:true});
  const summary = screen.getByRole('region', {name:'합계', exact:true});
  const basis = summary.locator('dl').first();
  const amount = summary.getByLabel('총 주문 금액', {exact:true});
  const submit = summary.getByRole('button', {name:'주문 등록', exact:true});
  const right = box => box.x + box.width, bottom = box => box.y + box.height;
  const color = locator => locator.evaluate(node => getComputedStyle(node).color);
  const boxes = async () => ({
    all:await summary.boundingBox(), basis:await basis.boundingBox(),
    amount:await amount.boundingBox(), submit:await submit.boundingBox(),
  });
  await expect(amount).toHaveCSS('font-size', '21px');
  expect(await color(basis)).not.toBe(await color(amount));

  // The largest quantity gives the longest amount this form can show.
  const quantity = screen.getByRole('spinbutton', {name:'벨트 컨베이어 1.2m 수량', exact:true});
  await quantity.fill('999');
  await quantity.press('Enter');
  await expect(amount).toHaveText('1,374,362,000원');

  await expect(async () => {
    const {all, basis, amount, submit} = await boxes();
    expect(amount.x).toBeGreaterThan(right(basis));
    expect(amount.y).toBeLessThan(bottom(basis));
    expect(submit.y).toBeGreaterThanOrEqual(bottom(amount));
    expect(submit.width).toBeLessThan(all.width / 2);
    for (const box of [amount, submit]) expect(Math.abs(right(box) - right(all))).toBeLessThanOrEqual(1);
  }).toPass({timeout:5000});
  await summary.screenshot({path:info.outputPath('order-total-900.png')});

  // The side column of a wide screen is as narrow as a phone.
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({width, height:900});
    await expect(async () => {
      const {all, basis, amount, submit} = await boxes();
      expect(amount.y).toBeGreaterThanOrEqual(bottom(basis));
      expect(submit.y).toBeGreaterThanOrEqual(bottom(amount));
      expect(amount.x).toBeGreaterThanOrEqual(all.x - 1);
      expect(Math.abs(right(amount) - right(all))).toBeLessThanOrEqual(1);
      expect(Math.abs(submit.width - all.width)).toBeLessThanOrEqual(1);
    }).toPass({timeout:5000});
    await expectNoPageOverflow(page);
    await summary.screenshot({path:info.outputPath(`order-total-${width}.png`)});
  }
  await submit.press('Enter');
  await expect(summary.getByRole('status').filter({hasText:'주문을 등록했습니다'})).toContainText('1,374,362,000원');
});

test('the largest order amounts stay whole on one line with larger text', {tag:'@mobile'}, async ({page}, info) => {
  const composition = compositions.find(item => item.id === 'composition-order-form');
  await page.goto(overview);
  await openButton(page, composition, '코드 보기').click();
  const code = await viewer(page, composition.title).getByRole('region', {name:`${composition.title} React 코드`, exact:true}).textContent();
  await render(page, code);
  await page.addStyleTag({content:'body { margin:0; } main { padding:20px; }'});
  await page.evaluate(() => {
    for (const [name, value] of [['--ids-font-size-base', '18px'], ['--ids-line-height-base', '28px'], ['--ids-control-base-height', '44px']]) {
      document.documentElement.style.setProperty(name, value);
    }
  });
  const summary = page.getByRole('region', {name:'합계', exact:true});
  const lines = page.getByRole('region', {name:'주문 품목', exact:true});
  for (const name of ['벨트 컨베이어 1.2m', '광전 센서', '제어 케이블 3m']) {
    const quantity = page.getByRole('spinbutton', {name:`${name} 수량`, exact:true});
    await quantity.fill('999');
    await quantity.press('Enter');
  }
  await expect(summary.locator('dd')).toHaveText(['1,306,192,500원', '130,619,250원', '1,436,811,750원']);

  // 1000px leaves 960px for the form, where the summary column starts and is narrowest.
  for (const [width, beside] of [[1000, true], [1040, true], [900, false], [390, false], [320, false]]) {
    await page.setViewportSize({width, height:1000});
    await expect(async () => {
      const table = await lines.boundingBox(), total = await summary.boundingBox();
      if (beside) expect(total.x).toBeGreaterThanOrEqual(table.x + table.width);
      else expect(total.y).toBeGreaterThanOrEqual(table.y + table.height);
      const rows = await summary.evaluate(node => {
        const area = node.getBoundingClientRect();
        return [...node.querySelectorAll('dd')].map(amount => {
          // The text itself: its box can fit while the digits run out of it.
          const range = document.createRange();
          range.selectNodeContents(amount.querySelector('output') ?? amount);
          const text = range.getBoundingClientRect(), value = amount.getBoundingClientRect();
          const label = amount.previousElementSibling.getBoundingClientRect();
          const list = amount.closest('dl').getBoundingClientRect();
          return {
            name:amount.textContent, lines:range.getClientRects().length,
            // Room left on both sides, and the distance from the end every amount is aligned to.
            start:text.left - area.left, end:area.right - text.right, offset:Math.abs(list.right - text.right),
            clear:value.left >= label.right || value.top >= label.bottom - 1,
          };
        });
      });
      expect(rows).toHaveLength(3);
      for (const row of rows) {
        expect(row.lines, `${width} ${row.name}`).toBe(1);
        expect(row.start, `${width} ${row.name}`).toBeGreaterThanOrEqual(-1);
        expect(row.end, `${width} ${row.name}`).toBeGreaterThanOrEqual(-1);
        expect(row.offset, `${width} ${row.name}`).toBeLessThanOrEqual(1);
        expect(row.clear, `${width} ${row.name}`).toBe(true);
      }
    }).toPass({timeout:5000});
    await expectNoPageOverflow(page);
    await summary.screenshot({path:info.outputPath(`order-amounts-${width}.png`)});
  }
});

test('the partner form separates its groups without a line above the first one', {tag:['@mobile','@theme']}, async ({page}, info) => {
  const composition = compositions.find(item => item.id === 'composition-basic-form');
  await page.goto(overview);
  await openButton(page, composition).click();
  const form = viewer(page, composition.title).getByRole('form', {name:'거래처 정보', exact:true});
  await expect(form.getByRole('heading', {level:3})).toHaveText(['기본 정보', '담당자', '알림']);
  for (const heading of await form.getByRole('heading', {level:3}).all()) await expect(heading).toHaveCSS('font-size', '18px');
  await expect(form.getByText('주문서와 세금계산서에 표시됩니다.', {exact:true})).toHaveCSS('font-size', '13px');

  // The lines between groups are lighter than the one above the buttons.
  const colors = await form.evaluate(node => {
    const probe = node.ownerDocument.createElement('i');
    node.append(probe);
    const token = name => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color; };
    const result = {
      lines:[...node.querySelectorAll('section')].map(section => {
        const {borderTopWidth, borderTopColor} = getComputedStyle(section);
        return borderTopWidth === '0px' ? null : borderTopColor;
      }),
      actions:getComputedStyle(node.querySelector('button[type="submit"]').parentElement.parentElement).borderTopColor,
      subtle:token('--ids-border-subtle'), border:token('--ids-border'),
    };
    probe.remove();
    return result;
  });
  expect(colors.lines).toEqual([null, colors.subtle, colors.subtle]);
  expect(colors.actions).toBe(colors.border);

  // Cancel shares the text color; only save uses the primary one.
  const cancel = form.getByRole('button', {name:'취소', exact:true});
  await expect(cancel).toHaveCSS('color', await form.getByRole('heading', {level:3}).first().evaluate(node => getComputedStyle(node).color));
  await expectNoPageOverflow(page);
  await form.screenshot({path:info.outputPath('partner-form.png')});
});

test('the full screen keeps its state beside the code and moves between layouts without losing the reader', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto(overview);
  const cards = compositions[8], dashboard = compositions[9], query = compositions[0];
  await openButton(page, cards).click();
  const dialog = viewer(page, cards.title);
  await dialog.getByRole('button', {name:'점검 2', exact:true}).click();
  await dialog.getByRole('tab', {name:'컴포넌트와 코드', exact:true}).click();
  await dialog.getByRole('tab', {name:'화면', exact:true}).click();
  await expect(dialog.getByRole('listitem')).toHaveCount(2);

  // The header stays reachable at the end of a long screen, on touch screens without Escape.
  await dialog.getByRole('button', {name:'전체 8', exact:true}).click();
  await dialog.evaluate(node => { node.scrollTop = node.scrollHeight; });
  const close = dialog.getByRole('button', {name:'전체 화면 닫기', exact:true});
  await expect(close).toBeInViewport({ratio:1});

  // The document behind is inert, and a filled search box takes the first Escape.
  await expect(page.locator('.docs-topbar')).toHaveJSProperty('inert', true);
  const search = dialog.getByRole('searchbox', {name:'설비 검색', exact:true});
  await search.fill('포장');
  await search.press('Escape');
  await expect(dialog).toBeVisible();

  const next = page.getByRole('button', {name:'다음 구성', exact:true});
  await next.click();
  await expect(viewer(page, dashboard.title)).toBeVisible();
  await next.click();
  await expect(viewer(page, query.title)).toBeVisible();
  await expect(next).toBeFocused();
  await page.getByRole('button', {name:'이전 구성', exact:true}).click();
  await expect(viewer(page, dashboard.title)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.composition-viewer')).toHaveCount(0);
  await expect(openButton(page, dashboard)).toBeFocused();
  await expect(openButton(page, dashboard)).toBeInViewport();
  await expect(page.locator('.docs-topbar')).toHaveJSProperty('inert', false);

  await openButton(page, query, '코드 보기').click();
  await expect(viewer(page, query.title).getByRole('tab', {name:'컴포넌트와 코드', exact:true})).toHaveAttribute('aria-selected', 'true');
  // A component link leaves the full screen and opens its document.
  await viewer(page, query.title).getByRole('link', {name:'FilterBar', exact:true}).click();
  await expect(page.getByRole('heading', {level:1})).toBeFocused();
  await expect(page).toHaveURL(/#\/components\/filter-bar$/);
  await expect(page.locator('.docs-topbar')).toHaveJSProperty('inert', false);
  expect(await page.evaluate(() => document.documentElement.classList.contains('site-example-expanded'))).toBe(false);
});

/**
 * Waits for the first response and for finite motion to end. The screens adapt to their width
 * right after they open, so a control can still be fading between two accessible color pairs.
 */
async function expectSettled(dialog) {
  await expect(dialog.locator('[aria-busy="true"]')).toHaveCount(0);
  await dialog.evaluate(async node => {
    const frame = () => new Promise(requestAnimationFrame);
    for (;;) {
      await frame();
      await frame();
      const running = node.getAnimations({subtree:true})
        .filter(animation => animation.playState === 'running' && animation.effect.getComputedTiming().endTime !== Infinity);
      if (!running.length) return;
      await Promise.allSettled(running.map(animation => animation.finished));
    }
  });
}

test('the open screens and their code have no axe violations', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto(overview);
  for (const composition of compositions) {
    await openButton(page, composition).click();
    const dialog = viewer(page, composition.title);
    for (const tab of ['화면', '컴포넌트와 코드']) {
      await dialog.getByRole('tab', {name:tab, exact:true}).click();
      await expectSettled(dialog);
      const {unexpected, incomplete} = await auditAxe(page);
      // Soft, so that one run lists every screen that needs a fix.
      expect.soft([...unexpected, ...incomplete], `${composition.title} ${tab}`).toEqual([]);
    }
    await page.keyboard.press('Escape');
    await expect(page.locator('.composition-viewer')).toHaveCount(0);
  }
});
