const {test,expect}=require('@playwright/test');

// #62: the hover, pressed and focus previews on Interaction states show the values real
// interaction produces in each theme, and the default button keeps its own real states.
const route='/index.html#/foundations/states';

const buttonLook=locator=>locator.evaluate(element=>{
  const style=getComputedStyle(element);
  return {background:style.backgroundColor,color:style.color,shadow:style.boxShadow};
});
const inputLook=locator=>locator.evaluate(element=>{
  const style=getComputedStyle(element);
  return {border:style.borderTopColor,shadow:style.boxShadow};
});

for(const theme of ['light','dark']) {
  test(`${theme} interaction state previews match real button and input states`,async({page})=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto(route);
    await page.evaluate(value=>window.IdenfluTheme.set(value),theme);
    await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
    const button=label=>page.getByRole('button',{name:`${label} 상태 저장 버튼`,exact:true});
    const real=button('기본');
    await page.mouse.move(0,0);
    const rest=await buttonLook(real);
    const previews={
      hover:await buttonLook(button('호버')),
      pressed:await buttonLook(button('눌림')),
      focus:await buttonLook(button('포커스')),
    };

    // Keyboard focus reaches the real button through Tab navigation, so :focus-visible applies.
    await button('호버').focus();
    await page.keyboard.press('Shift+Tab');
    await expect(real).toBeFocused();
    expect(await real.evaluate(element=>element.matches(':focus-visible'))).toBe(true);
    const focused=await buttonLook(real);
    await real.evaluate(element=>element.blur());

    // Pointer hover and press on the real button.
    await real.hover();
    const hovered=await buttonLook(real);
    await page.mouse.down();
    const pressed=await buttonLook(real);
    await page.mouse.up();
    await page.mouse.move(0,0);

    expect(previews.hover).toEqual(hovered);
    expect(previews.pressed).toEqual(pressed);
    expect(previews.focus).toEqual(focused);
    // Each preview differs from the default look, as the real states do.
    expect(new Set([rest.background,hovered.background,pressed.background]).size).toBe(3);
    expect(focused.background).toBe(rest.background);
    expect(focused.shadow).not.toBe(rest.shadow);
    expect(focused.shadow).not.toBe('none');

    // The real default button returns to its default look once the pointer leaves.
    await expect.poll(()=>buttonLook(real)).toEqual(rest);

    // The input focus preview shows the same ring as a really focused input.
    const filled=page.getByRole('textbox',{name:'입력값 있음',exact:true});
    const preview=page.getByRole('textbox',{name:'포커스',exact:true});
    const inputRest=await inputLook(filled);
    await filled.focus();
    await expect.poll(()=>filled.evaluate(element=>element.matches(':focus-visible'))).toBe(true);
    await expect.poll(()=>inputLook(filled)).not.toEqual(inputRest);
    const inputFocused=await inputLook(filled);
    expect(inputFocused.shadow).not.toBe('none');
    await expect.poll(()=>inputLook(preview)).toEqual(inputFocused);
    await expect(preview).not.toBeFocused();
  });
}

test('Interaction states links to the related button, field, color and token docs',{tag:'@mobile'},async({page})=>{
  await page.goto(route);
  const related=page.getByRole('region',{name:'관련 기준',exact:true});
  for(const [name,href] of [
    ['Buttons 상태','#/components/buttons?section=button-states-title'],
    ['Text fields API','#/components/text-fields?section=text-fields-api-title'],
    ['Colors','#/foundations/colors'],
    ['Design Tokens','#/foundations/tokens?section=token-web-react-focus'],
    ['Customization','#/customization?section=customization-app-title'],
  ]) await expect(related.getByRole('link',{name,exact:true})).toHaveAttribute('href',href);
  await related.getByRole('link',{name:'Buttons 상태',exact:true}).click();
  await expect(page.locator('#button-states-title')).toBeInViewport();
});
