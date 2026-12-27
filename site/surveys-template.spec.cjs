const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// The surveys template as a standalone screen (?template=surveys).
const both = {tag: ['@mobile']};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const dialog = (page, name) => page.getByRole('dialog', {name});
const title = (page, name) => page.getByRole('heading', {level: 1, name, exact: true});
const section = (page, name) => page.getByRole('heading', {level: 2, name, exact: true});
const field = (scope, name) => scope.getByRole('textbox', {name});
const menu = (page, name) => button(page.getByRole('navigation', {name: '주요 메뉴'}), name).click();
const question = (page, index) => page.locator('.srv-question').nth(index);
const open = async page => {
  await page.goto('/index.html?template=surveys');
  await expect(section(page, '설문 4건')).toBeVisible();
};
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const act = async (page, survey, name) => {
  await button(page, `${survey} 작업`).click();
  await page.getByRole('menuitem', {name, exact: true}).click();
};
const choose = async (page, scope, label, option) => {
  await scope.getByRole('combobox', {name: label}).click();
  await page.getByRole('option', {name: option, exact: typeof option === 'string'}).click();
};
const noOverflow = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
const education = '하반기 직무 교육 만족도', remote = '재택근무 환경 조사';

test('surveys: build a branching survey, publish after a failure, answer it and read the result', both, async ({page}) => {
  await open(page);
  await button(page, '새 설문').click();
  await expect(field(page, /설문 제목/)).toBeFocused();
  await button(page, '게시').click();
  for (const message of ['설문 제목을 입력해주세요.', '질문을 입력해주세요.']) await expect(page.getByText(message)).toBeVisible();
  await expect(page.getByText('선택지를 입력해주세요.')).toHaveCount(2);
  await expect(field(page, /설문 제목/)).toBeFocused();
  await field(page, /설문 제목/).fill('주차장 이용 조사');
  const first = question(page, 0), second = question(page, 1);
  await field(first, /질문/).fill('차로 출근하나요?');
  await field(first, /선택지 1/).fill('예');
  // Enter goes on to a new option, and a removed one hands the focus to its neighbor.
  await field(first, /선택지 1/).press('Enter');
  await expect(field(first, /선택지 2/)).toBeFocused();
  await button(first, '선택지 2 삭제').click();
  await expect(field(first, /선택지 2/)).toBeFocused();
  await field(first, /선택지 2/).fill('예');

  await button(page, '문항 추가').click();
  await expect(field(second, /질문/)).toBeFocused();
  await field(second, /질문/).fill('불편한 점을 적어주세요.');
  await choose(page, second, /답변 유형/, '주관식');
  await choose(page, second, /표시 조건/, /1번 차로/);
  await button(page, '게시').click();
  await expect(first.getByText('같은 선택지가 있습니다.')).toBeVisible();
  await expect(second.getByText('답을 하나 이상 골라주세요.')).toBeVisible();
  await expect(field(first, /선택지 2/)).toBeFocused();
  await field(first, /선택지 2/).fill('아니요');
  await second.getByRole('checkbox', {name: '예', exact: true}).check();
  await expect(second).toContainText('1번에서 ‘예’ 선택 시 표시');

  await situation(page, '다음 저장 실패');
  await button(page, '게시').click();
  const publish = dialog(page, '설문을 게시할까요?');
  await button(publish, '게시').click();
  await expect(publish.getByRole('alert')).toBeVisible();
  await button(publish, '다시 시도').click();
  await expect(button(page, '주차장 이용 조사')).toBeFocused();
  await expect(section(page, '설문 5건')).toBeVisible();

  await act(page, '주차장 이용 조사', '응답하기');
  await page.getByRole('radio', {name: '예', exact: true}).check();
  await button(page, '제출').click();
  await expect(field(page, /불편한 점/)).toBeFocused();
  await expect(page.getByText('답을 입력해주세요.')).toBeVisible();
  await field(page, /불편한 점/).fill('자리가 부족합니다');
  await situation(page, '다음 저장 실패');
  await button(page, '제출').click();
  await expect(page.getByRole('alert').filter({hasText: '입력한 답은 그대로'})).toBeVisible();
  await button(page, '제출').click();
  await expect(section(page, '응답을 제출했습니다')).toBeFocused();
  await button(page, '결과 보기').click();
  await expect(page.getByRole('list', {name: /불편한 점/})).toContainText('자리가 부족합니다');
  await expect(page.getByRole('region', {name: /차로 출근하나요/})).toContainText('1명에게 표시 · 1명 답함');
  await noOverflow(page);
});

