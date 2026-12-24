const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #201: column dividers and side borders are separate options of Table and DataGrid. Neither
// changes the layout, and both default to off.
const source = `
  const combinations = {none: {}, columns: {showColumnDividers: true}, sides: {showSideBorders: true}, both: {showColumnDividers: true, showSideBorders: true}};
  const heads = ['프로젝트', '담당자', '진행률', '예산'];
  const records = Array.from({length: 12}, (_, index) => ({id: String(index + 1)}));
  function Sheet({width = '100%', count = 3, header = true, selected, ...props}) {
    return <ui.Table {...props} style={{tableLayout: 'fixed', width, minWidth: 0}}>
      {header && <ui.TableHeader><ui.TableRow>{heads.map(text => <ui.TableHeaderCell key={text} scope="col">{text}</ui.TableHeaderCell>)}</ui.TableRow></ui.TableHeader>}
      <ui.TableBody>{records.slice(0, count).map(({id}) => <ui.TableRow key={id} data-selected={selected === id || undefined}>
        {heads.map(text => <ui.TableCell key={text}>{id}</ui.TableCell>)}</ui.TableRow>)}</ui.TableBody>
    </ui.Table>;
  }
  const column = (id, options) => ({id, header: id, accessor: row => row.id, minWidth: 60, ...options});
  const columns = [column('A', {width: 80}), column('B', {flex: 1}), column('C', {width: '25%'}), column('D', {flex: 1})];
  const pinnedColumns = [column('A', {width: 80, pinned: 'start'}), column('B', {width: 400}), column('C', {width: 400})];
  function Grid({rows = records.slice(0, 3), ...props}) {
    return <ui.DataGrid rows={rows} columns={columns} getRowId={row => row.id} searchable={false} pagination={false} {...props} />;
  }
  export default function () {
    return <div style={{display: 'grid', gap: 16, gridTemplateColumns: 'minmax(0, 1fr)'}}>
      {Object.entries(combinations).map(([name, lines]) => <React.Fragment key={name}>
        <section id={'plain-' + name}><Sheet {...lines} /></section>
        <section id={'container-' + name}><ui.TableContainer label="묶음"><Sheet {...lines} /></ui.TableContainer></section>
        <section id={'wrapped-' + name}><ui.TableContainer label="감싼 묶음"><div><Sheet {...lines} /></div></ui.TableContainer></section>
        <section id={'capped-' + name}><Sheet {...lines} maxHeight={400} /></section>
        <section id={'nested-' + name}><ui.TableContainer label="겹친 묶음"><Sheet {...lines} maxHeight={400} /></ui.TableContainer></section>
        <section id={'grid-' + name}><Grid label={'그리드 ' + name} {...lines} /></section>
      </React.Fragment>)}
      <section id="selected"><Sheet selected="2" showColumnDividers /></section>
      <section id="headless"><Sheet header={false} interactive showColumnDividers /></section>
      <section id="rtl" dir="rtl"><Sheet showColumnDividers /></section>
      <section id="wide"><Sheet width={900} showColumnDividers /></section>
      <section id="span"><ui.Table showColumnDividers style={{tableLayout: 'fixed', minWidth: 0}}><ui.TableBody>
        <ui.TableRow><ui.TableCell rowSpan={2} style={{verticalAlign: 'top'}}>1</ui.TableCell><ui.TableCell>1</ui.TableCell><ui.TableCell rowSpan={2} style={{verticalAlign: 'top'}}>1</ui.TableCell></ui.TableRow>
        <ui.TableRow><ui.TableCell>2</ui.TableCell></ui.TableRow>
        <ui.TableRow><ui.TableCell colSpan={2}>3</ui.TableCell><ui.TableCell>3</ui.TableCell></ui.TableRow>
      </ui.TableBody></ui.Table></section>
      <section id="pinned"><Grid label="고정" columns={pinnedColumns} selectable showColumnDividers showSideBorders footer="합계" /></section>
      <section id="virtual"><Grid label="가상" rows={records} virtualized maxHeight={200} showColumnDividers showSideBorders /></section>
      <section id="empty"><Grid label="빈 목록" rows={[]} showColumnDividers /></section>
    </div>;
  }
`;
const names = ['none', 'columns', 'sides', 'both'];
const layouts = ['plain', 'container', 'wrapped', 'capped', 'nested', 'grid'];
const frameOf = (page, layout, name) => page.locator(`#${layout}-${name}`)
  .locator({grid: '.idsDataGrid-root', capped: '.idsTable-viewport', nested: '.idsTable-viewport'}[layout] ?? '.idsTable-scroll');

