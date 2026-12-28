const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// Every text the package styles, at a width where a sentence takes several lines.
const source = `
  import { CheckIcon } from './dist/icons/index.js';
  const day = { id: 'a', name: t, state: '정상가동' };
  const cases = {
    Text: <ui.Text as="p">{t}</ui.Text>,
    Caption: <ui.Caption as="p">{t}</ui.Caption>,
    Heading: <ui.Heading as="h2" size="sm">{t}</ui.Heading>,
    'Text beside a short one': <div style={{ display: 'flex', gap: 8 }}><ui.Text>{t}</ui.Text><ui.Text>정상가동</ui.Text></div>,
    Alert: <ui.Alert><ui.AlertTitle>{t}</ui.AlertTitle><ui.AlertDescription>{t}</ui.AlertDescription></ui.Alert>,
    TextField: <ui.TextField label={t} helperText={t} />,
    'TextField error': <ui.TextField label="이름" error={t} />,
    FileUpload: <ui.FileUpload label={t} helperText={t} />,
    Slider: <ui.Slider label={t} />,
    Checkbox: <ui.Checkbox label={t} description={t} />,
    CheckboxGroup: <ui.CheckboxGroup label={t} helperText={t} error={t}><ui.Checkbox label="가" /></ui.CheckboxGroup>,
    Card: <ui.Card><ui.CardLabel>{t}</ui.CardLabel><ui.CardTitle>{t}</ui.CardTitle><ui.CardDescription>{t}</ui.CardDescription><ui.CardFooter>{t}</ui.CardFooter></ui.Card>,
    List: <ui.List><ui.ListItem>{t}</ui.ListItem><ui.ListItem><span>{t}</span><span>정상가동</span></ui.ListItem><ui.ListItem><CheckIcon /><span>{t}</span></ui.ListItem></ui.List>,
    SelectableList: <ui.SelectableList><ui.SelectableListItem><span>{t}</span><span>정상가동</span></ui.SelectableListItem></ui.SelectableList>,
    DescriptionList: <ui.DescriptionList><ui.DescriptionListItem label={t}>{t}</ui.DescriptionListItem></ui.DescriptionList>,
    'DescriptionList with labels on the left': <ui.DescriptionList labelPosition="left"><ui.DescriptionListItem label={t}>{t}</ui.DescriptionListItem></ui.DescriptionList>,
    Tree: <ui.Tree label="설비" items={[{ value: 'a', label: t }]} />,
    Accordion: <ui.Accordion><ui.AccordionItem title={t} open>{t}</ui.AccordionItem></ui.Accordion>,
    EmptyState: <ui.EmptyState title={t} description={t} />,
    Toast: <ui.Toast title={t}>{t}</ui.Toast>,
    Divider: <ui.Divider label={t} />,
    Stepper: <ui.Stepper steps={[t, t]} currentStep={0} />,
    Slides: <ui.Slides label="소개" slides={[<div key="a"><ui.SlideTitle>{t}</ui.SlideTitle><ui.SlideDescription>{t}</ui.SlideDescription></div>]} />,
    Button: <ui.Button>{t}</ui.Button>,
    Chip: <ui.Chip>{t}</ui.Chip>,
    PieChart: <ui.PieChart label="설비" items={[{ id: 'a', label: t, value: 1 }, { id: 'b', label: '나머지', value: 2 }]} />,
    DataGrid: <ui.DataGrid label={t} rows={[day]} columns={[{ id: 'name', header: t, width: 150, accessor: row => row.name }]} getRowId={row => row.id} />,
    'DataGrid without rows': <ui.DataGrid label="설비" rows={[]} emptyMessage={t} columns={[{ id: 'name', header: '이름', width: 150, accessor: row => row.name }]} getRowId={row => row.id} />,
    Dialog: <ui.Dialog defaultOpen modal={false} size={180}><header><div><ui.DialogTitle>{t}</ui.DialogTitle><p>{t}</p></div></header><ui.DialogContent>{t}</ui.DialogContent></ui.Dialog>,
    Popover: <ui.Popover defaultOpen label="안내" trigger={<ui.Button>안내</ui.Button>}><div style={{ width: 140 }}>{t}</div></ui.Popover>,
    Tooltip: <ui.Tooltip open content={t}><ui.Button>안내</ui.Button></ui.Tooltip>,
  };
  window.cases = Object.keys(cases);
  export default function () {
    const [shown, setShown] = React.useState();
    window.show = name => ReactDOM.flushSync(() => setShown(name));
    return <div id="case" key={shown} style={{ width: 180 }}>{cases[shown]}</div>;
  }
`;
const mount = (page, text) => mountPackage(page, `import * as ReactDOM from 'react-dom'; const t = ${JSON.stringify(text)}; ${source}`);

