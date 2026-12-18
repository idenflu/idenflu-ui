import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="badge-api"
      numbered={false}
      title="Badge API"
      description={"Badge는 상태, 분류, 알림 개수를 표시하는 span입니다. 클릭하거나 선택하는 분류에는 Chip을 사용하세요. 다른 요소의 모서리에 겹쳐 표시할 때는 BadgeAnchor로 감쌉니다."}
    >
      <ReferenceTable
        label="Badge 속성"
        contracts="Badge"
        rows={[
          ["children", "undefined", "표시할 글자나 숫자입니다. dot을 지정하면 넣지 않습니다."],
          ["size", "상위 크기", "sm·md·lg 크기입니다. 생략하면 상위 data-size를 따르고, 상위 크기가 없으면 md를 사용합니다. 높이·글자·아이콘·점·여백이 함께 바뀝니다."],
          ["color", "neutral", "neutral·primary·success·warning·danger 중 색입니다."],
          ["variant", "default", "default는 연한 배경, fill은 진한 상태 색 배경입니다."],
          ["shape", "rounded", "rounded는 --control-radius를 따르고, pill은 양끝을 둥글게 합니다. dot에는 지정하지 않습니다."],
          ["dot", "false", "내용 없이 채워진 원을 표시합니다. sm·md·lg 지름은 6·8·10px입니다."],
          ["max", "undefined", "children가 숫자이고 이 값보다 크면 max+로 표시합니다. 문구와 아이콘은 바꾸지 않습니다."],
          ["ref", "undefined", "배지 span을 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="BadgeAnchor 속성"
        contracts="BadgeAnchor"
        rows={[
          ["children", "필수", "배지를 겹쳐 놓을 기준 요소입니다."],
          ["badge", "undefined", "모서리에 표시할 Badge입니다. null이면 표시하지 않습니다."],
          ["offset", "top 0 · right 0", "기준 모서리에서 떨어진 거리(px)입니다. top과 bottom, right와 left 중 하나씩 지정합니다."],
          ["ref", "undefined", "기준 요소와 배지를 감싼 span을 가리킵니다."],
        ]}
      />
    </Section>
  );
}
