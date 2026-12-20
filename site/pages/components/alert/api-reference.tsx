import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="alert-api"
      numbered={false}
      title="Alert API"
      description={"AlertTitle과 AlertDescription을 조합해 제목과 본문을 구성합니다. 동적으로 표시할 때 알림을 읽게 하려면 용도에 맞는 role을 지정합니다. AlertDescription은 본문을 단락(p)으로 렌더링합니다. 각 구성 요소는 필요할 때 추가하며 텍스트만 자식으로 전달할 수도 있습니다."}
    >
      <ReferenceTable
        label="Alert 속성"
        contracts="Alert"
        rows={[
          ["action", "undefined", "확인이나 관련 페이지 이동처럼 알림에 대한 동작을 배치합니다. 본문 아래에 표시합니다."],
          ["role", "undefined", "즉시 알려야 할 동적 메시지에는 alert, 일반 상태 안내에는 status를 지정할 수 있습니다. 정적인 안내에는 생략하고, 동적 메시지에 action이 함께 있으면 Alert 대신 본문을 감싼 요소에 지정합니다."],
          ["ref", "undefined", "알림 루트 div를 가리킵니다."],
          ["severity", "info", "info·success·warning·danger 중 하나로 색과 기본 아이콘을 정합니다."],
          ["variant", "default", "default는 연한 상태 배경, outline은 상태 색 테두리로 표시합니다. outline의 배경은 투명하고 테두리는 1px입니다."],
          ["icon", "상태 아이콘", "기본 상태 아이콘 대신 표시할 아이콘입니다. null을 지정하면 아이콘과 그 간격을 없앱니다. 기본 아이콘은 info·success·warning·danger에 각각 info·check-circle·warning·x-circle입니다. 아이콘은 장식으로 처리하므로 상태의 의미는 메시지에 담습니다."],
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
