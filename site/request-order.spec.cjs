const { test, expect } = require('@playwright/test');

/** Fails the test on uncaught errors, such as a late response updating a screen that is gone. */
function collectPageErrors(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  return errors;
}

test('only the latest member query reaches the screen whatever order the responses arrive in', {tag:'@mobile'}, async ({page}) => {
  const errors = collectPageErrors(page);
  await page.goto('/index.html#/patterns/data-states');
  const section = page.locator('#data-state-latest-request');
  const screen = section.getByRole('region', {name:'팀원 조회 화면', exact:true});
  const team = name => screen.getByRole('group', {name:'조회할 팀', exact:true}).getByRole('button', {name, exact:true});
  const status = screen.getByRole('status');
  const results = screen.getByRole('list', {name:'팀원 조회 결과', exact:true}).getByRole('listitem');
  const retry = screen.getByRole('button', {name:'다시 시도', exact:true});
  const queue = section.getByRole('list', {name:'모의 서버 요청', exact:true}).getByRole('listitem');
  const respond = async (id, ok) => {
    await section.getByRole('button', {name:`요청 ${id} ${ok ? '성공' : '실패'} 응답`, exact:true}).click();
    // The badge shows that the response, and the screen's handling of it, has finished.
    await expect(queue.nth(id - 1)).toContainText(ok ? '성공 응답 보냄' : '실패 응답 보냄');
  };
  const showsDevelopment = async () => {
    await expect(status).toHaveText('개발 팀 2명을 표시합니다.');
    await expect(results).toHaveText(['이도윤', '최유진']);
    await expect(screen).toHaveAttribute('aria-busy', 'false');
    await expect(team('개발')).toHaveAttribute('aria-pressed', 'true');
    await expect(retry).toHaveCount(0);
  };

  await expect(status).toHaveText('팀을 고르면 팀원을 조회합니다.');
  await expect(section.getByText('아직 받은 요청이 없습니다.', {exact:true})).toBeVisible();

  // A then B, answered B then A: the earlier response is ignored.
  await team('디자인').click();
  await team('개발').click();
  await expect(queue).toHaveText([/^요청 1 · 디자인 팀/, /^요청 2 · 개발 팀/]);
  await expect(status).toHaveText('개발 팀을 조회하는 중입니다.');
  await expect(screen).toHaveAttribute('aria-busy', 'true');
  await respond(2, true);
  await showsDevelopment();
  await respond(1, true);
  await showsDevelopment();

  // A fails after B has succeeded: B's list and status stay.
  await team('운영').click();
  await team('개발').click();
  await respond(4, true);
  await respond(3, false);
  await showsDevelopment();

  // A fails while B is still loading: the screen keeps waiting for B.
  await team('디자인').click();
  await team('개발').click();
  await respond(5, false);
  await expect(status).toHaveText('개발 팀을 조회하는 중입니다.');
  await expect(retry).toHaveCount(0);
  await respond(6, true);
  await showsDevelopment();

  // A response sent before a retry does not replace the retried query.
  await team('디자인').click();
  await team('운영').click();
  await respond(8, false);
  await expect(status).toHaveText('운영 팀을 조회하지 못했습니다.');
  await expect(results).toHaveCount(0);
  await retry.focus();
  await page.keyboard.press('Enter');
  await expect(team('운영')).toBeFocused();
  await expect(queue.nth(8)).toContainText('요청 9 · 운영 팀');
  await respond(7, true);
  await expect(status).toHaveText('운영 팀을 조회하는 중입니다.');
  await expect(results).toHaveCount(0);
  await respond(9, true);
  await expect(status).toHaveText('운영 팀 1명을 표시합니다.');
  await expect(results).toHaveText(['박서연']);

  // A response that arrives after reset leaves the screen idle.
  await team('디자인').click();
  await screen.getByRole('button', {name:'조회 초기화', exact:true}).click();
  await expect(status).toHaveText('팀을 고르면 팀원을 조회합니다.');
  await respond(10, true);
  await expect(status).toHaveText('팀을 고르면 팀원을 조회합니다.');
  await expect(results).toHaveCount(0);
  await expect(screen).toHaveAttribute('aria-busy', 'false');

  // A response that arrives after leaving the screen changes nothing when it opens again.
  await team('개발').click();
  await section.getByRole('button', {name:'조회 화면 닫기', exact:true}).click();
  await expect(screen).toHaveCount(0);
  await respond(11, true);
  await section.getByRole('button', {name:'조회 화면 열기', exact:true}).click();
  await expect(status).toHaveText('팀을 고르면 팀원을 조회합니다.');
  await expect(results).toHaveCount(0);

  expect(errors).toEqual([]);
});

