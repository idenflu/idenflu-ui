import * as React from "react";
import {
  Avatar, Button, Checkbox, Chip, DataGrid, Dialog, DialogActions, DialogContent, DialogTitle, Heading, SearchSelect, Alert, useToast,
  type DataGridColumn, type DataGridToolbarProps,
} from "@idenflu/idf-ui-react";
import { UserPlusIcon } from "@idenflu/idf-ui-react/icons";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useFocusFallback, useMedia } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { Directory, MembersApi } from "./api";
import { BulkEdit } from "./BulkEdit";
import { roles, statuses, toOptions, workplaces, type Member, type Status } from "./data";
import { MemberDrawer, type MemberTarget } from "./MemberForm";
import { OrganizationTree } from "./OrganizationTree";
import { pathOf, toChoices, withDescendants } from "./tree";

const statusColors = { active: "success", invited: "info", suspended: "neutral" } as const;

// 조직 인원은 목록 제목에 있습니다. 검색이나 필터로 줄었을 때만 결과 건수를 덧붙입니다.
// 건수를 제공하지 않는 이전 패키지에서도 검색과 내보내기는 그대로 표시합니다.
type MemberTools = Pick<DataGridToolbarProps, "tools" | "order"> & { totalCount?: number; filteredCount?: number };
function MemberToolbar({ tools, order, totalCount = 0, filteredCount = 0 }: MemberTools) {
  return (
    <>
      {filteredCount < totalCount && <span className="app-note" role="status">전체 {totalCount}명 중 {filteredCount}명</span>}
      {order.map((key) => <React.Fragment key={key}>{tools[key]}</React.Fragment>)}
    </>
  );
}

function MoveDialog({ api, data, ids, open, onClose, onMoved }: {
  api: MembersApi; data: Directory; ids: readonly string[]; open: boolean; onClose: () => void; onMoved: (data: Directory, name: string) => void;
}) {
  const [organization, setOrganization] = React.useState("");
  const [issue, setIssue] = React.useState("");
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const field = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (open) { setOrganization(""); setIssue(""); setFailure(""); }
  }, [open]);
  const move = async () => {
    if (!organization) {
      setIssue("옮길 조직을 골라주세요.");
      field.current?.focus();
      return;
    }
    setPending(true);
    setFailure("");
    try {
      const next = await api.move(ids, organization);
      onMoved(next, pathOf(next.organizations, organization).pop() ?? "");
      onClose();
    } catch (error) {
      setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  return (
    <Dialog open={open} size={440} initialFocusRef={field} onOpenChange={(next) => { if (!next && !pending) onClose(); }}>
      <DialogTitle>조직 이동</DialogTitle>
      <DialogContent>
        <div className="app-stack">
          <p>선택한 {ids.length}명의 소속을 바꿉니다. 권한은 그대로 유지합니다.</p>
          <SearchSelect ref={field} label="옮길 조직" required options={toChoices(data.organizations)}
            value={organization} error={issue} readOnly={pending} onValueChange={(value) => { setOrganization(value); setIssue(""); }} />
          {failure && <Alert severity="danger" role="alert">{failure}</Alert>}
        </div>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onClose}>취소</Button>
        <Button loading={pending} onClick={() => void move()}>{ids.length}명 이동</Button>
      </DialogActions>
    </Dialog>
  );
}

