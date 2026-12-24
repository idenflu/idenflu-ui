import { setDataFlag } from "../../shared/data-flag";
import * as React from "react";
import { ButtonGroupContext } from "../../shared/button-group";
import { createPortal } from "react-dom";
import { cva } from "class-variance-authority";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { ControlSizeContext } from "../../shared/control-size";
import { lockDialogScroll } from "../../shared/dialog-scroll-lock";
import { useEscapeLayer } from "../../shared/escape-layer";
import { enterModal } from "../../shared/modal-stack";
import {
  focusPressedControl,
  hidePressedRing,
  trackPress,
} from "../../shared/press-focus";
import { useValue } from "../../shared/use-value";
import { Size } from "../../shared/types";
import {
  rememberOpener,
  restoreOpenerFocus,
  tabSequence,
} from "./dialog-focus";
import { holdPlace, readPlace } from "./dialog-leave";

type OpenProps = {
  /**
   * 열림 상태를 앱에서 제어합니다. 생략하면 창이 상태를 직접 관리합니다.
   * @defaultValue undefined
   */
  open?: boolean;
  /**
   * open을 생략했을 때의 처음 열림 상태입니다.
   * @defaultValue false
   */
  defaultOpen?: boolean;
  /**
   * Escape, 배경 클릭, method="dialog" 폼 제출로 닫기를 요청하면 false를
   * 전달합니다. open을 true로 유지하면 창과 입력값, 포커스가 그대로 남습니다.
   * @defaultValue undefined
   */
  onOpenChange?: (open: boolean) => void;
};

export type DialogProps = OpenProps & {
  /**
   * 모달로 열어 배경 조작과 스크롤을 막고 포커스를 창 안에 유지합니다. 열린 동안
   * 바꾼 값은 다시 열 때 적용합니다.
   * @defaultValue true
   */
  modal?: boolean;
  /**
   * 모달 배경을 누르면 닫기를 요청합니다. false여도 Escape로 닫을 수 있습니다.
   * @defaultValue false
   */
  closeOnBackdrop?: boolean;
  /**
   * divided는 머리글 아래와 동작 영역 위에 구분선을 표시합니다.
   * @defaultValue 'default'
   */
  variant?: "default" | "divided";
  /**
   * 창과 모달 배경을 여닫을 때 모션을 적용합니다. 동작 줄이기 설정에서는 즉시
   * 여닫습니다.
   * @defaultValue true
   */
  motion?: boolean;
  /**
   * 창의 너비입니다. sm은 360px, md는 640px, lg는 800px이고 숫자는 픽셀입니다.
   * 생략하면 내용의 너비를 따릅니다.
   * @defaultValue undefined
   */
  size?: Size | number;
  /**
   * 열릴 때 포커스를 받을 창 안의 요소입니다. 삭제 확인에서는 취소 버튼을
   * 지정합니다. 생략하면 브라우저의 기본 포커스를 사용합니다.
   * @defaultValue undefined
   */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
} & Omit<React.DialogHTMLAttributes<HTMLDialogElement>, "open" | "onClose">;

const dialogClasses = cva("idsDialog-root", {
  variants: {
    size: {
      sm: "idsDialog-sm",
      md: "idsDialog-md",
      lg: "idsDialog-lg",
    },
    variant: {
      default: null,
      divided: "idsDialog-divided",
    },
    motion: {
      true: "idsDialog-motion",
      false: null,
    },
  },
});

/** Tab and Shift+Tab cycle inside the modal instead of reaching the browser UI. */
const wrapTab = (
  dialog: HTMLDialogElement,
  event: React.KeyboardEvent<HTMLElement>
) => {
  const from = event.target as Element;
  if (event.defaultPrevented || event.key !== "Tab" || !dialog.contains(from))
    return;
  const targets = tabSequence(dialog, from, event.shiftKey);
  if (!targets) return;
  event.preventDefault();
  const doc = dialog.ownerDocument;
  for (const target of targets) {
    target.focus();
    if (doc.activeElement === target) return;
  }
  dialog.focus();
};

