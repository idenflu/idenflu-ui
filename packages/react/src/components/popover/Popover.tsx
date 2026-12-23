import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { dataAttributes } from "../../shared/forwarded-props";
import { type PopupPlacement, usePopupPosition } from "../../shared/popup-position";
import { useEscapeLayer } from "../../shared/escape-layer";
import { useOutsidePress } from "../../shared/use-outside-press";
import { useTriggerRef } from "../../shared/use-trigger-ref";
import { useValue } from "../../shared/use-value";

type TriggerProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  React.RefAttributes<HTMLButtonElement>;
export type PopoverProps = {
  trigger: React.ReactElement<TriggerProps>;
  children: React.ReactNode;
  label?: string;
  /** Opens below the trigger at its start, center or end edge and flips above when needed. */
  placement?: PopupPlacement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * 트리거를 감싼 바깥 요소의 id입니다. data-* 속성도 같은 요소에 전달합니다.
   * @defaultValue undefined
   */
  id?: string;
};

export const Popover = React.forwardRef<
  HTMLDivElement,
  PopoverProps
>(function Popover({
  trigger,
  children,
  label,
  placement = "bottom-start",
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  id,
  ...props
}, ref) {
  const [open, setOpen] = useValue(controlledOpen, defaultOpen, onOpenChange);
  const wrap = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => wrap.current!, []);
  const button = React.useRef<HTMLButtonElement>(null);
  const content = React.useRef<HTMLDivElement>(null);
  const contentId = React.useId();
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
  const needsTabStop = usePopupPosition(open, placement, button, content);
  const close = () => setOpen(false);
  const markInsidePointer = useOutsidePress(open, wrap, "pointerdown", close);
  // Focus that leaves both the trigger and the content closes the popover, as in
  // DropdownMenu. React reports focus in portals rendered by the content to the
  // root's onFocus before the document listener runs, so those keep it open.
  // The content itself takes focus from presses on labels, text and gaps, so an
  // ancestor with tabIndex={-1} cannot take that focus and close the popover.
  const leavingTo = React.useRef<EventTarget | null>(null);
  const latestClose = React.useRef(close);
  latestClose.current = close;
  React.useEffect(() => {
    if (!open) return;
    const owner = wrap.current?.ownerDocument ?? document;
    const handle = (event: FocusEvent) => {
      const target = leavingTo.current;
      leavingTo.current = null;
      if (target && target === event.target) latestClose.current();
    };
    owner.addEventListener("focusin", handle);
    return () => owner.removeEventListener("focusin", handle);
  }, [open]);
  const setTriggerRef = useTriggerRef(trigger, button);
  const triggerId = trigger.props.id ?? `${contentId}-trigger`;
  const triggerElement = React.cloneElement(trigger, {
    ref: setTriggerRef,
    id: label ? trigger.props.id : triggerId,
    "aria-haspopup": "dialog",
    "aria-expanded": open,
    "aria-controls": contentId,
    onClick: (event) => {
      trigger.props.onClick?.(event);
      if (!event.defaultPrevented) setOpen(!open);
    },
  });
  return (
    <div
      {...dataAttributes(props)}
      id={id}
      className="idsPopover-root"
      ref={wrap}
      onPointerDownCapture={markInsidePointer}
      onFocus={() => {
        leavingTo.current = null;
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        // A null target means the window or a non-focusable area took focus.
        leavingTo.current =
          next && !event.currentTarget.contains(next) ? next : null;
      }}
    >
      {triggerElement}
      <div
        className="idsPopover-content"
        ref={content}
        id={contentId}
        data-placement={placement}
        role="dialog"
        tabIndex={open ? (needsTabStop ? 0 : -1) : undefined}
        aria-label={label}
        aria-labelledby={label ? undefined : triggerId}
        hidden={!open}
      >
        {children}
      </div>
    </div>
  );
});
