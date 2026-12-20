import * as React from "react";
import { documentPages } from "./pages";
import { UsageExample } from "./usage-example";
import completeExamples from "./dist/complete-examples.json";

export default function DocumentContent({ route }: { route: string }) {
  const page = documentPages[route];
  const Page = page?.Page;
  const complete = completeExamples[route as keyof typeof completeExamples];
  const code = complete || page?.usage;
  return (
    <>
      {Page && <Page />}
      {code && !page?.inlineUsage && <UsageExample code={code} complete={Boolean(complete)} />}
    </>
  );
}
