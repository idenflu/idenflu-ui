import * as React from "react";
import { cva } from "class-variance-authority";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { lockDialogScroll } from "../../shared/dialog-scroll-lock";
import { useEscapeLayer } from "../../shared/escape-layer";
import { enterModal } from "../../shared/modal-stack";
import { useValue } from "../../shared/use-value";
import { Size } from "../../shared/types";
import {
  rememberOpener,
  restoreOpenerFocus,
  tabSequence,
} from "./dialog-focus";

type OpenProps = {
  /** Shows the dialog while true. Leave it out to let the dialog keep its own state. */
  open?: boolean;
  /** Initial state when open is left out. Defaults to false. */
  defaultOpen?: boolean;
  /** Called with false on Escape, a backdrop click or a form method="dialog" submission. */
  onOpenChange?: (open: boolean) => void;
};

export type DialogProps = OpenProps & {
  modal?: boolean;
  closeOnBackdrop?: boolean;
  variant?: "default" | "divided";
  size?: Size | number;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
} & Omit<React.DialogHTMLAttributes<HTMLDialogElement>, "open" | "onClose">;

const dialogClasses = cva("idsDialog-root", {
  variants: {
    variant: {
      default: null,
      divided: "idsDialog-divided",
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

/**
 * Browsers center only modal dialogs. Marks a non-modal one for centering unless
 * the app positions it, for example with bottom alone, which a centering inset
 * would override. Call while it is closed: computed insets then still read auto.
 */
const markDefaultPosition = (dialog: HTMLDialogElement, modal: boolean) => {
  dialog.removeAttribute("data-centered");
  const style = dialog.ownerDocument.defaultView?.getComputedStyle(dialog);
  if (
    !modal &&
    style?.position === "fixed" &&
    style.top === "auto" &&
    style.bottom === "auto"
  )
    dialog.setAttribute("data-centered", "");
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
  size,
  style,
  initialFocusRef,
  onClick,
  onFocus,
  onKeyDown,
  onSubmit,
  onPointerDownCapture,
  onPointerCancelCapture,
  ...props
}, forwardedRef) {
  const [open, setOpen] = useValue(controlledOpen, defaultOpen, onOpenChange);
  const customSize =
    typeof size === "number" ? { "--dialog-size": `${size}px` } : undefined;
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useImperativeHandle(forwardedRef, () => ref.current!, []);
  const openedAsModal = React.useRef<boolean | null>(null);
  const modalExit = React.useRef<(() => void) | undefined>(undefined);
  const activeModal = openedAsModal.current ?? modal;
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
  // An explicit name from the caller wins over the DialogTitle link.
  const labelledBy =
    props["aria-labelledby"] ??
    (props["aria-label"] == null ? titleId : undefined);
  useClientLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      const lock = activeModal
        ? lockDialogScroll(dialog.ownerDocument)
        : undefined;
      try {
        if (!dialog.open) {
          exitModal();
          rememberOpener(dialog);
          markDefaultPosition(dialog, activeModal);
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
        lock?.restorePosition();
      } catch (error) {
        lock?.release();
        throw error;
      }
      return lock?.release;
    } else if (!open) {
      backdropPointerDown.current = false;
      openedAsModal.current = null;
      exitModal();
      if (dialog.open) dialog.close();
      restoreOpenerFocus(dialog);
    }
  }, [open, activeModal, initialFocusRef, nativeCloses]);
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
      className={dialogClasses({ variant, className })}
      data-size={size}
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
      onSubmit={(event) => {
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
        {children}
      </DialogTitleContext.Provider>
    </dialog>
  );
});

export interface DialogTitleProps
  extends React.HTMLAttributes<HTMLHeadingElement> {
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
      className={cva("idsDialog-actions")({ className })}
    />
  );
});
