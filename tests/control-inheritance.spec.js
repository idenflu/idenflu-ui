const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const tags = `
  const Tags = ({ size }) => <>
    <ui.Badge className="tag" size={size}>진행</ui.Badge>
    <ui.Chip className="tag" size={size}>작업</ui.Chip>
  </>;
`;
const heights = locator => locator.locator('.tag').evaluateAll(tags =>
  tags.map(tag => tag.getBoundingClientRect().height));

test('ButtonGroup and Button resolve one size for all 16 combinations', async ({page}) => {
  const errors = await mountPackage(page, `
    import { PlusIcon } from './dist/icons/index.js';
    ${tags}
    const sizes = [undefined, 'sm', 'md', 'lg'];
    export default function () {
      return sizes.flatMap(group => sizes.map(button =>
        <ui.ButtonGroup key={group + ':' + button} size={group} aria-label={group + ':' + button}>
          <ui.Button size={button}><PlusIcon /><Tags /></ui.Button>
        </ui.ButtonGroup>
      ));
    }
  `);
  const groups = page.getByRole('group');
  await expect(groups).toHaveCount(16);
  const results = await groups.evaluateAll(groups => groups.map(group => {
    const button = group.querySelector('button');
    const height = element => element.getBoundingClientRect().height;
    return [group.getAttribute('aria-label'), height(group), height(button),
      parseFloat(getComputedStyle(button).paddingInlineStart), height(button.querySelector('svg')),
      ...Array.from(button.querySelectorAll('.tag'), height)];
  }));
  const sizes = [undefined, 'sm', 'md', 'lg'];
  const expected = { sm: [32, 31, 8, 14, 20, 20], md: [36, 35, 12, 16, 24, 24], lg: [40, 39, 16, 18, 28, 28] };
  expect(results).toEqual(sizes.flatMap(group => sizes.map(button =>
    [group + ':' + button, ...expected[group ?? button ?? 'md']])));
  expect(errors).toEqual([]);
});

test('tags follow the closest control, explicit sizes win and panels reset inherited sizes', async ({page}) => {
  const errors = await mountPackage(page, `
    ${tags}
    const Controls = ({size}) => <section id={size}>
      <ui.Button size={size}><Tags /></ui.Button>
      <ui.Segmented label="보기" size={size} options={[{value: 'a', label: <Tags />}]} />
      <ui.Tree label="트리" size={size} items={[{value: 'a', label: <Tags />}]} />
      <ui.Tabs label="탭" size={size} items={[{value: 'a', label: <Tags />, content:'내용'}]} />
      <ui.Checkbox label={<Tags />} size={size} />
      <ui.Radio label={<Tags />} size={size} />
      <ui.Switch label={<Tags />} size={size} />
      <ui.CheckboxGroup label="그룹" size={size}><ui.Checkbox label={<Tags />} /></ui.CheckboxGroup>
    </section>;
    export default function () {
      return <>
        {['sm', 'md', 'lg'].map(size => <Controls key={size} size={size} />)}
        <div id="app" data-size="sm"><Tags /></div>
        <ui.Button id="override" size="lg"><Tags size="sm" /><Tags size="md" /></ui.Button>
        <ui.CheckboxGroup label="패널" size="lg">
          {[ui.Dialog, ui.Drawer].map((Panel, i) =>
            [undefined, 'sm', 'md', 'lg', 400, ...(i ? ['full'] : [])].map(size =>
              <Panel key={i + ':' + size} modal={false} defaultOpen motion={false} size={size} aria-label="상세">
                <Tags /><ui.Button>닫기</ui.Button>
              </Panel>))}
        </ui.CheckboxGroup>
      </>;
    }
  `);
  for (const [size, height] of [['sm', 20], ['md', 24], ['lg', 28]]) {
    const values = await heights(page.locator('#' + size));
    expect(values.length).toBeGreaterThanOrEqual(16);
    expect(new Set(values)).toEqual(new Set([height]));
  }
  expect(await heights(page.locator('#app'))).toEqual([24, 24]);
  expect(await heights(page.locator('#override'))).toEqual([20, 20, 24, 24]);
  const panels = page.getByRole('dialog');
  await expect(panels).toHaveCount(11);
  expect(await heights(panels)).toEqual(Array(22).fill(24));
  await expect(page.locator('dialog[data-size]')).toHaveCount(0);
  expect(await panels.locator('button').evaluateAll(buttons => buttons.map(b => b.offsetHeight))).toEqual(Array(11).fill(36));
  expect(errors).toEqual([]);
});

test('nested themes preserve root spacing and type independently of normalize order', async ({page}) => {
  const errors = await mountPackage(page, `
    export default function () {
      return ['light','dark'].map(theme => <section key={theme} data-theme={theme}>
        <div data-theme={theme === 'light' ? 'dark' : 'light'}>
          <div data-theme={theme}><ui.Button>저장</ui.Button><ui.TextField label="이름" /></div>
        </div>
      </section>);
    }
  `);
  await page.addStyleTag({content: ':root { --ids-space-unit: 10px; --ids-font-size-base: 17px; }'});
  const normalize = await page.addStyleTag({url: '/packages/react/dist/normalize.css'});
  for (const order of ['after', 'before']) {
    if (order === 'before') await normalize.evaluate(link => document.head.prepend(link));
    for (const element of await page.locator('button, input').all()) {
      await expect(element).toHaveCSS('font-family', /Pretendard Variable/);
      await expect(element).toHaveCSS('font-size', '17px');
    }
    for (const button of await page.getByRole('button').all())
      await expect(button).toHaveCSS('padding-inline-start', '30px');
  }
  expect(errors).toEqual([]);
});

