const { test, expect } = require('@playwright/test');

test('Patterns shows its groups open and omits Layout and Page samples', {tag:'@mobile'}, async ({page,isMobile}) => {
  await page.goto('/index.html#/patterns/form/basic');
  if (isMobile) await page.getByRole('button',{name:'메뉴',exact:true}).click();
  const nav = page.locator('#site-nav');
  const patterns = nav.getByRole('treeitem',{name:'Patterns',exact:true});
  await expect(patterns).toHaveAttribute('aria-expanded','true');
  const formItem = nav.getByRole('treeitem',{name:'입력·저장',exact:true});
  await expect(formItem).toHaveAttribute('aria-expanded','true');
  const form = nav.locator('.docs-tree-summary').filter({hasText:/^입력·저장$/}).locator('..');
  await expect(form.locator('a.docs-tree-item')).toHaveCount(4);
  await expect(nav.locator('a[href*="patterns/layout/"]')).toHaveCount(0);
  await expect(nav.locator('a[href*="patterns/page/"]')).toHaveCount(0);
  await form.getByRole('treeitem',{name:'입력 검증과 오류 처리',exact:true}).click();
  await expect(page).toHaveURL(/patterns\/form\/project$/);
  await expect(page.getByRole('heading',{level:1})).toBeFocused();
});

test('notification preferences validate groups and reset choices and Select state', async ({page}) => {
  await page.goto('/index.html#/patterns/form/basic');
  const example = page.locator('#form-preferences');
  await example.getByRole('button',{name:'설정 확인',exact:true}).click();
  // CheckboxGroup and RadioGroup name the group with the title alone and link the
  // required mark and the error to the group.
  const channel = example.getByRole('group',{name:'알림 채널',exact:true});
  const contact = example.getByRole('radiogroup',{name:'선호 연락 방법',exact:true});
  await expect(channel).toHaveAttribute('aria-invalid','true');
  await expect(channel).toHaveAccessibleDescription('필수 알림 채널을 하나 이상 선택해주세요.');
  await expect(contact).toHaveAttribute('aria-required','true');
  await expect(contact).toHaveAccessibleDescription('연락 방법을 선택해주세요.');
  await expect(channel.getByRole('checkbox',{name:'이메일',exact:true})).toBeFocused();
  await channel.getByRole('checkbox',{name:'이메일',exact:true}).check();
  await contact.getByRole('radio',{name:'이메일',exact:true}).check();
  await expect(channel).not.toHaveAttribute('aria-invalid','true');
  await expect(contact).not.toHaveAttribute('aria-invalid','true');
  const timezone = example.getByRole('combobox',{name:/^시간대:/});
  await timezone.click(); await page.getByRole('option',{name:'런던',exact:true}).click();
  await example.getByRole('switch',{name:'주간 요약 받기',exact:true}).uncheck();
  await example.getByRole('button',{name:'설정 확인',exact:true}).click();
  await expect(example.locator('form').getByRole('status')).toHaveText('선택한 설정을 확인했습니다.');
  await example.getByRole('button',{name:'초기화',exact:true}).click();
  await expect(channel.getByRole('checkbox',{name:'이메일',exact:true})).not.toBeChecked();
  await expect(contact.getByRole('radio',{name:'이메일',exact:true})).not.toBeChecked();
  await expect(timezone).toContainText('서울');
  await expect(example.getByRole('switch',{name:'주간 요약 받기',exact:true})).toBeChecked();
});

test('password form checks length, confirmation and reset visibility', async ({page}) => {
  await page.goto('/index.html#/patterns/form/project');
  const example = page.locator('#form-password');
  const current = example.getByLabel('현재 비밀번호 필수',{exact:true});
  const password = example.getByLabel('새 비밀번호 필수',{exact:true});
  const confirm = example.getByLabel('새 비밀번호 확인 필수',{exact:true});
  await example.getByRole('button',{name:'입력 확인',exact:true}).click();
  await expect(current).toBeFocused();
  await current.fill('current-password'); await password.fill('short'); await confirm.fill('different');
  await example.getByRole('button',{name:'입력 확인',exact:true}).click();
  await expect(example.getByText('새 비밀번호는 8자 이상이어야 합니다.',{exact:true})).toBeVisible();
  await password.fill('new-password'); await confirm.fill('new-password');
  await example.getByRole('button',{name:'새 비밀번호 표시',exact:true}).click();
  await expect(password).toHaveAttribute('type','text');
  await example.getByRole('button',{name:'입력 확인',exact:true}).click();
  await expect(example.locator('form').getByRole('status')).toHaveText('비밀번호 입력을 확인했습니다.');
  await password.fill('changed-password');
  await expect(confirm).toHaveAttribute('aria-invalid','true');
  await example.getByRole('button',{name:'초기화',exact:true}).click();
  await expect(password).toHaveValue(''); await expect(password).toHaveAttribute('type','password');
  await expect(confirm).not.toHaveAttribute('aria-invalid','true');
});

