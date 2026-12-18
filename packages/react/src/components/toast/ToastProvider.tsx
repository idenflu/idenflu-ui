import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useLocale } from "../locale/LocaleProvider";
import { Toast, type ToastProps } from "./Toast";

export interface ToastOptions {
  /** Showing an id that is already open or queued updates that toast in place. */
  id?: string;
  message: React.ReactNode;
  severity?: ToastProps["severity"];
  variant?: ToastProps["variant"];
  icon?: React.ReactNode;
  action?: React.ReactNode;
  /** Milliseconds before closing. null keeps the toast until it is dismissed. Defaults to the provider duration. */
  duration?: number | null;
  /** Shows the close button. Defaults to true. */
  dismissible?: boolean;
  /** Called once when the toast closes, whether by the user, the timer or dismiss(). */
  onClose?: () => void;
}

export interface ToastController {
  /** Shows a toast, or replaces the one with the same id, and returns its id. */
  show: (options: ToastOptions) => string;
  /** Changes an open or queued toast and restarts its timer. Unknown ids are ignored. */
  update: (id: string, options: Partial<Omit<ToastOptions, "id">>) => void;
  /** Closes one toast, or every toast when the id is omitted. Repeated calls are ignored. */
  dismiss: (id?: string) => void;
}

export interface ToastProviderProps {
  children?: React.ReactNode;
  /** Toasts shown at once. Later toasts wait in order. Defaults to 3. */
  max?: number;
  /** Default milliseconds before a toast closes. null disables auto close. Defaults to 5000. */
  duration?: number | null;
  /** Accessible name of the region. Defaults to the LocaleProvider text, "알림". */
  label?: string;
  className?: string;
}

type ToastRecord = { id: string; options: ToastOptions; version: number };

const ToastContext = React.createContext<ToastController | null>(null);
let nextToast = 0;

function createStore() {
  let records: readonly ToastRecord[] = [];
  const listeners = new Set<() => void>();
  return {
    get: () => records,
    set(next: readonly ToastRecord[]) {
      records = next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

/** Counts down while shown and pauses while the region is hovered or focused. */
function ManagedToast({
  record,
  duration,
  paused,
  onDismiss,
}: {
  record: ToastRecord;
  duration: number | null;
  paused: boolean;
  onDismiss: (id: string) => void;
}) {
  const { id, options, version } = record;
  const time = options.duration === undefined ? duration : options.duration;
  const remaining = React.useRef({ version, time, left: time ?? 0 });
  React.useEffect(() => {
    if (time == null || !Number.isFinite(time)) return;
    // An update or a new duration starts the full time again.
    if (remaining.current.version !== version || remaining.current.time !== time)
      remaining.current = { version, time, left: time };
    if (paused) return;
    const started = Date.now();
    const timer = setTimeout(
      () => onDismiss(id),
      Math.max(0, remaining.current.left)
    );
    return () => {
      clearTimeout(timer);
      remaining.current.left -= Date.now() - started;
    };
  }, [id, version, time, paused]);
  return (
    <Toast
      severity={options.severity}
      variant={options.variant}
      icon={options.icon}
      action={options.action}
      onDismiss={options.dismissible === false ? undefined : () => onDismiss(id)}
    >
      {options.message}
    </Toast>
  );
}

/**
 * Optional manager for several toasts. Toasts stack in a corner region in the
 * order they were shown and never take focus. The region is not a live region:
 * each toast keeps its own status or alert role so it is announced once.
 */
export function ToastProvider({
  children,
  max = 3,
  duration = 5000,
  label,
  className,
}: ToastProviderProps) {
  const [store] = React.useState(createStore);
  const records = React.useSyncExternalStore(store.subscribe, store.get, store.get);
  const region = React.useRef<HTMLDivElement>(null);
  const returnFocus = React.useRef<HTMLElement | null>(null);
  const refocus = React.useRef(false);
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const { toast: text } = useLocale().messages;

  const controller = React.useMemo<ToastController>(() => {
    const change = (next: readonly ToastRecord[]) => {
      const node = region.current;
      // A toast that holds focus may lose the focused control or disappear.
      if (node?.contains(node.ownerDocument.activeElement)) refocus.current = true;
      store.set(next);
    };
    const dismiss = (id?: string) => {
      const current = store.get();
      const closed = current.filter((item) => id === undefined || item.id === id);
      if (!closed.length) return;
      change(current.filter((item) => !closed.includes(item)));
      closed.forEach((item) => item.options.onClose?.());
    };
    return {
      show(options) {
        const current = store.get();
        let id = options.id;
        // Generated ids skip any id already in use, so only an explicit id replaces.
        while (id === undefined || (options.id === undefined && current.some((item) => item.id === id)))
          id = `ids-toast-${++nextToast}`;
        const existing = current.find((item) => item.id === id);
        const record = { id, options, version: (existing?.version ?? 0) + 1 };
        change(
          existing
            ? current.map((item) => (item === existing ? record : item))
            : [...current, record]
        );
        return id;
      },
      update(id, options) {
        const current = store.get();
        if (!current.some((item) => item.id === id)) return;
        change(
          current.map((item) =>
            item.id === id
              ? { id, options: { ...item.options, ...options }, version: item.version + 1 }
              : item
          )
        );
      },
      dismiss,
    };
  }, [store]);

  useClientLayoutEffect(() => {
    const node = region.current;
    if (!node) return;
    const doc = node.ownerDocument;
    if (refocus.current) {
      refocus.current = false;
      const active = doc.activeElement;
      const target = returnFocus.current;
      if ((!active || active === doc.body) && target?.isConnected)
        target.focus({ preventScroll: true });
    }
    // Removing the focused toast does not fire focusout in every browser.
    setFocused(node.contains(doc.activeElement));
    // Nor does removing the hovered one fire pointerleave. An empty region has
    // no pointer events, so the next toast must not start paused.
    if (!node.childElementCount) setHovered(false);
  }, [records]);

  const visible = records.slice(0, Math.max(1, max));
  const paused = hovered || focused;
  return (
    <ToastContext.Provider value={controller}>
      {children}
      <div
        ref={region}
        className={className ? `idsToastRegion-root ${className}` : "idsToastRegion-root"}
        role={visible.length ? "region" : undefined}
        aria-label={visible.length ? label ?? text.region : undefined}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            returnFocus.current = event.relatedTarget as HTMLElement | null;
          setFocused(true);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            setFocused(false);
        }}
      >
        {visible.map((record) => (
          <ManagedToast
            key={record.id}
            record={record}
            duration={duration}
            paused={paused}
            onDismiss={controller.dismiss}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/** Controller of the nearest ToastProvider. */
export function useToast(): ToastController {
  const controller = React.useContext(ToastContext);
  if (!controller)
    throw new Error("useToast는 ToastProvider 안에서 사용해야 합니다.");
  return controller;
}
