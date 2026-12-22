import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="badge-api"
      numbered={false}
      title="Badge API"
      description="Badge로 대상을 감싸면 오른쪽 위에 개수나 점이 표시됩니다. 클릭과 키보드 이벤트는 대상에 연결하세요."
    >
      <ReferenceTable
        label="Badge 속성"
        contracts="Badge"
        rows={[
          ["children", "undefined", "알림을 붙일 대상입니다. count 없이 dot을 사용할 때는 React 요소 하나를 전달합니다."],
          ["count", "undefined", "한 자리 숫자는 원형, 여러 자리는 캡슐형으로 표시합니다. 0 이하면 표시만 숨기고 대상은 유지합니다."],
          ["dot", "false", "true이면 점을 표시합니다. count와 함께 지정하면 개수가 0보다 클 때만 숫자 대신 점을 표시합니다."],
          ["max", "undefined", "count가 이 값보다 크면 최대값 뒤에 +를 붙입니다. 생략하면 실제 개수를 표시합니다."],
          ["offset", "숫자 top -6 · right -4, 점 top 0 · right 0", "기준 모서리에서 떨어진 거리(px)입니다. top과 bottom, right와 left 중 하나씩 지정합니다. 생략한 축은 0px이고 음수는 바깥쪽으로 이동합니다. left와 right는 RTL에서도 물리적 방향입니다."],
          ["size", "상위 크기, 없으면 md", "sm, md, lg 순으로 숫자 높이는 16, 18, 20px이고 점 지름은 6, 8, 10px입니다. 생략하면 상위 data-size를 따릅니다."],
          ["color", "danger", "neutral, info, primary, success, warning, danger 중 알림 표시의 색을 지정합니다."],
          ["variant", "fill", "숫자 배경을 fill로 진하게, default로 연하게 표시합니다. 점은 항상 채운 형태입니다."],
          ["ref", "undefined", "대상과 표시를 감싸는 span을 가리킵니다. className도 이 요소에 적용됩니다."],
        ]}
      />
    </Section>
  );
}
