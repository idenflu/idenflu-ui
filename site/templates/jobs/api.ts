import { now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { customers as sampleCustomers, jobs as sampleJobs, type Customer, type JobItem, type JobKind, type JobRecord } from "./data";

export type JobStatus = "queued" | "running" | "done" | "failed" | "cancelled";
/** ahead는 먼저 처리할 작업의 수입니다. */
export type Job = JobRecord & { status: JobStatus; ahead: number };
export type Work = { jobs: Job[]; customers: Customer[] };

/** 한 곳에 보내는 데 걸리는 시간(ms)입니다. */
const pace = 400;

/**
 * 작업은 서버에서 요청한 순서대로 하나씩 처리합니다. 예제 서버는 요청을 받을 때마다 그동안 지난 시간만큼
 * 처리한 것으로 계산하므로 다른 메뉴를 보고 있어도 작업이 계속됩니다.
 */
export function createJobsApi(empty: boolean) {
  let customers: Customer[] = structuredClone(sampleCustomers);
  const jobs: JobRecord[] = empty ? [] : structuredClone(sampleJobs);
  const queue = jobs.filter((job) => !job.finishedAt).map((job) => job.id).reverse();
  let sequence = 2405;
  let worked = Date.now();

  const find = (id: string) => {
    const job = jobs.find((item) => item.id === id);
    if (!job) throw new Rejection("작업을 찾을 수 없습니다. 목록을 다시 조회하세요.");
    return job;
  };
  const waits = (item: JobItem) => item.state === "waiting";

  const send = (item: JobItem) => {
    const index = customers.findIndex((customer) => customer.id === item.customer);
    const { email } = customers[index];
    // 일부 거래처는 처음 보낼 때 메일 서버가 응답하지 않습니다.
    const reason = email.endsWith(".exmaple") ? "address" : index % 12 === 9 && item.attempts === 0 ? "server" : undefined;
    Object.assign(item, { state: reason ? "failed" : "done", reason, email, at: now(), attempts: item.attempts + 1 });
  };
  const advance = () => {
    const time = Date.now();
    while (queue.length && time - worked >= pace) {
      worked += pace;
      const job = find(queue[0]);
      send(job.items.find(waits)!);
      if (!job.items.some(waits)) {
        job.finishedAt = now();
        queue.shift();
      }
    }
    if (!queue.length) worked = time;
  };

  const statusOf = (job: JobRecord): JobStatus => {
    const turn = queue.indexOf(job.id);
    if (turn >= 0) return turn === 0 ? "running" : "queued";
    if (job.items.some((item) => item.state === "cancelled")) return "cancelled";
    return job.items.some((item) => item.state === "failed") ? "failed" : "done";
  };
  const work = (): Work => ({
    customers, jobs: jobs.map((job) => ({ ...job, status: statusOf(job), ahead: Math.max(0, queue.indexOf(job.id)) })),
  });
  const request = (kind: "read" | "write", change?: () => void, signal?: AbortSignal) => respond(kind, () => {
    advance();
    change?.();
    return work();
  }, signal);

  return {
    work: (signal: AbortSignal) => request("read", undefined, signal),

    /** 같은 안내가 두 번 가지 않도록, 같은 종류의 작업이 끝나지 않은 거래처는 받지 않습니다. */
    start: (kind: JobKind, ids: readonly string[]) => request("write", () => {
      const busy = jobs.filter((job) => job.kind === kind && queue.includes(job.id)).flatMap((job) => job.items.map((item) => item.customer));
      if (ids.some((id) => busy.includes(id))) throw new Rejection("같은 작업을 처리 중인 거래처가 있습니다. 작업이 끝난 뒤 다시 시작하세요.");
      const id = `J-${(sequence += 1)}`;
      jobs.unshift({ id, kind, requestedAt: now(), items: ids.map((customer) => ({ customer, state: "waiting", attempts: 0 })) });
      queue.push(id);
    }),

    /** 이미 보낸 곳은 되돌리지 않고 남은 곳만 멈춥니다. 먼저 끝난 작업이면 아무것도 바꾸지 않습니다. */
    cancel: (id: string) => request("write", () => {
      const job = find(id);
      if (!queue.includes(id)) return;
      for (const item of job.items.filter(waits)) item.state = "cancelled";
      job.finishedAt = now();
      queue.splice(queue.indexOf(id), 1);
    }),

    /** 실패한 곳만 다시 보냅니다. 완료한 곳에는 다시 보내지 않습니다. */
    retry: (id: string) => request("write", () => {
      const job = find(id);
      const failed = job.items.filter((item) => item.state === "failed");
      if (!failed.length || queue.includes(id)) throw new Rejection("다시 시도할 항목이 없습니다. 목록에서 최신 상태를 확인하세요.");
      for (const item of failed) Object.assign(item, { state: "waiting", reason: undefined });
      job.finishedAt = undefined;
      queue.push(id);
    }),

    updateEmail: (id: string, email: string) => request("write", () => {
      if (!/^\S+@\S+\.\S+$/.test(email)) throw new Rejection("이메일 주소를 name@example.com처럼 입력해주세요.", "email");
      if (customers.some((customer) => customer.id === id && customer.email === email)) throw new Rejection("지금 등록된 주소와 같습니다.", "email");
      customers = customers.map((customer) => (customer.id === id ? { ...customer, email } : customer));
    }),
  };
}

export type JobsApi = ReturnType<typeof createJobsApi>;
