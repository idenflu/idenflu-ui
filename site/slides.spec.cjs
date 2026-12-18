const { test, expect } = require('@playwright/test');

test('controlled Slides and the step selector move the same index', {tag:'@mobile'}, async ({page}) => {
  await page.goto('/index.html#/components/slider');
  const section = page.locator('#slides-controlled');
  const slides = section.getByRole('region', {name:'프로젝트 준비 단계', exact:true});
  const steps = section.getByRole('group', {name:'안내 단계', exact:true});
  const previous = slides.getByRole('button', {name:'이전', exact:true});
  const next = slides.getByRole('button', {name:'다음', exact:true});

  await expect(slides).toContainText('프로젝트 시작');
  await expect(slides.locator('.idsSlides-index')).toHaveText('1 / 3');
  await expect(previous).toBeDisabled();

  await next.click();
  await expect(slides).toContainText('팀원 초대');
  await expect(steps.getByRole('button', {name:'2단계', exact:true})).toHaveAttribute('aria-pressed', 'true');

  await steps.getByRole('button', {name:'3단계', exact:true}).click();
  await expect(slides).toContainText('설정 확인');
  await expect(slides.locator('.idsSlides-index')).toHaveText('3 / 3');
  await expect(next).toBeDisabled();

  await previous.click();
  await expect(steps.getByRole('button', {name:'2단계', exact:true})).toHaveAttribute('aria-pressed', 'true');
  await expect(section.getByRole('region', {name:'슬라이드 위치 제어 예시 코드'})).toContainText('onIndexChange={setIndex}');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => document.documentElement.clientWidth),
  );
});
