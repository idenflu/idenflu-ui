const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #209: options share 1px lines with each other and with the group border. The accent edge of the
// selected option replaces the lines it lies on, in every row and direction.
const source = `
  const views = ['목록', '격자', '표', '달력'].map((label, index) => ({ value: 'v' + index, label }));
  const states = ['전체', '승인 완료', '검토 대기', '반려됨', '보류 처리', '만료됨'].map((label, index) => ({ value: 'v' + index, label }));
  export default function () {
    return <>
      <ui.Segmented label="보기" options={views} />
      {['sm', 'md', 'lg'].map(size => <div key={size} role="group" aria-label={size} style={{ display: 'flex', gap: 8 }}>
        <ui.Segmented label={size + ' 항목'} size={size} options={views.slice(0, 2)} />
        <ui.ButtonGroup size={size}><ui.Button variant="outline">이전</ui.Button><ui.Button variant="outline">다음</ui.Button></ui.ButtonGroup>
        <ui.Button size={size}>조회</ui.Button>
      </div>)}
      <div className="narrow"><ui.Segmented label="다섯" options={states.slice(0, 5)} /></div>
      <div className="narrow"><ui.Segmented label="여섯" options={states} /></div>
    </>;
  }
`;
const css = '#root { display: grid; gap: 16px; justify-items: start; } .narrow { width: 240px; } * { transition: none !important; }';
const group = (page, name) => page.getByRole('group', { name, exact: true });
const option = (page, name, label) => group(page, name).getByRole('button', { name: label, exact: true });
const boxes = locator => locator.evaluate(root => {
  const box = element => { const { left, right, top, bottom, width, height } = element.getBoundingClientRect(); return { left, right, top, bottom, width, height }; };
  return { root: box(root), items: [...root.querySelectorAll('button')].map(box) };
});
const token = (page, name) => page.evaluate(name => {
  const probe = document.body.appendChild(document.createElement('i'));
  probe.style.color = `var(${name})`;
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}, name);
/** Colors along the four sides of an option, `inset` pixels inside its outer edge, corners left out. */
async function sides(page, locator, inset = 0) {
  const { x, y, width, height } = await locator.boundingBox();
  const left = Math.round(x), top = Math.round(y), right = Math.round(x + width) - 1, bottom = Math.round(y + height) - 1;
  const png = await page.screenshot({ animations: 'disabled', caret: 'hide' });
  return page.evaluate(async ({ base64, left, top, right, bottom, inset }) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const line = (x, y, width, height) => {
      const data = context.getImageData(x, y, width, height).data, found = new Set();
      for (let index = 0; index < data.length; index += 4) found.add(`rgb(${data[index]}, ${data[index + 1]}, ${data[index + 2]})`);
      return [...found].join(' | ');
    };
    const across = right - left + 1 - 2 * inset, down = bottom - top + 1 - 2 * inset;
    return {
      top: line(left + inset, top + inset, across, 1), bottom: line(left + inset, bottom - inset, across, 1),
      left: line(left + inset, top + inset, 1, down), right: line(right - inset, top + inset, 1, down),
    };
  }, { base64: png.toString('base64'), left, top, right, bottom, inset });
}
const all = color => ({ top: color, bottom: color, left: color, right: color });

test('the selected edge is unbroken at every position and nothing moves with the selection @theme', async ({ page }, info) => {
  expect(await mountPackage(page, source, { css })).toEqual([]);
  await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, info.project.use.colorScheme);
  const accent = await token(page, '--ids-border-accent'), border = await token(page, '--ids-border');
  for (const [name, labels] of [['보기', ['목록', '격자', '달력']], ['여섯', ['전체', '승인 완료', '검토 대기', '반려됨', '만료됨']]]) {
    const before = await boxes(group(page, name));
    for (const label of labels) {
      await option(page, name, label).click();
      await page.mouse.move(0, 0);
      await page.evaluate(() => document.activeElement.blur());
      await expect(option(page, name, label)).toHaveAttribute('aria-pressed', 'true');
      expect(await sides(page, option(page, name, label)), `${name} ${label}`).toEqual(all(accent));
      expect(await boxes(group(page, name)), `${name} ${label}`).toEqual(before);
    }
  }
  // Away from the selection, neutral options keep their dividers.
  await option(page, '보기', '목록').click();
  await page.mouse.move(0, 0);
  expect(await sides(page, option(page, '보기', '표'))).toEqual(all(border));
  // Hovering a neighbour fills it inside the shared line.
  await option(page, '보기', '격자').hover();
  expect(await sides(page, option(page, '보기', '목록'))).toEqual(all(accent));
  expect((await sides(page, option(page, '보기', '격자'))).right).toBe(border);
});

