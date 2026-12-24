import { Section } from "../../../components/Section";
import { focusProps, ReferenceTable } from "../field-api-table";
import { ClassNamesTable, StateTable } from "../style-target-tables";

export function APIReference() {
  return (
    <Section
      id="segmented-api"
      numbered={false}
      title="Segmented API"
      description={"여러 옵션 중 하나를 선택합니다. name을 지정하면 현재 값을 폼으로 제출할 수 있습니다."}
    >
      <ReferenceTable
        label="Segmented 속성"
        contracts="Segmented"
        rows={[
          ["options", "필수", "선택 가능한 옵션 목록입니다. 같은 너비로 한 줄에 놓을 수 없으면 줄바꿈합니다."],
          ["label", "필수", "버튼 그룹의 접근 가능한 이름입니다."],
          ["value", "undefined", "외부 상태로 선택을 제어할 때 현재 선택값입니다."],
          ["defaultValue", "첫 번째 활성 옵션 값 또는 빈 문자열", "내부 상태를 사용할 때 초기 선택값입니다."],
          ["onValueChange", "undefined", "새 옵션을 선택하면 해당 value를 전달합니다."],
          ["id", "undefined", "버튼 그룹 div의 id입니다. data-*도 같은 요소에 전달합니다."],
          ...focusProps,
          ["name", "undefined", "폼에 제출할 숨은 입력의 이름입니다."],
          ["disabled", "false", "그룹의 모든 옵션을 비활성화하고 폼 제출에서 제외합니다."],
          ["ref", "undefined", "버튼 그룹 div를 가리킵니다."],
          ["size", "상위 컨트롤 크기", "sm·md·lg 높이입니다. 지정하지 않으면 상위 컨트롤 크기를 따릅니다."],
          ["motion", "true", "선택 표시를 새 항목으로 이동합니다. false이거나 기기에서 동작 줄이기를 켜면 즉시 전환합니다."],
          ["motionDuration", "--ids-motion-fast (120ms)", "선택 전환 시간(ms)입니다. 0이면 즉시 전환하고 음수나 유한하지 않은 값은 기본 시간을 사용합니다."],
          ["className", "undefined", "그룹 루트에 추가할 클래스입니다."],
          ["classNames", "undefined", "item은 각 옵션 버튼에 클래스를 추가합니다."],
        ]}
      />
      <ReferenceTable
        label="SegmentedOption 속성"
        contracts="SegmentedOption"
        rows={[
          ["value", "필수", "선택 및 폼 제출에 사용할 고유한 문자열입니다."],
          ["label", "필수", "버튼에 표시할 내용입니다."],
          ["disabled", "false", "옵션 하나를 비활성화합니다."],
        ]}
      />
      <ClassNamesTable
        label="Segmented classNames"
        rows={[["item", "옵션 버튼입니다. 선택 표시가 움직이는 요소에는 붙지 않습니다.", "옵션마다 1개"]]}
      />
      <StateTable
        label="Segmented 상태 속성"
        rows={[
          ["item", "aria-pressed=\"true\"", "선택한 옵션", "선택하지 않은 옵션은 \"false\"입니다."],
          ["item", "disabled", "그룹이나 옵션이 비활성일 때", "속성이 없습니다."],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="segmented-keyboard"
      numbered={false}
      title="키보드"
      description="각 옵션은 aria-pressed로 선택 상태를 알리는 버튼입니다. 방향키 탐색은 제공하지 않습니다."
    >
      <ReferenceTable
        label="Segmented 키보드"
        rows={[
          ["Tab / Shift+Tab", "옵션", "이동", "다음·이전 옵션으로 이동합니다. 비활성 옵션과 비활성 그룹은 건너뜁니다."],
          ["Enter / Space", "옵션", "선택", "포커스한 옵션을 선택하고 onValueChange에 value를 전달합니다."],
        ]}
      />
    </Section>
  );
}