test('inquiry form validates content and resets its count and attachment', async ({page}) => {
  await page.goto('/index.html#/patterns/files');
  const example = page.locator('#form-inquiry');
  const message = example.getByRole('textbox',{name:'문의 내용',exact:true});
  await message.fill('짧은 문의');
  await example.getByRole('button',{name:'내용 확인',exact:true}).click();
  await expect(message).toBeFocused();
  await expect(example.getByText('문의 내용은 10자 이상 입력해주세요.',{exact:true})).toBeVisible();
  await message.fill('검색 필터의 동작에 대해 문의드립니다.');
  await example.locator('input[type="file"]').setInputFiles({name:'guide.txt',mimeType:'text/plain',buffer:Buffer.from('example')});
  await example.getByRole('button',{name:'내용 확인',exact:true}).click();
  await expect(example.locator('form').getByRole('status')).toContainText('문의 내용을 확인했습니다.');
  await example.getByRole('button',{name:'초기화',exact:true}).click();
  await expect(message).toHaveValue('');
  await expect(example.getByText('0 / 500자',{exact:true})).toBeVisible();
  await expect(example.getByText('guide.txt',{exact:true})).toHaveCount(0);
});

test('project form validates slug and exact budget and resets selected teams and progress', async ({page}) => {
  await page.goto('/index.html#/patterns/form/project');
  const example = page.locator('#form-project');
  await example.getByRole('textbox',{name:'프로젝트명',exact:true}).fill('프로젝트');
  const slug = example.getByRole('textbox',{name:'프로젝트 주소',exact:true});
  await slug.fill('Wrong Address');
  const budget = example.getByRole('spinbutton',{name:'예산 선택',exact:true});
  await budget.fill('1e3');
  await example.getByRole('button',{name:'입력 확인',exact:true}).click();
  await expect(slug).toBeFocused();
  await expect(budget).toHaveAttribute('aria-invalid','true');
  await slug.fill('design-system'); await budget.fill('9007199254740992');
  await example.getByRole('button',{name:'입력 확인',exact:true}).click();
  await expect(budget).toBeFocused();
  await budget.fill('12500');
  const status=example.getByRole('combobox',{name:/^상태:/});
  await status.click();
  await page.getByRole('listbox',{name:'상태',exact:true}).getByRole('option',{name:'진행 중',exact:true}).click();
  await example.getByRole('button',{name:'디자인 제거',exact:true}).click();
  await example.getByRole('slider',{name:'진행률'}).fill('50');
  await example.getByRole('button',{name:'입력 확인',exact:true}).click();
  await expect(example.locator('form > .form-pattern-result')).toHaveText('입력 내용을 확인했습니다.');
  await example.getByRole('button',{name:'초기화',exact:true}).click();
  await expect(slug).toHaveValue(''); await expect(budget).toHaveValue('');
  await expect(example.getByRole('button',{name:'디자인 제거',exact:true})).toBeVisible();
  await expect(example.getByRole('slider',{name:'진행률'})).toHaveValue('35');
  await expect(status).toHaveAccessibleName('상태: 준비 중');
  expect(await example.locator('form').evaluate(form=>{
    const data=new FormData(form);
    return {status:data.get('status'),teams:data.getAll('teams')};
  })).toEqual({status:'planned',teams:['design']});
});

test('booking form validates dates, attendee bounds and attendance format', async ({page}) => {
  await page.goto('/index.html#/patterns/form/project');
  const example = page.locator('#form-booking');
  const date = example.getByRole('textbox',{name:'날짜',exact:true});
  await example.getByRole('button',{name:'입력 확인',exact:true}).click();
  await expect(date).toBeFocused(); await expect(date).toHaveAttribute('aria-invalid','true');
  await date.fill('2026-02-30'); await date.blur();
  await expect(date).toHaveAttribute('aria-invalid','true');
  await date.fill('20261102'); await date.blur();
  await expect(date).toHaveValue('2026-11-02');
  const attendees = example.getByRole('spinbutton',{name:'참석 인원',exact:true});
  await attendees.fill('0');
  await example.getByRole('button',{name:'입력 확인',exact:true}).click();
  await expect(attendees).toBeFocused();
  await attendees.fill('3');
  await example.getByRole('radio',{name:/^온라인/}).check();
  await example.getByRole('button',{name:'입력 확인',exact:true}).click();
  await expect(example.locator('form > .form-pattern-result')).toHaveText('입력 내용을 확인했습니다.');
  await example.getByRole('button',{name:'초기화',exact:true}).click();
  await expect(date).toHaveValue(''); await expect(attendees).toHaveValue('1');
  await expect(example.getByRole('radio',{name:/^온라인/})).not.toBeChecked();
});

