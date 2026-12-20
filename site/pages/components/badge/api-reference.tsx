import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="badge-api"
      numbered={false}
      title="Badge API"
      description={"Badge는 상태, 분류, 알림 개수를 표시하는 span입니다. 클릭하거나 선택하는 분류에는 Chip을 사용하세요. 다른 요소의 모서리에 겹쳐 표시할 때는 BadgeAnchor로 감쌉니다. id, title, aria-*, data-*, className 같은 표시용 속성을 span에 전달하며 이벤트 핸들러는 받지 않습니다."}
    >
      <ReferenceTable
        label="Badge 속성"
        contracts="Badge"
        rows={[
          ["children", "undefined", "표시할 글자나 숫자입니다. dot을 지정하면 넣지 않습니다. 문구와 함께 장식 아이콘을 넣을 수 있습니다."],
          ["size", "상위 크기", "sm·md·lg 크기입니다. 생략하면 상위 data-size를 따르고, 상위 크기가 없으면 md를 사용합니다. 높이·글자·아이콘·점·여백이 함께 바뀝니다. size를 지정한 아이콘은 그 크기를 유지합니다."],
          ["color", "neutral", "neutral·info·primary·success·warning·danger 중 색입니다. 진행 중·검토 중·안내는 Blue 상태색을 유지하는 info를, 브랜드 강조는 브랜드 단계를 따르는 primary를 사용합니다. 기본·반전·점 배지가 같은 색 역할을 따릅니다."],
          ["variant", "default", "default는 연한 배경, fill은 진한 상태 색 배경입니다."],
          ["shape", "rounded", "rounded는 --control-radius를 따르고, pill은 양끝을 둥글게 합니다. dot에는 지정하지 않습니다."],
          ["dot", "false", "내용 없이 채워진 원을 표시합니다. sm·md·lg 지름은 6·8·10px입니다."],
          ["max", "undefined", "children가 숫자나 숫자 문자열이고 이 값보다 크면 max+로 표시합니다. 문구와 아이콘은 바꾸지 않습니다. 0은 숨기지 않으므로 숨길지는 화면에서 정합니다."],
          ["ref", "undefined", "배지 span을 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="BadgeAnchor 속성"
        contracts="BadgeAnchor"
        rows={[
          ["children", "필수", "배지를 겹쳐 놓을 기준 요소입니다."],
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
