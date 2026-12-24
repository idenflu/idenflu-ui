const { test, expect } = require('@playwright/test');

test('Avatar examples lead with the default circle and the copied code matches them', {tag:['@theme', '@mobile']}, async ({page}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {value:{writeText:async value => { window.copied = value; }}});
  });
  await page.goto('/index.html#/components/avatar');
  const section = title => page.locator('.idenflu-ui-section').filter({has:page.getByRole('heading', {level:2, name:title, exact:true})});
  await expect(page.locator('main .idenflu-ui-section-title').first()).toHaveText('원형 아바타');
  for (const [title, shape, radius] of [['원형 아바타', 'circle', '50%'], ['사각형 아바타', 'square', '0px']]) {
    const demo = section(title);
    const avatars = demo.locator('.avatar-examples .idsAvatar-root');
    await expect(avatars).toHaveCount(4);
    for (const avatar of await avatars.all()) {
      if (shape === 'circle') await expect(avatar).toHaveClass(/\bidsAvatar-circle\b/);
      else await expect(avatar).not.toHaveClass(/\bidsAvatar-circle\b/);
      await expect(avatar).toHaveCSS('border-top-left-radius', radius);
    }
    await demo.getByRole('button', {name:'코드 복사', exact:true}).click();
    // Only the square example names its shape.
    await expect.poll(() => page.evaluate(() => (window.copied?.match(/<Avatar /g) ?? []).length)).toBe(4);
    expect(await page.evaluate(() => (window.copied.match(/shape="square"/g) ?? []).length)).toBe(shape === 'square' ? 4 : 0);
    expect(await page.evaluate(() => window.copied)).not.toContain('shape="circle"');
    await page.evaluate(() => { window.copied = undefined; });
  }
  for (const [name, radius] of [['원형 참여자 4명', '50%'], ['사각형 참여자 4명', '0px']]) {
    const avatars = page.getByRole('group', {name, exact:true}).locator('.idsAvatar-root');
    await expect(avatars).toHaveCount(4);
    const boxes = await avatars.evaluateAll(nodes => nodes.map(node => ({
      top:node.getBoundingClientRect().top, radius:getComputedStyle(node).borderTopLeftRadius, clipped:node.scrollWidth > node.clientWidth,
    })));
    expect(new Set(boxes.map(box => box.top)).size).toBe(1);
    expect(boxes.every(box => box.radius === radius && !box.clipped)).toBe(true);
  }
  const row = page.getByRole('row').filter({has:page.getByText('shape', {exact:true})});
  await expect(row).toContainText('circle은 원형, square는 각진 모서리입니다.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

test('Select keeps round people and square product icons', {tag:['@theme']}, async ({page}) => {
  await page.goto('/index.html#/components/select');
  const people = page.locator('.idsSelect-option .idsAvatar-root').filter({hasText:/^\S$/});
  const products = page.locator('.idsSelect-option .idsAvatar-root:has(.idsIcon-root)');
  // Options exist only while each list is open.
  await page.getByRole('combobox', {name:'담당자 검색', exact:true}).click();
  await expect(people.first()).toBeAttached();
  for (const avatar of await people.all()) await expect(avatar).toHaveCSS('border-top-left-radius', '50%');
  await page.getByRole('combobox', {name:/^주문 상품:/}).click();
  await expect(products).toHaveCount(3);
  for (const avatar of await products.all()) await expect(avatar).toHaveCSS('border-top-left-radius', '0px');
});
