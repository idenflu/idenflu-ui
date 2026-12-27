import * as React from "react";
import { Alert, Button, Chip, DescriptionList, DescriptionListItem, Heading } from "@idenflu/idf-ui-react";
import type { InspectionsApi } from "./api";
import { Checklist } from "./Checklist";
import type { Inspection } from "./data";
import { Corrections, FindingHistory } from "./Findings";
import { inspectable, statuses, titleOf } from "./rules";

/** 상태에 따라 체크리스트, 시정 조치와 합격 결과 중 지금 할 일을 먼저 표시합니다. */
export function InspectionDetail({ api, inspection, onBack, onSaved, onDirtyChange }: {
  api: InspectionsApi;
  inspection: Inspection;
  onBack: () => void;
  onSaved: (inspections: Inspection[]) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const heading = React.useRef<HTMLHeadingElement>(null);
  // 임시 저장은 같은 단계이고, 완료하거나 재검사를 요청하면 다음 단계로 넘어갑니다.
  const stage = `${inspectable(inspection) ? "check" : inspection.status}-${inspection.round}`;
  React.useEffect(() => heading.current?.focus(), [stage]);
  const status = statuses[inspection.status];
  return (
    <>
      <div className="app-page-head">
        <div>
          <Heading as="h1" size="lg" ref={heading} tabIndex={-1}>{titleOf(inspection)}</Heading>
          <p className="app-note">{inspection.id} · {inspection.kind}</p>
        </div>
        <Button variant="outline" color="secondary" onClick={onBack}>목록으로</Button>
      </div>
      <div className="qc-detail">
        <div className="app-stack qc-main">
          {inspectable(inspection) && <Checklist key={stage} api={api} inspection={inspection} onSaved={onSaved} onDirtyChange={onDirtyChange} />}
          {inspection.status === "action" && <Corrections key={stage} api={api} inspection={inspection} onSaved={onSaved} />}
          {inspection.status === "passed" && <Alert severity="success">{inspection.round > 1 ? "재검사에서 부적합 항목이 모두 적합으로 바뀌어 합격했습니다." : "모든 검사 항목이 적합해 합격했습니다."}</Alert>}
          <FindingHistory inspection={inspection} />
        </div>
        <div className="app-stack qc-main">
          <section className="app-stack" aria-labelledby="qc-info">
            <Heading as="h2" size="sm" id="qc-info">검사 정보</Heading>
            <DescriptionList labelPosition="left">
              <DescriptionListItem label="상태"><Chip size="sm" color={status.color}>{status.label}</Chip></DescriptionListItem>
              <DescriptionListItem label="검사자">{inspection.inspector}</DescriptionListItem>
              <DescriptionListItem label="검사 예정일">{inspection.plannedOn}</DescriptionListItem>
            </DescriptionList>
          </section>
          <section className="app-stack" aria-labelledby="qc-history">
            <Heading as="h2" size="sm" id="qc-history">처리 이력</Heading>
            {inspection.history.length ? (
              <ol className="qc-history">
                {inspection.history.map((entry, index) => <li key={index}>{entry.text}<span className="app-sub">{entry.by} · {entry.at}</span></li>)}
              </ol>
            ) : <p className="app-note">검사를 완료하면 이력이 남습니다.</p>}
          </section>
        </div>
      </div>
    </>
  );
}