test('profile saves edited data and readonly patterns expose their original states', async ({page}) => {
  await page.goto('/index.html#/patterns/form/basic');
  const profile = page.locator('#form-profile');
  const name = profile.getByRole('textbox',{name:'이름',exact:true});
  await expect(name).toHaveValue('김민수'); await name.fill('');
  await profile.getByRole('button',{name:'변경사항 저장',exact:true}).click(); await expect(name).toBeFocused();
  await name.fill('김다인'); await profile.getByRole('button',{name:'변경사항 저장',exact:true}).click();
  await expect(profile.locator('form').getByRole('status')).toHaveText('변경사항을 저장했습니다.');
  await profile.getByRole('switch',{name:'제품 소식 받기',exact:true}).uncheck();
  await expect(profile.locator('form .form-pattern-result')).toBeEmpty();
  const states = page.locator('#form-states');
  await expect(states.getByRole('textbox',{name:'계정 ID · 읽기 전용',exact:true})).toHaveAttribute('readonly','');
  await expect(states.getByRole('textbox',{name:'팀 · 비활성',exact:true})).toBeDisabled();
  await expect(states.getByRole('switch',{name:'알림 · 비활성',exact:true})).toBeDisabled();
  await expect(states.getByRole('button',{name:'저장',exact:true})).toBeDisabled();
});

test('data patterns distinguish loading, error, empty and filtered results and ignore obsolete requests', async ({page}) => {
  await page.goto('/index.html#/patterns/data-states');
  // The page also documents the public DataState component, which has its own data-state root.
  const region = page.locator('.react-pattern-state[data-state]');
  await page.getByRole('button',{name:'조회 실패',exact:true}).click();
  await expect(region).toHaveAttribute('aria-busy','true');
  await expect(region).toHaveAttribute('data-state','error');
  await page.getByRole('button',{name:'다시 시도',exact:true}).click();
  await expect(region).toHaveAttribute('data-state','success');
  const search = page.getByRole('searchbox',{name:'프로젝트 검색',exact:true});
  await search.fill('없는 프로젝트'); await expect(region).toHaveAttribute('data-state','no-results');
  await page.getByRole('button',{name:'검색 초기화',exact:true}).click(); await expect(search).toHaveValue('');
  await page.getByRole('button',{name:'빈 목록',exact:true}).click(); await expect(region).toHaveAttribute('data-state','empty');
  await page.getByRole('button',{name:'예제 데이터 불러오기',exact:true}).click(); await expect(region).toHaveAttribute('data-state','success');
  await page.getByRole('button',{name:'조회 실패',exact:true}).click();
  await page.getByRole('button',{name:'정상 조회',exact:true}).click();
  await expect(region).toHaveAttribute('data-state','success'); await expect(page.getByRole('alert')).toHaveCount(0);
});

