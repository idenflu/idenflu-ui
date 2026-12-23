import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="progress-api"
      numbered={false}
      title="Progress API"
      description={"Progress는 네이티브 progress이며, CircleProgress와 SegmentedProgress는 각각 비율과 단계 수를 표시합니다."}
    >
      <ReferenceTable
        label="Progress 속성"
        contracts="Progress"
        rows={[
          ["value", "undefined", "진행값입니다. 생략하면 진행률을 모르는 상태로 보고 막대가 트랙을 따라 움직입니다. 움직임 줄이기 설정에서는 멈춘 사선 무늬로 표시합니다."],
          ["max", "1", "네이티브 progress의 완료값입니다."],
          ["aria-label / aria-labelledby", "undefined", "진행 표시가 무엇을 나타내는지 이름을 지정합니다."],
          ["color", "info", "info·primary·success·warning·danger 중 진행 막대의 색입니다. 기본 info는 브랜드를 바꿔도 Blue 상태색을 유지하고, primary는 브랜드 단계를 따릅니다."],
          ["thickness", "normal", "thin·normal·thick 중 막대 두께입니다."],
        ]}
      />
      <ReferenceTable
        label="CircleProgress 속성"
        contracts="CircleProgress"
        rows={[
          ["value", "필수", "현재 값이며 0부터 max까지로 제한합니다."],
          ["max", "100", "완료값이며 양의 유한수를 사용합니다."],
          ["label", "필수", "진행 표시의 접근 가능한 이름입니다."],
          ["ref", "undefined", "progressbar 역할의 루트 div를 가리킵니다."],
          ["color", "info", "기본 info, 브랜드 단계를 따르는 primary, 완료 상태를 나타내는 success 중 색입니다."],
        ]}
      />
      <ReferenceTable
        label="SegmentedProgress 속성"
        contracts="SegmentedProgress"
        rows={[
          ["value", "필수", "완료한 단계 수입니다."],
          ["total", "필수", "전체 단계 수입니다. 1 이상의 정수를 사용합니다."],
          ["label", "필수", "단계 진행 표시의 접근 가능한 이름입니다."],
          ["ref", "undefined", "progressbar 역할의 루트 div를 가리킵니다."],
          ["color", "info", "완료한 단계의 색입니다. 기본 info는 브랜드를 바꿔도 유지하고, primary는 브랜드 단계를 따릅니다."],
        ]}
      />
    </Section>
  );
}