test('surveys: moving, retyping and deleting questions keeps conditions repairable', both, async ({page}) => {
  await open(page);
  await button(page, remote).click();
  await expect(title(page, '설문 편집')).toBeVisible();
  await button(page, '2번 문항 위로 옮기기').click();
  // At the end of the list the pressed button is off, so its neighbor on the same question takes over.
  await expect(button(page, '1번 문항 아래로 옮기기')).toBeFocused();
  await expect(question(page, 0)).toContainText('확인 필요');
  await button(page, '미리 응답').click();
  await expect(page.getByText('1번 문항은 표시 조건이 잘못되어 나타나지 않습니다.')).toBeVisible();
  await button(page, '게시').click();
  await expect(question(page, 0).getByRole('combobox', {name: /표시 조건/})).toBeFocused();
  await page.keyboard.press('Escape');
  await button(page, '1번 문항 아래로 옮기기').press('Enter');
  await expect(button(page, '2번 문항 위로 옮기기')).toBeFocused();
  await expect(page.getByText('확인 필요')).toHaveCount(0);

  const condition = '1번에서 ‘1~2일’, ‘3일 이상’ 선택 시 표시';
  await button(page, '1번 문항 삭제').click();
  await expect(button(page, '삭제 되돌리기')).toBeFocused();
  await expect(page.getByText(condition)).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(button(page, /^1\. 일주일에/)).toBeFocused();
  await expect(question(page, 1)).toContainText(condition);

  await situation(page, '다음 저장 실패');
  await field(page, /안내 문구/).fill('5분이면 됩니다.');
  await button(page, '저장').click();
  await expect(page.getByRole('alert').filter({hasText: '입력한 내용은 그대로'})).toBeVisible();
  await menu(page, '결과 분석');
  await button(page, '계속 작성').click();
  await expect(field(page, /안내 문구/)).toHaveValue('5분이면 됩니다.');
  await button(page, '저장').click();
  await expect(page.getByText('저장됨', {exact: true})).toBeVisible();
  await button(page, '목록으로').click();
  await expect(button(page, remote)).toBeFocused();
  await noOverflow(page);
});

test('surveys: a trial answer leaves out hidden questions and is not stored', both, async ({page}) => {
  await open(page);
  await button(page, remote).click();
  await button(page, '미리 응답').click();
  await expect(page.getByRole('checkbox', {name: '모니터'})).toHaveCount(0);
  await page.getByRole('radio', {name: '1~2일'}).check();
  await page.getByRole('checkbox', {name: '모니터'}).check();
  await page.getByRole('radio', {name: '하지 않음'}).check();
  await button(page, '제출 내용 확인').click();
  await expect(section(page, '이렇게 제출됩니다')).toBeFocused();
  await expect(page.getByText('숨겨진 문항의 답 1개는 제출하지 않았습니다.')).toBeVisible();
  await expect(page.getByText('모니터')).toHaveCount(0);
  await button(page, '처음부터 다시 답하기').click();
  await expect(section(page, remote)).toBeFocused();
  // Trying it out is not a change to the survey.
  await button(page, '목록으로').click();
  await expect(button(page, remote)).toBeFocused();
});

