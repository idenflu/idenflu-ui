import * as React from "react";
import { clearFailures, failNext } from "./server";

/**
 * 화면을 열거나 load가 바뀌면 조회합니다. 앞선 요청은 취소하므로 늦게 온 응답이 새 조건의 결과를
 * 덮어쓰지 않습니다. load는 useCallback으로 고정하세요.
 */
export function useLoad<T>(load: (signal: AbortSignal) => Promise<T>): Loaded<T> {
  const [attempt, setAttempt] = React.useState(0);
  const request = React.useMemo(() => ({ load, attempt }), [load, attempt]);
  const [settled, setSettled] = React.useState<{ request: object; data?: T } | null>(null);
  React.useEffect(() => {
    const controller = new AbortController();
    const settle = (data?: T) => {
      if (!controller.signal.aborted) setSettled({ request, data });
    };
    request.load(controller.signal).then(settle, () => settle());
    return () => controller.abort();
  }, [request]);
  const current = settled?.request === request ? settled : null;
  return {
    loading: !current,
    failed: !!current && current.data === undefined,
    data: current?.data,
    reload: () => setAttempt((count) => count + 1),
    replace: (data) => setSettled({ request, data }),
  };
}

export type Loaded<T> = {
  loading: boolean;
  failed: boolean;
  data: T | undefined;
  reload: () => void;
  /** 저장 응답으로 받은 최신 데이터를 다시 조회하지 않고 표시합니다. */
  replace: (data: T) => void;
};

/** 열어 둔 메뉴를 주소의 # 뒤에 적어 새로고침하거나 공유해도 같은 메뉴를 엽니다. */
export function useView<T extends string>(views: readonly { value: T }[], initial: T = views[0].value) {
  // 직접 연 메뉴와 주소의 메뉴가 화면 구성별 시작 메뉴보다 우선합니다.
  const [chosen, setView] = React.useState(
    () => views.find((item) => `#${item.value}` === window.location.hash)?.value,
  );
  const view = chosen ?? initial;
  const open = (next: T) => {
    window.history.replaceState(window.history.state, "", `#${next}`);
    setView(next);
  };
  return [view, open] as const;
}

/** 값을 비워 창을 닫아도 사라지는 동안 내용을 유지하도록 마지막 값을 기억합니다. */
export function useLast<T>(value: T | null) {
  const last = React.useRef(value);
  if (value !== null) last.current = value;
  return last.current;
}

/**
 * 저장하면 누른 버튼이 목록과 함께 사라지는 화면에서 포커스를 target으로 옮깁니다. 반환한 함수를 저장 직후에
 * 부르세요. 창이 닫힌 화면을 표시한 뒤에 실행하고, 창을 연 버튼이 남아 포커스를 돌려받았으면 옮기지 않습니다.
 */
export function useFocusFallback(target: React.RefObject<HTMLElement | null>, dialogOpen = false) {
  const [requested, setRequested] = React.useState(0);
  const handled = React.useRef(0);
  React.useEffect(() => {
    if (dialogOpen || handled.current === requested) return;
    handled.current = requested;
    // 방금 닫은 창 안의 버튼이 잠시 activeElement로 남기도 합니다.
    const { activeElement, body } = document;
    if (!activeElement || activeElement === body || activeElement.closest("dialog:not([open])")) target.current?.focus();
  }, [dialogOpen, requested, target]);
  return React.useCallback(() => setRequested((count) => count + 1), []);
}

/**
 * 날짜 입력은 포커스를 잃을 때 값을 알립니다. 이때 오류 문구를 바로 지우면 누르고 있던 버튼이 움직여 클릭이
 * 빠지므로, 마우스나 손가락을 뗄 때까지 미룹니다. cancel은 미뤄 둔 일을 버립니다.
 */
export function useAfterPress() {
  const pressed = React.useRef(false);
  const queue = React.useRef<(() => void)[]>([]);
  React.useEffect(() => {
    const press = () => { pressed.current = true; };
    // 클릭을 먼저 처리한 뒤 실행합니다.
    const release = () => setTimeout(() => {
      pressed.current = false;
      queue.current.splice(0).forEach((work) => work());
    });
    document.addEventListener("pointerdown", press, true);
    document.addEventListener("pointerup", release, true);
    document.addEventListener("pointercancel", release, true);
    return () => {
      document.removeEventListener("pointerdown", press, true);
      document.removeEventListener("pointerup", release, true);
      document.removeEventListener("pointercancel", release, true);
    };
  }, []);
  return React.useMemo(() => ({
    run: (work: () => void) => { if (pressed.current) queue.current.push(work); else work(); },
    cancel: () => { queue.current = []; },
  }), []);
}

export function useMedia(query: string) {
  const [matches, setMatches] = React.useState(() => window.matchMedia(query).matches);
  React.useEffect(() => {
    const media = window.matchMedia(query);
    const sync = () => setMatches(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, [query]);
  return matches;
}

/** 저장하지 않은 입력이 있을 때 새로고침하거나 탭을 닫으면 브라우저가 한 번 더 확인합니다. */
export function useUnloadGuard(active: boolean) {
  React.useEffect(() => {
    if (!active) return;
    const guard = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [active]);
}

export type Situations = Record<"failRead" | "failWrite" | "showEmpty" | "restore", () => void>;

export type ScreenChange = { view: string } | { situation: keyof Situations };

/**
 * 같은 화면 두 개를 나란히 놓고 비교할 때 메뉴와 예제 상황을 맞추는 연결입니다. 문서의 미리보기만 값을 넣으며,
 * 값이 없는 앱에서는 아무 일도 하지 않습니다.
 */
export const ScreenLink = React.createContext<{
  send: (change: ScreenChange) => void;
  receive: (listener: (change: ScreenChange) => void) => () => void;
} | null>(null);

/** 다른 화면의 변경을 onChange로 받고, 이 화면의 변경을 알리는 함수를 반환합니다. */
export function useScreenLink(onChange: (change: ScreenChange) => void) {
  const link = React.useContext(ScreenLink);
  const latest = React.useRef(onChange);
  React.useEffect(() => { latest.current = onChange; });
  React.useEffect(() => link?.receive((change) => latest.current(change)), [link]);
  return link?.send;
}

/** 예제 데이터와 '예제 상황' 메뉴를 연결합니다. key가 바뀌면 화면을 처음부터 다시 엽니다. */
export function useExample<Api>(create: (empty: boolean) => Api) {
  const [run, setRun] = React.useState(() => ({ key: 0, api: create(false) }));
  const start = (empty: boolean) => {
    clearFailures();
    setRun((current) => ({ key: current.key + 1, api: create(empty) }));
  };
  const situations: Situations = {
    failRead: () => {
      failNext("read");
      setRun((current) => ({ ...current, key: current.key + 1 }));
    },
    failWrite: () => failNext("write"),
    showEmpty: () => start(true),
    restore: () => start(false),
  };
  return { api: run.api, key: run.key, situations };
}
