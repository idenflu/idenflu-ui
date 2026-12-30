import * as React from "react";
import {
  Alert, AlertDescription, AlertTitle, Button, DropdownMenu, DropdownMenuDivider, DropdownMenuItem, Heading, IconButton,
  LocaleProvider, ToastProvider, useToast,
} from "@idenflu/idf-ui-react";
import { MoonIcon, SlidersIcon, SunIcon } from "@idenflu/idf-ui-react/icons";
import { useScreenLink, type Situations } from "./hooks";
import { useTheme } from "./theme";

/** 예제 데이터의 상태를 바꾸는 메뉴입니다. 실제 앱에서는 지웁니다. */
function SituationMenu({ situations }: { situations: Situations }) {
  const toast = useToast();
  const run = (name: keyof Situations) => {
    situations[name]();
    if (name === "failWrite") toast.show({ message: "다음에 저장하거나 처리하는 요청이 한 번 실패합니다." });
  };
  const send = useScreenLink((change) => { if ("situation" in change) run(change.situation); });
  return (
    <DropdownMenu label="예제 상황" placement="bottom-end"
      trigger={<Button variant="outline" color="secondary" size="sm"><SlidersIcon />예제 상황</Button>}
      onSelect={(value) => {
        const situation = value as keyof Situations;
        run(situation);
        send?.({ situation });
      }}>
      <DropdownMenuItem value="failRead">조회 실패로 다시 열기</DropdownMenuItem>
      <DropdownMenuItem value="failWrite">다음 저장 실패</DropdownMenuItem>
      <DropdownMenuItem value="showEmpty">데이터 없이 시작</DropdownMenuItem>
      <DropdownMenuDivider />
      <DropdownMenuItem value="restore">처음 데이터로 되돌리기</DropdownMenuItem>
    </DropdownMenu>
  );
}

/** 내려받은 프로젝트는 index.html에서, 미리보기는 문서에서 화면 구성을 고릅니다. */
export const EnhancedLayout = React.createContext(typeof document !== "undefined" && document.documentElement.dataset.layout === "enhanced");
export const useEnhancedLayout = () => React.useContext(EnhancedLayout);

/** 상단 메뉴, 본문과 알림 영역을 갖춘 앱 틀입니다. */
export function AppFrame<T extends string>({ service, mark, views, view, onViewChange, situations, surfaces, children }: {
  service: string;
  mark?: React.ReactNode;
  views: readonly { value: T; label: string }[];
  view: T;
  onViewChange: (view: T) => void;
  situations: Situations;
  /** html의 data-surface-style에 맞춰 바탕과 패널을 구분합니다. 패널로 표시할 영역에는 app-surface를 지정합니다. */
  surfaces?: boolean;
  children: React.ReactNode;
}) {
  const enhanced = useEnhancedLayout();
  const [theme, setTheme] = useTheme();
  const main = React.useRef<HTMLElement>(null);
  const send = useScreenLink((change) => {
    const next = "view" in change && views.find((item) => item.value === change.view);
    if (next && next.value !== view) onViewChange(next.value);
  });
  // 본문의 버튼으로 메뉴를 옮기면 그 버튼이 사라집니다. 이때만 새 본문에서 이어서 탐색하게 합니다.
  // 사용자가 다른 창이나 프레임에 있으면 그곳의 포커스를 가져오지 않습니다.
  const opened = React.useRef(view);
  React.useEffect(() => {
    if (opened.current === view) return;
    opened.current = view;
    send?.({ view });
    if (document.hasFocus() && (!document.activeElement || document.activeElement === document.body)) main.current?.focus();
  }, [view, send]);
  return (
    <LocaleProvider locale="ko">
      <ToastProvider>
        <div className={`app-frame${surfaces ? " app-surfaces" : ""}${enhanced ? " app-enhanced" : ""}`}>
          <button type="button" className="app-skip" onClick={() => main.current?.focus()}>본문 바로가기</button>
          <header className="app-header">
            <strong className="app-service">{enhanced && mark && <span className="app-mark" aria-hidden="true">{mark}</span>}{service}</strong>
            <nav className="app-nav" aria-label="주요 메뉴">
              {views.map((item) => (
                <button key={item.value} type="button" className="app-nav-item"
                  aria-current={item.value === view ? "page" : undefined} onClick={() => onViewChange(item.value)}>
                  {item.label}
                </button>
              ))}
            </nav>
            <div className="app-tools">
              <SituationMenu situations={situations} />
              <IconButton variant="ghost" color="secondary" size="sm" label={theme === "dark" ? "라이트 테마로 바꾸기" : "다크 테마로 바꾸기"}
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
                {theme === "dark" ? <SunIcon /> : <MoonIcon />}
              </IconButton>
            </div>
          </header>
          <main ref={main} className="app-main" tabIndex={-1}>{children}</main>
        </div>
      </ToastProvider>
    </LocaleProvider>
  );
}

export function PageHead({ title, description, children }: { title: string; description: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="app-page-head">
      <div>
        <Heading as="h1" size="lg">{title}</Heading>
        <p className="app-note">{description}</p>
      </div>
      {children && <div className="app-row">{children}</div>}
    </div>
  );
}

export function LoadError({ target, onRetry }: { target: string; onRetry: () => void }) {
  return (
    <Alert severity="danger" role="alert" action={<Button size="sm" variant="outline" color="secondary" onClick={onRetry}>다시 조회</Button>}>
      <AlertTitle>{target} 불러오지 못했습니다</AlertTitle>
      <AlertDescription>네트워크 연결을 확인한 뒤 다시 조회하세요.</AlertDescription>
    </Alert>
  );
}
