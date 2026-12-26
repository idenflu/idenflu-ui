import * as React from "react";
import { Skeleton } from "@idenflu/idf-ui-react";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { useExample, useLoad, useView } from "../shared/hooks";
import { createPermissionsApi, type PermissionsApi } from "./api";
import { Logs } from "./Logs";
import { Roles, type Draft } from "./Roles";

const views = [{ value: "roles", label: "역할" }, { value: "logs", label: "변경 이력" }] as const;
type View = (typeof views)[number]["value"];

function Permissions({ api, view }: { api: PermissionsApi; view: View }) {
  const access = useLoad(api.access);
  // 변경 이력을 보고 돌아와도 저장하지 않은 권한을 이어서 편집합니다.
  const [role, setRole] = React.useState("operator");
  const [draft, setDraft] = React.useState<Draft | null>(null);
  return (
    <>
      <PageHead title={view === "roles" ? "역할과 권한" : "변경 이력"}
        description={view === "roles" ? "역할에 메뉴별 권한을 정하고 구성원을 배정합니다." : "누가 언제 어떤 권한을 바꿨는지 확인합니다."} />
      {access.loading && <Skeleton shape="rounded" height={420} />}
      {access.failed && <LoadError target="역할과 권한을" onRetry={access.reload} />}
      {access.data && (view === "roles"
        ? <Roles api={api} access={access.data} onChange={access.replace} roleId={role} onRoleChange={setRole} draft={draft} onDraftChange={setDraft} />
        : <Logs logs={access.data.logs} />)}
    </>
  );
}

export function App() {
  const [view, setView] = useView<View>(views);
  const { api, key, situations } = useExample(createPermissionsApi);
  return (
    <AppFrame service="모아샵 관리" views={views} view={view} onViewChange={setView} situations={situations}>
      <Permissions key={key} api={api} view={view} />
    </AppFrame>
  );
}
