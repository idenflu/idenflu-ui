import * as React from "react";
import { ButtonGroupContext, ButtonGroupTrigger } from "../../shared/button-group";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { dataAttributes } from "../../shared/forwarded-props";
import { type PopupPlacement, usePopupPosition } from "../../shared/popup-position";
import { useEscapeLayer } from "../../shared/escape-layer";
import { useOutsidePress } from "../../shared/use-outside-press";
import { useTriggerRef } from "../../shared/use-trigger-ref";
import { useValue } from "../../shared/use-value";

type TriggerProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  React.RefAttributes<HTMLButtonElement>;
export interface PopoverClassNames {
  /** 내용을 표시하는 팝업입니다. */
  popup?: string;
}

export type PopoverProps = {
  /**
   * 팝오버를 여는 버튼 요소입니다. 커스텀 컴포넌트는 전달받은 속성과 ref를 실제
   * button에 연결해야 합니다.
   */
  trigger: React.ReactElement<TriggerProps>;
  /** 팝오버 안에 표시할 내용입니다. */
  children: React.ReactNode;
  /**
   * 팝오버의 접근 가능한 이름입니다. 생략하면 트리거의 이름을 연결합니다.
   * @defaultValue undefined
   */
  label?: string;
  /**
   * 트리거 아래에서 맞출 위치입니다. 아래 공간이 부족하면 위로 열고, 위아래 모두
   * 부족하면 더 넓은 쪽에 맞춰 안에서 스크롤합니다.
   * @defaultValue 'bottom-start'
   */
  placement?: PopupPlacement;
  /**
   * 열림 상태를 앱에서 제어합니다. 생략하면 팝오버가 상태를 직접 관리합니다.
   * @defaultValue undefined
   */
  open?: boolean;
  /**
   * open을 생략했을 때의 처음 열림 상태입니다.
   * @defaultValue false
   */
  defaultOpen?: boolean;
  /**
   * 트리거, Escape, 바깥 클릭, 포커스 이탈로 열기·닫기를 요청하면 다음 상태를
   * 전달합니다.
   * @defaultValue undefined
   */
  onOpenChange?: (open: boolean) => void;
  /**
   * 트리거를 감싼 바깥 요소의 id입니다. data-* 속성도 같은 요소에 전달합니다.
   * @defaultValue undefined
   */
  id?: string;
  /**
   * 팝업에 클래스를 추가합니다.
   * @defaultValue undefined
   */
  classNames?: PopoverClassNames;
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
  classNames,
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
      <ButtonGroupTrigger>{triggerElement}</ButtonGroupTrigger>
      <div
        className={`idsPopover-content${classNames?.popup ? ` ${classNames.popup}` : ""}`}
        ref={content}
        id={contentId}
        data-placement={placement}
        role="dialog"
        tabIndex={open ? (needsTabStop ? 0 : -1) : undefined}
        aria-label={label}
        aria-labelledby={label ? undefined : triggerId}
        hidden={!open}
      >
        <ButtonGroupContext.Provider value={null}>{children}</ButtonGroupContext.Provider>
      </div>
    </div>
  );
});
