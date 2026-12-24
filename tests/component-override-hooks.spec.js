const { test, expect } = require('@playwright/test');
const { addPackageStyles } = require('./package-styles.cjs');
const { React, C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');

// #5: Badge and Chip read their public variables like Button, so a value set on an
// ancestor area reaches every color inside it. Disabled chips keep their own colors.
const appCSS = `
  *, *::before, *::after { transition: none !important; }
  .statusArea {
    --ids-badge-bg: #fff7d6; --ids-badge-text: #3b0764; --ids-badge-fill-bg: #6d28d9;
    --ids-chip-background: #fdf2f8; --ids-chip-border: #db2777; --ids-chip-text: #3b0764;
    --ids-chip-pressed-background: #0f766e; --ids-chip-padding-inline: 14px; --ids-chip-font-size: 16px;
  }
`;
const sample = renderToStaticMarkup(h(React.Fragment, null,
  h(C.Badge, {color:'success'}, '완료'),
  h(C.Badge, {color:'danger', variant:'fill'}, '오류'),
  h(C.Badge, {color:'warning', dot:true, 'aria-label':'주의'}),
  h(C.Chip, {color:'primary', type:'button'}, '디자인'),
  h(C.Chip, {color:'danger', 'aria-pressed':true}, '선택'),
  h(C.Chip, {color:'success', disabled:true, type:'button'}, '비활성'),
));

function appearance(page, scope) {
  return page.evaluate(scope => {
    const area = document.querySelector(scope);
    const style = selector => getComputedStyle(area.querySelector(selector));
    const chip = style('.idsChip-primary');
    return {
      badge: [style('.idsBadge-success').backgroundColor, style('.idsBadge-success').color],
      fill: style('.idsBadge-fill').backgroundColor,
      dot: style('.idsBadge-dot').backgroundColor,
      chip: [chip.backgroundColor, chip.color, chip.boxShadow, chip.paddingInlineStart, chip.fontSize],
      pressed: style('.idsChip-danger').backgroundColor,
      disabled: [style('.idsChip-success').backgroundColor, style('.idsChip-success').color],
    };
  }, scope);
}

test('Badge and Chip variables on an ancestor area restyle every color inside it', async ({page}) => {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head></head><body>
    <section id="plain">${sample}</section>
    <section id="area" class="statusArea">${sample}</section>
  </body></html>`);
  await addPackageStyles(page);
  await page.addStyleTag({content: appCSS});

  const plain = await appearance(page, '#plain');
  const area = await appearance(page, '#area');
  expect(area.badge).toEqual(['rgb(255, 247, 214)', 'rgb(59, 7, 100)']);
  expect(area.fill).toBe('rgb(109, 40, 217)');
  expect(area.dot).toBe('rgb(109, 40, 217)');
  expect(area.chip.slice(0, 2)).toEqual(['rgb(253, 242, 248)', 'rgb(59, 7, 100)']);
  expect(area.chip[2]).toContain('rgb(219, 39, 119)');
  expect(area.chip.slice(3)).toEqual(['14px', '16px']);
  expect(area.pressed).toBe('rgb(15, 118, 110)');
  // Disabled chips ignore the area colors, and badges outside the area keep their defaults.
  expect(area.disabled).toEqual(plain.disabled);
  for (const key of ['badge', 'fill', 'dot', 'chip', 'pressed']) expect(plain[key], key).not.toEqual(area[key]);
});
