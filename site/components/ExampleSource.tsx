import type * as React from "react";
import { ExampleFrame } from "./ExampleFrame";

/** An example whose code has a heading in the contents. Without children it shows the code alone. */
export function ExampleSource({
  id,
  code,
  title = "React 사용 예시",
  label = "React 사용 예시 코드",
  layout,
  children,
}: {
  id: string;
  code: string;
  title?: string;
  /** Code region name; give each source on a page its own name. */
  label?: string;
  layout?: "fill" | "center";
  children?: React.ReactNode;
}) {
  return (
    <ExampleFrame
      code={code}
      language="tsx"
      label={label}
      maxHeight={480}
      layout={layout}
      heading={<h3 id={id} data-document-section className="site-example-title">{title}</h3>}
    >
      {children}
    </ExampleFrame>
  );
}
