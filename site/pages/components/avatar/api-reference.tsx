import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="avatar-api"
      numbered={false}
      title="Avatar API"
      description={"Avatar는 span으로 렌더링합니다. 이니셜이나 아이콘은 children으로 제공하며, 사람을 식별하는 이미지로 쓰면 role=\"img\"와 이름을 함께 지정합니다."}
    >
      <ReferenceTable
        label="Avatar 속성"
        contracts="Avatar"
        rows={[
          ["children", "undefined", "이니셜, 이미지 또는 아이콘을 넣습니다."],
          ["role / aria-label", "undefined", "이미지로 의미를 전달할 때 img 역할과 실제 이름을 지정합니다."],
          ["ref", "undefined", "아바타 span을 가리킵니다."],
          ["size", "md", "sm·md·lg 크기입니다."],
          ["shape", "circle", "circle은 원형, square는 각진 모서리입니다."],
          ["color", "primary", "primary는 브랜드 색 배경, neutral은 중립 배경입니다."],
        ]}
      />
    </Section>
  );
}
