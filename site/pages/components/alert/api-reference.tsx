import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="alert-api"
      numbered={false}
      title="Alert API"
      description={"AlertTitle과 AlertDescription을 조합해 제목과 본문을 구성합니다. 동적으로 표시할 때 알림을 읽게 하려면 용도에 맞는 role을 지정합니다."}
    >
      <ReferenceTable
        label="Alert 속성"
        contracts="Alert"
        rows={[
          ["action", "undefined", "확인이나 관련 페이지 이동처럼 알림에 대한 동작을 배치합니다."],
          ["role", "undefined", "즉시 알려야 할 동적 메시지에는 alert, 일반 상태 안내에는 status를 지정할 수 있습니다."],
          ["ref", "undefined", "알림 루트 div를 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="AlertTitle 속성"
        contracts="AlertTitle"
        rows={[
          ["as", "strong", "문서 계층에 맞는 제목 태그가 필요하면 h1부터 h6까지 지정합니다."],
          ["ref", "undefined", "as로 지정한 제목 요소를 가리킵니다."],
        ]}
      />
    </Section>
  );
}