async function mount(page, theme = 'light') {
  // Fits the 320px project without scrolling, so shades never overlap the scanned rows.
  expect(await mountPackage(page, source, { css: '*, *::before, *::after { transition: none !important; }', width: 'min(640px, 288px + 40vw)' })).toEqual([]);
  await page.evaluate(theme => {
    document.documentElement.dataset.theme = theme;
    document.getElementById('root').style.maxWidth = '100%';
  }, theme);
}

/** X offsets, from the left edge of the frame, whose pixel differs from the blank part of a row. */
async function linesAcross(frame, cell = 'tbody tr:nth-child(1) > *') {
  await frame.scrollIntoViewIfNeeded();
  // The padding above the text holds no glyphs, so only vertical lines differ there.
  const { clip, reference } = await frame.evaluate((element, cell) => {
    const box = element.getBoundingClientRect(), target = element.querySelector(cell).getBoundingClientRect();
    return { clip: { x: Math.round(box.left), y: Math.round(target.top) + 4, width: Math.round(box.width), height: 1 }, reference: 5 };
  }, cell);
  await frame.page().mouse.move(0, 0);
  const png = await frame.page().screenshot({ clip, animations: 'disabled', caret: 'hide' });
  return frame.page().evaluate(async ({ data, reference }) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const context = new OffscreenCanvas(image.width, 1).getContext('2d');
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, image.width, 1).data;
    const differs = x => [0, 1, 2].some(channel => Math.abs(pixels[x * 4 + channel] - pixels[reference * 4 + channel]) > 2);
    return Array.from({ length: image.width }, (_, x) => x).filter(differs);
  }, { data: png.toString('base64'), reference });
}
const layoutOf = frame => frame.evaluate(element => {
  const left = element.getBoundingClientRect().left;
  const cells = row => [...row.cells].map(cell => { const box = cell.getBoundingClientRect(); return [box.left - left, box.width]; });
  return {
    height: element.getBoundingClientRect().height,
    header: cells(element.querySelector('thead tr')),
    rows: [...element.querySelectorAll('tbody tr')].map(row => ({ height: row.getBoundingClientRect().height, cells: cells(row) })),
  };
});
/** Each expected position has one line at most 1px away, and there is no other line. */
function expectLines(actual, expected, name) {
  expect(actual, `${name}: ${actual} should be near ${expected}`).toHaveLength(expected.length);
  expected.forEach((x, index) => expect(Math.abs(actual[index] - x), `${name}: ${actual} should be near ${expected}`).toBeLessThanOrEqual(1));
}

test('four combinations draw only the chosen lines and keep the layout', { tag: ['@theme', '@mobile'] }, async ({ page }, info) => {
  await mount(page, info.project.use.colorScheme);
  for (const layout of layouts) {
    const initial = await layoutOf(frameOf(page, layout, 'none'));
    for (const row of initial.rows) expect(row.cells).toEqual(initial.header);
    for (const name of names) {
      const frame = frameOf(page, layout, name), current = await layoutOf(frame);
      expect(current, `${layout} ${name} layout`).toEqual(initial);
      const width = await frame.evaluate(element => element.getBoundingClientRect().width);
      const dividers = current.header.slice(0, -1).map(([left, size]) => left + size - 1);
      expectLines(await linesAcross(frame), [
        ...(name === 'sides' || name === 'both' ? [0] : []),
        ...(name === 'columns' || name === 'both' ? dividers : []),
        ...(name === 'sides' || name === 'both' ? [width - 1] : []),
      ], `${layout} ${name}`);
    }
  }
});

