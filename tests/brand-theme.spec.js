const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');
const { createThemeCss } = require('../packages/react/dist/theme.cjs');
const { parseColor, shadowColor, contrastRatio, contrastCriteria } = require('../site/pages/foundations/states/contrast.ts');
const brands = require('../site/pages/foundations/colors/brands.json');

const source = `
  function AppCard({brand}) {
    return <section data-brand={brand}>
      <div>
        <ui.Button>저장</ui.Button>
        <ui.TextField label="이름" defaultValue="기획전" />
        <ui.DataGrid label="프로젝트" rows={[{id:'one', name:'기획전'}]} getRowId={row => row.id}
          columns={[{id:'name', header:'이름', accessor:row => row.name}]}
          selectable defaultSelectedRowIds={['one']} pagination={false} />
      </div>
    </section>;
  }
  export default function () {
    return <><AppCard brand="ocean"/><AppCard brand="ocean"/><AppCard brand="forest"/><AppCard/></>;
  }
`;
const css = `
  * {transition:none !important}
  #root {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
  section > div {background:var(--ids-canvas);color:var(--ids-text);padding:12px}
`;
const setup = async page => {
  expect(await mountPackage(page, source, {css})).toEqual([]);
  return page.locator('#root > section');
};
const styles = card => card.evaluate(node => {
  const read = selector => getComputedStyle(node.querySelector(selector));
  const button = read('button'), field = read('input'), row = read('tbody tr[data-selected] td:last-child');
  return {
    fill:button.backgroundColor, label:button.color, height:button.height, radius:button.borderRadius,
    field:field.backgroundColor, border:field.borderTopColor, text:field.color, fieldHeight:field.height,
    selected:row.backgroundColor, selectedText:row.color, canvas:read(':scope > div').backgroundColor,
  };
});
const rules = configs => configs.map(config => createThemeCss(config).css).join('\n');
const setMode = (page, mode) => page.evaluate(theme => document.documentElement.dataset.theme = theme, mode);
const contrast = (role, fg, bg) => expect(contrastRatio(typeof fg === 'string' ? parseColor(fg) : fg, parseColor(bg)))
  .toBeGreaterThanOrEqual(contrastCriteria[role]);

