import { CodeBlock } from "@idenflu/idf-ui-react";

export function CodeExample({
  title,
  children,
}: {
  title: string;
  children: string;
}) {
  return (
    <div className="site-convenience-reference-group">
      <h3 className="site-example-title">{title}</h3>
      <CodeBlock
        code={children}
        language="tsx"
        aria-label={title}
        copy
        maxHeight={480}
      />
    </div>
  );
}