test('top, bottom and row lines stay without the side borders', { tag: '@theme' }, async ({ page }, info) => {
  await mount(page, info.project.use.colorScheme);
  const [border, subtle] = await page.evaluate(() => ['--ids-border', '--ids-border-subtle'].map(name => {
    const probe = document.body.appendChild(document.createElement('span'));
    probe.style.color = `var(${name})`;
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }));
  const plain = frameOf(page, 'plain', 'none');
  await expect(plain.locator('th').first()).toHaveCSS('border-top-color', border);
  await expect(plain.locator('tbody tr').first().locator('td').first()).toHaveCSS('border-bottom-color', subtle);
  await expect(plain.locator('tbody tr').last().locator('td').first()).toHaveCSS('border-bottom-color', border);
  // Without a header the first row closes the top.
  const first = page.locator('#headless tbody tr').first().locator('td').first();
  await expect(first).toHaveCSS('border-top-width', '1px');
  await expect(first).toHaveCSS('border-top-color', border);
  const capped = await frameOf(page, 'capped', 'none').evaluate(element => {
    const style = getComputedStyle(element, '::after');
    return [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth];
  });
  expect(capped).toEqual(['1px', '0px', '1px', '0px']);
  for (const side of ['top', 'bottom']) await expect(frameOf(page, 'grid', 'none')).toHaveCSS(`border-${side}-color`, border);
  for (const side of ['left', 'right']) await expect(frameOf(page, 'grid', 'none')).toHaveCSS(`border-${side}-color`, 'rgba(0, 0, 0, 0)');
});

test('dividers follow merged cells and right-to-left columns', async ({ page }) => {
  await mount(page);
  const span = page.locator('#span .idsTable-scroll');
  const [first, second, merged] = await span.locator('tbody').evaluate(body => {
    const left = body.closest('.idsTable-scroll').getBoundingClientRect().left;
    // The outer cells span two rows. Each one paints its own inside edge.
    const [start, , end] = body.rows[0].cells;
    return [
      start.getBoundingClientRect().right - left - 1,
      end.getBoundingClientRect().left - left,
      body.rows[2].cells[0].getBoundingClientRect().right - left - 1,
    ];
  });
  expectLines(await linesAcross(span, 'tbody tr:nth-child(1) > *'), [first, second], 'spanning row');
  // The cells of the first row still cover the first and last columns here.
  expectLines(await linesAcross(span, 'tbody tr:nth-child(2) > *'), [first, second], 'covered row');
  expectLines(await linesAcross(span, 'tbody tr:nth-child(3) > *'), [merged], 'merged columns');

  const rtl = page.locator('#rtl .idsTable-scroll');
  const lefts = await rtl.locator('tbody tr').first().evaluate(row => {
    const left = row.closest('.idsTable-scroll').getBoundingClientRect().left;
    return [...row.cells].slice(0, -1).map(cell => cell.getBoundingClientRect().left - left).reverse();
  });
  expectLines(await linesAcross(rtl), lefts, 'right to left');
});

test('the selected row bar and the focus ring stay whole at the open edge', { tag: ['@theme', '@mobile'] }, async ({ page }, info) => {
  await mount(page, info.project.use.colorScheme);
  const shadow = await page.locator('#selected tr[data-selected] td').first().evaluate(cell => getComputedStyle(cell).boxShadow);
  expect(shadow).toContain('2px 0px 0px 0px inset');
  expect(shadow).toContain('-1px 0px 0px 0px inset');
  const wide = page.locator('#wide .idsTable-scroll');
  await expect(wide).toHaveAttribute('data-scroll-end', 'true');
  // The shade reaches the open edge but not the lines above and below the table.
  const shade = await wide.evaluate(element => {
    const style = getComputedStyle(element, '::after');
    return { end: parseFloat(style.insetInlineStart) + parseFloat(style.width) - element.clientWidth, height: parseFloat(style.height) - element.clientHeight };
  });
  expect(shade.end).toBeCloseTo(0, 0);
  expect(shade.height).toBeCloseTo(-2, 0);
  await wide.focus();
  expect(await wide.evaluate(element => element.matches(':focus-visible'))).toBe(true);
  await expect(wide).toHaveCSS('outline-width', '2px');
  await expect(wide).toHaveCSS('outline-style', 'solid');
});

/** Visible end lines of each body cell: its own border and the painted divider. */
const endLines = row => row.evaluate(element => [...element.cells].map(cell => {
  const style = getComputedStyle(cell);
  const opaque = color => !/^(transparent|rgba\(.*, 0\))$/.test(color);
  const border = style.borderRightWidth !== '0px' && style.borderRightStyle !== 'none' && opaque(style.borderRightColor);
  const divider = style.boxShadow.split(/,(?![^(]*\))/).some(shadow => shadow.includes('-1px 0px 0px 0px inset')
    && opaque(shadow.replace(/-1px.*$/, '').trim()));
  return Number(border) + Number(divider);
}));

