import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="chips-api"
      numbered={false}
      title="Chip API"
      description={"기본 Chip은 클릭 가능한 버튼입니다. 제거형에서는 내용과 제거 버튼을 분리합니다. className은 바깥 요소의 idsChip-root와 변형 클래스 뒤에 추가되며, 기본 버튼 타입은 button입니다. 표시용 칩은 Badge를 사용합니다."}
    >
      <ReferenceTable
        label="Chip 속성"
        contracts="Chip"
        rows={[
          ["children", "undefined", "칩의 레이블을 표시합니다."],
          ["onClick / aria-pressed", "undefined", "기본 칩의 동작을 연결합니다. 선택형 칩의 선택 여부는 호출부에서 aria-pressed로 전달합니다."],
          ["closable", "false", "레이블 옆에 닫기(제거) 버튼을 표시합니다. 본문은 라벨로 표시하고 X 버튼만 포커스와 클릭을 받으며, onClick·onClickCapture·aria-pressed·type은 일반 칩의 본문 버튼에서만 사용합니다."],
          ["closeLabel", "aria-label → 레이블 + 제거 → 제거", "닫기 버튼의 접근 가능한 이름을 지정합니다. '홍길동 제거'처럼 항목과 동작을 함께 설명합니다."],
          ["onClose", "undefined", "닫기 버튼을 누르면 클릭 이벤트와 함께 호출합니다. 호출부에서 항목을 제거합니다."],
          ["disabled", "false", "기본 버튼이나 제거 버튼을 비활성화합니다."],
          ["ref", "undefined", "기본 버튼 또는 제거형 칩의 제거 버튼을 가리킵니다."],
          ["size", "md", "sm·md·lg 크기입니다. 기본 높이는 20·24·28px입니다. 긴 라벨이 줄바꿈되면 높이가 늘어납니다."],
          ["color", "neutral", "neutral·primary·secondary·success·warning·danger 중 색입니다. 선택된 칩(aria-pressed=true)은 neutral에서 --primary-lightest 배경과 --primary 테두리·글자를, 그 밖의 색에서는 --primary·--secondary-darkest·--success·--warning·--danger 배경과 --text-on-color 글자를 사용합니다."],
          ["shape", "rounded", "rounded는 --control-radius를 따르고, pill은 양끝을 둥글게 합니다."],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="chips-keyboard"
      numbered={false}
      title="키보드"
      description="Chip은 네이티브 button의 키 동작을 사용합니다. 제거형 칩은 본문이 아닌 X 버튼만 포커스를 받습니다."
    >
      <ReferenceTable
        label="Chip 키보드"
        rows={[
          ["Tab / Shift+Tab", "칩 · X 버튼", "이동", "다음·이전 칩이나 X 버튼으로 이동합니다. 비활성 칩과 비활성 X 버튼은 건너뜁니다."],
          ["Enter / Space", "기본 칩 · X 버튼", "실행 · 제거", "기본 칩은 onClick을, X 버튼은 onClose를 호출합니다. 선택형 칩의 aria-pressed와 칩을 지운 뒤 이동할 포커스는 호출부에서 지정합니다."],
        ]}
      />
    </Section>
  );
}