test('surveys: a submission counts once, follows its branches and can be analyzed by answer', both, async ({page}) => {
  await open(page);
  await menu(page, '응답하기');
  await page.getByRole('radio', {name: '참석함', exact: true}).check();
  await page.getByRole('radio', {name: '1점'}).check();
  await field(page, /아쉬웠나요/).fill('숨겨질 답');
  await page.getByRole('radio', {name: '참석하지 않음'}).check();
  await expect(field(page, /아쉬웠나요/)).toHaveCount(0);
  await page.getByRole('checkbox', {name: '안내를 받지 못함'}).check();
  await choose(page, page, /답할 설문/, /1월 전사/);
  await button(page, '계속 작성').click();
  await button(page, '제출').click();
  await expect(page.getByText('숨겨진 문항의 답 2개는 제출하지 않았습니다.')).toBeVisible();
  await expect(page.getByText('숨겨질 답')).toHaveCount(0);
  await button(page, '결과 보기').click();
  await expect(page.getByText('49명', {exact: true})).toBeVisible();
  const score = page.getByRole('region', {name: /얼마나 만족/}), regret = page.getByRole('region', {name: /아쉬웠나요/});
  await expect(score).toContainText('조건에 맞지 않은 9명 제외');
  await expect(regret).not.toContainText('숨겨질 답');
  await choose(page, page, /응답자 조건/, /참석했나요/);
  await choose(page, page, /고른 답/, '참석하지 않음');
  await expect(page.getByText('전체 49명 중 18.4%')).toBeVisible();
  await expect(score).toContainText('이 문항에 답한 사람이 없습니다.');
  await choose(page, page, /분석할 설문/, /1월 전사/);
  await expect(section(page, '아직 받은 응답이 없습니다')).toBeVisible();
  await noOverflow(page);
});

test('surveys: closing, reopening, copying and deleting from the list', both, async ({page}) => {
  await open(page);
  await act(page, education, '마감');
  await button(dialog(page, '설문을 마감할까요?'), '마감').click();
  await expect(button(page, `${education} 작업`)).toBeFocused();
  await menu(page, '응답하기');
  await expect(section(page, '1월 전사 모임 참석 조사')).toBeVisible();
  await menu(page, '설문 관리');
  await situation(page, '다음 저장 실패');
  await act(page, education, '응답 다시 받기');
  await button(page.getByRole('alert'), '다시 시도').click();
  await expect(page.getByRole('listitem').filter({hasText: education})).toContainText('진행 중');

  await act(page, education, '복제');
  await expect(field(page, /설문 제목/)).toHaveValue(`${education} 사본`);
  await expect(page.locator('.srv-question')).toHaveCount(5);
  await button(page, '목록으로').click();
  await act(page, `${education} 사본`, '삭제');
  await button(dialog(page, /삭제할까요/), '삭제').click();
  await expect(section(page, '설문 4건')).toBeFocused();
  await noOverflow(page);
});

test('surveys: a survey is edited with the keyboard alone', async ({page}) => {
  await open(page);
  await button(page, remote).focus();
  await page.keyboard.press('Enter');
  await expect(field(page, /설문 제목/)).toBeFocused();
  await button(page, /^1\. 일주일에/).focus();
  await page.keyboard.press('Enter');
  await expect(button(page, /^1\. 일주일에/)).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  await expect(button(page, '1번 문항 아래로 옮기기')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('‘일주일에 며칠 재택근무를 하나요?’ 문항을 2번으로 옮겼습니다.')).toBeAttached();
  await expect(button(page, '2번 문항 위로 옮기기')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, '2번 문항 삭제')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(field(question(page, 1), /질문/)).toBeFocused();
});

test('surveys: loading errors, empty data and axe in each theme', {tag: ['@theme', '@mobile']}, async ({page}) => {
  const audit = async () => {
    const {unexpected, incomplete} = await auditAxe(page);
    expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
    await noOverflow(page);
  };
  await open(page);
  await audit();
  await button(page, remote).click();
  await button(page, /^2\. 집에서/).click();
  await button(page, '문항 추가').click();
  await button(page, '게시').click();
  await expect(page.getByText('질문을 입력해주세요.')).toBeVisible();
  await audit();
  await button(page, '3번 문항 삭제').click();
  await button(page, '미리 응답').click();
  await expect(page.getByRole('radio', {name: '1~2일'})).toBeVisible();
  await audit();
  await button(page, '목록으로').click();
  await menu(page, '결과 분석');
  await expect(page.getByText('48명', {exact: true})).toBeVisible();
  await audit();
  await situation(page, '조회 실패로 다시 열기');
  await button(page, '다시 조회').click();
  await expect(page.getByText('48명', {exact: true})).toBeVisible();
  await situation(page, '데이터 없이 시작');
  await expect(section(page, '집계할 설문이 없습니다')).toBeVisible();
  await audit();
  await button(page, '설문 관리 열기').click();
  await expect(page.getByText('만든 설문이 없습니다')).toBeVisible();
  await menu(page, '응답하기');
  await expect(section(page, '진행 중인 설문이 없습니다')).toBeVisible();
});
