import * as React from "react";
import { Link } from "@idenflu/idf-ui-react";
import { whenIdle } from "../../../components/when-idle";
import { documentHref } from "../../../document-routes";

// Kept after the first visit, so coming back to this page shows the screen at once.
let loaded: React.ComponentType | null = null;

/**
 * A working screen made of the public components. Its chart and table load after the page has
 * been shown, so this module must not import order-screen statically.
 */
export function LiveScreen() {
  const [Screen, setScreen] = React.useState<React.ComponentType | null>(() => loaded);
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => {
    if (loaded) return;
    let active = true;
    const cancel = whenIdle(() => {
      import("./order-screen").then(({ OrderScreen }) => {
        loaded = OrderScreen;
        if (active) setScreen(() => OrderScreen);
      }).catch(() => { if (active) setFailed(true); });
    });
    return () => {
      active = false;
      cancel();
    };
  }, []);
  return (
    <section className="overview-live" aria-labelledby="overview-live-title">
      <header>
        <h2 id="overview-live-title">실제 업무 화면</h2>
        <p>Idenflu UI의 공개 컴포넌트로 만든 주문 화면입니다. 기간과 상태를 바꾸고 주문을 출고해 보세요.</p>
        <Link href={documentHref("templates")}>템플릿 전체 보기</Link>
      </header>
      <div className="overview-live-stage" aria-busy={(!Screen && !failed) || undefined}>
        {["start start", "start end", "end start", "end end"].map((corner) => <i key={corner} data-corner={corner} aria-hidden="true" />)}
        {Screen ? <Screen /> : (
          <div className="overview-window overview-window-pending">
            {failed
              ? <p role="alert">주문 화면을 불러오지 못했습니다. <button type="button" onClick={() => location.reload()}>새로고침</button></p>
              : <p>주문 화면을 불러오는 중입니다.</p>}
          </div>
        )}
      </div>
    </section>
  );
}
