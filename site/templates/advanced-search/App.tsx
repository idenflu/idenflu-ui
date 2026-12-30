import * as React from "react";
import { AppFrame } from "../shared/AppFrame";
import { useExample, useView } from "../shared/hooks";
import { createSearchApi } from "./api";
import { Detail } from "./Detail";
import { Search } from "./Search";
import { clearStorage, readUser, writeScroll, writeUser } from "./storage";

const views = [{ value: "tickets", label: "문의" }] as const;
const readOpened = () => /^#tickets\/([\w-]+)$/.exec(window.location.hash)?.[1] ?? null;

/**
 * 열어 둔 문의를 주소의 #tickets/<번호>에 적습니다. 브라우저의 뒤로 가기로도 검색 결과로 돌아오고, 새로고침해도 같은
 * 문의를 엽니다. onLeave는 결과를 떠나기 직전에, 스크롤 위치가 바뀌기 전에 부릅니다.
 */
function useOpened(onLeave: () => void) {
  const [state, setState] = React.useState(() => ({ opened: readOpened(), returned: null as string | null }));
  const leave = React.useRef(onLeave);
  React.useEffect(() => { leave.current = onLeave; });
  const show = React.useCallback((opened: string | null) => setState((current) => ({ opened, returned: opened ? null : current.opened })), []);
  React.useEffect(() => {
    // 스크롤은 목록이 직접 되돌립니다.
    const { scrollRestoration } = window.history;
    window.history.scrollRestoration = "manual";
    const sync = () => {
      const opened = readOpened();
      if (opened) leave.current();
      show(opened);
    };
    window.addEventListener("popstate", sync);
    return () => {
      window.history.scrollRestoration = scrollRestoration;
      window.removeEventListener("popstate", sync);
    };
  }, [show]);
  const open = React.useCallback((id: string) => {
    leave.current();
    window.history.pushState({ ...window.history.state, fromResults: true }, "", `#tickets/${id}`);
    show(id);
  }, [show]);
  /** 결과에서 열었으면 뒤로 가고, 주소로 바로 열었으면 결과로 바꿉니다. */
  const close = () => {
    if (window.history.state?.fromResults) return window.history.back();
    window.history.replaceState(window.history.state, "", "#tickets");
    show(null);
  };
  /** 예제 데이터를 바꿀 때 돌아올 문의 없이 결과부터 엽니다. */
  const forget = () => {
    if (readOpened()) window.history.replaceState(null, "", "#tickets");
    setState({ opened: null, returned: null });
  };
  const settle = React.useCallback(() => setState((current) => ({ ...current, returned: null })), []);
  return { ...state, open, close, forget, settle };
}

export function App() {
  const [view, setView] = useView<"tickets">(views);
  const { api, key, situations } = useExample(createSearchApi);
  const [user, setUser] = React.useState(readUser);
  const { opened, returned, open, close, forget, settle } = useOpened(() => writeScroll(user, window.scrollY));
  const changeUser = (next: string) => {
    writeUser(next);
    setUser(next);
  };
  return (
    <AppFrame service="이음 고객센터" views={views} view={view} onViewChange={(next) => (opened ? close() : setView(next))}
      situations={{
        ...situations,
        showEmpty: () => {
          clearStorage("sessionStorage");
          forget();
          situations.showEmpty();
        },
        // 저장한 조건은 새로고침해도 남으므로 처음으로 되돌릴 때 함께 지웁니다.
        restore: () => {
          clearStorage("sessionStorage");
          clearStorage("localStorage");
          forget();
          situations.restore();
        },
      }}>
      <div className="adv-screens">
        {opened && <Detail key={`${key}-${opened}`} api={api} id={opened} onBack={close} />}
        <Search key={`${key}-${user}`} api={api} user={user} onUserChange={changeUser} covered={opened !== null} returned={returned} onReturned={settle} onOpen={open} />
      </div>
    </AppFrame>
  );
}