test('composed data states keep keyboard focus after search reset, retry and loading sample data', async ({page}) => {
  await page.goto('/index.html#/patterns/data-states');
  const region = page.locator('.react-pattern-state[data-state]');
  const search = page.getByRole('searchbox',{name:'프로젝트 검색',exact:true});
  const results = page.getByRole('region',{name:'프로젝트 조회 결과',exact:true});
  const activeFollows = locator => locator.evaluate(element => {
    const active = document.activeElement;
    return !!active && active !== document.body && !!(element.compareDocumentPosition(active) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  const pressPanelButton = async name => {
    const button = region.getByRole('button',{name,exact:true});
    await button.focus();
    await page.keyboard.press('Enter');
  };

  await search.fill('zzzcodex');
  await expect(region).toHaveAttribute('data-state','no-results');
  await pressPanelButton('검색 초기화');
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(results).toBeFocused();

  for (const [start, name] of [['조회 실패','다시 시도'], ['빈 목록','예제 데이터 불러오기']]) {
    await page.getByRole('button',{name:start,exact:true}).click();
    await expect(region.getByRole('button',{name,exact:true})).toBeVisible();
    await pressPanelButton(name);
    await expect(region).toHaveAttribute('data-state','success');
    await expect(results, `${name} 후 결과 영역`).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(search).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect.poll(() => activeFollows(results), `${name} 후 다음 Tab`).toBe(true);
  }

  // Focus moved while the request runs stays where the user put it.
  await page.getByRole('button',{name:'조회 실패',exact:true}).click();
  await expect(region).toHaveAttribute('data-state','error');
  await pressPanelButton('다시 시도');
  await page.keyboard.press('Tab');
  const moved = await page.evaluate(() => {
    const active = document.activeElement;
    active?.setAttribute('data-test-moved-focus','');
    return active === document.body ? 'body' : active?.tagName;
  });
  expect(moved).not.toBe('body');
  await expect(region).toHaveAttribute('data-state','success');
  await page.waitForTimeout(100);
  await expect(page.locator('[data-test-moved-focus]')).toBeFocused();
  await expect(results).not.toBeFocused();
});

test('DataState component example matches public field and button styles and keeps one action through each state', {tag:'@theme'}, async ({page}) => {
  await page.goto('/index.html#/patterns/data-states');
  const section = page.locator('#data-state-component');
  const root = section.locator('section[data-state]');
  const status = root.locator('p[role="status"]');
  const action = root.locator(':scope > button');
  const search = section.getByRole('searchbox',{name:'팀원 검색',exact:true});
  const outcome = name => section.getByRole('group',{name:'다음 조회 결과',exact:true}).getByRole('button',{name,exact:true});
  const styles = (locator, properties) => locator.evaluate((element, names) => {
    const computed = getComputedStyle(element);
    return Object.fromEntries(names.map(name => [name, computed.getPropertyValue(name)]));
  }, properties);
  // Reads both elements on every attempt so focus, hover and theme transitions can finish; reports differing properties.
  const expectSameStyles = (actual, expected, properties, message) => expect.poll(async () => {
    const [left, right] = [await styles(actual, properties), await styles(expected, properties)];
    return Object.fromEntries(properties.filter(name => left[name] !== right[name]).map(name => [name, `${left[name]} ≠ ${right[name]}`]));
  }, {message}).toEqual({});
  await expect(root).toHaveAttribute('data-state','success');
  await expect(status).toHaveText('3개 항목을 표시합니다.');
  await expect(root.getByRole('listitem')).toHaveCount(3);
  await expect(root.locator('.button, [class*="button--"], .button-inline')).toHaveCount(0);
  await expect(root.locator(`label[for="${await search.getAttribute('id')}"]`)).toHaveText('팀원 검색');
  // The embedded search field and action use the same computed styles as standalone public components on the page.
  const standaloneSearch = page.getByRole('searchbox',{name:'프로젝트 검색',exact:true});
  const fieldText = ['font-family','font-size','font-weight','color'];
  const fieldBox = ['height','border-top-color','border-top-width','background-color'];
  const buttonStyle = ['font-family','font-size','font-weight','height','padding-left','border-top-color','border-top-width','color','background-color'];
  // Compare resting styles: no element keeps focus (a focused field fades its border) and the pointer hovers nothing.
  await page.mouse.move(0, 0);
  await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
  await expect(page.locator(':focus')).toHaveCount(0);
  await expectSameStyles(search, standaloneSearch, fieldText, 'search text');
  await expectSameStyles(search.locator('..'), standaloneSearch.locator('..'), fieldBox, 'search control');
  await expectSameStyles(action, page.getByRole('button',{name:'조회 실패',exact:true}), buttonStyle, 'action button');

  await outcome('오류 응답').click();
  await action.click();
  await expect(root).toHaveAttribute('aria-busy','true');
  await expect(action).toHaveAttribute('aria-busy','true');
  await expect(root).toHaveAttribute('data-state','error');
  await expect(status).toHaveText('목록을 불러오지 못했습니다.');
  await expect(action).toHaveText('다시 시도');
  await expect(action).toBeFocused();
  await expect(root.getByRole('listitem')).toHaveCount(0);

  await outcome('정상 응답').click();
  await action.focus();
  await page.keyboard.press('Enter');
  await expect(root).toHaveAttribute('data-state','success');
  await expect(action).toHaveText('새로고침');
  await expect(action).toBeFocused();

  await search.fill('없는 팀원');
  await expect(root).toHaveAttribute('data-state','no-results');
  await expect(status).toHaveText('검색 결과가 없습니다.');
  await action.click();
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await expect(root.getByRole('listitem')).toHaveCount(3);

  await outcome('빈 응답').click();
  await action.click();
  await expect(root).toHaveAttribute('data-state','empty');
  await expect(action).toHaveText('목록 불러오기');
  await expect(page.locator('.react-pattern-state[data-state]')).toHaveAttribute('data-state','success');
});

test('DataState search follows a controlled query from the page state', async ({page}) => {
  await page.goto('/index.html#/patterns/data-states');
  const section = page.locator('#data-state-query');
  const root = section.locator('section[data-state]');
  const search = section.getByRole('searchbox',{name:'팀원 검색',exact:true});
  const status = root.locator('p[role="status"]');
  const team = name => section.getByRole('group',{name:'팀 바로 찾기',exact:true}).getByRole('button',{name,exact:true});
  const appQuery = section.getByText(/^앱 상태의 검색어:/);
  await expect(search).toHaveValue('개발');
  await expect(status).toHaveText('2개 항목을 표시합니다.');
  await expect(team('개발')).toHaveAttribute('aria-pressed','true');

  await team('디자인').click();
  await expect(search).toHaveValue('디자인');
  await expect(root.getByRole('listitem')).toHaveText(['김하늘 · 디자인']);

  await search.fill('없는 팀원');
  await expect(appQuery).toHaveText('앱 상태의 검색어: “없는 팀원”');
  await expect(team('디자인')).toHaveAttribute('aria-pressed','false');
  await expect(root).toHaveAttribute('data-state','no-results');
  await root.getByRole('button',{name:'검색 초기화',exact:true}).click();
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await expect(appQuery).toHaveText('앱 상태의 검색어: 없음');
  await expect(status).toHaveText('4개 항목을 표시합니다.');
  await expect(page.getByRole('table',{name:'DataState 속성'}).getByRole('rowheader',{name:'onQueryChange',exact:true})).toHaveCount(1);
});

test('the former empty state pattern opens the matching EmptyState examples', async ({page}) => {
  for (const [old, section] of [
    ['', 'empty-state-situations-title'],
    ['?section=doc-patterns-empty-state-section-1', 'empty-state-situations-title'],
    ['?section=doc-patterns-empty-state-section-2', 'empty-state-announce-title'],
    ['?section=empty-state-pattern-permission-title', 'empty-state-situations-title'],
  ]) {
    await page.goto('/index.html#/patterns/empty-state' + old);
    await expect(page).toHaveURL('/index.html#/components/empty-state?section=' + section);
    await expect(page.locator('#' + section)).toBeFocused();
  }
  const situations = page.locator('#empty-state-situations');
  for (const name of ['등록된 프로젝트가 없습니다', '조건에 맞는 프로젝트가 없습니다', '프로젝트를 볼 권한이 없습니다']) {
    await expect(situations.getByRole('heading',{name, exact:true})).toBeVisible();
  }
  await situations.getByRole('link',{name:'프로젝트 등록',exact:true}).click();
  await expect(page).toHaveURL(/patterns\/form\/project$/);
});

test('profile reset returns to the last saved values, not to a rejected submission', async ({page}) => {
  await page.goto('/index.html#/patterns/form/basic');
  const profile = page.locator('#form-profile');
  const name = profile.getByRole('textbox',{name:'이름',exact:true});
  const email = profile.getByRole('textbox',{name:'이메일',exact:true});
  const updates = profile.getByRole('switch',{name:'제품 소식 받기',exact:true});
  const save = profile.getByRole('button',{name:'변경사항 저장',exact:true});
  const reset = profile.getByRole('button',{name:'초기화',exact:true});
  const expectSaved = async () => {
    await expect(name).toHaveValue('김다인');
    await expect(email).toHaveValue('dain@example.com');
    await expect(updates).not.toBeChecked();
  };
  await name.fill('김다인'); await email.fill('dain@example.com'); await updates.uncheck();
  await save.click();
  await expect(profile.locator('form').getByRole('status')).toHaveText('변경사항을 저장했습니다.');

  await name.fill('임시 이름'); await email.fill('temp@example.com'); await updates.check();
  await reset.click();
  await expectSaved();

  await name.fill(''); await email.fill('wrong'); await updates.check();
  await save.click();
  await expect(name).toBeFocused();
  await reset.click();
  await expectSaved();
  await expect(name).not.toHaveAttribute('aria-invalid','true');
});
