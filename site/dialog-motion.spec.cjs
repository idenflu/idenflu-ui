const {test, expect} = require('@playwright/test');

const states = dialog => dialog.evaluate(element => ({
  // The first frame after opening has not moved yet, so the transitions tell whether it moves.
  moving: element.getAnimations().map(animation => animation.transitionProperty).includes('translate'),
  opacity: getComputedStyle(element).opacity,
  display: getComputedStyle(element).display,
}));

// Chromium, Firefox and WebKit run this. Only Chromium keeps a closed dialog on screen to fade it out.
for (const [component, open, name] of [['dialog','팀원 초대 열기','팀원 초대'], ['drawer','작업 요약 열기','작업 요약']]) {
  test(`dialog motion plays on opening and leaves nothing behind: ${component}`, async ({page}) => {
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto(`/index.html#/components/${component}`);
    const opener = page.getByRole('button', {name:open, exact:true});
    const dialog = page.getByRole('dialog', {name, exact:true});
    for (const round of [1,2]) {
      const slow = await page.addStyleTag({content:'html:root { --ids-motion-normal: 60s; }'});
      // Safari does not focus a button on a mouse press, so there would be nothing to return to.
      await opener.press('Enter');
      await expect(dialog).toBeVisible();
      expect(await states(dialog), `${round}`).toMatchObject({moving:true, display:'flex'});
      await slow.evaluate(element => element.remove());
      await dialog.evaluate(element => element.getAnimations().forEach(animation => animation.finish()));
      expect(await states(dialog), `${round}`).toEqual({moving:false, opacity:'1', display:'flex'});
      await page.keyboard.press('Escape');
      await expect(opener).toBeFocused();
      await expect(dialog).toBeHidden();
      expect(await page.evaluate(() => document.getAnimations().filter(animation => animation.effect?.target?.localName === 'dialog').length)).toBe(0);
      // The page behind takes clicks again right away.
      await opener.click({trial:true});
    }
  });
}
