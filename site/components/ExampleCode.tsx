import type * as React from "react";
import { ExampleFrame } from "./ExampleFrame";

/**
 * An example and its copy code on a page that has several. A shared link to the address of
 * the code opens it. The address ends in -title like a Section heading, so moved links
 * resolve both the same way.
 */
export function ExampleCode({ id, title, code, children }: {
  id: string;
  title: string;
  code: string;
  children?: React.ReactNode;
}) {
  return (
    <ExampleFrame
      code={code}
      language="tsx"
      label={title}
      maxHeight={480}
      codeId={`${id}-title`}
      heading={<span className="site-example-title">{title}</span>}
    >
      {children}
    </ExampleFrame>
  );
}
