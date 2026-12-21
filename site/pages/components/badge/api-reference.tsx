import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="badge-api"
      numbered={false}
      title="Badge API"
      description={"Badge는 대상을 감싸 알림 개수나 점을 오른쪽 위에 겹쳐 표시합니다. 표시는 aria-hidden이며 포인터를 받지 않으므로 알림의 의미는 대상의 접근 가능한 이름에 포함합니다. 상태·분류 문구는 Chip을 사용하세요. 대상 없이 문구를 넣는 텍스트 Badge와 독립 dot은 호환을 위해 유지하며, id, title, aria-*, data-*, className 같은 표시용 속성을 span에 전달하고 이벤트 핸들러는 받지 않습니다."}
    >
      <ReferenceTable
        label="Badge 속성"
        contracts="Badge"
        rows={[
          ["children", "undefined", "count·offset이나 dot과 함께 쓰면 배지를 붙일 대상입니다. 대상은 그대로 렌더링하므로 클릭과 키보드 동작이 유지됩니다. dot만으로 대상에 붙일 때는 children이 React 요소 하나여야 하며, dot={false}도 그때만 대상으로 처리합니다. 이 속성들 없이 넣은 글자나 숫자는 이전 방식의 텍스트 배지로 표시합니다."],
          ["count", "undefined", "대상 위에 표시할 개수입니다. 한 자리 숫자는 원형, 여러 자리는 캡슐형으로 표시합니다. 0 이하면 표시를 숨기고 대상은 그대로 둡니다."],
          ["dot", "false", "대상 위에 작은 점을 표시합니다. 알림 유무가 바뀌는 대상은 dot={hasUnread}처럼 boolean을 그대로 전달해 대상이 다시 마운트되지 않고 포커스를 유지하게 합니다. count와 함께 지정하면 count가 0보다 클 때 숫자 대신 점을 표시합니다. children 없이 지정하면 이전 방식의 독립 점이며 sm·md·lg 지름은 6·8·10px입니다."],
          ["max", "undefined", "count가 이 값보다 크면 max+로 표시합니다. 지정하지 않으면 숫자를 그대로 표시합니다. 텍스트 배지에서는 숫자나 숫자 문자열 children에 적용합니다."],
          ["offset", "숫자 top -6 · right -4, 점 top 0 · right 0", "대상의 모서리에서 떨어진 거리(px)인 BadgeAnchorOffset입니다. 생략하면 숫자는 대상을 덜 가리도록 조금 바깥에, 점은 모서리에 놓입니다. top과 bottom, right와 left 중 하나씩 지정하고, 지정한 offset에서 생략한 축은 0px입니다. 음수는 바깥쪽으로 이동합니다. left와 right는 RTL에서도 물리적 방향입니다."],
          ["size", "상위 크기", "sm·md·lg 크기입니다. 생략하면 상위 data-size를 따르고, 상위 크기가 없으면 md를 사용합니다."],
          ["color", "대상 위 danger · 텍스트 neutral", "neutral·info·primary·success·warning·danger 중 색입니다. 대상 위의 개수와 점은 danger 채움이 기본입니다."],
          ["variant", "대상 위 fill · 텍스트 default", "default는 연한 배경, fill은 진한 상태 색 배경입니다. 대상 위의 개수는 fill이 기본이며 default로 바꿀 수 있습니다. 점은 항상 채움이므로 지정하지 않습니다."],
          ["shape", "rounded", "텍스트 배지의 모서리입니다. rounded는 --control-radius를 따르고, pill은 양끝을 둥글게 합니다. dot에는 지정하지 않습니다."],
          ["ref", "undefined", "배지 span을 가리킵니다. 대상을 감싼 경우 대상과 표시를 감싼 span(idsBadge-anchor)이며, className도 이 span에 붙습니다. 표시는 그 안의 idsBadge-overlay에 놓입니다."],
        ]}
      />
      <ReferenceTable
        label="BadgeAnchor 속성"
        contracts="BadgeAnchor"
        rows={[
          ["children", "필수", "배지를 겹쳐 놓을 기준 요소입니다. BadgeAnchor는 호환을 위해 유지하며, 새 화면에는 대상을 감싸는 Badge를 사용합니다."],
          ["badge", "undefined", "모서리에 표시할 Badge입니다. null이면 표시하지 않습니다. 배지의 의미는 버튼의 접근 가능한 이름에 포함하고 배지에는 aria-hidden을 지정합니다."],
          ["offset", "top 0 · right 0", "기준 모서리에서 떨어진 거리(px)입니다. top과 bottom, right와 left 중 하나씩 지정합니다. left와 right는 RTL에서도 물리적 방향입니다."],
          ["ref", "undefined", "기준 요소와 배지를 감싼 span을 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="Badge 스타일 토큰"
        rows={[
          ["--badge-base-font-size / --badge-base-line-height", "CSS 변수", "14px / 22px", "배지 전체의 글자 크기와 행간 기준입니다. 테마에서 조정할 때 루트에 길이 단위로 지정하며, 값을 키우면 SM·MD·LG의 글자와 행간이 커지고 높이는 행간에 맞춰 여유를 유지합니다."],
        ]}
      />
    </Section>
  );
}