export function Members({ api, data, onChange }: { api: MembersApi; data: Directory; onChange: (data: Directory) => void }) {
  const toast = useToast();
  const wide = useMedia("(min-width: 861px)");
  const root = data.organizations.find((item) => item.parent === null)!.id;
  const [chosen, setChosen] = React.useState(root);
  // 고른 조직이 삭제되면 최상위 조직으로 돌아갑니다.
  const organization = data.organizations.some((item) => item.id === chosen) ? chosen : root;
  const [nested, setNested] = React.useState(true);
  const [selected, setSelected] = React.useState<string[]>([]);
  const [target, setTarget] = React.useState<MemberTarget | null>(null);
  const [moving, setMoving] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [nextStatus, setNextStatus] = React.useState<Status | null>(null);
  const status = nextStatus ?? "suspended";
  const heading = React.useRef<HTMLHeadingElement>(null);
  const keepFocus = useFocusFallback(heading, moving || editing || nextStatus !== null || target !== null);
  const finish = (next: Directory, message: string) => {
    onChange(next);
    toast.show({ severity: "success", message });
    setSelected([]);
    keepFocus();
  };

  const scope = nested ? withDescendants(data.organizations, organization) : [organization];
  const rows = data.members.filter((member) => scope.includes(member.organization));
  const name = data.organizations.find((item) => item.id === organization)!.name;
  // 트리의 인원도 목록과 같은 기준으로 셉니다.
  const countOf = (id: string) => {
    const ids = nested ? withDescendants(data.organizations, id) : [id];
    return data.members.filter((member) => ids.includes(member.organization)).length;
  };
  // 여러 조직을 오가며 고를 수 있도록 다른 조직의 선택도 유지하고, 몇 명이 목록 밖에 있는지 함께 적습니다.
  const chosenMembers = data.members.filter((member) => selected.includes(member.id));
  const outside = chosenMembers.filter((member) => !rows.includes(member));
  const choose = (ids: string[]) => {
    // 앞선 알림이 화면 아래에 나타나는 버튼을 가리지 않게 닫습니다.
    if (!selected.length) toast.dismiss();
    setSelected([...outside.map((member) => member.id), ...ids]);
  };

  const columns: DataGridColumn<Member>[] = [
    {
      id: "name", header: "이름", accessor: (row) => row.name, searchAccessor: (row) => `${row.name} ${row.email}`, card: "title", minWidth: 230, flex: 2,
      cell: (row) => (
        <span className="mem-person">
          <Avatar size="sm" aria-hidden="true">{row.name.slice(0, 1)}</Avatar>
          <span>
            <button type="button" className="app-text-button" onClick={() => setTarget({ member: row, organization: row.organization })}>{row.name}</button>
            <span className="app-sub">{row.email}</span>
          </span>
        </span>
      ),
    },
    {
      id: "status", header: "상태", accessor: (row) => row.status, sortAccessor: (row) => statuses[row.status], exportAccessor: (row) => statuses[row.status],
      card: "aside", width: 110, filter: "select", filterOptions: toOptions(statuses),
      cell: (row) => <Chip size="sm" color={statusColors[row.status]}>{statuses[row.status]}</Chip>,
    },
    { id: "organization", header: "조직", accessor: (row) => pathOf(data.organizations, row.organization).pop(), minWidth: 120, flex: 1 },
    {
      id: "role", header: "권한", accessor: (row) => row.role, sortAccessor: (row) => roles[row.role], exportAccessor: (row) => roles[row.role],
      minWidth: 120, flex: 1, filter: "select", filterOptions: toOptions(roles), cell: (row) => roles[row.role],
    },
    {
      id: "workplace", header: "근무지", accessor: (row) => row.workplace, sortAccessor: (row) => workplaces[row.workplace], exportAccessor: (row) => workplaces[row.workplace],
      minWidth: 100, flex: 1, filter: "select", filterOptions: toOptions(workplaces), cell: (row) => workplaces[row.workplace],
    },
    { id: "lastSeenAt", header: "마지막 접속", accessor: (row) => row.lastSeenAt, minWidth: 140, flex: 1, cell: (row) => row.lastSeenAt ?? <span className="app-note">접속 전</span> },
  ];

  return (
    <div className="app-split">
      {wide
        ? <OrganizationTree organizations={data.organizations} value={organization} countOf={countOf} onSelect={setChosen} />
        : <SearchSelect label="조직" options={toChoices(data.organizations)} value={organization} onValueChange={setChosen} />}

      <section className="app-stack" aria-labelledby="mem-list">
        <div className="app-section-head">
          <div>
            <Heading as="h2" size="sm" id="mem-list" ref={heading} tabIndex={-1}>{name} {rows.length}명</Heading>
            {organization !== root && <span className="app-sub">{pathOf(data.organizations, organization).join(" / ")}</span>}
          </div>
          <div className="app-row">
            <Checkbox label="하위 조직 포함" checked={nested} onChange={(event) => setNested(event.target.checked)} />
            <Button onClick={() => setTarget({ organization })}><UserPlusIcon />구성원 초대</Button>
          </div>
        </div>
        <DataGrid key={organization} label="구성원" slots={{ toolbar: MemberToolbar }} rows={rows} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => row.name}
          searchLabel="이름이나 이메일 검색" defaultSort={{ columnId: "name", direction: "asc" }} defaultPageSize={10} pageSizeOptions={[10, 20, 50]}
          cardBreakpoint={640} showDensityToggle={false} selectable selectedRowIds={selected} onSelectedRowIdsChange={choose}
          exportable exportFormats={["csv", "xlsx"]} exportFileName={`구성원-${name}`}
          emptyMessage="이 조직에 구성원이 없습니다. 구성원을 초대하거나 다른 조직에서 옮겨 오세요." />
        {chosenMembers.length > 0 && (
          <div className="mem-selection" role="group" aria-label="선택한 구성원">
            <span role="status">
              <strong>{chosenMembers.length}명 선택</strong>
              <span className="app-sub">{outside.length
                ? `이 목록 ${chosenMembers.length - outside.length}명 · 다른 조직 ${outside.length}명(${outside.slice(0, 2).map((member) => member.name).join(", ")}${outside.length > 2 ? ` 외 ${outside.length - 2}명` : ""})`
                : "모두 이 목록에 있습니다."}</span>
            </span>
            <span className="app-row">
              <Button onClick={() => setEditing(true)}>정보 일괄 편집</Button>
              <Button variant="outline" color="secondary" onClick={() => setMoving(true)}>조직 이동</Button>
              {chosenMembers.some((member) => member.status === "suspended")
                && <Button variant="outline" color="secondary" onClick={() => setNextStatus("active")}>이용 재개</Button>}
              {chosenMembers.some((member) => member.status !== "suspended")
                && <Button variant="outline" color="danger" onClick={() => setNextStatus("suspended")}>이용 중지</Button>}
              <Button variant="ghost" color="secondary" onClick={() => { setSelected([]); keepFocus(); }}>모두 해제</Button>
            </span>
          </div>
        )}
      </section>

      <MemberDrawer api={api} data={data} target={target} onSaved={(next) => { onChange(next); keepFocus(); }} onClose={() => setTarget(null)} />
      <BulkEdit api={api} data={data} members={chosenMembers} open={editing} onClose={() => setEditing(false)}
        onSaved={(next, count) => finish(next, `${count}명의 정보를 바꿨습니다.`)} />
      <MoveDialog api={api} data={data} ids={selected} open={moving} onClose={() => setMoving(false)}
        onMoved={(next, moved) => finish(next, `${selected.length}명의 소속을 ${moved} 조직으로 바꿨습니다.`)} />
      <ConfirmAction open={nextStatus !== null} onClose={() => setNextStatus(null)} destructive={status === "suspended"}
        title={status === "suspended" ? "이용을 중지할까요?" : "이용을 재개할까요?"} confirmLabel={status === "suspended" ? "이용 중지" : "이용 재개"}
        onConfirm={async () => finish(await api.setStatus(selected, status), `${selected.length}명의 이용을 ${status === "suspended" ? "중지" : "재개"}했습니다.`)}>
        {chosenMembers.slice(0, 3).map((member) => member.name).join(", ")}{chosenMembers.length > 3 && ` 외 ${chosenMembers.length - 3}명`}
        {status === "suspended" ? " 계정으로 더 이상 로그인할 수 없습니다. 등록한 자료는 그대로 남습니다." : " 계정으로 다시 로그인할 수 있습니다."}
      </ConfirmAction>
    </div>
  );
}
