import * as React from "react";
import { Select } from "@idenflu/idf-ui-react";
import { AppFrame, PageHead } from "../shared/AppFrame";
import { useExample, useView } from "../shared/hooks";
import { createSearchApi } from "./api";
import { users } from "./data";
import { Search } from "./Search";
import { clearStorage, readUser, writeUser } from "./storage";

const views = [{ value: "tickets", label: "문의" }] as const;

export function App() {
  const [view, setView] = useView<"tickets">(views);
  const { api, key, situations } = useExample(createSearchApi);
  const [user, setUser] = React.useState(readUser);
  const changeUser = (next: string) => {
    writeUser(next);
    setUser(next);
  };
  return (
    <AppFrame service="이음 고객센터" views={views} view={view} onViewChange={setView}
      situations={{
        ...situations,
        showEmpty: () => {
          clearStorage("sessionStorage");
          situations.showEmpty();
        },
        // 저장한 조건은 새로고침해도 남으므로 처음으로 되돌릴 때 함께 지웁니다.
        restore: () => {
          clearStorage("sessionStorage");
          clearStorage("localStorage");
          situations.restore();
        },
      }}>
      <PageHead title="문의 검색" description="조건을 조합해 문의를 찾고, 자주 쓰는 조건은 이름을 붙여 저장합니다.">
        {/* 사용자마다 저장한 조건이 다른 것을 확인하는 예제입니다. 실제 앱에서는 로그인한 사용자를 씁니다. */}
        <Select label="사용자" className="adv-user" options={users} value={user} onValueChange={changeUser} />
      </PageHead>
      <Search key={`${key}-${user}`} api={api} user={user} />
    </AppFrame>
  );
}
