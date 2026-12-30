import * as React from "react";
import {
  Alert, Button, DataGrid, Dialog, DialogActions, DialogContent, DialogTitle, Heading, Select, type DataGridColumn,
} from "@idenflu/idf-ui-react";
import { useFocusFallback } from "../shared/hooks";
import { messageOf, Rejection } from "../shared/server";
import type { Job, Work } from "./api";
import { jobKinds, type Customer, type JobKind } from "./data";
import { EmailDialog } from "./EmailDialog";
import { JobProgress } from "./JobProgress";
import { isActive, titleOf } from "./labels";

const kinds = Object.entries(jobKinds).map(([value, label]) => ({ value, label }));

/** 같은 작업을 이미 처리 중인 거래처는 미리 빼서 같은 안내가 두 번 가지 않게 합니다. */
function StartDialog({ open, jobs, selected, onClose, onStart }: {
  open: boolean; jobs: Job[]; selected: readonly string[]; onClose: () => void; onStart: (kind: JobKind, ids: string[]) => Promise<void>;
}) {
  const [kind, setKind] = React.useState("");
  const [issue, setIssue] = React.useState("");
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const field = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (open) { setKind(""); setIssue(""); setFailure(""); }
  }, [open]);
  const busy = jobs.filter((job) => job.kind === kind && isActive(job)).flatMap((job) => job.items.map((item) => item.customer));
  const targets = selected.filter((id) => !busy.includes(id));
  const skipped = selected.length - targets.length;
  const submit = async () => {
    if (!kind || !targets.length) {
      setIssue(kind ? "선택한 거래처는 모두 이 작업을 처리 중입니다. 다른 작업을 골라주세요." : "보낼 안내를 골라주세요.");
      field.current?.focus();
      return;
    }
    setPending(true);
    setFailure("");
    try {
      await onStart(kind as JobKind, targets);
      onClose();
    } catch (error) {
      setFailure(error instanceof Rejection ? messageOf(error) : "작업을 접수하지 못했습니다. 보낸 안내는 없으므로 다시 시작해도 됩니다.");
    } finally {
      setPending(false);
    }
  };
  return (
    <Dialog open={open} size={440} initialFocusRef={field} onOpenChange={(next) => { if (!next && !pending) onClose(); }}>
      <DialogTitle>안내 보내기</DialogTitle>
      <DialogContent>
        <div className="app-stack">
          <p>선택한 거래처 {selected.length}곳에 이메일을 보냅니다. 보내는 동안 다른 메뉴를 사용할 수 있습니다.</p>
          <Select ref={field} label="보낼 안내" required options={kinds} value={kind} error={issue} readOnly={pending}
            onValueChange={(value) => { setKind(value); setIssue(""); }} />
          {skipped > 0 && targets.length > 0 && <Alert severity="info">같은 안내를 보내고 있는 {skipped}곳은 빼고 {targets.length}곳에 보냅니다.</Alert>}
          {failure && <Alert severity="danger" role="alert">{failure} 선택한 거래처는 그대로 있습니다.</Alert>}
        </div>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onClose}>취소</Button>
        <Button loading={pending} onClick={() => void submit()}>보내기 시작</Button>
      </DialogActions>
    </Dialog>
  );
}

export function Customers({ work, heading, selected, onSelectedChange, blocked, notice, onStart, onSaveEmail, onOpenJob }: {
  work: Work;
  heading: React.RefObject<HTMLHeadingElement | null>;
  selected: string[];
  onSelectedChange: (ids: string[]) => void;
  /** 접수 여부를 모르는 요청이 있어 새 작업을 시작할 수 없습니다. */
  blocked: boolean;
  /** 접수 여부를 확인하는 안내입니다. */
  notice: React.RefObject<HTMLElement | null>;
  /** 접수 여부를 모르면 false를 반환합니다. */
  onStart: (kind: JobKind, ids: string[]) => Promise<boolean>;
  onSaveEmail: (id: string, email: string) => Promise<unknown>;
  onOpenJob: (id: string) => void;
}) {
  const { customers, jobs } = work;
  const [starting, setStarting] = React.useState(false);
  const [editing, setEditing] = React.useState<string | null>(null);
  const keepFocus = useFocusFallback(heading, starting);
  const keepNotice = useFocusFallback(notice, starting);
  const running = jobs.find((job) => job.status === "running");

  const columns: DataGridColumn<Customer>[] = [
    {
      id: "name", header: "거래처", accessor: (row) => row.name, searchAccessor: (row) => `${row.name} ${row.id} ${row.email}`, card: "title", minWidth: 160, flex: 1,
      cell: (row) => <span>{row.name}<span className="app-sub">{row.id}</span></span>,
    },
    { id: "manager", header: "담당자", accessor: (row) => row.manager, minWidth: 100, flex: 1 },
    { id: "email", header: "이메일", accessor: (row) => row.email, minWidth: 230, flex: 2 },
    {
      id: "edit", header: "수정", accessor: () => "", card: "action", width: 120, sortable: false,
      cell: (row) => <Button size="sm" variant="ghost" color="secondary" aria-label={`${row.name} 이메일 수정`} onClick={() => setEditing(row.id)}>이메일 수정</Button>,
    },
  ];
  return (
    <>
      {running && (
        <section className="app-panel job-running" aria-label="처리 중인 작업">
          <strong>{titleOf(running)}</strong>
          <JobProgress job={running} />
          <Button size="sm" variant="outline" color="secondary" onClick={() => onOpenJob(running.id)}>작업 보기</Button>
        </section>
      )}
      <section className="app-stack" aria-labelledby="job-customers-title">
        <Heading as="h2" size="sm" id="job-customers-title" ref={heading} tabIndex={-1}>거래처 {customers.length}곳</Heading>
        <DataGrid label="거래처" rows={customers} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => row.name} searchLabel="거래처나 이메일 검색"
          defaultPageSize={10} pageSizeOptions={[10, 20, 50]} cardBreakpoint={640} showDensityToggle={false}
          selectable showSelectAllResults selectedRowIds={selected} onSelectedRowIdsChange={onSelectedChange}
          selectionActions={<Button disabled={blocked} onClick={() => setStarting(true)}>{selected.length}곳에 보내기</Button>} />
      </section>
      <StartDialog open={starting} jobs={jobs} selected={selected} onClose={() => setStarting(false)}
        onStart={async (kind, ids) => {
          if (await onStart(kind, ids)) keepFocus();
          else keepNotice();
        }} />
      <EmailDialog customer={customers.find((customer) => customer.id === editing) ?? null} onClose={() => setEditing(null)} onSave={onSaveEmail} />
    </>
  );
}
