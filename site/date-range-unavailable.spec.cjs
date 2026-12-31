const { test, expect } = require('@playwright/test');

// #345: the two policies of the example, with the mouse, the keyboard and typed dates.
async function open(page) {
  await page.goto('/index.html#/components/date-picker?section=date-range-unavailable-title');
  const section = page.locator('#date-range-unavailable');
  await expect(section).toBeVisible();
  return section;
}
const confirmed = (section, name) => section.getByRole('status', {name});
const field = (section, name) => section.getByRole('group', {name});

test('Friday to Monday is refused for a booking and accepted for a delivery', {tag:['@mobile', '@theme']}, async ({page}) => {
  const section = await open(page);
  for (const [name, status, accepted] of [['시설 예약 기간', '시설 예약 확정값', false], ['배송 기간', '배송 확정값', true]]) {
    const group = field(section, name);
    await group.getByRole('textbox', {name:'시작일'}).fill('2026-12-18');
    await group.getByRole('textbox', {name:'종료일'}).fill('2026-12-21');
    await page.keyboard.press('Enter');
    if (accepted) await expect(confirmed(section, status)).toHaveText('2026-12-18 ~ 2026-12-21');
    else {
      await expect(section.getByText('기간에 선택할 수 없는 날짜(2026-12-19)가 있습니다. 시작일이나 종료일을 바꿔주세요.')).toBeVisible();
      // Leaving the start confirms it alone, as in any range. The refused end never arrives.
      await expect(confirmed(section, status)).toHaveText('2026-12-18 ~ 종료일 선택 전');
      await expect(group.getByRole('textbox', {name:'종료일'})).toHaveAttribute('aria-invalid', 'true');
    }
  }
});

test('the calendar marks closed days by more than their color and stops a booking before them', {tag:['@mobile', '@theme']}, async ({page}) => {
  const section = await open(page);
  const pick = async (name, start) => {
    const group = field(section, name);
    await group.getByRole('textbox', {name:'시작일'}).fill(start);
    await group.getByRole('button', {name:'달력 열기'}).click();
    return page.getByRole('dialog', {name:'기간 선택 달력'});
  };
  const day = (calendar, number) => calendar.getByRole('button', {name:`2026년 12월 ${number}일`, exact:true});
  let calendar = await pick('시설 예약 기간', '2026-12-16');
  await expect(day(calendar, 16)).toBeFocused();
  for (const [number, line] of [[19, 'line-through'], [21, 'none'], [18, 'none']]) {
    expect(await day(calendar, number).evaluate(node => getComputedStyle(node).textDecorationLine), String(number)).toBe(line);
  }
  await expect(day(calendar, 21)).toHaveAttribute('aria-disabled', 'true');
  // The keyboard passes over the weekend, and Enter does not choose behind it.
  for (let step = 0; step < 5; step++) await page.keyboard.press('ArrowRight');
  await expect(day(calendar, 21)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(calendar).toBeVisible();
  for (let step = 0; step < 3; step++) await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await expect(confirmed(section, '시설 예약 확정값')).toHaveText('2026-12-16 ~ 2026-12-18');

  calendar = await pick('배송 기간', '2026-12-18');
  await day(calendar, 21).click();
  await expect(confirmed(section, '배송 확정값')).toHaveText('2026-12-18 ~ 2026-12-21');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});
