import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { useExample, useLoad, useView } from "../shared/hooks";
import { Skeleton } from "@idenflu/idf-ui-react";
import { createMembersApi, type MembersApi } from "./api";
import { Members } from "./Members";
import { Organizations } from "./Organizations";

const views = [{ value: "members", label: "구성원" }, { value: "organizations", label: "조직" }] as const;
type View = (typeof views)[number]["value"];

function Directory({ api, view }: { api: MembersApi; view: View }) {
  const directory = useLoad(api.directory);
  return (
    <>
      <PageHead title={view === "members" ? "구성원 관리" : "조직 관리"}
        description={view === "members" ? "조직별 구성원과 이용 권한을 관리합니다." : "조직을 만들고 이름과 구조를 정리합니다."} />
      {directory.loading && <Skeleton shape="rounded" height={420} />}
      {directory.failed && <LoadError target="구성원과 조직을" onRetry={directory.reload} />}
      {directory.data && (view === "members"
        ? <Members api={api} data={directory.data} onChange={directory.replace} />
        : <Organizations api={api} data={directory.data} onChange={directory.replace} />)}
    </>
  );
}

export function App() {
  const [view, setView] = useView<View>(views);
  const { api, key, situations } = useExample(createMembersApi);
  return (
    <AppFrame service="한결 디렉터리" views={views} view={view} onViewChange={setView} situations={situations}>
      <Directory key={key} api={api} view={view} />
    </AppFrame>
  );
}
