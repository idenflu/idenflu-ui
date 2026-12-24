const { test, expect } = require('@playwright/test');

const fitsViewport = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

function formParts(page, id) {
  const example = page.locator(id);
  const form = example.locator('form.react-pattern-form');
  const summary = form.getByRole('region', {name:/개 항목을 확인해주세요$/});
  return {
    form,
    summary,
    links: summary.getByRole('link'),
    failure: form.getByRole('alert'),
    result: form.locator(':scope > .form-pattern-result'),
    submit: form.getByRole('button', {name:'입력 확인', exact:true}),
    reset: form.getByRole('button', {name:'초기화', exact:true}),
    response: label => example.getByRole('group', {name:'다음 서버 응답', exact:true}).getByRole('button', {name:label, exact:true}),
  };
}

test('project form summarizes client and server errors, links each to its field and clears them on reset', {tag:'@mobile'}, async ({page}) => {
  await page.goto('/index.html#/patterns/form/project');
  const {form, summary, links, failure, result, submit, reset, response} = formParts(page, '#form-project');
  const name = form.getByRole('textbox', {name:'프로젝트명', exact:true});
  const slug = form.getByRole('textbox', {name:'프로젝트 주소', exact:true});
  const budget = form.getByRole('spinbutton', {name:'예산 선택', exact:true});

  // Every client error is listed in screen order, and focus starts at the first field.
  await budget.fill('1e3');
  await submit.click();
  await expect(name).toBeFocused();
  await expect(summary).toHaveAccessibleName('3개 항목을 확인해주세요');
  await expect(links).toHaveText(['프로젝트명', '프로젝트 주소', '예산']);
  await expect(summary).toContainText('프로젝트 주소 · 프로젝트 주소를 입력해주세요.');
  await expect(name).toHaveAccessibleDescription(/프로젝트 이름을 입력해주세요\./);
  await expect(slug).toHaveAccessibleDescription(/프로젝트 주소를 입력해주세요\./);
  await expect(budget).toHaveAttribute('aria-invalid', 'true');
  expect(await fitsViewport(page)).toBe(true);

  // A link chosen from the keyboard moves focus to its field and keeps the document address.
  const address = page.url();
  await summary.getByRole('link', {name:'예산', exact:true}).focus();
  await page.keyboard.press('Enter');
  await expect(budget).toBeFocused();
  expect(page.url()).toBe(address);

  // Fixing a field removes it from the summary and from the field at the same time.
  await budget.fill('12500');
  await expect(links).toHaveText(['프로젝트명', '프로젝트 주소']);
  await expect(budget).not.toHaveAttribute('aria-invalid', 'true');
  await name.fill('디자인 시스템');
  await expect(summary).toHaveAccessibleName('1개 항목을 확인해주세요');
  await expect(links).toHaveText(['프로젝트 주소']);
  await expect(name).not.toHaveAttribute('aria-invalid', 'true');

  // A taken address comes back from the server as an error of that field.
  await slug.fill('idenflu');
  await expect(summary).toHaveCount(0);
  await submit.click();
  await expect(slug).toBeFocused();
  await expect(links).toHaveText(['프로젝트 주소']);
  await expect(summary).toContainText('프로젝트 주소 · 이미 사용 중인 주소입니다.');
  await expect(slug).toHaveAccessibleDescription(/이미 사용 중인 주소입니다\. 다른 주소를 입력해주세요\./);
  await expect(failure).toHaveCount(0);
  await expect(name).toHaveValue('디자인 시스템');
  await expect(budget).toHaveValue(/^12,?500$/);
  await slug.fill('idenflu-docs');
  await expect(summary).toHaveCount(0);
  await expect(slug).not.toHaveAttribute('aria-invalid', 'true');
  // The rejected address stays known until the server is asked again.
  await slug.fill('idenflu');
  await expect(links).toHaveText(['프로젝트 주소']);
  await slug.fill('idenflu-docs');
  await expect(summary).toHaveCount(0);

  // A failed save belongs to no field: it is announced, described on the submit button and keeps every value.
  await response('저장 실패').click();
  await submit.focus();
  await page.keyboard.press('Enter');
  await expect(failure).toContainText('저장하지 못했습니다');
  await expect(failure).toContainText('입력한 내용은 그대로 두었으니 다시 제출해주세요.');
  await expect(submit).toBeFocused();
  await expect(submit).toHaveAccessibleDescription(/저장하지 못했습니다/);
  await expect(summary).toHaveCount(0);
  await expect(name).toHaveValue('디자인 시스템');
  await expect(slug).toHaveValue('idenflu-docs');

  await response('정상 처리').click();
  await submit.click();
  await expect(result).toHaveText('입력 내용을 확인했습니다.');
  await expect(failure).toHaveCount(0);
  await expect(submit).not.toHaveAccessibleDescription(/저장하지 못했습니다/);

  // Reset clears the success notice and anything left from a failed attempt.
  await reset.click();
  await expect(result).toHaveText('');
  await expect(name).toHaveValue('');
  await submit.click();
  await expect(summary).toBeVisible();
  await reset.click();
  await expect(summary).toHaveCount(0);
  await expect(name).not.toHaveAttribute('aria-invalid', 'true');
  await response('저장 실패').click();
  await name.fill('디자인 시스템');
  await slug.fill('design-system');
  await submit.click();
  await expect(failure).toBeVisible();
  await reset.click();
  await expect(failure).toHaveCount(0);
  await expect(slug).toHaveValue('');
});