test('the overlapping query example offers its copy code with the request guard', async ({page}) => {
  await page.goto('/index.html#/patterns/data-states');
  const code = page.locator('#data-state-latest-request').getByRole('region', {name:'겹친 조회와 늦은 응답 예시 코드', exact:true});
  for (const text of ['export function LatestRequestExample()', 'function useLatestRequest<Args, Data>(', 'current.current?.abort();', 'if (!controller.signal.aborted)', 'from "@idenflu/idf-ui-react"']) {
    await expect(code, text).toContainText(text);
  }
});

test('a notice is saved once per attempt and late responses leave the current screen alone', {tag:'@mobile'}, async ({page}) => {
  const errors = collectPageErrors(page);
  await page.goto('/index.html#/patterns/save-form');
  const section = page.locator('#form-save-pending');
  const form = section.locator('form');
  const title = form.getByRole('textbox', {name:'공지 제목', exact:true});
  const save = form.getByRole('button', {name:'공지 저장', exact:true});
  // The empty status stays in the DOM until it has something to say.
  const status = form.locator(':scope > [role="status"]');
  const failure = form.getByRole('alert');
  const received = count => expect(section.getByText(`서버가 받은 저장 요청 ${count}건`, {exact:true})).toBeVisible();
  const queue = section.getByRole('list', {name:'모의 서버 저장 요청', exact:true}).getByRole('listitem');
  const respond = async (id, ok) => {
    await section.getByRole('button', {name:`저장 요청 ${id} ${ok ? '성공' : '실패'} 응답`, exact:true}).click();
    await expect(queue.nth(id - 1)).toContainText(ok ? '성공 응답 보냄' : '실패 응답 보냄');
  };

  await received(0);
  await title.fill('배포 일정 안내');

  // A double click sends one request, announces the save and keeps the fields read-only.
  await save.dblclick();
  await received(1);
  await expect(status).toHaveText('공지를 저장하는 중입니다.');
  await expect(status).toBeVisible();
  await expect(form).toHaveAttribute('aria-busy', 'true');
  await expect(save).toHaveAttribute('aria-busy', 'true');
  await expect(save).toBeDisabled();
  await expect(title).not.toBeEditable();

  // Enter pressed again and again in the field while saving sends nothing more.
  await title.focus();
  for (let press = 0; press < 3; press += 1) await page.keyboard.press('Enter');
  await received(1);
  await expect(section.getByRole('button', {name:/^저장 요청 2 /})).toHaveCount(0);

  // A failure keeps the entered values for the retry.
  await respond(1, false);
  await expect(failure).toContainText('공지를 저장하지 못했습니다');
  await expect(title).toHaveValue('배포 일정 안내');
  await expect(title).toBeEditable();
  await expect(status).toHaveText('');
  await expect(form).not.toHaveAttribute('aria-busy', 'true');

  // Retrying with repeated Enter sends one more request, and its success is announced once.
  await title.focus();
  for (let press = 0; press < 3; press += 1) await page.keyboard.press('Enter');
  await received(2);
  await expect(queue.nth(1)).toContainText('저장 요청 2 · 배포 일정 안내');
  await expect(failure).toHaveCount(0);
  await respond(2, true);
  await expect(status).toHaveText('공지를 저장했습니다.');
  await expect(status).toBeVisible();
  await expect(section.getByText('공지를 저장했습니다.', {exact:true})).toHaveCount(1);
  await expect(failure).toHaveCount(0);
  await received(2);

  // A response that arrives after reset neither announces nor restores the old save.
  await save.click();
  await received(3);
  await form.getByRole('button', {name:'초기화', exact:true}).click();
  await expect(status).toHaveText('');
  await expect(title).toHaveValue('정기 점검 안내');
  await expect(title).toBeEditable();
  await respond(3, true);
  await expect(status).toHaveText('');
  await expect(failure).toHaveCount(0);
  await expect(title).toHaveValue('정기 점검 안내');

  // A response that arrives after leaving the screen changes nothing when it opens again.
  await save.click();
  await received(4);
  await section.getByRole('button', {name:'저장 화면 닫기', exact:true}).click();
  await expect(form).toHaveCount(0);
  await respond(4, false);
  await section.getByRole('button', {name:'저장 화면 열기', exact:true}).click();
  await expect(status).toHaveText('');
  await expect(failure).toHaveCount(0);
  await expect(title).toHaveValue('정기 점검 안내');
  await expect(save).toBeEnabled();

  expect(errors).toEqual([]);
});
