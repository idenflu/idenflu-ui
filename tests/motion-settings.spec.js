const {test, expect} = require('@playwright/test');
const {mountPackage} = require('./fixtures/mount-package.cjs');

test('still areas stop repeating indicators, nested areas can restart them unless the OS reduces motion',
  {tag:['@theme','@mobile']}, async ({page}) => {
    expect(await mountPackage(page, `
      export default function Example() {
        return <div id="outer" data-motion="none">
          <ui.DualRingSpinner label="조회 중" />
          <ui.DotsSpinner label="저장 중" />
          <ui.Skeleton animation="pulse" />
          <ui.Skeleton animation="wave" />
          <ui.Progress aria-label="처리 중" />
          <div id="nested" data-motion="quick"><ui.RingSpinner label="업로드 중" /></div>
        </div>;
      }
    `)).toEqual([]);
    const nested = page.locator('#nested');
    const outer = page.locator('#outer');
    const active = el => el.evaluate(box => box.getAnimations({subtree:true}).map(a => a.animationName));
    await expect(outer.getByRole('progressbar')).toHaveCSS('background-image', /repeating-linear-gradient/);
    await expect.poll(() => active(nested)).toContain('ids-motion-spinner-turn');
    expect(await active(outer)).toEqual(await active(nested));
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect.poll(() => active(outer)).toEqual([]);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await outer.evaluate(el => el.setAttribute('data-motion','smooth'));
    await expect.poll(() => active(outer)).toEqual(expect.arrayContaining([
      'ids-motion-skeleton-pulse', 'ids-motion-skeleton-wave', 'ids-motion-progress-travel',
    ]));
    await outer.evaluate(el => el.setAttribute('data-motion','none'));
    await expect.poll(() => active(outer)).toEqual(await active(nested));
  });