test('pinned, hidden and scrolled grid columns never double a line', { tag: ['@theme', '@mobile'] }, async ({ page }, info) => {
  await mount(page, info.project.use.colorScheme);
  const grid = page.locator('#pinned .idsDataGrid-root'), row = grid.locator('tbody tr').first();
  // Selection, pinned A, B and the last column C.
  expect(await endLines(row)).toEqual([1, 1, 1, 0]);

  const border = await grid.evaluate(element => getComputedStyle(element).borderTopColor);
  const box = await grid.boundingBox();
  const scroll = grid.locator('.idsDataGrid-scroll');
  for (const offset of [0, 200, 10000]) {
    await scroll.evaluate((element, offset) => { element.scrollLeft = offset; }, offset);
    expect(await grid.boundingBox()).toEqual(box);
    for (const side of ['left', 'right']) {
      await expect(grid).toHaveCSS(`border-${side}-color`, border);
      await expect(grid).toHaveCSS(`border-${side}-width`, '1px');
    }
  }

  const toggle = async name => {
    await grid.getByRole('button', { name: '표시 열', exact: true }).click();
    await page.getByRole('checkbox', { name, exact: true }).click();
    await page.keyboard.press('Escape');
  };
  await toggle('B');
  expect(await endLines(row)).toEqual([1, 1, 0]);
  // The pinned column is last now, so its boundary would sit against the side border.
  await toggle('C');
  expect(await endLines(row)).toEqual([1, 0]);
});

test('column widths still resize with the pointer and keyboard', async ({ page }) => {
  await mount(page);
  const frame = frameOf(page, 'grid', 'both'), handle = frame.getByRole('separator', { name: 'A 열 너비' });
  await handle.scrollIntoViewIfNeeded();
  const width = async () => (await layoutOf(frame)).header[0][1];
  expect(await width()).toBe(80);
  await handle.press('ArrowRight');
  expect(await width()).toBe(90);
  const box = await handle.boundingBox(), y = box.y + box.height / 2;
  // The last pixel of the header cell, right above the divider.
  await page.mouse.move(box.x + box.width - 1, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width + 29, y, { steps: 4 });
  await page.mouse.up();
  const resized = await layoutOf(frame);
  expect(resized.header[0][1]).toBe(120);
  for (const row of resized.rows) expect(row.cells).toEqual(resized.header);
  await handle.evaluate(element => element.blur());
  const total = await frame.evaluate(element => element.getBoundingClientRect().width);
  expectLines(await linesAcross(frame), [0, ...resized.header.slice(0, -1).map(([left, size]) => left + size - 1), total - 1], 'resized');
});

test('virtual rows draw the same dividers and a state row draws none', async ({ page }) => {
  await mount(page);
  const row = page.locator('#virtual tbody tr[data-grid-row-id]');
  expect(await endLines(row.first())).toEqual([1, 1, 1, 0]);
  await page.locator('#virtual .idsDataGrid-scroll').evaluate(element => { element.scrollTop = element.scrollHeight; });
  await expect(row.last()).toHaveAttribute('data-grid-row-id', '12');
  expect(await endLines(row.last())).toEqual([1, 1, 1, 0]);
  expect(await endLines(page.locator('#empty tbody tr'))).toEqual([0]);
});

test('forced colors keep the chosen lines only', async ({ page }) => {
  await mount(page);
  await page.emulateMedia({ forcedColors: 'active' });
  for (const [name, lines] of [['none', [0, 0, 0, 0]], ['columns', [1, 1, 1, 0]]]) {
    expect(await endLines(frameOf(page, 'plain', name).locator('tbody tr').first()), `Table ${name}`).toEqual(lines);
    expect(await endLines(frameOf(page, 'grid', name).locator('tbody tr').first()), `DataGrid ${name}`).toEqual(lines);
  }
  const colors = name => frameOf(page, 'grid', name).evaluate(element => {
    const style = getComputedStyle(element);
    return { side: style.borderLeftColor, top: style.borderTopColor, canvas: style.backgroundColor };
  });
  const closed = await colors('sides'), open = await colors('none');
  expect(closed.side).toBe(closed.top);
  expect(open.side).toBe(open.canvas);
  expect(open.side).not.toBe(open.top);
});
