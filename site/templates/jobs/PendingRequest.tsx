import * as React from "react";
import { Alert, AlertDescription, AlertTitle, Button } from "@idenflu/idf-ui-react";
import { jobKinds, type JobKind } from "./data";

/** 응답을 받지 못한 시작 요청입니다. 접수 여부를 확인할 때까지 보관합니다. */
export type Unsettled = {
  requestId: string;
  kind: JobKind;
  ids: string[];
  /** unknown은 접수 여부를 모르는 상태, absent는 접수되지 않은 것을 확인한 상태입니다. */
  state: "unknown" | "absent";
  /** 확인이나 다시 보내기에 실패한 이유입니다. */
  failure: string;
};

/** 접수 여부를 모르는 동안에는 확인만 할 수 있고, 접수되지 않은 것을 확인한 뒤에만 다시 보낼 수 있습니다. */
export function PendingRequest({ request, pending, region, onCheck, onResend, onDiscard }: {
  request: Unsettled;
  pending: boolean;
  region: React.RefObject<HTMLElement | null>;
  onCheck: () => void;
  onResend: () => void;
  onDiscard: () => void;
}) {
  const { kind, ids, state, failure } = request, name = `${jobKinds[kind]} ${ids.length}곳`;
  return (
    <section ref={region} className="job-pending" tabIndex={-1} aria-label="확인이 필요한 요청">
      {state === "unknown" ? (
        <Alert severity="warning" role="alert" action={<Button key="check" size="sm" loading={pending} onClick={onCheck}>처리 여부 확인</Button>}>
          <AlertTitle>{name}: 접수 여부를 모릅니다</AlertTitle>
          <AlertDescription>
            {failure || "요청을 보냈지만 응답을 받지 못했습니다. 이미 보내고 있을 수 있습니다."} 확인하기 전에는 새 안내를 시작할 수 없습니다. 요청 번호 {request.requestId}
          </AlertDescription>
        </Alert>
      ) : (
        <Alert severity="info" role="alert" action={(
          <span className="app-row">
            <Button key="discard" size="sm" variant="outline" color="secondary" disabled={pending} onClick={onDiscard}>보내지 않기</Button>
            <Button key="resend" size="sm" loading={pending} onClick={onResend}>다시 보내기</Button>
          </span>
        )}>
          <AlertTitle>{name}: 접수되지 않았습니다</AlertTitle>
          <AlertDescription>{failure || "보낸 안내가 없는 것을 확인했습니다. 다시 보내도 중복되지 않습니다."}</AlertDescription>
        </Alert>
      )}
    </section>
  );
}
