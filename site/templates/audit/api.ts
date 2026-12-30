import { Rejection, respond } from "../shared/server";
import { logs as sampleLogs, type AuditLog } from "./data";
import { matches, type Conditions } from "./rules";

/** history는 같은 대상의 기록을 오래된 순서로, together는 같은 요청에서 함께 바뀐 다른 대상의 기록을 담습니다. */
export type LogDetail = { log: AuditLog; history: AuditLog[]; together: AuditLog[] };

/** 감사 기록은 조회만 합니다. 고치거나 지우는 요청은 서버에도 두지 않습니다. */
export function createAuditApi(empty: boolean) {
  const logs = empty ? [] : sampleLogs;
  return {
    search: (conditions: Conditions, signal: AbortSignal) => respond("read", () => ({ rows: logs.filter((log) => matches(log, conditions)), total: logs.length }), signal),
    detail: (id: string, signal: AbortSignal) => respond("read", (): LogDetail => {
      const log = logs.find((item) => item.id === id);
      if (!log) throw new Rejection("보관 기간이 지났거나 없는 기록입니다.");
      return {
        log, history: logs.filter((item) => item.target.id === log.target.id),
        together: logs.filter((item) => item.request === log.request && item.target.id !== log.target.id),
      };
    }, signal),
  };
}

export type AuditApi = ReturnType<typeof createAuditApi>;
