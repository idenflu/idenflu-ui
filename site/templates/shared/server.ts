/*
 * 예제 서버입니다. 각 화면의 api.ts가 이 함수로 응답을 흉내 냅니다.
 * 실제 앱에서는 api.ts의 함수 안을 fetch 호출로 바꾸고 이 파일은 지웁니다.
 */

type Kind = "read" | "write";
const failures = new Set<Kind>();

/** 다음 조회나 저장 요청 한 번을 실패로 만듭니다. '예제 상황' 메뉴에서 사용합니다. */
export function failNext(kind: Kind) {
  failures.add(kind);
}

/** 예약한 실패를 모두 지웁니다. 데이터를 처음으로 되돌린 뒤의 첫 요청이 앞서 고른 상황 때문에 실패하지 않게 합니다. */
export function clearFailures() {
  failures.clear();
}

/** 서버가 업무 규칙에 따라 거절한 요청입니다. field가 있으면 그 입력 아래에 문구를 표시합니다. */
export class Rejection extends Error {
  constructor(message: string, readonly field?: string) {
    super(message);
  }
}

export function messageOf(error: unknown) {
  return error instanceof Rejection ? error.message : "서버에 연결하지 못했습니다. 잠시 후 다시 시도하세요.";
}

/** 응답은 복사본이므로 화면에서 고쳐도 서버의 데이터가 바뀌지 않습니다. */
export function respond<T>(kind: Kind, work: () => T, signal?: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (failures.delete(kind)) {
        reject(new Error("연결 실패"));
        return;
      }
      try {
        resolve(structuredClone(work()));
      } catch (error) {
        reject(error);
      }
    }, kind === "read" ? 400 : 600);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new Error("요청 취소"));
    }, { once: true });
  });
}
