const {test, expect} = require('@playwright/test');
const {mountPackage} = require('./fixtures/mount-package.cjs');

const source = `
  const columns = [
    {id:'name', header:'품목', width:220, accessor:r => r.name, editable:r => !r.locked},
    {id:'info', header:'안내', width:160, accessor:r => r.id, cell:r => <a href="#info">안내 {r.id}</a>},
    {id:'qty', header:'수량', width:180, accessor:r => r.qty, editable:r => !r.locked,
      editor:'number', align:'end', validate:v => Number(v) > 0 ? undefined : '수량 확인'},
  ];
  window.changes = [];
  export default function Example() {
    const [rows, setRows] = React.useState(['A','B','C'].map((name,i)=>({id:name, name, qty:30, locked:i===1})));
    const edit = ({rowId,columnId,value}) => {
      window.changes.push([rowId,columnId,value]);
      setRows(list=>list.map(r=>r.id===rowId ? {...r,[columnId]:value} : r));
    };
    return <ui.DataGrid label="주문" editOnTab rows={rows} columns={columns} getRowId={r=>r.id}
      onCellEdit={edit} selectable pagination={false} {...window.options} />;
  }
`;
const pencil = (page,name) => page.getByRole('button',{name:name+' 편집',exact:true});
const amount = page => page.getByRole('spinbutton',{name:'수량',exact:true});
const nameInput = page => page.getByRole('textbox',{name:'품목',exact:true});

test('number controls step and save once, with actions below or above the active cell', {tag:['@theme','@mobile']}, async ({page}) => {
  await mountPackage(page,source);
  const group = page.getByRole('group',{name:'수량 편집',exact:true});
  const strip = group.locator('.idsDataGrid-editorControls');
  await pencil(page,'A 수량').click();
  await expect(strip).toBeInViewport({ratio:0.99});
  const first = await group.boundingBox();
  const below = await strip.boundingBox();
  expect(below.x).toBeCloseTo(first.x,0);
  expect(below.y).toBeGreaterThan(first.y + first.height);
  await group.locator('.idsNumberField-step').first().click();
  await expect(amount(page)).toHaveValue('31');
  await group.getByRole('button',{name:'수량 저장'}).click();
  expect(await page.evaluate(()=>window.changes)).toEqual([['A','qty','31']]);
  await pencil(page,'C 수량').click();
  await expect(strip).toBeInViewport({ratio:0.99});
  const above = await strip.boundingBox();
  expect(above.y + above.height).toBeLessThan((await group.boundingBox()).y);
  await group.getByRole('button',{name:'수량 취소'}).click();
  await expect(pencil(page,'C 수량')).toBeFocused();
});

test('a narrow RTL cell keeps keyboard steps and right-aligns actions within the grid', {tag:'@mobile'}, async ({page}) => {
  await mountPackage(page,source.replace('width:180','width:100'),{width:'400px',css:'#root { direction: rtl; }'});
  await pencil(page,'A 수량').click();
  const group = page.getByRole('group',{name:'수량 편집',exact:true});
  await expect(group.locator('.idsNumberField-stepper')).toBeHidden();
  const field = await group.boundingBox();
  const strip = await group.locator('.idsDataGrid-editorControls').boundingBox();
  // On touch the wider controls should stop at the grid edge.
  const grid = await page.locator('.idsDataGrid-scroll').boundingBox();
  expect(strip.x).toBeCloseTo(Math.max(grid.x, field.x + field.width - strip.width),0);
  await amount(page).press('ArrowUp');
  await expect(amount(page)).toHaveValue('31');
  await amount(page).press('Enter');
  expect(await page.evaluate(()=>window.changes)).toEqual([['A','qty','31']]);
});

test('floating actions follow the draft and hide when its row scrolls away', async ({page}) => {
  await page.addInitScript(()=>{window.options={maxHeight:300};});
  await mountPackage(page,source.replace("['A','B','C']", "Array.from({length:20},(_,i)=>String.fromCharCode(65+i))"));
  await pencil(page,'C 수량').click();
  await amount(page).fill('42');
  const scroll = page.locator('.idsDataGrid-scroll');
  const strip = page.locator('.idsDataGrid-editorControls');
  const top = (await strip.boundingBox()).y;
  await scroll.evaluate(el=>el.scrollTop+=24);
  await expect.poll(async ()=>(await strip.boundingBox())?.y).toBeCloseTo(top-24,0);
  await scroll.evaluate(el=>el.scrollTop=el.scrollHeight);
  await expect(strip).toBeHidden();
  await scroll.evaluate(el=>el.scrollTop=0);
  await expect(strip).toBeVisible();
  await expect(amount(page)).toHaveValue('42');
});