test('modal popups and a moving toast follow each local theme and restore focus', async ({page}) => {
  const errors = await mountPackage(page, `
    ${tags}
    const titles = ['창', '패널'];
    function Area({ index, theme, Panel, size }) {
      const [open, setOpen] = React.useState(false);
      return <section data-theme={theme}>
        <div data-theme={theme === 'light' ? 'dark' : 'light'}>
          <div data-theme={theme}>
            <ui.Button onClick={() => setOpen(true)}>{titles[index]} 열기</ui.Button>
            <Panel open={open} onOpenChange={setOpen} motion={false} size={index ? 'sm' : 'lg'} aria-label={titles[index]}>
              <ui.Button variant="soft">확인</ui.Button>
              <ui.Select label="담당" size={size} classNames={{popup:'options'}}
                options={[{value:'a', label:'설계'}]} renderOption={() => <Tags />} />
              <ui.DatePicker label="작업일" size={size} defaultValue="2026-07-10" />
              <ui.Button>취소</ui.Button>
            </Panel>
          </div>
        </div>
      </section>;
    }
    function Screen() {
      const toast = ui.useToast();
      return <>
        <ui.Button onClick={() => toast.show({message:<Tags />, duration:null, closable:false})}>알림</ui.Button>
        <Area index={0} theme="dark" Panel={ui.Dialog} size="sm" />
        <Area index={1} theme="light" Panel={ui.Drawer} size="lg" />
      </>;
    }
    export default function () {
      return <main data-theme="light">
        <ui.ToastProvider label="안내"><Screen /></ui.ToastProvider>
        {['light', 'dark'].map(theme => <aside key={theme} id={theme} data-theme={theme} style={{visibility:'hidden'}}>
          <ui.Toast><Tags /></ui.Toast><ui.Button variant="soft">확인</ui.Button>
        </aside>)}
      </main>;
    }
  `);
  const paint = locator => locator.evaluate(element => {
    const {backgroundColor, color, borderLeftColor, boxShadow, height} = getComputedStyle(element);
    return {backgroundColor, color, borderLeftColor, boxShadow, height};
  });
  const toast = page.getByRole('region', {name:'안내'}).getByRole('status');
  const compareToast = async theme => {
    const reference = page.locator('#' + theme + ' [role=status]');
    expect(await paint(toast)).toEqual(await paint(reference));
    expect(await heights(toast)).toEqual(await heights(reference));
  };
  const now = new Date();
  await page.clock.setFixedTime(now);
  await page.getByRole('button', {name:'알림'}).click();
  // Only a toast which has had time to be announced is silenced when moved.
  await page.clock.setFixedTime(new Date(now.getTime() + 2000));
  await compareToast('light');
  for (const [name, theme, size, tagHeight, cellHeight] of [
    ['창', 'dark', 'sm', 20, 32], ['패널', 'light', 'lg', 28, 40],
  ]) {
    const opener = page.getByRole('button', {name: name + ' 열기'});
    await opener.focus();
    await opener.press('Enter');
    const panel = page.getByRole('dialog', {name, exact:true});
    await expect(panel.getByRole('region', {name:'안내'})).toBeVisible();
    await expect(toast).toHaveAttribute('aria-live', 'off');
    await compareToast(theme);
    const reference = page.locator('#' + theme + ' button');
    const {backgroundColor, color} = await paint(reference);
    expect(await paint(panel.getByRole('button', {name:'확인'}))).toMatchObject({backgroundColor, color});
    const raised = (await paint(panel)).backgroundColor;
    const select = panel.getByRole('combobox');
    await select.click();
    const options = panel.locator('.options');
    await expect(options).toBeVisible();
    await expect(options).toHaveCSS('background-color', raised);
    expect(await heights(options)).toEqual([tagHeight, tagHeight]);
    await page.keyboard.press('Escape');
    await expect(select).toBeFocused();
    const pick = panel.getByRole('button', {name:'달력 열기'});
    await pick.click();
    const calendar = panel.getByRole('dialog', {name:'날짜 선택 달력'});
    await expect(calendar).toHaveCSS('background-color', raised);
    await expect(calendar).toHaveAttribute('data-size', size);
    await expect(calendar.getByRole('gridcell').getByRole('button').first()).toHaveCSS('height', cellHeight + 'px');
    await page.keyboard.press('Escape');
    await expect(pick).toBeFocused();
    await expect(panel.getByRole('button', {name:'취소'})).toHaveCSS('height', '36px');
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();
    await expect(page.locator('dialog [role=region]')).toHaveCount(0);
    await compareToast('light');
  }
  expect(errors).toEqual([]);
});