test('booking summary reaches the attendance radio group and keeps choices through a booked date and a failed save', {tag:'@mobile'}, async ({page}) => {
  await page.goto('/index.html#/patterns/form/project');
  const {form, summary, links, failure, result, submit, reset, response} = formParts(page, '#form-booking');
  const date = form.getByRole('textbox', {name:'날짜', exact:true});
  const attendees = form.getByRole('spinbutton', {name:'참석 인원', exact:true});
  const format = form.getByRole('radiogroup', {name:'참석 방식', exact:true});
  const online = format.getByRole('radio', {name:/^온라인/});

  await submit.click();
  await expect(date).toBeFocused();
  await expect(summary).toHaveAccessibleName('2개 항목을 확인해주세요');
  await expect(links).toHaveText(['날짜', '참석 방식']);
  await expect(format).toHaveAttribute('aria-invalid', 'true');
  await expect(format).toHaveAccessibleDescription(/참석 방식을 선택해주세요\./);
  expect(await fitsViewport(page)).toBe(true);

  // The group's link moves to its active item, the first radio while none is chosen.
  await summary.getByRole('link', {name:'참석 방식', exact:true}).focus();
  await page.keyboard.press('Enter');
  await expect(online).toBeFocused();
  await page.keyboard.press('Space');
  await expect(online).toBeChecked();
  await expect(links).toHaveText(['날짜']);
  await expect(format).not.toHaveAttribute('aria-invalid', 'true');

  await summary.getByRole('link', {name:'날짜', exact:true}).focus();
  await page.keyboard.press('Enter');
  await expect(date).toBeFocused();
  await date.fill('2026-12-24');
  await date.press('Enter');
  await expect(date).toHaveAttribute('aria-invalid', 'true');
  await expect(links).toHaveText(['날짜']);
  await date.fill('2026-12-30');
  await date.press('Enter');
  await expect(summary).toHaveCount(0);

  // A booked date comes back from the server as an error of the date field; other choices stay.
  await submit.click();
  await expect(date).toBeFocused();
  await expect(links).toHaveText(['날짜']);
  await expect(date).toHaveAccessibleDescription(/예약이 마감된 날짜입니다\. 다른 날짜를 선택해주세요\./);
  await expect(online).toBeChecked();
  await expect(attendees).toHaveValue('1');
  await date.fill('2026-12-23');
  await date.press('Enter');
  await expect(summary).toHaveCount(0);

  await response('저장 실패').click();
  await submit.focus();
  await page.keyboard.press('Enter');
  await expect(failure).toContainText('저장하지 못했습니다');
  await expect(submit).toBeFocused();
  await expect(date).toHaveValue('2026-12-23');
  await expect(online).toBeChecked();

  await response('정상 처리').click();
  await submit.click();
  await expect(result).toHaveText('입력 내용을 확인했습니다.');
  await expect(failure).toHaveCount(0);
  await reset.click();
  await expect(result).toHaveText('');
  await expect(date).toHaveValue('');
  await expect(online).not.toBeChecked();
});

test('project and booking copy code includes the error summary, form error and mock server', async ({page}) => {
  await page.goto('/index.html#/patterns/form/project');
  for (const [route, title, server] of [['project', '프로젝트 등록', 'saveProject'], ['booking', '일정 예약', 'saveBooking']]) {
    // The code starts closed below its example.
    const code = page.getByRole('region', {name:`${title} 전체 코드`, exact:true});
    await expect(code).toHaveCount(0);
    await page.locator(`#form-${route}-code-title > summary`).click();
    for (const text of ['function useServerForm(', 'function ErrorSummary(', 'function FormFailure(', 'aria-describedby={describedBy}', `function ${server}(`]) {
      await expect(code, `${route}: ${text}`).toContainText(text);
    }
  }
});
