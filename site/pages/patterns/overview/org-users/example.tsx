import * as React from "react";
import {
  Avatar, Box, Caption, Chip, Grid, Heading, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow, Tree,
  type TreeNode,
} from "@idenflu/idf-ui-react";

type User = { id: string; name: string; team: string; role: string; email: string; active: boolean };

const allTeams = "all";
// Branches open and close; the teams under them select the list.
const organization: TreeNode[] = [
  { value: allTeams, label: "전체 구성원" },
  { value: "product", label: "제품본부", children: [
    { value: "design", label: "프로덕트 디자인팀" },
    { value: "platform", label: "플랫폼 개발팀" },
  ] },
  { value: "operations", label: "운영본부", children: [
    { value: "logistics", label: "물류 운영팀" },
    { value: "support", label: "고객 지원팀" },
  ] },
  { value: "finance", label: "재무팀" },
];
const teamNames: Record<string, string> = {
  [allTeams]: "전체 구성원", design: "프로덕트 디자인팀", platform: "플랫폼 개발팀",
  logistics: "물류 운영팀", support: "고객 지원팀", finance: "재무팀",
};
const users: User[] = [
  { id: "U-01", name: "김민수", team: "design", role: "팀장", email: "minsu@example.com", active: true },
  { id: "U-02", name: "이서연", team: "design", role: "디자이너", email: "seoyeon@example.com", active: true },
  { id: "U-03", name: "박지훈", team: "platform", role: "팀장", email: "jihoon@example.com", active: true },
  { id: "U-04", name: "최유진", team: "platform", role: "개발자", email: "yujin@example.com", active: true },
  { id: "U-05", name: "한도윤", team: "platform", role: "개발자", email: "doyun@example.com", active: false },
  { id: "U-06", name: "정수빈", team: "logistics", role: "팀장", email: "subin@example.com", active: true },
  { id: "U-07", name: "오하준", team: "logistics", role: "운영 담당", email: "hajun@example.com", active: true },
  { id: "U-08", name: "윤지아", team: "support", role: "상담 담당", email: "jia@example.com", active: true },
  { id: "U-09", name: "강태오", team: "finance", role: "회계 담당", email: "taeo@example.com", active: true },
];

export function OrgUsersDemo() {
  const [team, setTeam] = React.useState(allTeams);
  const [expanded, setExpanded] = React.useState(["product", "operations"]);
  const titleId = React.useId();
  const members = users.filter((user) => team === allTeams || user.team === team);

  return (
    // The tree sits beside the list from a medium width and above it on narrow screens.
    <Grid container columns={{ xs: 1, md: 4 }} gap="space-06" alignItems="start" style={{ color: "var(--ids-text)" }}>
      <Box as="section" aria-label="조직도" minWidth={0} padding="var(--ids-space-03)"
        border="1px solid var(--ids-border)" borderRadius="var(--ids-control-radius)">
        <Tree label="부서" items={organization} value={team} onValueChange={setTeam}
          expanded={expanded} onExpandedChange={setExpanded} />
      </Box>

      <Grid size={{ xs: 1, md: 3 }} minWidth={0}>
        <Box as="section" aria-labelledby={titleId} display="grid" gap="var(--ids-space-03)" minWidth={0}>
          <Box display="flex" flexWrap="wrap" alignItems="baseline" justifyContent="space-between" gap="var(--ids-space-01) var(--ids-space-04)">
            <Heading as="h3" size="sm" id={titleId} style={{ margin: 0 }}>{teamNames[team]}</Heading>
            <Caption role="status">{teamNames[team]} 사용자 {members.length}명</Caption>
          </Box>
          <Table scrollLabel="사용자 목록" style={{ minWidth: team === allTeams ? 640 : 520 }}>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">이름</TableHeaderCell>
                {team === allTeams && <TableHeaderCell scope="col">부서</TableHeaderCell>}
                <TableHeaderCell scope="col">직무</TableHeaderCell>
                <TableHeaderCell scope="col">이메일</TableHeaderCell>
                <TableHeaderCell scope="col">상태</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((user) => (
                <TableRow key={user.id}>
                  <TableHeaderCell scope="row">
                    <Box as="span" display="flex" alignItems="center" gap="var(--ids-space-02)" style={{ whiteSpace: "nowrap" }}>
                      <Avatar size="sm" shape="circle" color="neutral" aria-hidden="true">{user.name.slice(0, 1)}</Avatar>
                      {user.name}
                    </Box>
                  </TableHeaderCell>
                  {team === allTeams && <TableCell>{teamNames[user.team]}</TableCell>}
                  <TableCell>{user.role}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Chip color={user.active ? "success" : "neutral"}>{user.active ? "사용 중" : "휴직"}</Chip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      </Grid>
    </Grid>
  );
}
