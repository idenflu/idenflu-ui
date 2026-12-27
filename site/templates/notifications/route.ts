import * as React from "react";

export type View = "inbox" | "work";
export type Route = {
  view: View;
  /** 열어 둔 업무의 번호입니다. */
  work: string | null;
  /** 이 업무를 연 알림입니다. 돌아갈 곳을 정합니다. */
  notice: string | null;
};

function read(): Route {
  const [view, work] = window.location.hash.slice(1).split("/");
  return view === "work" ? { view, work: work || null, notice: window.history.state?.notice ?? null } : { view: "inbox", work: null, notice: null };
}

/**
 * 업무마다 주소(#work/<번호>)가 있어 새로고침하거나 공유해도 같은 업무를 열고, 브라우저의 뒤로 가기로도 돌아옵니다.
 * moved는 이 화면에서 이동한 적이 있는지입니다. 처음 연 화면에서는 포커스를 옮기지 않습니다.
 */
export function useRoute() {
  const [current, setCurrent] = React.useState(() => ({ route: read(), moved: false }));
  React.useEffect(() => {
    const sync = () => setCurrent({ route: read(), moved: true });
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  const go = (view: View, work: string | null = null, notice: string | null = null) => {
    const hash = work ? `#${view}/${work}` : `#${view}`;
    if (hash !== window.location.hash) window.history.pushState({ notice }, "", hash);
    setCurrent({ route: { view, work, notice }, moved: true });
  };
  return { ...current, go };
}

/**
 * 목록으로 돌아오면 열었던 항목에서 이어서 봅니다. 메뉴 버튼으로 왔다면 그 버튼의 포커스를 그대로 둡니다.
 * 찾는 항목이 없으면 AppFrame이 본문으로 옮긴 포커스를 유지합니다.
 */
export function useReturn(list: React.RefObject<HTMLElement | null>, id: string | null) {
  const [target] = React.useState(id);
  React.useEffect(() => {
    if (!target) return;
    // DataGrid는 표를 먼저 그리고 너비를 잰 뒤 좁으면 카드로 바꿉니다. 바로 포커스하면 그 버튼이 표와 함께
    // 사라지므로 배치가 정해진 다음 프레임에 옮깁니다.
    const frame = requestAnimationFrame(() => {
      const { activeElement: active, body } = document;
      if (active && active !== body && active.tagName !== "MAIN") return;
      const item = list.current?.querySelector<HTMLElement>(`[data-item="${CSS.escape(target)}"]`);
      if (document.hasFocus()) item?.focus();
      else item?.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, [list, target]);
}
