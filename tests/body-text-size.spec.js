const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #163: these elements inherited the page text, 16px when only styles.css is loaded.
const long = '선택한 항목을 다른 프로젝트의 보관함으로 옮기고 담당자에게 알리기';
const source = `
  import { EditIcon, FolderInputIcon } from './dist/icons/index.js';
  const options = [{value: 'a', label: '서울'}, {value: 'b', label: '${long}'}, {value: 'c', label: '직접 구성'}];
  const renderOption = option => option.value === 'c' ? <span>{option.label}</span> : undefined;
  export default function () {
    return <div style={{display: 'grid', gap: 16}}>
      <ui.TableContainer><ui.Table aria-label="표"><ui.TableBody><ui.TableRow><ui.TableCell>표</ui.TableCell></ui.TableRow></ui.TableBody></ui.Table></ui.TableContainer>
      <ui.List><ui.ListItem>목록 항목</ui.ListItem></ui.List>
      <ui.SelectableList aria-label="선택 목록"><ui.SelectableListItem>선택 항목</ui.SelectableListItem></ui.SelectableList>
      <ui.Accordion><ui.AccordionItem open title="접이식 제목">접이식 내용</ui.AccordionItem></ui.Accordion>
      <ui.Card><ui.CardLabel>분류</ui.CardLabel><ui.CardTitle>카드 제목</ui.CardTitle><ui.CardDescription>카드 설명</ui.CardDescription><ui.CardFooter>하단</ui.CardFooter></ui.Card>
      <ui.Stepper steps={['기본 정보', '검토']} currentStep={0} />
      <ui.DataState load={async () => []} matches={() => true} initialItems={['조회 항목']} getKey={item => item} renderItem={item => item} />
      {['sm', 'md', 'lg'].map(size => <ui.DropdownMenu key={size} size={size} label={size + ' 메뉴'} trigger={<ui.Button>{size}</ui.Button>} onSelect={() => {}}>
        <ui.DropdownMenuItem value="a" icon={<EditIcon />}>수정</ui.DropdownMenuItem>
        <ui.DropdownMenuItem value="b" icon={<FolderInputIcon />}>${long}</ui.DropdownMenuItem>
      </ui.DropdownMenu>)}
      <ui.Select label="단일" options={options} renderOption={renderOption} />
      <ui.SearchSelect label="검색" options={options} />
      <ui.MultiSelect label="여러 개" options={options} />
    </div>;
  }
`;
const text = locator => locator.evaluate(element => {
  const { fontSize, lineHeight } = getComputedStyle(element);
  return `${fontSize} ${lineHeight}`;
});

test('body text elements share the Table size and follow --ids-font-size-body', { tag: ['@mobile'] }, async ({ page }) => {
  expect(await mountPackage(page, source)).toEqual([]);
  const elements = {
    table: page.getByRole('cell', { name: '표' }),
    list: page.getByText('목록 항목'),
    selectable: page.getByRole('button', { name: '선택 항목' }),
    accordionTitle: page.getByText('접이식 제목'),
    accordionBody: page.getByText('접이식 내용'),
    card: page.getByText('카드 설명'),
    step: page.getByText('기본 정보'),
    dataState: page.getByText('조회 항목'),
  };
  for (const [name, element] of Object.entries(elements)) expect(await text(element), name).toBe('14px 22px');
  // Roles with their own step stay as they were.
  expect(await text(page.getByText('카드 제목'))).toBe('16px 24px');
  expect(await text(page.getByText('분류', { exact: true }))).toBe('12px 18px');
  expect(await page.getByText('하단', { exact: true }).evaluate(element => getComputedStyle(element).fontSize)).toBe('12px');

  const menu = async () => {
    await page.getByRole('button', { name: 'md', exact: true }).click();
    const size = await text(page.getByRole('menuitem', { name: '수정' }));
    await page.keyboard.press('Escape');
    return size;
  };
  const option = async label => {
    await page.getByRole('combobox', { name: new RegExp(`^${label}`) }).click();
    const sizes = [];
    for (const row of await page.getByRole('option').all()) sizes.push(await text(row.locator('.idsSelect-optionLabel, .idsSelect-customOption')));
    await page.keyboard.press('Escape');
    return [...new Set(sizes)];
  };
  expect(await menu()).toBe('14px 22px');
  for (const label of ['단일', '검색', '여러 개']) expect(await option(label), label).toEqual(['14px 22px']);

  await page.evaluate(() => {
    document.documentElement.style.setProperty('--ids-font-size-body', '18px');
    document.documentElement.style.setProperty('--ids-line-height-body', '28px');
  });
  for (const [name, element] of Object.entries(elements)) expect(await text(element), name).toBe('18px 28px');
  expect(await menu()).toBe('18px 28px');
  for (const label of ['단일', '검색', '여러 개']) expect(await option(label), label).toEqual(['18px 28px']);
});

test('menu items and options keep their height with body text', { tag: ['@mobile'] }, async ({ page }) => {
  // Apps usually reset every box to border-box; list options follow that reset.
  await mountPackage(page, source, { css: '*, ::before, ::after { box-sizing: border-box; }' });
  const box = locator => locator.evaluate(element => {
    const { top, height } = element.getBoundingClientRect();
    return { height, middle: top + height / 2, overflow: element.scrollWidth > element.clientWidth };
  });
  await page.setViewportSize({ width: 320, height: 740 });
  for (const [size, minimum, padding] of [['sm', 32, 4], ['md', 36, 8], ['lg', 40, 12]]) {
    await page.getByRole('button', { name: size, exact: true }).click();
    // One and two lines of 22px between the paddings, never below the minimum height.
    for (const [name, lines] of [['수정', 1], [long, 2]]) {
      const item = page.getByRole('menuitem', { name });
      await expect(item).toHaveCSS('min-height', `${minimum}px`);
      const row = await box(item);
      expect(row.height, `${size} ${lines}`).toBe(Math.max(minimum, 22 * lines + 2 * padding));
      expect((await box(item.locator('.idsDropdownMenu-icon'))).middle).toBeCloseTo(row.middle, 0);
      expect(row.overflow).toBe(false);
    }
    await page.keyboard.press('Escape');
  }
  await page.getByRole('combobox', { name: /^단일/ }).click();
  const rows = page.getByRole('option');
  expect((await box(rows.nth(0))).height).toBe(36);
  expect((await box(rows.nth(1))).height).toBe(58);
  expect((await box(rows.nth(2))).height).toBe(36);
  expect((await box(rows.nth(1))).overflow).toBe(false);
});
