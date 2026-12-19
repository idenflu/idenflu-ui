import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="divider-api"
      numbered={false}
      title="Divider API"
      description={"구분에 의미가 있으면 방향이나 문구를 전달하고, 장식용이면 decorative를 지정합니다."}
    >
      <ReferenceTable
        label="Divider 속성"
        contracts="Divider"
        rows={[
          ["orientation", "horizontal", "구분 방향을 지정하며 접근성 트리에도 방향을 전달합니다. 세로 구분선은 flex·grid 부모에서 높이에 맞춰 늘어나고, 블록 안에서는 한 줄 높이로 표시하므로 style로 높이를 지정합니다."],
          ["label", "undefined", "표시 문구를 지정합니다. 별도 접근성 이름이 없으면 이 문구를 구분선의 이름으로 연결합니다."],
          ["decorative", "false", "true이면 보조 기술에서 구분선을 숨깁니다. false이면 separator 역할로 제공합니다."],
          ["variant", "solid", "solid 또는 dashed 선입니다."],
          ["align", "center", "label이 있을 때 라벨 위치를 start·center·end로 정합니다."],
        ]}
      />
    </Section>
  );
}