/** Words cut by a line end, and text past the edge of the box that holds it. */
const problems = page => page.evaluate(() => window.cases.flatMap(name => {
  window.show(name);
  const found = [];
  const walker = document.createTreeWalker(document.getElementById('root'), NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!parent.checkVisibility() || parent.closest('svg') || parent.getBoundingClientRect().width < 2) continue;
    const box = parent.closest('.idsDialog-root, .idsPopover-content, .idsToast-root, .idsTooltip-content, #case').getBoundingClientRect();
    let previous;
    for (let index = 0; index < node.length; index++) {
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + 1);
      const letter = /\s/.test(node.data[index]) ? undefined : range.getClientRects()[0];
      if (letter && previous && letter.top > previous.top + 4) found.push(`${name}: ${node.data.slice(0, index)}|${node.data.slice(index)}`);
      if (letter && letter.right > box.right + 1) { found.push(`${name}: past the edge`); break; }
      previous = letter;
    }
  }
  return found;
}));

test('Korean wraps between words wherever the package styles the text', async ({ page }) => {
  const errors = await mount(page, '냉각수순환펌프 정기점검결과를 확인하고 담당부서장에게 보고합니다');
  expect(await problems(page)).toEqual([]);
  expect(errors).toEqual([]);
});

test('a word longer than its box breaks inside the box', async ({ page }) => {
  await mount(page, '냉각수순환펌프정기점검결과확인보고서최종검토완료본');
  const found = await problems(page);
  expect(found.filter(item => item.endsWith('past the edge') && !item.startsWith('Text beside'))).toEqual([]);
  // It did have to break, so the check above measured what it is about.
  expect(found.some(item => item.startsWith('Text: 냉각수'))).toBe(true);
});

test('a word break that lets text shrink does not squeeze what is beside it', async ({ page }) => {
  await mountPackage(page, `export default () => <>
    <ui.List><ui.ListItem><span>냉각수순환펌프정기점검결과확인보고서</span><span>정상가동</span><time>2026-12-24</time></ui.ListItem></ui.List>
    <ui.DataGrid label="설비" rows={[{ id: 'a', name: '펌프' }]} columns={[{ id: 'name', header: '이름', accessor: row => row.name }]} getRowId={row => row.id}
      selectable defaultSelectedRowIds={['a']} exportable
      slots={{toolbar:({ tools }) => <div>{tools.selection}{tools.export}</div>}} />
  </>;`, { width: '300px' });
  await page.setViewportSize({ width: 390, height: 844 });
  const size = locator => locator.evaluate(node => { const { width, height } = node.getBoundingClientRect(); return [Math.round(width), Math.round(height)]; });
  expect((await size(page.getByText('정상가동')))[1]).toBe(22);
  expect(await page.locator('.idsList-root').evaluate(list => list.scrollWidth <= list.clientWidth)).toBe(true);
  // A custom toolbar keeps the two separate export buttons and their two-line label.
  const [width, height] = await size(page.locator('.idsDataGrid-selection .idsDataGrid-selectionLabel'));
  expect(width).toBeGreaterThan(24);
  expect(height).toBe(32);
});

test('a Table column keeps a short word on one line and the table scrolls', async ({ page }) => {
  await mountPackage(page, `export default () => <ui.Table aria-label="설비 상태">
    <ui.TableHeader><ui.TableRow><ui.TableHeaderCell>점검 내용</ui.TableHeaderCell><ui.TableHeaderCell>운전상태</ui.TableHeaderCell><ui.TableHeaderCell>담당부서</ui.TableHeaderCell></ui.TableRow></ui.TableHeader>
    <ui.TableBody><ui.TableRow><ui.TableCell>냉각수순환펌프 정기점검결과를 확인하고 담당부서장에게 보고합니다. 이상이 있으면 정비를 요청합니다</ui.TableCell><ui.TableCell>정상가동</ui.TableCell><ui.TableCell>설비보전팀</ui.TableCell></ui.TableRow></ui.TableBody>
  </ui.Table>`, { width: '240px' });
  for (const name of ['운전상태', '담당부서', '정상가동', '설비보전팀']) {
    const lines = await page.getByText(name, { exact: true }).evaluate(cell => {
      const range = document.createRange();
      range.selectNodeContents(cell);
      return range.getClientRects().length;
    });
    expect(lines, name).toBe(1);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('an app rule on the element or its class still decides', async ({ page }) => {
  await mountPackage(page, `export default () => <><ui.Text as="p">본문</ui.Text><ui.TextField label="이름" /></>;`, {
    css: 'p, .idsField-label { word-break: break-all; }',
  });
  await expect(page.getByText('본문')).toHaveCSS('word-break', 'break-all');
  await expect(page.getByText('이름')).toHaveCSS('word-break', 'break-all');
});
