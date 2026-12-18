const {test,expect}=require('@playwright/test');
const route='/index.html#/components/date-picker';

const korean={
  option:'한국어',lang:'ko',date:'등록일',period:'조회 기간',start:'시작일',end:'종료일',open:'달력 열기',
  calendar:'날짜 선택 달력',rangeCalendar:'기간 선택 달력',month:'2024년 2월',weekdays:['일','월','화','수','목','금','토'],
  day:'2024년 2월 29일',previous:'이전 달',next:'다음 달',today:'오늘',clear:'지우기',
  outOfRange:'허용된 날짜 범위를 확인해주세요.',notify:'저장 알림 표시',saved:'날짜를 저장했습니다.',region:'알림',dismiss:'알림 닫기',
};
const english={
  option:'English',lang:'en',date:'Registration date',period:'Reporting period',start:'Start date',end:'End date',open:'Open calendar',
  calendar:'Choose date',rangeCalendar:'Choose date range',month:'February 2024',weekdays:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],
  day:'February 29, 2024',previous:'Previous month',next:'Next month',today:'Today',clear:'Clear',
  outOfRange:'Choose a date within the allowed range.',notify:'Show save notification',saved:'The dates have been saved.',region:'Notifications',dismiss:'Dismiss notification',
};
const values='확정값: 2024-02-29 / 2024-02-26 ~ 2024-03-04';
const overflows=page=>page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth);

test('the locale example switches labels, calendar names and the toast close button while keeping date values',{tag:'@mobile'},async({page})=>{
  await page.goto(route);
  const section=page.locator('#date-locale');
  const committed=section.getByRole('status',{name:'언어와 무관한 확정값',exact:true});
  const language=section.getByRole('group',{name:'표시 언어',exact:true});
  // Korean is the default, then English, then back to Korean.
  for(const [index,text] of [korean,english,korean].entries()) {
    if(index)await language.getByRole('button',{name:text.option,exact:true}).click();
    await expect(language.getByRole('button',{name:text.option,exact:true})).toHaveAttribute('aria-pressed','true');
    await expect(section.locator(`[lang="${text.lang}"]`)).toHaveCount(1);
    const date=section.getByRole('textbox',{name:text.date,exact:true});
    await expect(date).toHaveValue('2024-02-29');
    await expect(section.getByRole('group',{name:text.period,exact:true})).toBeVisible();
    await expect(section.getByRole('textbox',{name:text.start,exact:true})).toHaveValue('2024-02-26');
    await expect(section.getByRole('textbox',{name:text.end,exact:true})).toHaveValue('2024-03-04');
    await expect(section.getByRole('button',{name:text.open,exact:true})).toHaveCount(2);
    await expect(committed).toHaveText(values);

    await section.getByRole('button',{name:text.open,exact:true}).first().click();
    const calendar=section.getByRole('dialog',{name:text.calendar,exact:true});
    await expect(calendar).toBeVisible();
    await expect(calendar.locator('.idsDatePicker-header strong')).toHaveText(text.month);
    await expect(calendar.locator('.idsDatePicker-weekdays > span')).toHaveText(text.weekdays);
    await expect(calendar.getByRole('button',{name:text.day,exact:true})).toHaveAttribute('aria-pressed','true');
    for(const name of [text.previous,text.next,text.today,text.clear])
      await expect(calendar.getByRole('button',{name,exact:true})).toBeVisible();
    const box=await calendar.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x+box.width).toBeLessThanOrEqual(page.viewportSize().width);
    await page.keyboard.press('Escape');
    await expect(calendar).toBeHidden();
    await expect(section.getByRole('button',{name:text.open,exact:true}).first()).toBeFocused();

    await section.getByRole('button',{name:text.open,exact:true}).nth(1).click();
    const range=section.getByRole('dialog',{name:text.rangeCalendar,exact:true});
    await expect(range.locator('.idsDatePicker-header strong')).toHaveText(text.month);
    await page.keyboard.press('Escape');
    await expect(range).toBeHidden();

    await section.getByRole('button',{name:text.notify,exact:true}).click();
    const region=page.getByRole('region',{name:text.region,exact:true});
    await expect(region.getByRole('status')).toHaveCount(1);
    await expect(region.locator('.idsToast-message')).toHaveText(text.saved);
    await region.getByRole('button',{name:text.dismiss,exact:true}).click();
    await expect(region).toHaveCount(0);
    await expect(section.getByRole('button',{name:text.notify,exact:true})).toBeFocused();
    // Longer English text wraps inside a 320px screen.
    expect(await overflows(page),text.option).toBe(false);
  }
});

test('a validation message follows the language without changing the draft or the committed value',{tag:'@mobile'},async({page})=>{
  await page.goto(route);
  const section=page.locator('#date-locale');
  const language=section.getByRole('group',{name:'표시 언어',exact:true});
  const committed=section.getByRole('status',{name:'언어와 무관한 확정값',exact:true});
  const date=section.getByRole('textbox',{name:korean.date,exact:true});
  await date.fill('2023-12-31');
  await date.press('Enter');
  for(const text of [korean,english,korean]) {
    await language.getByRole('button',{name:text.option,exact:true}).click();
    const field=section.getByRole('textbox',{name:text.date,exact:true});
    await expect(section.getByText(text.outOfRange,{exact:true})).toBeVisible();
    await expect(field).toHaveAttribute('aria-invalid','true');
    await expect(field).toHaveValue('2023-12-31');
    expect(await field.evaluate(input=>input.validationMessage)).toBe(text.outOfRange);
    await expect(committed).toHaveText(values);
    expect(await overflows(page),text.option).toBe(false);
  }
});
