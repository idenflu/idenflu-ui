import type { Answers, Option, Question, Response, SurveyStatus, SurveyValues } from "./data";

/** field는 포커스를 옮길 입력의 이름, question은 그 입력이 든 문항입니다. */
export type Issue = { field: string; message: string; question?: string };
export const maxQuestions = 30;
export const maxOptions = 10;

export const statuses = {
  draft: { label: "작성 중", color: "neutral" },
  open: { label: "진행 중", color: "success" },
  closed: { label: "마감", color: "info" },
} as const satisfies Record<SurveyStatus, { label: string; color: string }>;

const scale: Option[] = ["1", "2", "3", "4", "5"].map((id) => ({ id, label: `${id}점` }));
export const titleOf = ({ title }: SurveyValues) => title.trim() || "제목 없는 설문";
export const questionOf = ({ title }: Question) => title.trim() || "질문 없음";
export const hasOptions = ({ type }: Question) => type === "single" || type === "multiple";
/** 고를 수 있는 답입니다. 주관식에는 없습니다. */
export const choicesOf = (question: Question) => (hasOptions(question) ? question.options : question.type === "scale" ? scale : []);
export const labelOf = (question: Question, value: string) => choicesOf(question).find((choice) => choice.id === value)?.label ?? value;

/** 표시 조건이 가리키는 문항입니다. 응답할 때 답을 이미 알아야 하므로 앞에 있는 선택형과 척도만 인정합니다. */
export function sourceOf(questions: Question[], index: number) {
  const { condition } = questions[index];
  return questions.slice(0, index).find((question) => question.id === condition?.question && question.type !== "text");
}

/** 표시 조건을 문장으로 적습니다. 조건이 없으면 undefined입니다. */
export function conditionText(questions: Question[], index: number) {
  const { condition } = questions[index];
  if (!condition) return undefined;
  const source = sourceOf(questions, index);
  if (!source) return "표시 조건을 다시 골라야 합니다.";
  const labels = choicesOf(source).filter(({ id }) => condition.values.includes(id)).map(({ label }) => `‘${label || "빈 선택지"}’`);
  return labels.length ? `${questions.indexOf(source) + 1}번에서 ${labels.join(", ")} 선택 시 표시` : "표시할 답을 아직 고르지 않았습니다.";
}

/** 게시할 수 있는 설문인지 화면 순서대로 확인합니다. 작성 중에는 비어 있어도 저장합니다. */
export function checkSurvey({ title, questions }: SurveyValues): Issue[] {
  const issues: Issue[] = [];
  if (!title.trim()) issues.push({ field: "title", message: "설문 제목을 입력해주세요." });
  if (!questions.length) issues.push({ field: "add", message: "문항을 하나 이상 추가해주세요." });
  questions.forEach((question, index) => {
    const need = (part: string, valid: unknown, message: string) => {
      if (!valid) issues.push({ field: `${question.id}-${part}`, message, question: question.id });
    };
    need("title", question.title.trim(), "질문을 입력해주세요.");
    if (hasOptions(question)) {
      const labels = question.options.map((option) => option.label.trim());
      question.options.forEach((option, position) => {
        need(option.id, labels[position], "선택지를 입력해주세요.");
        if (labels[position]) need(option.id, labels.indexOf(labels[position]) === position, "같은 선택지가 있습니다.");
      });
      need("options", labels.length >= 2, "선택지를 두 개 이상 추가해주세요.");
    }
    if (!question.condition) return;
    const source = sourceOf(questions, index);
    need("condition", source, brokenCondition);
    if (source) need("values", choicesOf(source).some(({ id }) => question.condition?.values.includes(id)), "답을 하나 이상 골라주세요.");
  });
  return issues;
}
export const brokenCondition = "앞에 있는 선택형이나 척도 문항을 골라주세요.";

/**
 * 조건에 맞는 문항과, 저장할 답만 추립니다. 숨긴 문항의 답은 뒤 문항의 조건에도 쓰지 않으므로 이어진 문항까지
 * 함께 숨깁니다. 화면과 서버가 같은 함수를 사용합니다.
 */
export function applyConditions(questions: Question[], answers: Answers) {
  const visible: Question[] = [], recorded: Answers = {};
  questions.forEach((question, index) => {
    const { condition } = question;
    if (condition && !(sourceOf(questions, index) && recorded[condition.question]?.some((value) => condition.values.includes(value)))) return;
    visible.push(question);
    const given = answers[question.id] ?? [];
    const kept = question.type === "text" ? given.slice(0, 1).map((text) => text.trim()).filter(Boolean)
      : choicesOf(question).map(({ id }) => id).filter((id) => given.includes(id)).slice(0, question.type === "multiple" ? undefined : 1);
    if (kept.length) recorded[question.id] = kept;
  });
  return { visible, recorded };
}

/** 표시된 필수 문항에 모두 답했는지 확인합니다. */
export function checkAnswers(questions: Question[], answers: Answers): Issue[] {
  const { visible, recorded } = applyConditions(questions, answers);
  return visible.filter((question) => question.required && !recorded[question.id])
    .map((question) => ({ field: question.id, message: question.type === "text" ? "답을 입력해주세요." : "답을 골라주세요." }));
}

export type Filter = { question: string; value: string } | null;
export type QuestionResult = {
  question: Question;
  /** 문항이 표시된 사람과 그중 답한 사람의 수입니다. 비율은 답한 사람을 기준으로 계산합니다. */
  shown: number;
  answered: number;
  counts: { id: string; label: string; count: number }[];
  average: number | null;
  texts: string[];
};

/** 문항별로 집계합니다. 조건에 맞지 않아 보지 못한 사람은 무응답으로 세지 않습니다. */
export function summarize(questions: Question[], responses: Response[]): QuestionResult[] {
  const sheets = responses.map((response) => applyConditions(questions, response.answers));
  return questions.map((question) => {
    const given = sheets.flatMap(({ recorded }) => (recorded[question.id] ? [recorded[question.id]] : []));
    const values = given.flat();
    return {
      question,
      shown: sheets.filter(({ visible }) => visible.includes(question)).length,
      answered: given.length,
      counts: choicesOf(question).map(({ id, label }) => ({ id, label, count: values.filter((value) => value === id).length })),
      average: question.type === "scale" && values.length ? values.reduce((sum, value) => sum + Number(value), 0) / values.length : null,
      texts: question.type === "text" ? values : [],
    };
  });
}
