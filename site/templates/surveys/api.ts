import { now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { responses as sampleResponses, surveys as sampleSurveys, type Answers, type Response, type Survey, type SurveyStatus, type SurveyValues } from "./data";
import { applyConditions, checkAnswers, checkSurvey, summarize, titleOf, type Filter } from "./rules";

/** 화면이 사용하는 요청 목록입니다. 저장하면 최신 설문 목록을 함께 반환합니다. */
export function createSurveysApi(empty: boolean) {
  let surveys: Omit<Survey, "responses">[] = empty ? [] : structuredClone(sampleSurveys);
  let responses: Response[] = empty ? [] : structuredClone(sampleResponses);
  let sequence = 106;

  const list = (): Survey[] => surveys.map((survey) => ({ ...survey, responses: responses.filter((item) => item.survey === survey.id).length }));
  const find = (id: string) => {
    const survey = surveys.find((item) => item.id === id);
    if (!survey) throw new Rejection("삭제된 설문입니다. 목록을 다시 조회해주세요.");
    return survey;
  };
  const put = (survey: Omit<Survey, "responses">) => {
    surveys = [survey, ...surveys.filter((item) => item.id !== survey.id)];
    return { surveys: list(), id: survey.id };
  };
  /** 응답을 받기 시작한 뒤 문항이 바뀌면 앞선 응답과 함께 집계할 수 없으므로 작성 중인 설문만 고칩니다. */
  const write = (id: string | null, { title, description, questions }: SurveyValues, status: SurveyStatus) => {
    if (id && find(id).status !== "draft") throw new Rejection("이미 게시한 설문은 고칠 수 없습니다. 복제해서 새 설문을 만들어주세요.");
    return put({ id: id ?? `SV-${(sequence += 1)}`, title: title.trim(), description: description.trim(), questions: structuredClone(questions), status, updatedAt: now() });
  };

  return {
    list: (signal: AbortSignal) => respond("read", list, signal),

    /** 비어 있는 값이 있어도 저장합니다. */
    save: (id: string | null, values: SurveyValues) => respond("write", () => write(id, values, "draft")),

    /** 저장과 게시를 한 요청으로 처리해 하나만 성공하는 일을 막습니다. */
    publish: (id: string | null, values: SurveyValues) => respond("write", () => {
      const [issue] = checkSurvey(values);
      if (issue) throw new Rejection(issue.message, issue.field);
      return write(id, values, "open");
    }),

    /** 문항과 조건을 그대로 옮긴 새 설문을 만듭니다. 응답은 옮기지 않습니다. */
    duplicate: (id: string) => respond("write", () => {
      const source = find(id);
      return write(null, { ...source, title: `${titleOf(source)} 사본` }, "draft");
    }),

    setStatus: (id: string, status: "open" | "closed") => respond("write", () => {
      const survey = find(id);
      if (survey.status === "draft") throw new Rejection("아직 게시하지 않은 설문입니다.");
      surveys = surveys.map((item) => (item === survey ? { ...survey, status, updatedAt: now() } : item));
      return list();
    }),

    removeDraft: (id: string) => respond("write", () => {
      surveys = surveys.filter((item) => item.id !== id || item.status !== "draft");
      return list();
    }),

    /** 실제로 저장한 답을 돌려줍니다. 숨긴 문항의 답은 화면이 보내더라도 저장하지 않습니다. */
    submit: (id: string, key: string, answers: Answers) => respond("write", () => {
      const { status, questions } = find(id);
      const { recorded } = applyConditions(questions, answers);
      if (responses.some((item) => item.key === key)) return { surveys: list(), answers: recorded };
      if (status !== "open") throw new Rejection("마감된 설문이라 응답을 받지 않습니다.");
      const [issue] = checkAnswers(questions, answers);
      if (issue) throw new Rejection(issue.message, issue.field);
      responses = [...responses, { survey: id, key, at: now(), answers: recorded }];
      return { surveys: list(), answers: recorded };
    }),

    results: (id: string, filter: Filter, signal: AbortSignal) => respond("read", () => {
      const { questions } = find(id);
      const all = responses.filter((item) => item.survey === id);
      const matched = filter ? all.filter((item) => item.answers[filter.question]?.includes(filter.value)) : all;
      return { total: all.length, matched: matched.length, latest: all.map((item) => item.at).sort().reverse()[0] ?? null, questions: summarize(questions, matched) };
    }, signal),
  };
}

export type SurveysApi = ReturnType<typeof createSurveysApi>;
