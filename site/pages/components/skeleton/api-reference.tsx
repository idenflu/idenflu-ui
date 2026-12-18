import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="skeleton-api"
      numbered={false}
      title="Skeleton API"
      description={"Skeleton은 aria-hidden 처리된 span입니다. 불러오는 중이라는 사실은 둘러싼 영역의 aria-busy나 role=\"status\"와 상태 설명으로 알립니다."}
    >
      <ReferenceTable
        label="Skeleton 속성"
        contracts="Skeleton"
        rows={[
          ["shape", "square", "square·rounded·circle 중 모양입니다."],
          ["width / height", "undefined", "크기입니다. 숫자는 픽셀이며 CSS 길이 문자열도 받습니다. style에 같은 크기 속성이 있으면 style 값이 적용됩니다."],
          ["animation", "pulse", "pulse·wave 또는 false로 애니메이션을 정합니다. 움직임 줄이기 설정에서는 멈춥니다."],
          ["ref", "undefined", "스켈레톤 span을 가리킵니다."],
        ]}
      />
    </Section>
  );
}