test('double click opens only editable content and F2 restores focus on Escape', async ({page}) => {
  await mountPackage(page,source);
  await page.getByText('B',{exact:true}).dblclick();
  await expect(page.locator('.idsDataGrid-editor')).toHaveCount(0);
  await page.getByText('A',{exact:true}).dblclick();
  await expect(nameInput(page)).toBeFocused();
  await nameInput(page).press('Escape');
  await expect(pencil(page,'A 품목')).toBeFocused();
  await pencil(page,'A 수량').press('F2');
  await expect(amount(page)).toBeFocused();
  await amount(page).press('Escape');
  await expect(pencil(page,'A 수량')).toBeFocused();
  expect(await page.evaluate(()=>window.changes)).toEqual([]);
});

test('Tab checks the whole draft, skips locked cells and reverses with Shift+Tab', {tag:['@theme','@mobile']}, async ({page}) => {
  await mountPackage(page,source);
  await pencil(page,'A 품목').click();
  await nameInput(page).fill('새 품목');
  await nameInput(page).press('Tab');
  const qty=amount(page);
  await expect(qty).toBeFocused();
  const group=page.getByRole('group',{name:'수량 편집',exact:true});
  const save=group.getByRole('button',{name:'수량 저장'});
  const cancel=group.getByRole('button',{name:'수량 취소'});
  await expect(cancel).toBeInViewport({ratio:0.99});
  const field=await qty.boundingBox(), button=await save.boundingBox();
  expect(button.y >= field.y + field.height || button.y + button.height <= field.y).toBeTruthy();
  await expect(group.locator('.idsNumberField-stepper')).toBeVisible();
  const strip = group.locator('.idsDataGrid-editorControls');
  await expect(strip).toHaveCSS('position','fixed');
  const bounds=await group.boundingBox();
  expect((await group.locator('.idsField-group').boundingBox()).width).toBeCloseTo(bounds.width,0);
  expect(button.width).toBeGreaterThanOrEqual(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches ? 40 : 32));
  await qty.fill('-');
  await qty.press('Tab');
  await expect(qty).toBeFocused();
  await expect(group.getByRole('alert')).toHaveCount(1);
  await qty.fill('0');
  await qty.press('Tab');
  await expect(group.getByRole('alert')).toHaveText('수량 확인');
  await qty.fill('1,234.5000001');
  await qty.press('Tab');
  await expect(nameInput(page)).toHaveValue('C');
  expect(await page.evaluate(()=>window.changes)).toEqual([['A','name','새 품목'],['A','qty','1234.5000001']]);
  await nameInput(page).press('Shift+Tab');
  await expect(qty).toHaveValue('1234.5000001');
  await qty.press('Escape');
  await pencil(page,'C 수량').click();
  await qty.press('Tab');
  await expect(save).toBeFocused();
});

test('Tab only advances after the server accepts the value', async ({page}) => {
  await page.addInitScript(()=>{window.options={onCellSave:()=>new Promise(resolve=>window.answer=resolve)};});
  await mountPackage(page,source);
  await pencil(page,'A 품목').click();
  await nameInput(page).fill('확인');
  await nameInput(page).press('Tab');
  await expect(nameInput(page)).toHaveAttribute('readonly','');
  await page.evaluate(()=>window.answer({error:'중복'}));
  await expect(page.getByRole('alert')).toContainText('중복');
  await expect(nameInput(page)).toBeFocused();
  await nameInput(page).press('Tab');
  await page.evaluate(()=>window.answer());
  await expect(amount(page)).toBeFocused();
});

test('card Tab skips hidden fields and does not submit unchanged cells', {tag:'@mobile'}, async ({page}) => {
  await page.addInitScript(()=>{window.options={cardBreakpoint:2000};});
  await mountPackage(page, source.replace("id:'info'", "editable:true, card:'hidden', id:'info'"));
  await pencil(page,'A 품목').click();
  await nameInput(page).press('Tab');
  await expect(amount(page)).toBeFocused();
  await amount(page).press('Shift+Tab');
  await expect(nameInput(page)).toBeFocused();
  expect(await page.evaluate(()=>window.changes)).toEqual([]);
});

test('a late Tab response cannot move focus away from a different editor', async ({page}) => {
  await page.addInitScript(()=>{window.options={onCellSave:()=>new Promise(resolve=>window.answer=resolve)};});
  await mountPackage(page,source);
  await pencil(page,'A 품목').click();
  await nameInput(page).fill('수정');
  await nameInput(page).press('Tab');
  await pencil(page,'C 품목').click();
  await page.evaluate(()=>window.answer());
  await expect(nameInput(page)).toHaveValue('C');
  await expect(nameInput(page)).toBeFocused();
});