const revealDialogFocus = (
  dialog: HTMLDialogElement,
  target: HTMLElement
) => {
  const content = target.closest<HTMLElement>(".idsDialog-content");
  if (
    content?.parentElement !== dialog ||
    target === content ||
    target.closest("dialog, [popover]") !== dialog
  )
    return;
  const top = content.getBoundingClientRect().top + content.clientTop;
  const bottom = top + content.clientHeight;
  const field = target.getBoundingClientRect();
  if (field.top < top) content.scrollTop -= top - field.top;
  else if (field.bottom > bottom) content.scrollTop += field.bottom - bottom;
};

/** Inputs whose Enter submits their form. The others open a picker or press themselves. */
const submitsOnEnter = (element: Element): element is HTMLInputElement =>
  element.localName === "input" &&
  !/^(button|color|file|image|reset|submit)$/.test(
    (element as HTMLInputElement).type
  );

/**
 * Enter in a field presses the first submit button of its form. For a dialog placed in a
 * form that button is usually behind the dialog, so only one inside the dialog counts.
 * The browser decides for a form that wraps nothing but the dialog, and for a field linked
 * with its own form attribute.
 */
const submitFromDialog = (
  dialog: HTMLDialogElement,
  event: React.KeyboardEvent<HTMLElement>
) => {
  const field = event.target as Element;
  if (
    event.defaultPrevented ||
    event.key !== "Enter" ||
    event.nativeEvent.isComposing ||
    event.nativeEvent.keyCode === 229 ||
    !dialog.contains(field) ||
    !submitsOnEnter(field) ||
    field.hasAttribute("form") ||
    !field.form?.contains(dialog)
  )
    return;
  const elements = [...field.form.elements] as HTMLButtonElement[];
  const own = elements.filter((element) => dialog.contains(element));
  if (own.length === elements.length) return;
  event.preventDefault();
  own.find((element) => element.type === "submit")?.click();
};

/**
 * React passes events on to the parents of the dialog, even out of a portal, and there the
 * form of another place would take them as its own. Only React stops: a listener the app
 * added to the document still hears the native event.
 */
const keepFromParents = (event: React.SyntheticEvent) => {
  event.isPropagationStopped = () => true;
};

/**
 * Whether the app leaves the vertical position of the dialog alone. Setting bottom
 * alone counts as positioning it. Call while the dialog has no box: computed insets
 * then still read auto.
 */
const hasDefaultPosition = (dialog: HTMLDialogElement) => {
  dialog.removeAttribute("data-centered");
  const style = dialog.ownerDocument.defaultView?.getComputedStyle(dialog);
  return (
    style?.position === "fixed" &&
    style.top === "auto" &&
    style.bottom === "auto"
  );
};

/** DialogTitle reports its ID so the dialog can name itself after the title. */
const DialogTitleContext = React.createContext<React.Dispatch<
  React.SetStateAction<string | undefined>
> | null>(null);

/** Native dialog with modal focus wrapping and shared Escape-layer ordering. ref is the dialog element. */
export const Dialog = React.forwardRef<
  HTMLDialogElement,
  DialogProps
