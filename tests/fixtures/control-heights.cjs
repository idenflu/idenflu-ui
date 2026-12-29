const { mountPackage } = require('./mount-package.cjs');
const { createDensityCss } = require('../../packages/react/dist/theme.cjs');

const source = `
const options = [{ value:'a', label:'디자인' }, { value:'b', label:'개발' }];
const selection = { options, defaultValue:['a','b'], presentation:'inline' };
export default () => <main>
  {['compact','default','comfortable'].map(density =>
    <section key={density} data-screen-density={density}>
      {['sm','md','lg'].map(size =>
        <div key={size} data-case={size} style={{display:'flex', alignItems:'start', gap:8, marginBlock:8}}>
          <ui.Button size={size}>등록</ui.Button>
          <ui.TextField size={size} aria-label="이름" defaultValue="디자인" />
          <ui.Select size={size} aria-label="기본 선택" options={options} defaultValue="a" />
          <ui.MultiSelect {...selection} size={size} aria-label="모두 표시" maxVisibleTags={2} />
          <ui.MultiSelect {...selection} size={size} aria-label="축약" maxVisibleTags={1} />
          <ui.MultiSelect {...selection} size={size} aria-label="읽기 전용" maxVisibleTags={1} readOnly />
        </div>)}
    </section>)}
</main>`;

// One public-package fixture for CI and the local consistency report.
async function measureControls(page, theme) {
  const errors = await mountPackage(page,source,{css:'[data-case] > :not(button) {width:260px}'});
  await page.evaluate(theme => document.documentElement.dataset.theme = theme,theme);
  await page.addStyleTag({content:createDensityCss()});
  await page.locator('[data-case]').last().waitFor({timeout:5000});
  const rows = await page.evaluate(async () => {
    await document.fonts.ready;
    if (!document.fonts.check('14px "Pretendard Variable"')) throw Error('기본 글꼴을 불러오지 못했습니다.');
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    return Array.from(document.querySelectorAll('[data-case]'), row => {
      const [button,field,select,full,short,readOnly] = row.children;
      const height = el => el.getBoundingClientRect().height;
      const inline = el => height(el.querySelector('.idsSelect-inlineControl'));
      if (full.querySelector('.idsSelect-more') || !short.querySelector('.idsSelect-more') ||
          !readOnly.querySelector('.idsSelect-more')) throw Error('축약 상태가 예상과 다릅니다.');
      const heights = {button:height(button),field:height(field.querySelector('input')),
        select:height(select.querySelector('[role="combobox"]')),full:inline(full),
        short:inline(short),readOnly:inline(readOnly)};
      const values = Object.values(heights);
      if (Math.min(...values) <= 0) throw Error('표시되지 않은 컨트롤이 있습니다.');
      return {density:row.parentElement.dataset.screenDensity,size:row.dataset.case,
        ...heights,delta:Math.max(...values)-Math.min(...values)};
    });
  });
  if (errors.length || rows.length !== 9) throw Error(errors.join('\n') || '검사 조합 누락');
  return rows.map(row => ({theme, ...row}));
}

module.exports = { measureControls };
