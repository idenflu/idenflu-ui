import { Accordion, AccordionItem, CodeBlock } from "@idenflu/idf-ui-react";

/**
 * Copy code of one example on a page that has several. It starts closed so that the next
 * example stays near; a shared link to its address opens it. The address ends in -title
 * like a Section heading, so moved links resolve both the same way.
 */
export function ExampleCode({ id, title, code }: { id: string; title: string; code: string }) {
  return (
    <Accordion className="site-example-code">
      <AccordionItem
        id={`${id}-title`}
        title={title}
        onFocus={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.open = true;
        }}
      >
        <CodeBlock code={code} language="tsx" copy maxHeight={480} aria-label={title} />
      </AccordionItem>
    </Accordion>
  );
}
