import { users } from "./data";
import { isQuery, isReady, type Query } from "./query";

type Area = "localStorage" | "sessionStorage";
const prefix = "idenflu-template-advanced-search:";

/** 저장한 값이 없거나 읽을 수 없으면 null입니다. */
export function readJson(area: Area, key: string): unknown {
  try {
    return JSON.parse(window[area].getItem(prefix + key) ?? "null");
  } catch {
    return null;
  }
}

/** 저장 공간이 없거나 브라우저가 막으면 오류를 던집니다. */
export const writeJson = (area: Area, key: string, value: unknown) => window[area].setItem(prefix + key, JSON.stringify(value));

export function clearStorage(area: Area) {
  try {
    for (const key of Object.keys(window[area])) if (key.startsWith(prefix)) window[area].removeItem(key);
  } catch {
    // 저장소를 쓸 수 없으면 지울 값도 없습니다.
  }
}

/** 작성 중인 조건, 결과에 적용한 조건과 불러온 저장 조건입니다. 새로고침한 같은 탭에서 이어서 씁니다. */
export type Session = { draft: Query; applied: Query; savedId: string | null };

export function readSession(user: string): Session | null {
  const { draft, applied, savedId } = (readJson("sessionStorage", `${user}:session`) ?? {}) as Partial<Session>;
  if (!isQuery(applied) || !isReady(applied)) return null;
  return { draft: isQuery(draft) ? draft : applied, applied, savedId: typeof savedId === "string" ? savedId : null };
}

const writeQuietly = (key: string, value: unknown) => {
  try {
    writeJson("sessionStorage", key, value);
  } catch {
    // 새로고침 뒤에 이어 쓰지 못할 뿐, 지금 검색에는 영향이 없습니다.
  }
};
export const writeSession = (user: string, session: Session) => writeQuietly(`${user}:session`, session);

export const readUser = () => {
  const user = readJson("sessionStorage", "user");
  return users.find((item) => item.value === user)?.value ?? users[0].value;
};
export const writeUser = (user: string) => writeQuietly("user", user);
