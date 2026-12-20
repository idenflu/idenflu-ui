import { CodeBlock } from "@idenflu/idf-ui-react";

export function ExampleSource({
  id,
  code,
  title = "React 사용 예시",
  label = "React 사용 예시 코드",
}: {
  id: string;
  code: string;
  title?: string;
  /** Code region name; give each source on a page its own name. */
  label?: string;
}) {
  return (
    <div className="site-convenience-reference-group">
      <h3 id={id} data-document-section className="site-example-title">
        {title}
      </h3>
      <CodeBlock code={code} language="tsx" copy maxHeight={480} aria-label={label} />
    </div>
  );
}
