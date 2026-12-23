import * as React from "react";
import { cva } from "class-variance-authority";
import { KeyboardArrowDownIcon } from "../../icons";

export interface AccordionProps extends React.HTMLAttributes<HTMLDivElement> {}

const accordionClasses = cva("idsAccordion-root");

export const Accordion = React.forwardRef<HTMLDivElement, AccordionProps>(
  function Accordion({ className, ...props }, ref) {
    return (
      <div {...props} ref={ref} className={accordionClasses({ className })} />
    );
  }
);

export interface AccordionItemProps
  extends Omit<React.DetailsHTMLAttributes<HTMLDetailsElement>, "title"> {
  /** 항목을 여닫는 제목입니다. 닫혀 있을 때도 표시합니다. */
  title: React.ReactNode;
}

const accordionItemClasses = cva("idsAccordion-item");

export const AccordionItem = React.forwardRef<
  HTMLDetailsElement,
  AccordionItemProps
>(function AccordionItem({ title, children, className, ...props }, ref) {
  // The arrow follows the native open state through CSS, so the caller's onToggle,
  // open and defaultOpen-like usage all reach <details> unchanged.
  return (
    <details
      {...props}
      ref={ref}
      className={accordionItemClasses({ className })}
    >
      <summary className="idsAccordion-header">
        <span className="idsAccordion-title">{title}</span>
        <KeyboardArrowDownIcon className="idsAccordion-icon" />
      </summary>
      <div className="idsAccordion-body">{children}</div>
    </details>
  );
});
