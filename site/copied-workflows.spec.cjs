const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

const { expectManyBoundaries, expectManySearchAndReset, expectDefaultRootFontSize, resizeBar } = require('./tests/filter-bar-layout.cjs');

const pkg = resolve(__dirname, '../packages/react');

// The app gets the clipboard contents and the installed stylesheet, no site styles.
async function copy(page, section, index) {
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true, value: { writeText: async text => { window.copied = text; } },
    });
    window.copied = '';
  });
  const buttons = page.locator('#' + section + ' .idsCodeBlock-copy');
  await (index === undefined ? buttons : buttons.nth(index)).click();
  const code = await page.evaluate(() => window.copied);
  expect(code).toContain("import '@idenflu/idf-ui-react/styles.css';");
  expect(code).not.toMatch(/from ['"]\./);
  return code;
}

async function render(page, code) {
  const name = code.match(/export function (\w+)/)[1];
  const contents = code.replace("import '@idenflu/idf-ui-react/styles.css';", '') +
    '\nimport { createRoot } from "react-dom/client";\ncreateRoot(document.querySelector("main")).render(<' + name + ' />);';
  const app = buildSync({
    stdin: {contents, loader:'tsx', resolveDir:pkg}, jsx:'automatic',
    bundle:true, write:false, alias:{'@idenflu/idf-ui-react':resolve(pkg,'dist/index.js')},
  }).outputFiles[0];
  await page.goto('/tests/fixtures/blank.html');
  await page.evaluate(() => {
    document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.body.append(document.createElement('main'));
  });
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.addScriptTag({content:app.text});
  await expect(page.locator('main > :not(style)').first()).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
}

test('each workflow can be copied into an app with only the public stylesheet', {tag:['@mobile','@theme']}, async ({page,context}) => {
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  const workflows = require('./routes.json').filter(item => item.group === 'Patterns / 업무 화면');
  expect(workflows).toHaveLength(8);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const {route} of workflows) {
    await test.step(route, async () => {
      await page.goto('/index.html#/' + route);
      const region = page.getByRole('region', {name:'React 사용 예시 코드', exact:true});
      const block = page.locator('.idsCodeBlock-root').filter({has:region});
      await block.getByRole('button',{name:'코드 복사',exact:true}).click();
      await expect(block.getByText('코드를 복사했습니다.',{exact:true})).toBeVisible();
      const code = await page.evaluate(() => navigator.clipboard.readText());
      expect(code).toBe(await region.textContent());
      expect(code).not.toMatch(/from ['"]\./);
      await render(page, code);
      await expect(page.locator('main').locator('input, button, table').first()).toBeAttached();
      if (route === 'patterns/save-form') {
        await page.getByRole('textbox', {name:/프로젝트명/}).fill('패턴 검토');
        await page.getByRole('textbox', {name:/프로젝트 주소/}).fill('review');
        const close = page.getByRole('button', {name:'닫기', exact:true});
        const list = page.getByRole('button', {name:'프로젝트 목록', exact:true});
        await page.getByRole('button', {name:'저장', exact:true}).click();
        // An outstanding save must not produce a stale discard prompt after it succeeds.
        await expect(close).toBeDisabled();
        await expect(list).toBeDisabled();
        await expect(close).toBeEnabled();
        await close.click();
        await expect(page.getByText('저장된 프로젝트: 패턴 검토 (review)')).toBeVisible();
        await expect(page.getByRole('dialog')).toHaveCount(0);
      } else if (route === 'patterns/dashboard') {
        await expect(page.getByRole('status').filter({hasText:/^2026년/})).toHaveText('2026년 11월 지표를 표시합니다.');
        await expect(page.locator('tfoot td')).toHaveText(['198', '180', '14']);
      } else if (route === 'patterns/files') {
        await page.getByRole('button', {name:'예제 파일 추가', exact:true}).click();
        await expect(page.getByText(/^\d+개 파일을 제외했습니다$/)).toBeVisible();
        await page.getByRole('button', {name:'전송 시작', exact:true}).click();
        await expect(page.getByRole('list', {name:'저장된 파일'})).toContainText('현장 사진.txt', {timeout:10000});
      } else if (route === 'patterns/permissions') {
        await page.getByRole('group', {name:'로그인한 역할'}).getByRole('button', {name:'외부 협력사', exact:true}).click();
        await page.getByRole('button', {name:'공유받은 링크 열기', exact:true}).click();
        await expect(page.getByText('이 화면을 볼 권한이 없습니다', {exact:true})).toBeVisible();
      }
      expect(errors).toEqual([]);
    });
  }
});

test('copied component demos work with the public styles alone', {tag:['@mobile','@theme']}, async ({page}, info) => {
  await page.goto('/index.html#/components/command-palette');
  const quick = await copy(page, 'command-palette-search');
  const dialog = await copy(page, 'command-palette-dialog');
  await render(page,quick);
  await page.locator('main').screenshot({path:info.outputPath('quick.png')});
  const search = page.getByRole('combobox');
  await search.fill('prj-002');
  await search.press('Enter');
  await expect(page.locator('output')).toContainText('모바일 앱 온보딩');
  await render(page,dialog);
  await page.keyboard.press('Control+k');
  await expect(search).toBeFocused();
  await search.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();

  await page.goto('/index.html#/components/splitter');
  await render(page,await copy(page,'splitter-project'));
  const handle = page.getByRole('separator');
  await handle.press('ArrowRight');
  await expect(handle).toHaveAttribute('aria-valuenow','38');
  await page.locator('main').screenshot({path:info.outputPath('splitter.png')});
});

test('custom Select rows and values work on the page and with the public stylesheet alone', {tag:['@mobile','@theme']}, async ({page}, info) => {
  const section = 'select-custom-option';
  await page.goto('/index.html#/components/select?section=' + section + '-title');
  await expect(page.locator('#' + section + '-title')).toBeFocused();
  const example = page.locator('#' + section);
  await expect(example.locator('.idsSelect-searchValue')).toHaveText('김서연 · 기획');
  const people = await copy(page, section, 0);
  const products = await copy(page, section, 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);

  await render(page, people);
  const search = page.getByRole('combobox', {name:'담당자 검색'});
  const shown = page.locator('.idsSelect-searchValue');
  await expect(search).toHaveValue('김서연');
  await expect(shown).toHaveText('김서연 · 기획');
  await search.click();
  await expect(shown).toBeHidden();
  await search.fill('도윤');
  const row = page.getByRole('option', {name:/이도윤\s*doyun@example\.com/});
  await expect(row).toContainText('doyun@example.com');
  await expect(page.getByRole('option')).toHaveCount(1);
  await search.press('Enter');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('이도윤');
  await expect(shown).toHaveText('이도윤 · 개발');
  await search.press('ArrowDown');
  await search.press('Escape');
  await expect(shown).toBeVisible();
  await page.locator('.idsSelect-valueClear').click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
  await expect(shown).toBeHidden();

  const project = page.getByRole('combobox', {name:/^참여 프로젝트:/});
  await project.click();
  const closed = page.getByRole('option',{name:'문서 이관'});
  await expect(closed).toBeDisabled();
  await expect(closed).toContainText('종료');
  await project.press('End');
  const review = page.getByRole('option',{name:'결제 개선'});
  await expect(review).toHaveAccessibleName(/결제 개선\s*검토 중/);
  await expect(review).toHaveAttribute('data-active','');
  await review.click();
  await expect(project.locator('.idsChip-root')).toHaveText('결제 개선');
  await expect(project).toHaveAccessibleName('참여 프로젝트: 결제 개선');

  await render(page, products);
  const tags = page.locator('.idsSelect-tags > .idsSelect-tag');
  await expect(tags.first()).toContainText('모니터');
  await tags.first().getByRole('button').click();
  const order = page.getByRole('combobox', {name:/^주문 상품:/});
  await expect(order).toBeFocused();
  await expect(order).toHaveAccessibleName('주문 상품: 카메라');
  await order.click();
  const printer = page.getByRole('option', {name:'프린터'});
  await expect(printer).toHaveAccessibleName(/프린터\s*175,000원/);
  await expect(printer).toContainText('175,000원');
  await printer.click();
  await expect(printer).toHaveAttribute('aria-selected','true');
  await order.press('Escape');
  await expect(order).toHaveAccessibleName('주문 상품: 카메라, 프린터');
  const country = page.getByRole('combobox', {name:/^국가 번호:/});
  await country.click();
  await page.getByRole('option', {name:'일본'}).click();
  await expect(country).toHaveText('🇯🇵 +81');
  await expect(country).toHaveAccessibleName('국가 번호: 일본');
  await page.locator('main').screenshot({path:info.outputPath('select-values.png')});
});

test('six copied FilterBar demos are self-contained', {tag:['@mobile','@theme']}, async ({page}, info) => {
  await page.goto('/index.html#/components/filter-bar');
  const examples = {};
  for (const key of ['period','width','surface','many','failure','summary']) {
    examples[key] = await copy(page,'filter-bar-' + key);
  }
  for (const [key, code] of Object.entries(examples)) {
    await render(page,code);
    await expect(page.getByRole('search')).toBeVisible();
    if (key === 'failure') {
      await page.getByRole('button',{name:'실패 재현'}).click();
      await expect(page.getByRole('alert')).toBeVisible();
    } else if (key === 'summary') {
      await page.getByRole('button',{name:'조건 설정'}).click();
      await expect(page.getByRole('dialog')).toBeVisible();
    } else {
      await page.getByRole('button',{name:'조회',exact:true}).click();
      if (key === 'period') await expect(page.getByRole('list')).toContainText('2026-07-01 ~ 2026-12-31');
      if (key === 'many') {
        await expect(page.locator('output')).toContainText('결과 4건');
        expect(code).not.toMatch(/<style\b|@container|grid-template-columns/);
        await expectDefaultRootFontSize(page);
        const form = page.getByRole('search');
        await expectManyBoundaries(form, 'copied example');
        await resizeBar(form, '320px');
        await expectManySearchAndReset(page, form, page.locator('output'), 1, 'copied example');
        // Without normalize.css the inline status control keeps the input height inside its field.
        for (const width of [288, 640, 764]) {
          await page.getByRole('search').evaluate((form, value) => { form.style.width = value + 'px'; }, width);
          const [control, parent, input] = await page.locator('.idsSelect-inlineControl').evaluate(element => [
            element, element.parentElement, element.closest('form').querySelector('.idsField-group'),
          ].map(node => { const {left, right, height} = node.getBoundingClientRect(); return {left, right, height}; }));
          expect(control.left, width + 'px').toBeGreaterThanOrEqual(parent.left - 0.5);
          expect(control.right, width + 'px').toBeLessThanOrEqual(parent.right + 0.5);
          expect(control.height, width + 'px').toBeCloseTo(input.height, 0);
        }
        await page.getByRole('search').evaluate(form => form.style.removeProperty('width'));
      }
      if (key === 'many' || key === 'surface') {
        await page.locator('main').screenshot({path:info.outputPath(key + '.png')});
      }
      if (key === 'many') {
        // Tabbing straight from the start date to the end date keeps both dates.
        const start = page.getByRole('textbox', {name:'시작일', exact:true});
        const end = page.getByRole('textbox', {name:'종료일', exact:true});
        await start.fill('2026-07-01');
        await start.press('Tab');
        await expect(end).toBeFocused();
        await end.fill('2026-08-31');
        await page.getByRole('button',{name:'조회',exact:true}).click();
        await expect(start).toHaveValue('2026-07-01');
        await expect(end).toHaveValue('2026-08-31');
        await expect(page.locator('output')).toHaveText('결과 2건 · 디자인 시스템 v2, 파트너 포털');
      }
    }
  }
});

test('copied Grid example works with equal and twelve-column layouts', {tag:'@theme'}, async ({page}) => {
  await page.goto('/index.html#/components/grid');
  const code = await copy(page,'grid-container-columns');
  await render(page,code);
  const grids = page.locator('main > .idsGrid-container');
  await expect(grids).toHaveCount(2);
  for (const [width,count] of [[320,1],[416,2],[640,3]]) {
    await page.locator('main').evaluate((el,w)=>el.style.width=w+'px',width);
    await expect.poll(() => grids.first().evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(count);
    await expect(grids.last().locator(':scope > div').first()).toHaveCSS('grid-column-start',count===3?'span 6':'span 12');
  }
});
