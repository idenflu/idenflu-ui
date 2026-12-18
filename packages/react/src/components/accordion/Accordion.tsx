import * as React from "react";
import { cva } from "class-variance-authority";
import { KeyboardArrowDownIcon, KeyboardArrowUpIcon } from "../../icons";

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
  title: React.ReactNode;
}

const accordionItemClasses = cva("idsAccordion-item");

export const AccordionItem = React.forwardRef<
  HTMLDetailsElement,
  AccordionItemProps
>(function AccordionItem({ title, children, className, ...props }, ref) {
  const [isOpen, setIsOpen] = React.useState(false);

  const handleToggle = () => {
    setIsOpen(!isOpen);
  };

  return (
    <details
      {...props}
      ref={ref}
      className={accordionItemClasses({ className })}
      onToggle={handleToggle}
    >
      <summary className="idsAccordion-header">
        <span className="idsAccordion-title">{title}</span>
        {isOpen ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
      </summary>
      <div className="idsAccordion-body">{children}</div>
    </details>
  );
});
