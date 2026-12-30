import * as React from "react";
import { Accordion, AccordionItem, Box, Button, Caption, Select } from "@idenflu/idf-ui-react";
import { planUsers } from "../../../templates/projects/data";
import { ProjectPlanning } from "../../../templates/projects/ProjectPlanning";
import { browserStorage, createPlanServer, type PlanOutcome } from "./plan-server";

/* 화면은 프로젝트 관리 템플릿과 같은 소스입니다. 여기서는 응답과 편집자를 바꿔 봅니다. 앱에는 ProjectPlanning만 옮깁니다. */
export function ProjectPlanningDemo() {
  const [outcome, setOutcome] = React.useState<PlanOutcome>("normal");
  const [server] = React.useState(() => createPlanServer(() => setOutcome("normal")));
  const [userId, setUserId] = React.useState(planUsers[0].id);
  const [run, setRun] = React.useState(0);
  const user = planUsers.find(({ id }) => id === userId) ?? planUsers[0];
  const api = React.useMemo(() => server.as(user), [server, user]);
  const roles = { manager: "모든 작업 편집", member: "내 작업만 편집", viewer: "읽기 전용" };
  return (
    <Box display="grid" gap="var(--ids-space-05)" gridTemplateColumns="minmax(0, 1fr)" minWidth={0}>
      <ProjectPlanning key={`${user.id}:${run}`} api={api} user={user} storage={browserStorage} />
      <Accordion>
        <AccordionItem title="예제 상황 바꾸기">
          <Box display="grid" gap="var(--ids-space-04)" gridTemplateColumns="minmax(0, 1fr)">
            <Box display="flex" flexWrap="wrap" gap="var(--ids-space-03)">
              <Box flex="1 1 14rem">
                <Select label="로그인한 사용자" value={userId} onValueChange={setUserId} options={planUsers.map(({ id, name, role }) => ({ value: id, label: `${name} · ${roles[role]}` }))} />
              </Box>
              <Box flex="1 1 14rem">
                <Select label="다음 응답" value={outcome} onValueChange={(value) => { server.next = value as PlanOutcome; setOutcome(server.next); }} options={[
                  { value: "normal", label: "정상" }, { value: "saveError", label: "저장 실패" }, { value: "conflict", label: "다른 편집자가 먼저 저장" }, { value: "loadError", label: "조회 실패" },
                ]} />
              </Box>
            </Box>
            <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
              <Button size="sm" variant="outline" color="secondary" onClick={() => void server.rival("PLN-04")}>다른 편집자가 ‘알림 문구 정리’ 수정</Button>
              <Button size="sm" variant="outline" color="secondary" onClick={() => setRun(run + 1)}>다시 조회</Button>
              <Button size="sm" variant="outline" color="secondary" onClick={() => { server.reset([]); setRun(run + 1); }}>빈 프로젝트로 바꾸기</Button>
              <Button size="sm" variant="outline" color="secondary" onClick={() => { server.reset(); setRun(run + 1); }}>예제 데이터 초기화</Button>
            </Box>
            <Caption as="p" style={{ margin: 0 }}>같은 주소를 탭 두 개로 열면 한쪽에서 저장한 내용이 다른 쪽에 바로 표시됩니다. 두 탭에서 같은 작업의 상세를 열고 차례로 저장하면 충돌을 직접 확인할 수 있습니다.</Caption>
          </Box>
        </AccordionItem>
      </Accordion>
    </Box>
  );
}
