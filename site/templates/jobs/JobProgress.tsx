import { Button, Progress } from "@idenflu/idf-ui-react";
import type { Job } from "./api";
import { countOf, isActive, titleOf } from "./labels";

/** 진행 중에는 막대와 처리한 수를, 끝난 뒤에는 결과별 수를 표시합니다. */
export function JobProgress({ job }: { job: Job }) {
  const total = job.items.length, waiting = countOf(job, "waiting"), failed = countOf(job, "failed"), cancelled = countOf(job, "cancelled");
  if (!isActive(job)) return (
    <p className="job-count app-number">
      완료 {countOf(job, "done")}{failed > 0 && ` · 실패 ${failed}`}{cancelled > 0 && ` · 보내지 않음 ${cancelled}`}
    </p>
  );
  return (
    <div className="job-progress">
      <Progress aria-label={`${titleOf(job)} ${job.id} 진행률`} max={total} value={total - waiting} />
      <p className="job-count app-number">
        {total}곳 중 {total - waiting}곳 처리{failed > 0 && ` · 실패 ${failed}`}{job.ahead > 0 && ` · 앞선 작업 ${job.ahead}개`}
      </p>
    </div>
  );
}

/** 지금 할 수 있는 처리 하나만 표시합니다. key가 달라 버튼이 바뀌면 포커스를 이어받지 않습니다. */
export function JobAction({ job, pending, onRetry, onCancel }: { job: Job; pending: string | null; onRetry: (job: Job) => void; onCancel: (job: Job) => void }) {
  const failed = countOf(job, "failed");
  if (isActive(job)) return (
    <Button key="cancel" variant="outline" color="secondary" disabled={pending !== null} aria-label={`${titleOf(job)} ${job.id} 작업 취소`} onClick={() => onCancel(job)}>작업 취소</Button>
  );
  return failed > 0 && (
    <Button key="retry" variant="outline" loading={pending === job.id} disabled={pending !== null} aria-label={`${titleOf(job)} ${job.id} 실패한 ${failed}곳 다시 시도`}
      onClick={() => onRetry(job)}>실패한 {failed}곳 다시 시도</Button>
  );
}
