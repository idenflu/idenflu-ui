import * as React from "react";

function listen(update: () => void) {
  document.addEventListener("preferenceschange", update);
  return () => document.removeEventListener("preferenceschange", update);
}

/** 응용형의 기본 테마는 화면 조정에서 모서리 값만 가져옵니다. */
export const useTemplateRadius = () => React.useSyncExternalStore(listen, () => window.IdenfluPreferences.get().radius);
