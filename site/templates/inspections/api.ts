import { dateOf, now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { createInspections, createResults, standards, type ActionInput, type Inspection, type InspectionInput, type Results } from "./data";
import { checkAction, checkInspection, checkResults, inspectable, openFindings, roundName, targetsOf, type Issues } from "./rules";

/** 화면의 검사를 지나쳐도 서버가 같은 규칙을 다시 확인합니다. */
const verify = (issues: Issues) => {
  const [issue] = Object.entries(issues);
  if (issue) throw new Rejection(issue[1], issue[0]);
};

/**
 * 화면이 사용하는 요청 목록입니다. 저장한 뒤에는 최신 검사 목록을 반환합니다. 실제 앱에서는 사진을 먼저 올리고
 * 받은 주소를 함께 저장하며, 처리한 사람은 로그인 정보로 확인하세요.
 */
export function createInspectionsApi(empty: boolean) {
  let inspections: Inspection[] = empty ? [] : createInspections();
  let sequence = 1043, findingSequence = 2;

  const put = (next: Inspection) => {
    inspections = inspections.some((item) => item.id === next.id)
      ? inspections.map((item) => (item.id === next.id ? next : item)) : [next, ...inspections];
    return inspections;
  };
  const log = (inspection: Inspection, by: string, text: string) => [...inspection.history, { at: now(), by, text }];
  /** 다른 사람이 먼저 완료한 회차에 덮어쓰지 않습니다. */
  const inspecting = (id: string, round: number) => {
    const current = inspections.find((item) => item.id === id);
    if (!current || !inspectable(current) || current.round !== round) throw new Rejection("이미 완료한 검사입니다. 목록에서 다시 열어주세요.");
    return current;
  };
  const correcting = (id: string) => {
    const current = inspections.find((item) => item.id === id);
    if (current?.status !== "action") throw new Rejection("시정 조치를 기록할 수 있는 검사가 아닙니다. 목록에서 다시 열어주세요.");
    return current;
  };

  return {
    list: (signal: AbortSignal) => respond("read", () => inspections, signal),

    create: (input: InspectionInput) => respond("write", () => {
      verify(checkInspection(input));
      const lot = input.lot.trim();
      const taken = inspections.find((item) => item.product === input.product && item.lot === lot && item.kind === input.kind);
      if (taken) throw new Rejection(`이 로트의 ${taken.kind}는 ${taken.id}로 등록되어 있습니다.`, "lot");
      const items = standards[input.product];
      return put({
        ...input, id: `QC-${(sequence += 1)}`, lot, plannedOn: input.plannedOn!, status: "ready", round: 1,
        items, results: createResults(items), findings: [], history: [],
      });
    }),

    /** 빠진 값이 있어도 저장해 나중에 이어서 검사합니다. */
    saveDraft: (id: string, round: number, results: Results) => respond("write", () => {
      const current = inspecting(id, round);
      return put({ ...current, results, status: current.status === "ready" ? "inspecting" : current.status });
    }),

    /** 모두 적합이면 합격이고, 하나라도 부적합이면 시정 조치로 넘깁니다. */
    complete: (id: string, round: number, results: Results) => respond("write", () => {
      const current = inspecting(id, round), items = targetsOf(current);
      verify(checkResults(items, results));
      const failed = items.filter((item) => results[item.id].verdict === "fail").map((item) => {
        const { reason, note, photos } = results[item.id];
        return { id: `F-${(findingSequence += 1)}`, itemId: item.id, round, reason, note: note.trim(), photos, action: null };
      });
      return put({
        ...current, results: createResults(current.items), status: failed.length ? "action" : "passed",
        findings: [...current.findings, ...failed],
        history: log(current, current.inspector, `${roundName(round)} 완료 · ${failed.length ? `부적합 ${failed.length}건` : "모두 적합"}`),
      });
    }),

    /** 재검사를 요청하기 전까지 다시 고칠 수 있습니다. */
    saveAction: (id: string, findingId: string, input: ActionInput) => respond("write", () => {
      const current = correcting(id), finding = openFindings(current).find((item) => item.id === findingId);
      if (!finding) throw new Rejection("앞선 회차의 시정 조치는 고칠 수 없습니다.");
      verify(checkAction(input, dateOf(new Date())));
      const name = current.items.find((item) => item.id === finding.itemId)!.name;
      const action = { ...input, cause: input.cause.trim(), content: input.content.trim() };
      return put({
        ...current, findings: current.findings.map((item) => (item.id === findingId ? { ...item, action } : item)),
        history: log(current, input.owner, `${name} 시정 조치 ${finding.action ? "수정" : "기록"}`),
      });
    }),

    requestRecheck: (id: string) => respond("write", () => {
      const current = correcting(id), findings = openFindings(current);
      if (findings.some((finding) => !finding.action)) throw new Rejection("시정 조치를 모두 기록한 뒤 재검사를 요청해주세요.");
      return put({
        ...current, status: "recheck", round: current.round + 1, results: createResults(current.items),
        history: log(current, findings[findings.length - 1].action!.owner, "재검사 요청"),
      });
    }),
  };
}

export type InspectionsApi = ReturnType<typeof createInspectionsApi>;
