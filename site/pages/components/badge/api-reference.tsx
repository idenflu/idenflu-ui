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
          ["size", "상위 컨트롤 크기, 없으면 md", "sm, md, lg 순으로 숫자 높이는 16, 18, 20px이고 점 지름은 6, 8, 10px입니다. size를 생략하면 Button 같은 컨트롤 안에서 그 크기를 따릅니다."],
          ["color", "danger", "neutral, info, primary, success, warning, danger 중 알림 표시의 색을 지정합니다."],
          ["variant", "fill", "숫자 배경을 fill로 진하게, default로 연하게 표시합니다. 점은 항상 채운 형태입니다."],
          ["ref", "undefined", "대상과 표시를 감싸는 span을 가리킵니다. className도 이 요소에 적용됩니다."],
        ]}
      />
    </Section>
  );
}

export function StyleReference() {
  return (
    <Section
      id="badge-styles"
      numbered={false}
      title="스타일"
      description="배지의 className에 지정하면 그 배지에, 상위 요소에 지정하면 영역 안의 모든 color에 적용됩니다."
    >
      <ReferenceTable
        label="Badge 스타일"
        rows={[
          ["--ids-badge-bg", "CSS 변수", "neutral --ids-surface-hover · info --ids-info-lightest · primary --ids-primary-lightest · success --ids-success-lightest · warning --ids-warning-lightest · danger --ids-danger-lightest", "variant=\"default\"의 배경입니다. --ids-info-tint, --ids-primary-tint, --ids-danger-tint로 해당 색의 기본 배경을 바꿀 수 있습니다."],
          ["--ids-badge-text", "CSS 변수", "neutral --ids-text-secondary · info --ids-info · primary --ids-text-accent · success --ids-success · warning --ids-warning · danger --ids-danger", "variant=\"default\"의 글자색입니다. --ids-info-tint-text, --ids-primary-tint-text, --ids-danger-tint-text로 해당 색의 기본 글자색을 바꿀 수 있습니다."],
          ["--ids-badge-fill-bg", "CSS 변수", "neutral --ids-surface-inverse · info --ids-info · primary --ids-primary · success --ids-success · warning --ids-warning · danger --ids-danger", "variant=\"fill\", 점과 대상 위에 놓인 숫자의 배경입니다. 글자는 --ids-text-on-color를 따르며 색별로 --ids-primary-fill-text, --ids-info-fill-text, --ids-success-fill-text, --ids-warning-fill-text, --ids-danger-fill-text를 지정할 수 있습니다."],
          ["--ids-badge-base-font-size", "CSS 변수", "14px", "문구를 넣은 Badge와 Select의 +N 표시가 글자 크기를 계산하는 기준입니다. md는 기준보다 1px 작습니다. 앱 전체나 상위 영역에 지정합니다."],
          ["--ids-badge-base-line-height", "CSS 변수", "22px", "--ids-badge-base-font-size와 함께 쓰는 행간 기준입니다. md는 기준보다 4px 작습니다."],
        ]}
      />
    </Section>
  );
}
