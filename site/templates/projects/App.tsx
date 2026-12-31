import * as React from "react";
import { Button, Select, useToast } from "@idenflu/idf-ui-react";
import { PanelLeftIcon } from "@idenflu/idf-ui-react/icons";
import { workspace } from "./Workspace";
import { AppFrame, useEnhancedLayout } from "../shared/AppFrame";
import { useExample, useView } from "../shared/hooks";
import { createProjectsApi, type ProjectsApi } from "./api";
import { planUsers } from "./data";
import { ProjectPlanning } from "./ProjectPlanning";
import { createMemoryStorage, planViews, type PlanView } from "./view-settings";

const views = (Object.keys(planViews) as PlanView[]).map((value) => ({ value, label: planViews[value] }));
const roles = { manager: "모든 작업 편집", member: "내 작업만 편집", viewer: "읽기 전용" };
const userOptions = planUsers.map(({ id, name, role }) => ({ value: id, label: `${name} · ${roles[role]}` }));

function Projects({ api, view }: { api: ProjectsApi; view: PlanView }) {
  const toast = useToast();
  const enhanced = useEnhancedLayout();
  // 권한에 따라 달라지는 편집을 볼 수 있게 예제 사용자를 바꿉니다. 실제 앱에서는 로그인한 사람입니다.
  const [userId, setUserId] = React.useState(planUsers[0].id);
  const user = planUsers.find(({ id }) => id === userId) ?? planUsers[0];
  const planApi = React.useMemo(() => api.as(user), [api, user]);
  const [storage] = React.useState(createMemoryStorage);
  return (
    <>
      <ProjectPlanning key={user.id} api={planApi} user={user} storage={storage} titleAs="h1" view={view} layout={enhanced ? workspace : undefined} />
      <section className="prj-example" aria-label="예제 조건">
        <Select className="prj-user" size="sm" label="예제 사용자" options={userOptions} value={userId} onValueChange={setUserId} />
        <Button size="sm" variant="outline" color="secondary" onClick={() => {
          api.contestNext();
          toast.show({ message: "다음에 저장하는 작업을 다른 편집자가 먼저 바꿉니다." });
        }}>동시 수정 만들기</Button>
      </section>
    </>
  );
}

export function App() {
  const [view, setView] = useView<PlanView>(views, useEnhancedLayout() ? "board" : "gantt");
  const { api, key, situations } = useExample(createProjectsApi);
  return (
    <AppFrame mark={<PanelLeftIcon />} service="프로젝트 관리" views={views} view={view} onViewChange={setView} situations={situations}>
      <Projects key={key} api={api} view={view} />
    </AppFrame>
  );
}
