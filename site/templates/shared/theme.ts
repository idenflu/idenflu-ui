import * as React from "react";

type Theme = "light" | "dark";
// index.html이 첫 화면을 그리기 전에 같은 이름의 값을 읽습니다.
const themeKey = "idenflu-ui-theme";

function subscribe(update: () => void) {
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}
const read = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

/** html의 data-theme을 읽고 바꿉니다. 고른 테마는 이 브라우저에 저장합니다. */
export function useTheme() {
  const theme = React.useSyncExternalStore(subscribe, read, () => "light" as Theme);
  const change = (next: Theme) => {
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    try {
      localStorage.setItem(themeKey, next);
    } catch {
      // 저장할 수 없어도 이 화면에는 적용합니다.
    }
  };
  return [theme, change] as const;
}
