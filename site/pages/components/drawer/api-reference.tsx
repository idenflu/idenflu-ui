import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="drawer-api"
      numbered={false}
      title="Drawer API"
      description={"DrawerTitle, DrawerContent, DrawerActions로 패널을 구성합니다. 열기와 닫기는 호출부에서 제어합니다."}
    >
      <ReferenceTable
        label="Drawer 속성"
        contracts="Drawer"
        rows={[
          ["open", "필수", "호출부에서 지정하는 열림 상태입니다."],
          ["onOpenChange", "필수", "Escape 또는 배경 클릭 등으로 닫기가 요청되면 false를 전달합니다."],
          ["modal", "true", "모달로 열어 배경 조작을 제한하고 포커스를 패널 안에 유지합니다."],
          ["closeOnBackdrop", "true", "모달 배경을 눌렀을 때 닫기를 요청합니다. false여도 Escape를 사용할 수 있습니다."],
          ["initialFocusRef", "undefined", "열릴 때 포커스를 받을 패널 내부 요소를 지정합니다."],
          ["aria-labelledby / aria-describedby", "undefined", "제목과 보조 설명 요소의 ID를 연결합니다."],
          ["ref", "undefined", "실제 dialog 요소를 가리킵니다. 열고 닫기는 open으로 제어합니다."],
        ]}
      />
      <ReferenceTable
        label="DrawerTitle 속성"
        contracts="DrawerTitle"
        rows={[
          ["as", "h2", "제목의 HTML 계층을 지정합니다."],
        ]}
      />
    </Section>
  );
}
