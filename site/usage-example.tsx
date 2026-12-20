import { CodeBlock } from "@idenflu/idf-ui-react";
import { Section } from "./components/Section";
import { UnpublishedNotice } from "./published-version-notice";

export function CodeContent({ code, label = "React 사용 예시 코드" }: { code: string; label?: string }) {
  return <CodeBlock code={code} language="tsx" copy maxHeight={480} aria-label={label} />;
}
export function UsageExample({
  code,
  complete = false,
}: {
  code: string;
  complete?: boolean;
}) {
  return (
    <Section
      title="React 사용 예시"
      description={
        complete
          ? "데이터·상태·이벤트를 포함한 실행 가능한 TSX 예제입니다. 복사 후 내보낸 컴포넌트를 렌더링하세요."
          : "예제에서 사용하는 주요 속성과 작성 방법입니다."
      }
    >
      <UnpublishedNotice code={code} />
      <CodeContent code={code} />
    </Section>
  );
}
