import { CodeBlock } from "@idenflu/idf-ui-react";

export function ExampleSource({
  id,
  code,
  title = "React 사용 예시",
}: {
  id: string;
  code: string;
  title?: string;
}) {
  return (
    <div className="studio-convenience-reference-group">
      <h3 id={id} data-document-section className="react-studio-example-title">
        {title}
      </h3>
      <CodeBlock code={code} language="tsx" copy maxHeight={480} aria-label="React 사용 예시 코드" />
    </div>
  );
}