test('options meet on one line in every row, in both directions', async ({ page }) => {
  await mountPackage(page, source, { css });
  for (const dir of ['ltr', 'rtl']) {
    await page.evaluate(dir => { document.documentElement.dir = dir; }, dir);
    for (const name of ['보기', '다섯', '여섯']) {
      const { root, items } = await boxes(group(page, name));
      const rows = [...new Set(items.map(item => item.top))].map(top => items.filter(item => item.top === top).sort((a, b) => a.left - b.left));
      expect(rows.length).toBe(name === '보기' ? 1 : 2);
      expect(rows[0][0].top).toBeCloseTo(root.top, 1);
      expect(rows.at(-1)[0].bottom).toBeCloseTo(root.bottom, 1);
      for (const [index, row] of rows.entries()) {
        const message = `${dir} ${name} ${index}`;
        // A last row with free space starts at the start edge of the group.
        const full = row.length === rows[0].length;
        if (full || dir === 'ltr') expect(row[0].left, message).toBeCloseTo(root.left, 1);
        if (full || dir === 'rtl') expect(row.at(-1).right, message).toBeCloseTo(root.right, 1);
        for (let next = 1; next < row.length; next++) expect(row[next].left, message).toBeCloseTo(row[next - 1].right - 1, 1);
        if (index) expect(row[0].top, message).toBeCloseTo(rows[index - 1][0].bottom - 1, 1);
      }
    }
  }
});

test('the group is as tall as a Button and a ButtonGroup of the same size', async ({ page }) => {
  await mountPackage(page, source, { css });
  for (const [size, height] of [['sm', 32], ['md', 36], ['lg', 40]]) {
    const heights = await group(page, size).evaluate(row => [...row.children].map(element => element.getBoundingClientRect().height));
    expect(heights, size).toEqual([height, height, height]);
  }
});

test('the focus ring is whole on the selected option and beside it @theme', async ({ page }, info) => {
  await mountPackage(page, source, { css });
  await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, info.project.use.colorScheme);
  const focus = await token(page, '--ids-focus'), canvas = await token(page, '--ids-canvas'), accent = await token(page, '--ids-border-accent');
  await option(page, '보기', '격자').click();
  await page.mouse.move(0, 0);
  // Tab continues after the last focused element, so start before the group.
  await page.evaluate(() => { const start = document.createElement('button'); document.body.prepend(start); start.focus(); start.remove(); });
  await page.keyboard.press('Tab');
  for (const label of ['목록', '격자', '표']) {
    await expect(option(page, '보기', label)).toBeFocused();
    for (const [inset, color] of [[0, focus], [1, focus], [2, canvas]])
      expect(await sides(page, option(page, '보기', label), inset), `${label} ${inset}`).toEqual(all(color));
    await page.keyboard.press('Tab');
  }
  // One pixel of accent, not two, keeps the selection apart from the ring.
  await page.evaluate(() => document.activeElement.blur());
  expect(await sides(page, option(page, '보기', '격자'))).toEqual(all(accent));
  expect((await sides(page, option(page, '보기', '격자'), 1)).left).toBe(await token(page, '--ids-surface-selected'));
});

test('only the outer corners of the group follow the control radius', async ({ page }) => {
  await mountPackage(page, source, { css: `${css} html:root { --ids-control-radius: 8px; }` });
  const corners = name => group(page, name).evaluate(root => [...root.querySelectorAll('button')].map(item => {
    const style = getComputedStyle(item);
    return [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius].map(parseFloat).join(' ');
  }));
  const none = '0 0 0 0';
  expect(await corners('보기')).toEqual(['8 0 0 8', none, none, '0 8 8 0']);
  // Three columns: the second row has one free cell, so the group border alone draws that corner.
  expect(await corners('다섯')).toEqual(['8 0 0 0', none, '0 8 0 0', '0 0 0 8', none]);
  expect(await corners('여섯')).toEqual(['8 0 0 0', none, '0 8 0 0', '0 0 0 8', none, '0 0 8 0']);
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  expect(await corners('여섯')).toEqual(['0 8 0 0', none, '8 0 0 0', '0 0 8 0', none, '0 0 0 8']);
  await page.addStyleTag({ content: '.narrow { width: 1000px !important; }' });
  await expect.poll(() => corners('여섯')).toEqual(['0 8 8 0', none, none, none, none, '8 0 0 8']);
});
