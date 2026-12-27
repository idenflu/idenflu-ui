import * as React from "react";
import { Alert, Button, Chip, DescriptionList, DescriptionListItem, Heading, useToast } from "@idenflu/idf-ui-react";
import { messageOf } from "../shared/server";
import { ActionDialog } from "./ActionDialog";
import type { InspectionsApi } from "./api";
import type { Finding, Inspection } from "./data";
import { PhotoList } from "./Photos";
import { itemOf, openFindings, roundName } from "./rules";

/** 부적합 내용과 시정 조치를 함께 보여 줍니다. 재검사하거나 지난 기록을 볼 때도 같은 모습입니다. */
export function FindingSummary({ finding, name }: { finding: Finding; name: string }) {
  const { action } = finding;
  return (
    <div className="app-stack qc-finding">
      <DescriptionList labelPosition="left">
        <DescriptionListItem label="불량 사유">{finding.reason}</DescriptionListItem>
        {finding.note && <DescriptionListItem label="상세 내용">{finding.note}</DescriptionListItem>}
      </DescriptionList>
      <PhotoList label={`${name} ${finding.round}차 불량 사진`} photos={finding.photos} />
      {action && (
        <DescriptionList labelPosition="left">
          <DescriptionListItem label="원인">{action.cause}</DescriptionListItem>
          <DescriptionListItem label="조치 내용">{action.content}</DescriptionListItem>
          <DescriptionListItem label="조치">{action.owner} · {action.doneOn}</DescriptionListItem>
        </DescriptionList>
      )}
      {action && <PhotoList label={`${name} ${finding.round}차 조치 사진`} photos={action.photos} />}
    </div>
  );
}

export function FindingHistory({ inspection }: { inspection: Inspection }) {
  const open = openFindings(inspection);
  const past = inspection.findings.filter((finding) => !open.includes(finding));
  if (!past.length) return null;
  return (
    <section className="app-stack" aria-labelledby="qc-past">
      <Heading as="h2" size="sm" id="qc-past">지난 부적합과 시정 조치</Heading>
      <ul className="qc-items">
        {past.map((finding) => {
          const { name } = itemOf(inspection, finding.itemId);
          return (
            <li key={finding.id} className="app-stack">
              <Heading as="h3" size="sm">{name} · {roundName(finding.round)}</Heading>
              <FindingSummary finding={finding} name={name} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** 부적합마다 원인과 조치를 기록하고, 모두 적으면 재검사를 요청합니다. */
export function Corrections({ api, inspection, onSaved }: { api: InspectionsApi; inspection: Inspection; onSaved: (inspections: Inspection[]) => void }) {
  const toast = useToast();
  const [target, setTarget] = React.useState<Finding | null>(null);
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const list = React.useRef<HTMLUListElement>(null);
  const findings = openFindings(inspection), missing = findings.filter((finding) => !finding.action);

  const request = async () => {
    if (missing.length) {
      setFailure(`시정 조치 ${missing.length}건을 기록한 뒤 재검사를 요청해주세요.`);
      list.current?.querySelector<HTMLElement>(`[data-finding="${missing[0].id}"]`)?.focus();
      return;
    }
    setPending(true);
    setFailure("");
    try {
      const next = await api.requestRecheck(inspection.id);
      toast.show({ severity: "success", message: "재검사를 요청했습니다." });
      onSaved(next);
    } catch (error) {
      setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  return (
    <section className="app-stack" aria-labelledby="qc-corrections">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="qc-corrections">시정 조치</Heading>
        <span role="status" className="qc-progress">{findings.length}건 중 {findings.length - missing.length}건 기록</span>
      </div>
      <ul className="qc-items" ref={list}>
        {findings.map((finding) => {
          const { name } = itemOf(inspection, finding.itemId), label = finding.action ? "조치 수정" : "조치 기록";
          return (
            <li key={finding.id} className="app-stack">
              <div className="app-section-head">
                <span className="app-row">
                  <Heading as="h3" size="sm">{name}</Heading>
                  <Chip size="sm" color={finding.action ? "success" : "danger"}>{finding.action ? "조치 완료" : "조치 필요"}</Chip>
                </span>
                <Button size="sm" variant="outline" color={finding.action ? "secondary" : "primary"} data-finding={finding.id} aria-label={`${name} ${label}`} disabled={pending}
                  onClick={() => setTarget(finding)}>{label}</Button>
              </div>
              <FindingSummary finding={finding} name={name} />
            </li>
          );
        })}
      </ul>
      {failure && <Alert severity="danger" role="alert">{failure}</Alert>}
      <div className="qc-actions"><Button loading={pending} onClick={() => void request()}>재검사 요청</Button></div>
      <ActionDialog api={api} inspection={inspection} finding={target} onClose={() => setTarget(null)} onSaved={(next) => {
        setTarget(null);
        setFailure("");
        onSaved(next);
      }} />
    </section>
  );
}
