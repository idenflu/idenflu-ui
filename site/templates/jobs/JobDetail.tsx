import * as React from "react";
import { Alert, AlertDescription, AlertTitle, Button, Chip, DataGrid, Heading, Segmented, type DataGridColumn } from "@idenflu/idf-ui-react";
import { ArrowLeftIcon } from "@idenflu/idf-ui-react/icons";
import type { Job } from "./api";
import { itemStates, type Customer, type JobItem } from "./data";
import { EmailDialog } from "./EmailDialog";
import type { JobHandlers } from "./JobList";
import { JobAction, JobProgress } from "./JobProgress";
import { countOf, customerOf, isActive, itemColors, statuses, titleOf } from "./labels";

export function JobDetail({ job, customers, heading, onBack, onSaveEmail, handlers }: {
  job: Job;
  customers: Customer[];
  heading: React.RefObject<HTMLHeadingElement | null>;
  onBack: () => void;
  onSaveEmail: (id: string, email: string) => Promise<unknown>;
  handlers: JobHandlers;
}) {
  const active = isActive(job), failed = countOf(job, "failed");
  // 끝난 작업에 실패가 있으면 고칠 곳부터 보여 줍니다. 처리가 다시 시작되면 전체로 돌아갑니다.
  const [failedOnly, setFailedOnly] = React.useState(!active && failed > 0);
  const [editing, setEditing] = React.useState<string | null>(null);
  React.useEffect(() => heading.current?.focus(), [heading, job.id]);
  React.useEffect(() => { if (active) setFailedOnly(false); }, [active]);

  const nameOf = (item: JobItem) => customerOf(customers, item.customer).name;
  const emailOf = (item: JobItem) => customerOf(customers, item.customer).email;
  const wrong = (item: JobItem) => item.state === "failed" && item.reason === "address" && item.email === emailOf(item);
  const resultOf = (item: JobItem) => {
    if (item.state === "done") return item.attempts > 1 ? `${item.attempts}번째 시도에서 보냈습니다` : "보냈습니다";
    if (item.state !== "failed") return item.state === "waiting" ? "순서를 기다립니다" : "작업을 취소해 보내지 않았습니다";
    if (item.reason === "server") return "메일 서버가 응답하지 않았습니다";
    return wrong(item) ? "받는 사람을 찾을 수 없습니다" : "주소를 고쳤습니다. 다시 시도하세요";
  };
  const unresolved = job.items.filter(wrong).length;
  const columns: DataGridColumn<JobItem>[] = [
    {
      id: "customer", header: "거래처", accessor: nameOf, searchAccessor: (row) => `${nameOf(row)} ${emailOf(row)}`, card: "title", minWidth: 200, flex: 2,
      cell: (row) => <span className="job-customer">{nameOf(row)}<span className="app-sub">{emailOf(row)}</span></span>,
    },
    {
      id: "state", header: "상태", accessor: (row) => itemStates[row.state], card: "aside", width: 120,
      cell: (row) => <Chip size="sm" color={itemColors[row.state]}>{itemStates[row.state]}</Chip>,
    },
    { id: "result", header: "결과", accessor: resultOf, minWidth: 230, flex: 2 },
    { id: "at", header: "처리 시각", accessor: (row) => row.at, minWidth: 150, flex: 1, cell: (row) => row.at ?? "-" },
    {
      id: "edit", header: "수정", accessor: () => "", card: "action", width: 120, sortable: false, exportable: false,
      cell: (row) => row.state === "failed" && row.reason === "address" && (
        <Button size="sm" variant="outline" color="secondary" aria-label={`${nameOf(row)} 이메일 수정`} onClick={() => setEditing(row.customer)}>이메일 수정</Button>
      ),
    },
  ];
  return (
    <>
      <div className="app-stack">
        <Button className="job-back" size="sm" variant="ghost" color="secondary" onClick={onBack}><ArrowLeftIcon />작업 목록</Button>
        <div className="app-page-head">
          <div>
            <div className="app-row">
              <Heading as="h1" size="lg" ref={heading} tabIndex={-1}>{titleOf(job)}</Heading>
              <Chip size="sm" color={statuses[job.status].color}>{statuses[job.status].label}</Chip>
            </div>
            <p className="app-note">{job.id} · {job.requestedAt} 요청{job.finishedAt && ` · ${job.finishedAt} 종료`}</p>
          </div>
          <JobAction job={job} {...handlers} />
        </div>
      </div>
      {handlers.failure?.id === job.id && <Alert severity="danger" role="alert">{handlers.failure.message}</Alert>}
      <JobProgress job={job} />
      {!active && failed > 0 && (
        <Alert severity="warning">
          <AlertTitle>{failed}곳에 보내지 못했습니다</AlertTitle>
          <AlertDescription>
            {unresolved > 0 ? `${unresolved}곳은 이메일을 고쳐야 합니다. 고친 뒤 다시 시도하면 실패한 곳에만 보냅니다.` : "다시 시도하면 실패한 곳에만 보냅니다."}
          </AlertDescription>
        </Alert>
      )}
      <div className="app-stack">
        <div className="app-section-head">
          <Heading as="h2" size="sm">거래처별 결과</Heading>
          {failed > 0 && (
            <Segmented label="결과 범위" size="sm" value={failedOnly ? "failed" : "all"} onValueChange={(value) => setFailedOnly(value === "failed")}
              options={[{ value: "all", label: `전체 ${job.items.length}` }, { value: "failed", label: `실패 ${failed}` }]} />
          )}
        </div>
        <DataGrid key={String(failedOnly)} label="거래처별 결과" rows={failedOnly ? job.items.filter((item) => item.state === "failed") : job.items} columns={columns}
          getRowId={(row) => row.customer} getRowLabel={nameOf} searchLabel="거래처나 이메일 검색" defaultPageSize={10} pageSizeOptions={[10, 20, 50]}
          cardBreakpoint={640} showDensityToggle={false} exportable exportFileName={`${titleOf(job)}-${job.id}`} />
      </div>
      <EmailDialog customer={editing === null ? null : customerOf(customers, editing)} onClose={() => setEditing(null)} onSave={onSaveEmail} />
    </>
  );
}
