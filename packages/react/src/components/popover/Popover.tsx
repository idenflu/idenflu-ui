import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { type PopupAlign, usePopupPosition } from "../../shared/popup-position";
import { useEscapeLayer } from "../../shared/escape-layer";
import { useOutsidePointerDown } from "../../shared/use-outside-pointer-down";
import { useTriggerRef } from "../../shared/use-trigger-ref";
import { useValue } from "../../shared/use-value";

type TriggerProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  React.RefAttributes<HTMLButtonElement>;
export type PopoverProps = {
  trigger: React.ReactElement<TriggerProps>;
  children: React.ReactNode;
  label?: string;
  align?: PopupAlign;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export const Popover = ({
  trigger,
  children,
  label,
  align = "start",
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
}: PopoverProps) => {
  const [open, setOpen] = useValue(controlledOpen, defaultOpen, onOpenChange);
  const wrap = React.useRef<HTMLDivElement>(null);
  const button = React.useRef<HTMLButtonElement>(null);
  const content = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  useEscapeLayer(open, wrap, () => {
    setOpen(false);
    button.current?.focus();
  });
  const previouslyOpen = React.useRef(open);
  useClientLayoutEffect(() => {
    if (
      previouslyOpen.current &&
      !open &&
      wrap.current?.contains(document.activeElement)
    )
      button.current?.focus();
    previouslyOpen.current = open;
  }, [open]);
  usePopupPosition(open, align, button, content);
  useOutsidePointerDown(open, wrap, () => setOpen(false));
  const setTriggerRef = useTriggerRef(trigger, button);
  const triggerElement = React.cloneElement(trigger, {
    ref: setTriggerRef,
    "aria-expanded": open,
    "aria-controls": id,
    onClick: (event) => {
      trigger.props.onClick?.(event);
      if (!event.defaultPrevented) setOpen(!open);
    },
  });
  return (
    <div className="idsPopover-root" ref={wrap}>
      {triggerElement}
      <div
        className="idsPopover-content"
        ref={content}
        id={id}
        data-align={align}
        role="region"
        aria-label={label}
        hidden={!open}
      >
        {children}
      </div>
    </div>
  );
};
