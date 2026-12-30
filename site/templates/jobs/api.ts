import { now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { customers as sampleCustomers, jobs as sampleJobs, type Customer, type JobItem, type JobKind, type JobRecord } from "./data";

export type JobStatus = "queued" | "running" | "done" | "failed" | "cancelled";
/** ahead는 먼저 처리할 작업의 수입니다. */
export type Job = JobRecord & { status: JobStatus; ahead: number };
export type Work = { jobs: Job[]; customers: Customer[] };

/**
 * 요청을 보냈지만 응답을 받지 못해 접수 여부를 모릅니다. 실제 앱에서는 시간 초과와 연결 끊김을 모두 이 오류로
 * 바꾸고, 서버가 접수하지 않았다고 답한 경우만 바로 다시 시도하게 하세요.
 */
export class Unconfirmed extends Error {}

/** 다음 시작 요청에서 만들 응답 상황입니다. 실제 앱에서는 지웁니다. */
export type StartOutcome = "accepted" | "refused" | "lost" | "lostTwice" | "undelivered";
export const startOutcomes: { value: StartOutcome; label: string }[] = [
  { value: "accepted", label: "정상 접수" },
  { value: "refused", label: "접수 전 실패" },
  { value: "lost", label: "접수 후 응답 유실" },
  { value: "lostTwice", label: "응답 유실과 첫 확인 실패" },
  { value: "undelivered", label: "요청이 도착하지 않음" },
];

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
  let outcome: StartOutcome = "accepted";
  let loseLookup = false;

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

    /**
     * requestId는 시작 요청마다 새로 만드는 번호입니다. 같은 번호가 다시 오면 새로 만들지 않고 이미 접수한 작업을
     * 돌려줍니다. 다른 번호라도 같은 종류의 작업이 끝나지 않은 거래처는 받지 않습니다.
     */
    start: async (kind: JobKind, ids: readonly string[], requestId: string) => {
      const result = outcome;
      outcome = "accepted";
      const accepted = await request("write", () => {
        if (result === "refused") throw new Error("접수 거절");
        if (result === "undelivered" || jobs.some((job) => job.requestId === requestId)) return;
        const busy = jobs.filter((job) => job.kind === kind && queue.includes(job.id)).flatMap((job) => job.items.map((item) => item.customer));
        if (ids.some((id) => busy.includes(id))) throw new Rejection("같은 작업을 처리 중인 거래처가 있습니다. 작업이 끝난 뒤 다시 시작하세요.");
        const id = `J-${(sequence += 1)}`;
        jobs.unshift({ id, kind, requestId, requestedAt: now(), items: ids.map((customer) => ({ customer, state: "waiting", attempts: 0 })) });
        queue.push(id);
      });
      loseLookup = result === "lostTwice";
      if (result !== "accepted") throw new Unconfirmed();
      return accepted;
    },

    /** 접수했는지만 확인하고 아무것도 시작하지 않습니다. 접수했다면 jobs에 같은 requestId의 작업이 있습니다. */
    lookup: () => request("read", () => {
      if (!loseLookup) return;
      loseLookup = false;
      throw new Error("조회 응답 유실");
    }),

    /** 예제에만 있는 기능입니다. 다음 시작 요청 한 번에 적용합니다. */
    simulateStart: (next: StartOutcome) => { outcome = next; },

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