for (const mode of ['light', 'dark']) {
  test(mode + '에서 두 앱의 공유 설정과 이웃 브랜드, 중첩 테마를 구분한다', async ({page}) => {
    const cards = await setup(page);
    const [one, two, neighbor, base] = [0,1,2,3].map(index => cards.nth(index));
    await setMode(page, mode);
    const original = await styles(base);
    for (const brand of brands) expect(createThemeCss(brand).warnings).toEqual([]);
    const sheet = await page.addStyleTag({content:rules(brands)});
    const before = await styles(one);
    const other = await styles(neighbor);
    expect(await styles(base)).toEqual(original);
    expect(await styles(two)).toEqual(before);
    expect(before.fill).not.toEqual(other.fill);
    expect(before.selected).not.toEqual(other.selected);
    expect(before.fieldHeight).toEqual('36px');
    expect(other.fieldHeight).toEqual('40px');
    await one.evaluate(node => node.dataset.brand = 'forest');
    expect(await styles(one)).toEqual(other);
    await one.evaluate(node => node.dataset.brand = 'ocean');
    await one.evaluate((node, theme) => node.firstElementChild.dataset.theme = theme, mode === 'light' ? 'dark' : 'light');
    expect(parseColor((await styles(one)).fill)).toEqual(parseColor(brands[0][mode === 'light' ? 'dark' : 'light']['--ids-primary']));
    await one.evaluate(node => delete node.firstElementChild.dataset.theme);
    expect(await styles(one)).toEqual(before);

    const changed = {...brands[0], common:{'--ids-control-base-height':'44px'}, [mode]:{'--ids-primary':'#674dad'}};
    await sheet.evaluate((node, value) => node.textContent = value, rules([changed, brands[1]]));
    const after = await styles(one);
    expect(await styles(two)).toEqual(after);
    expect(after.fill).not.toEqual(before.fill);
    expect(after.selected).not.toEqual(before.selected);
    expect(after.fieldHeight).toEqual('44px');
    expect(await styles(neighbor)).toEqual(other);
    await one.evaluate(node => node.querySelector('button').style.setProperty('--ids-button-bg','#991111'));
    expect((await styles(one)).fill).not.toEqual(after.fill);
    await one.evaluate(node => node.querySelector('button').style.removeProperty('--ids-button-bg'));
    expect(await styles(one)).toEqual(after);
    await one.evaluate(node => delete node.dataset.brand);
    expect(await styles(one)).toEqual(original);
  });

  test(mode + ' 버튼 상태, 키보드 포커스, 입력 경계와 선택 행의 실제 대비를 검사한다', async ({page, browserName}) => {
    const cards = await setup(page);
    await setMode(page, mode);
    await page.addStyleTag({content:rules(brands)});
    for (const index of [0,2]) {
      const card = cards.nth(index);
      const button = card.getByRole('button',{name:'저장'});
      const normal = await styles(card);
      contrast('text',normal.label,normal.fill);
      contrast('text',normal.text,normal.field);
      contrast('boundary',normal.border,normal.canvas);
      contrast('text',normal.selectedText,normal.selected);
      await button.hover();
      const hover = await styles(card);
      expect(hover.fill).not.toEqual(normal.fill);
      contrast('text',hover.label,hover.fill);
      await page.mouse.down();
      const pressed = await styles(card);
      await page.mouse.up();
      expect(pressed.fill).not.toEqual(hover.fill);
      contrast('text',pressed.label,pressed.fill);
      await card.locator('tbody tr[data-selected] td:last-child').hover();
      const row = await styles(card);
      expect(row.selected).not.toEqual(normal.selected);
      contrast('text',row.selectedText,row.selected);
      await card.getByRole('textbox').focus();
      await page.keyboard.press(browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab');
      await expect(button).toBeFocused();
      const ring = shadowColor(await button.evaluate(node => getComputedStyle(node).boxShadow));
      expect(ring).toEqual(parseColor(brands[index / 2][mode]['--ids-primary']));
      contrast('boundary',ring,normal.canvas);
    }
  });
}

test('차트의 테마별 색과 범례 강조는 다른 영역으로 번지지 않는다', async ({page}) => {
  expect(await mountPackage(page, `
    const data = [{id:'1', east:1, west:3}, {id:'2', east:3, west:2}];
    const series = [{ key:'east', label:'동부' }, { key:'west', label:'서부' }];
    const trend = label => <ui.LineChart data={data} series={series} categoryKey="id" label={label} legendToggle motion={false} />;
    export default function () {
      return <>
        <div data-brand="ocean" data-theme="light">
          <section>{trend('주간')}</section>
          <section data-theme="dark">{trend('월간')}</section>
        </div>
        <section data-theme="dark">{trend('분기')}</section>
      </>;
    }
  `)).toEqual([]);
  await page.addStyleTag({content:rules([{
    name:'ocean', light:{'--ids-chart-series-1':'#205ba8'}, dark:{'--ids-chart-series-2':'#ace'},
  }])});
  const [light, nested, base] = [0,1,2].map(i => page.locator('section').nth(i));
  const line = (chart, key) => chart.locator('[data-series="' + key + '"] .idsLineChart-line');
  const stroke = locator => locator.evaluate(node => getComputedStyle(node).stroke);
  await expect(line(light, 'east')).toHaveCSS('stroke','rgb(32, 91, 168)');
  await expect(line(nested, 'east')).toHaveCSS('stroke',await stroke(line(base, 'east')));
  await expect(line(nested, 'west')).toHaveCSS('stroke','rgb(170, 204, 238)');
  const west = await stroke(line(light, 'west'));
  await light.getByRole('button',{name:/^동부/}).hover();
  await expect(line(light, 'west')).not.toHaveCSS('stroke',west);
  await expect(line(light, 'east')).toHaveCSS('stroke','rgb(32, 91, 168)');
  await expect(line(nested, 'west')).toHaveCSS('stroke','rgb(170, 204, 238)');
  await page.mouse.move(0,0);
  await expect(line(light, 'west')).toHaveCSS('stroke',west);
});

test('라이트 전용값과 공통값이 다크의 생략한 상태 색에 영향을 주지 않는다', async ({page}) => {
  const cards = await setup(page);
  const ocean = cards.first(), forest = cards.nth(2), base = cards.last();
  await page.addStyleTag({content:rules([
    {name:'ocean', light:{'--ids-primary':'#67003f','--ids-primary-control-hover':'#110055','--ids-control-radius':'9px'}},
    {name:'forest', common:{'--ids-control-radius':'2px'}},
  ])});
  await setMode(page, 'light');
  await ocean.getByRole('button',{name:'저장'}).hover();
  expect(parseColor((await styles(ocean)).fill)).toEqual(parseColor('#110055'));
  await page.mouse.move(0,0);
  await setMode(page, 'dark');
  expect(await styles(ocean)).toEqual(await styles(base));
  expect(await styles(forest)).toEqual({...await styles(base), radius:'2px'});
});

test('기본 설정과 색상 재정의가 화면 조정에서 복사한 CSS와 같은 결과를 낸다', async ({page}) => {
  const base = (await setup(page)).last();
  await page.addScriptTag({url:'/site/preferences.js'});
  const colors = {
    light:{...brands[0].light, '--ids-primary-control':'#401055','--ids-canvas':'#e7e7e7'},
    dark:{...brands[0].dark, '--ids-canvas':'#414141'},
  };
  for (const settings of [{},colors]) {
    const copied = await page.evaluate(input => {
      window.IdenfluPreferences.set({colors:input});
      const text = window.IdenfluPreferences.cssText();
      window.IdenfluPreferences.reset();
      return text;
    }, settings);
    const sheet = await page.addStyleTag({content:copied});
    const generated = createThemeCss({name:'demo', ...settings}).css;
    await page.evaluate(() => document.documentElement.dataset.brand = 'demo');
    for (const mode of ['light','dark']) {
      await setMode(page, mode);
      await sheet.evaluate((node, value) => node.textContent = value, copied);
      const expected = await styles(base);
      await sheet.evaluate((node, value) => node.textContent = value, generated);
      expect(await styles(base)).toEqual(expected);
    }
    await sheet.evaluate(node => node.remove());
  }
});
