import * as React from "react";
import { Alert, Button, Chip, EmptyState, Heading, Segmented } from "@idenflu/idf-ui-react";
import type { Job } from "./api";
import { JobAction, JobProgress } from "./JobProgress";
import { countOf, isActive, statuses, titleOf } from "./labels";

export type Filter = "all" | "active" | "failed";
export type JobHandlers = {
  /** 지금 요청을 보내고 있는 작업입니다. */
  pending: string | null;
  failure: { id: string; message: string } | null;
  onRetry: (job: Job) => void;
  onCancel: (job: Job) => void;
};

const matches: Record<Filter, (job: Job) => boolean> = {
  all: () => true,
  active: isActive,
  failed: (job) => !isActive(job) && countOf(job, "failed") > 0,
};
const labels: Record<Filter, string> = { all: "전체", active: "진행 중", failed: "실패 있음" };

export function JobList({ jobs, filter, onFilterChange, heading, returnTo, onReturned, onOpen, onStart, handlers }: {
  jobs: Job[];
  filter: Filter;
  onFilterChange: (filter: Filter) => void;
  heading: React.RefObject<HTMLHeadingElement | null>;
  /** 상세에서 돌아왔을 때 이어서 볼 작업입니다. */
  returnTo: string | null;
  onReturned: () => void;
  onOpen: (id: string) => void;
  onStart: () => void;
  handlers: JobHandlers;
}) {
  const shown = jobs.filter(matches[filter]);
  const list = React.useRef<HTMLUListElement>(null);
  React.useEffect(() => {
    if (!returnTo) return;
    // 그사이 상태가 바뀌어 지금 필터에 없으면 목록 제목으로 갑니다.
    (list.current?.querySelector<HTMLElement>(`[data-job="${returnTo}"]`) ?? heading.current)?.focus();
    onReturned();
  }, [returnTo, onReturned, heading]);
  return (
    <section className="app-stack" aria-labelledby="job-list-title">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="job-list-title" ref={heading} tabIndex={-1}>{filter === "all" ? "모든 작업" : labels[filter]} {shown.length}건</Heading>
        {jobs.length > 0 && (
          <Segmented label="작업 상태" size="sm" value={filter} onValueChange={(value) => onFilterChange(value as Filter)}
            options={(Object.keys(labels) as Filter[]).map((value) => ({ value, label: `${labels[value]} ${jobs.filter(matches[value]).length}` }))} />
        )}
      </div>
      {shown.length === 0 ? (
        jobs.length === 0
          ? <EmptyState titleAs="p" title="아직 시작한 작업이 없습니다" description="거래처를 골라 안내를 한 번에 보내면 진행 상황이 여기에 나타납니다."
              actions={<Button onClick={onStart}>거래처 고르기</Button>} />
          : <EmptyState titleAs="p" title={filter === "active" ? "진행 중인 작업이 없습니다" : "실패한 항목이 없습니다"}
              actions={<Button variant="outline" color="secondary" onClick={() => { onFilterChange("all"); heading.current?.focus(); }}>모든 작업 보기</Button>} />
      ) : (
        <ul ref={list} className="job-list">
          {shown.map((job) => (
            <li key={job.id}>
              <div className="job-name">
                <Heading as="h3" size="sm">
                  <button type="button" className="app-text-button" data-job={job.id} aria-label={`${titleOf(job)} ${job.id} 상세`} onClick={() => onOpen(job.id)}>{titleOf(job)}</button>
                </Heading>
                <Chip size="sm" color={statuses[job.status].color}>{statuses[job.status].label}</Chip>
                <span className="app-sub">{job.id} · {job.requestedAt} 요청</span>
              </div>
              <JobProgress job={job} />
              <div className="job-action"><JobAction job={job} {...handlers} /></div>
              {handlers.failure?.id === job.id && <Alert className="job-failure" severity="danger" role="alert">{handlers.failure.message}</Alert>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
