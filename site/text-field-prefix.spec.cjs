const {test,expect}=require('@playwright/test');

const open=async page=>{
  await page.goto('/index.html#/components/text-fields');
  return page.getByRole('textbox',{name:'사번',exact:true});
};

test('#312 an icon and fixed text share the prefix and describe the input',{tag:['@mobile','@theme']},async({page})=>{
  const input=await open(page);
  await expect(input).toHaveAttribute('placeholder','0001');
  await expect(input).toHaveAccessibleDescription('EMP-');

  const prefix=input.locator('..').locator('.idsField-prefix');
  await expect(prefix).toHaveText('EMP-');
  await expect(prefix).not.toHaveAttribute('aria-hidden');
  const icon=prefix.locator('svg');
  await expect(icon).toBeVisible();
  await expect(icon).toHaveAttribute('aria-hidden','true');

  // The icon, the fixed text and the input keep their order on one line, with space-01 after the icon.
  const layout=await prefix.evaluate(element=>{
    const range=document.createRange();
    range.selectNodeContents([...element.childNodes].find(node=>node.nodeType===Node.TEXT_NODE));
    const box=target=>{const {left,right,top,bottom}=target.getBoundingClientRect();return {left,right,middle:(top+bottom)/2};};
    const probe=document.createElement('span');
    probe.style.cssText='position:absolute;width:var(--ids-space-01)';
    element.append(probe);
    const space=probe.getBoundingClientRect().width;
    probe.remove();
    return {icon:box(element.querySelector('svg')),text:box(range),input:box(element.parentElement.querySelector('input')),space};
  });
  expect(layout.space).toBeGreaterThan(0);
  expect(Math.abs(layout.text.left-layout.icon.right-layout.space)).toBeLessThanOrEqual(1);
  expect(Math.abs(layout.text.middle-layout.icon.middle)).toBeLessThanOrEqual(2);
  expect(layout.input.left).toBeGreaterThanOrEqual(layout.text.right-1);

  await input.fill('0001');
  await expect(input).toHaveValue('0001');
  await expect(prefix).toHaveText('EMP-');
});

test('#312 the copied code keeps the prefix in the input description',async({page})=>{
  await open(page);
  const code=page.getByRole('region',{name:'아이콘과 입력 보조 코드',exact:true}).locator('code');
  const text=await code.textContent();
  const example=text.match(/<TextField\s+label="사번"[\s\S]*?placeholder="0001"\s*\/>/)?.[0];
  expect(example).toContain('prefix={<><UserIcon style={{ marginInlineEnd: "var(--ids-space-01)" }} />EMP-</>}');
  expect(example).not.toContain('prefixDecorative');
});
