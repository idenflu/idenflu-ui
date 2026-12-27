export const questionTypes = { single: "하나만 선택", multiple: "여러 개 선택", scale: "5점 척도", text: "주관식" } as const;
export type QuestionType = keyof typeof questionTypes;
export type Option = { id: string; label: string };
/** 앞 문항에서 values 가운데 하나라도 고른 사람에게만 표시합니다. */
export type Condition = { question: string; values: string[] };
export type Question = {
  id: string;
  type: QuestionType;
  title: string;
  required: boolean;
  /** 선택형에서만 사용합니다. 유형을 되돌릴 수 있게 다른 유형으로 바꿔도 지우지 않습니다. */
  options: Option[];
  condition: Condition | null;
};
export type SurveyValues = { title: string; description: string; questions: Question[] };
export type SurveyStatus = "draft" | "open" | "closed";
export type Survey = SurveyValues & { id: string; status: SurveyStatus; updatedAt: string; responses: number };

/** 문항마다 고른 선택지의 id입니다. 척도는 점수, 주관식은 적은 글 하나를 담습니다. */
export type Answers = Record<string, string[]>;
/** key는 한 번의 응답을 구분합니다. 같은 응답을 다시 보내도 두 번 세지 않게 합니다. */
export type Response = { survey: string; key: string; at: string; answers: Answers };

let sequence = 0;
/** 저장하기 전에도 문항과 선택지를 구분할 수 있는 값입니다. */
export const createId = () => `${Date.now().toString(36)}-${(sequence += 1)}`;
export const createOption = (): Option => ({ id: createId(), label: "" });
export const createQuestion = (): Question => ({ id: createId(), type: "single", title: "", required: true, options: [createOption(), createOption()], condition: null });
export const createSurvey = (): SurveyValues => ({ title: "", description: "", questions: [createQuestion()] });

const options = (...labels: string[]): Option[] => labels.map((label, index) => ({ id: `o${index + 1}`, label }));

export const surveys: Omit<Survey, "responses">[] = [
  {
    id: "SV-104", status: "open", updatedAt: "2026-12-21 09:30",
    title: "하반기 직무 교육 만족도", description: "내년 교육 과정을 정하는 데 사용합니다. 3분 정도 걸립니다.",
    questions: [
      { id: "attended", type: "single", title: "하반기 직무 교육에 참석했나요?", required: true, options: options("참석함", "참석하지 않음"), condition: null },
      { id: "score", type: "scale", title: "교육 내용에 얼마나 만족했나요?", required: true, options: [], condition: { question: "attended", values: ["o1"] } },
      { id: "regret", type: "text", title: "어떤 점이 아쉬웠나요?", required: true, options: [], condition: { question: "score", values: ["1", "2"] } },
      { id: "reason", type: "multiple", title: "참석하지 못한 이유를 모두 골라주세요.", required: true, options: options("업무 일정과 겹침", "필요한 주제가 아님", "안내를 받지 못함"), condition: { question: "attended", values: ["o2"] } },
      { id: "topics", type: "multiple", title: "내년에 듣고 싶은 교육을 골라주세요.", required: false, options: options("데이터 분석", "보고서 작성", "협업과 의사소통", "정보 보안"), condition: null },
    ],
  },
  {
    id: "SV-105", status: "open", updatedAt: "2026-12-26 16:10",
    title: "1월 전사 모임 참석 조사", description: "",
    questions: [
      { id: "join", type: "single", title: "1월 15일 전사 모임에 참석하나요?", required: true, options: options("참석", "불참"), condition: null },
      { id: "meal", type: "single", title: "식사는 무엇으로 준비할까요?", required: true, options: options("일반식", "채식"), condition: { question: "join", values: ["o1"] } },
    ],
  },
  {
    id: "SV-106", status: "draft", updatedAt: "2026-12-26 17:45",
    title: "재택근무 환경 조사", description: "",
    questions: [
      { id: "days", type: "single", title: "일주일에 며칠 재택근무를 하나요?", required: true, options: options("하지 않음", "1~2일", "3일 이상"), condition: null },
      { id: "tools", type: "multiple", title: "집에서 일할 때 부족한 장비를 골라주세요.", required: false, options: options("모니터", "의자", "헤드셋"), condition: { question: "days", values: ["o2", "o3"] } },
    ],
  },
  {
    id: "SV-098", status: "closed", updatedAt: "2026-11-28 18:00",
    title: "구내식당 이용 조사", description: "",
    questions: [
      { id: "often", type: "single", title: "구내식당을 얼마나 자주 이용하나요?", required: true, options: options("거의 매일", "일주일에 2~3번", "거의 이용하지 않음"), condition: null },
      { id: "taste", type: "scale", title: "음식의 맛은 어떤가요?", required: true, options: [], condition: { question: "often", values: ["o1", "o2"] } },
      { id: "wish", type: "text", title: "바라는 점을 적어주세요.", required: false, options: [], condition: null },
    ],
  },
];

const pad = (value: number) => String(value).padStart(2, "0");
const scores = ["4", "5", "4", "3", "5", "4", "2", "4", "3", "5", "1", "4"];
const regrets = ["실습 시간이 짧았습니다.", "이미 아는 내용이 많았습니다.", "업무에 쓸 수 있는 예제가 더 필요합니다.", "자료를 미리 받지 못했습니다."];
const topics = [["o1"], ["o1", "o2"], ["o3"], ["o1", "o4"], [], ["o2", "o3"], ["o1", "o3"]];
const reasons = [["o1"], ["o1", "o3"], ["o2"], ["o1"]];
const wishes = ["채소 반찬을 늘려주세요.", "점심시간에 줄이 깁니다.", "메뉴를 미리 알려주세요."];

export const responses: Response[] = [
  ...Array.from({ length: 48 }, (_, index): Response => {
    const attended = index % 6 !== 5, score = scores[index % scores.length];
    return {
      survey: "SV-104", key: `education-${index}`, at: `2026-12-${pad(21 + Math.floor(index / 8))} ${pad(10 + (index % 8))}:20`,
      answers: {
        attended: [attended ? "o1" : "o2"],
        ...(attended ? { score: [score] } : { reason: reasons[Math.floor(index / 6) % reasons.length] }),
        ...(attended && Number(score) <= 2 && { regret: [regrets[Math.floor(index / 4) % regrets.length]] }),
        ...(topics[index % topics.length].length > 0 && { topics: topics[index % topics.length] }),
      },
    };
  }),
  ...Array.from({ length: 30 }, (_, index): Response => {
    const often = ["o1", "o2", "o2", "o3", "o1"][index % 5];
    return {
      survey: "SV-098", key: `cafeteria-${index}`, at: `2026-11-${pad(18 + Math.floor(index / 3))} 12:${pad(10 + (index % 3) * 15)}`,
      answers: {
        often: [often],
        ...(often !== "o3" && { taste: [scores[(index + 3) % scores.length]] }),
        ...(index % 4 === 0 && { wish: [wishes[(index / 4) % wishes.length]] }),
      },
    };
  }),
];