>(function Dialog({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  children,
  className,
  modal = true,
  closeOnBackdrop = false,
  variant = "default",
  motion = true,
  size,
  style,
  initialFocusRef,
  onClick,
  onFocus,
  onKeyDown,
  onReset,
  onSubmit,
  onPointerDownCapture,
  onPointerCancelCapture,
  ...props
}, forwardedRef) {
  const [open, setOpen] = useValue(controlledOpen, defaultOpen, onOpenChange);
  const customSize =
    typeof size === "number" ? { "--_ids-dialog-size": `${size}px` } : undefined;
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useImperativeHandle(forwardedRef, () => ref.current!, []);
  const openedAsModal = React.useRef<boolean | null>(null);
  const modalExit = React.useRef<(() => void) | undefined>(undefined);
  const activeModal = openedAsModal.current ?? modal;
  const defaultPosition = React.useRef(false);
  const lockedPlace = React.useRef<DOMRect | undefined>(undefined);
  const releasePlace = React.useRef<(() => void) | undefined>(undefined);
  const backdropPointerDown = React.useRef(false);
  const exitModal = () => {
    modalExit.current?.();
    modalExit.current = undefined;
  };
  const [titleId, setTitleId] = React.useState<string>();
  const [nativeCloses, countNativeClose] = React.useReducer(
    (count: number) => count + 1,
    0
  );
  // Browsers stop the submit and reset events of a nested form at the outer one, below the
  // root where React listens. The app's onSubmit would not run and the page would load the
  // form's address. React also listens on the container of a portal, so a dialog in a form
  // renders its content through a portal into itself. The content stays where it is.
  const [formHost, setFormHost] = React.useState<HTMLDialogElement | null>(null);
  // An explicit name from the caller wins over the DialogTitle link.
  const labelledBy =
    props["aria-labelledby"] ??
    (props["aria-label"] == null ? titleId : undefined);
  useClientLayoutEffect(() => {
    // Does not wait for a form to appear in the dialog. Moving the content mounts it again,
    // which loses nothing now but would lose what the user has typed by then.
    const dialog = ref.current;
    if (!formHost && dialog?.closest("form")) setFormHost(dialog);
  });
  useClientLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    trackPress(dialog.ownerDocument);
    if (open) {
      // Opens once the content is in the portal, so focus lands on what stays.
      if (!formHost && dialog.closest("form")) return;
      releasePlace.current?.();
      releasePlace.current = undefined;
      const lock = activeModal
        ? lockDialogScroll(dialog.ownerDocument)
        : undefined;
      try {
        if (!dialog.open) {
          exitModal();
          focusPressedControl(dialog.ownerDocument);
          rememberOpener(dialog);
          // A dialog opened again while it fades out still has a box, so the last reading applies.
          if (!dialog.getClientRects().length)
            defaultPosition.current = hasDefaultPosition(dialog);
          // Browsers center only modal dialogs.
          setDataFlag(
            dialog,
            "data-centered",
            !activeModal && defaultPosition.current
          );
          if (activeModal) dialog.showModal();
          else dialog.show();
        }
        openedAsModal.current = activeModal;
        if (activeModal && !modalExit.current)
          modalExit.current = enterModal({
            element: dialog,
            wrapTab: (event) => wrapTab(dialog, event),
          });
        const target = initialFocusRef?.current;
        if (target && dialog.contains(target))
          target.focus({ preventScroll: true });
        hidePressedRing(dialog.ownerDocument);
        lock?.restorePosition();
      } catch (error) {
        lock?.release();
        throw error;
      }
      return (
        lock &&
        (() => {
          lockedPlace.current = readPlace(dialog);
          lock.release();
        })
      );
    } else if (!open) {
      backdropPointerDown.current = false;
      openedAsModal.current = null;
      exitModal();
      // Every dialog closed in this update has ended its scroll lock by now.
      const before = lockedPlace.current;
      const after = before && readPlace(dialog);
      lockedPlace.current = undefined;
      if (dialog.open) dialog.close();
      if (before && after)
        releasePlace.current = holdPlace(
          dialog,
          before.left - after.left,
          before.top - after.top
        );
      restoreOpenerFocus(dialog);
    }
  }, [open, activeModal, initialFocusRef, nativeCloses, formHost]);
  useClientLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    return () => {
      const { activeElement } = dialog.ownerDocument;
      const last = dialog.contains(activeElement) ? activeElement : null;
      exitModal();
      // A dialog removed while open never runs close(). Wait until React has
      // removed it and the app's effects ran; Strict Mode keeps it in place.
      queueMicrotask(() => {
        if (!dialog.isConnected) restoreOpenerFocus(dialog, last);
      });
    };
  }, []);
  const isTopLayer = useEscapeLayer(open, ref, () => setOpen(false));
  const isBackdrop = (
    event:
      | React.MouseEvent<HTMLDialogElement>
      | React.PointerEvent<HTMLDialogElement>
  ) => {
    if (event.target !== event.currentTarget) return false;
    const bounds = event.currentTarget.getBoundingClientRect();
    return (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    );
  };
  return (
    <dialog
      {...props}
      aria-modal={props["aria-modal"] ?? (activeModal ? undefined : false)}
      aria-labelledby={labelledBy}
      ref={ref}
      className={dialogClasses({
        variant,
        size: typeof size === "number" ? undefined : size,
        motion,
        className,
      })}
      style={customSize ? { ...customSize, ...style } : style}
      onFocus={(event) => {
        revealDialogFocus(event.currentTarget, event.target);
        onFocus?.(event);
      }}
      onPointerDownCapture={(event) => {
        backdropPointerDown.current =
          closeOnBackdrop &&
          event.isPrimary &&
          event.button === 0 &&
          isBackdrop(event);
        onPointerDownCapture?.(event);
        if (event.defaultPrevented) backdropPointerDown.current = false;
      }}
      onPointerCancelCapture={(event) => {
        backdropPointerDown.current = false;
        onPointerCancelCapture?.(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (activeModal) wrapTab(event.currentTarget, event);
        submitFromDialog(event.currentTarget, event);
      }}
      onClick={(event) => {
        const beganOnBackdrop = backdropPointerDown.current;
        backdropPointerDown.current = false;
        onClick?.(event);
        if (
          !event.defaultPrevented &&
          event.detail > 0 &&
          closeOnBackdrop &&
          beganOnBackdrop &&
          isBackdrop(event)
        )
          setOpen(false);
      }}
      onReset={(event) => {
        keepFromParents(event);
        onReset?.(event);
      }}
      onSubmit={(event) => {
        keepFromParents(event);
        onSubmit?.(event);
        const form = event.target as HTMLFormElement;
        const submitter = (event.nativeEvent as SubmitEvent).submitter;
        const method =
          submitter?.getAttribute("formmethod") ?? form.getAttribute("method");
        if (
          event.defaultPrevented ||
          method?.toLowerCase() !== "dialog" ||
          form.closest("dialog") !== event.currentTarget
        )
          return;
        // The browser would close the dialog even if the app keeps it open.
        event.preventDefault();
        const value = submitter?.getAttribute("value");
        if (value != null) event.currentTarget.returnValue = value;
        setOpen(false);
      }}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (isTopLayer()) setOpen(false);
      }}
      onClose={(event) => {
        if (
          event.target === event.currentTarget &&
          open &&
          !event.currentTarget.open
        ) {
          setOpen(false);
          // Closed by script or the browser. Shows the dialog again if the app keeps it open.
          countNativeClose();
        }
      }}
    >
      <DialogTitleContext.Provider value={setTitleId}>
        <ButtonGroupContext.Provider value={null}>
          <ControlSizeContext.Provider value={undefined}>
            {formHost ? createPortal(children, formHost) : children}
          </ControlSizeContext.Provider>
        </ButtonGroupContext.Provider>
      </DialogTitleContext.Provider>
    </dialog>
  );
});

export interface DialogTitleProps
  extends React.HTMLAttributes<HTMLHeadingElement> {
  /**
   * 제목의 HTML 계층입니다. 글자 크기는 바뀌지 않습니다.
   * @defaultValue 'h2'
   */
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
}

export const DialogTitle = React.forwardRef<
  HTMLHeadingElement,
  DialogTitleProps
>(({ as: Heading = "h2", className, id: idProp, ...props }, ref) => {
  const register = React.useContext(DialogTitleContext);
  const generated = React.useId();
  const id = idProp ?? (register ? `${generated}-title` : undefined);
  useClientLayoutEffect(() => {
    if (!register || !id) return;
    register(id);
    return () => register((current) => (current === id ? undefined : current));
  }, [register, id]);
  return (
    <Heading
      {...props}
      id={id}
      ref={ref}
      className={cva("idsDialog-title")({ className })}
    />
  );
});

export const DialogContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => {
  return (
    <div
      {...props}
      ref={ref}
      className={cva("idsDialog-content")({ className })}
    />
  );
});

export const DialogActions = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => {
  return (
    <div
      {...props}
      ref={ref}
      data-ids-dialog-actions="true"
      className={cva("idsDialog-actions")({ className })}
    />
  );
});
