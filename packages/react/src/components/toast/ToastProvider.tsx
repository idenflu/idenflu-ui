import * as React from "react";
import { createPortal } from "react-dom";
import { useEscapeLayer } from "../../shared/escape-layer";
import { subscribeModals, topModal } from "../../shared/modal-stack";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useLocale } from "../locale/LocaleProvider";
import { clearActions } from "./clear-actions";
import { Toast, type ToastProps } from "./Toast";

export interface ToastOptions {
  /**
   * 알림을 갱신하거나 닫을 때 쓰는 값입니다. 표시 중이거나 대기 중인 id를 다시
   * 쓰면 그 알림을 교체합니다.
   * @defaultValue 자동 생성
   */
  id?: string;
  /** 알림 메시지입니다. */
  message: React.ReactNode;
  /**
   * 알림의 종류입니다. danger는 alert, 나머지는 status 역할로 알립니다.
   * @defaultValue 'info'
   */
  severity?: ToastProps["severity"];
  /**
   * default는 왼쪽 표시선, fill은 배경 전체에 상태 색을 씁니다.
   * @defaultValue 'default'
   */
  variant?: ToastProps["variant"];
  /**
   * 상태 아이콘 대신 표시할 아이콘입니다. null이면 아이콘을 숨깁니다.
   * @defaultValue 상태 아이콘
   */
  icon?: React.ReactNode;
  /**
   * 실행 취소나 다시 시도처럼 알림에서 바로 실행할 동작입니다. 동작에 포커스가
   * 있는 동안에는 자동으로 닫히지 않습니다.
   * @defaultValue undefined
   */
  action?: React.ReactNode;
  /**
   * 자동으로 닫히기까지의 밀리초입니다. null이면 닫을 때까지 유지하며, 조치가
   * 필요한 오류에 사용합니다.
   * @defaultValue ToastProvider의 duration
   */
  duration?: number | null;
  /**
   * 닫기 버튼을 표시합니다. false이면 자동으로 닫히거나 동작으로 닫히게 합니다.
   * @defaultValue true
   */
  closable?: boolean;
  /**
   * 사용자, 시간 만료, dismiss 중 어떤 방법으로든 닫힐 때 한 번 호출합니다.
   * @defaultValue undefined
   */
  onClose?: () => void;
}

export interface ToastController {
  /** 알림을 표시하고 id를 반환합니다. 같은 id의 알림이 있으면 교체합니다. */
  show: (options: ToastOptions) => string;
  /**
   * 표시 중이거나 대기 중인 알림의 일부 옵션을 바꾸고 자동 닫힘 시간을 처음부터
   * 다시 셉니다. 없는 id는 무시합니다.
   */
  update: (id: string, options: Partial<Omit<ToastOptions, "id">>) => void;
  /** id의 알림을 닫습니다. id를 생략하면 대기 중인 알림까지 모두 닫습니다. */
  dismiss: (id?: string) => void;
}

export interface ToastProviderProps {
  /**
   * useToast를 호출할 앱 영역입니다.
   * @defaultValue undefined
   */
  children?: React.ReactNode;
  /**
   * 동시에 표시할 알림 수입니다. 넘치는 알림은 순서대로 기다렸다가 표시합니다.
   * @defaultValue 3
   */
  max?: number;
  /**
   * 자동으로 닫히기까지의 밀리초입니다. null이면 자동으로 닫지 않습니다. 알림에
   * 마우스를 올리거나 포커스한 동안에는 남은 시간이 멈춥니다.
   * @defaultValue 5000
   */
  duration?: number | null;
  /**
   * 알림 영역의 접근 가능한 이름입니다.
   * @defaultValue LocaleProvider의 toast.region, 기본 문구는 '알림'
   */
  label?: string;
  /**
   * 알림 영역에 추가할 클래스입니다. 지정한 위치는 모달 위에 표시할 때도
   * 유지합니다.
   * @defaultValue undefined
   */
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

/** Screen readers have picked up a toast shown this long, in milliseconds. */
const announceTime = 250;

/** Counts down while shown and pauses while the region is hovered or focused. */
function ManagedToast({
  record,
  duration,
  paused,
  announced,
  onDismiss,
}: {
  record: ToastRecord;
  duration: number | null;
  paused: boolean;
  announced: boolean;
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
      // Moving a live region reads it again. An update makes the toast live again.
      role={announced ? "status" : undefined}
      aria-live={announced ? "off" : undefined}
      onClose={options.closable === false ? undefined : () => onDismiss(id)}
    >
      {options.message}
    </Toast>
  );
}

/**
 * Optional manager for several toasts. Toasts stack in a corner region in the
 * order they were shown and never take focus. The region is not a live region:
 * each toast keeps its own status or alert role so it is announced once.
 *
 * Content outside an open modal is inert, so the region moves into the last
 * opened Dialog or Drawer of this package and back when it closes. Its toasts
 * stay mounted: React renders them through a portal into the same element.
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
  const home = React.useRef<HTMLDivElement>(null);
  const region = React.useRef<HTMLDivElement | null>(null);
  const [container, setContainer] = React.useState<HTMLDivElement | null>(null);
  const setRegion = React.useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    region.current = node;
    setContainer(node);
  }, []);
  // When each toast on screen was shown, and the versions that must not be read again.
  const shown = React.useRef(new Map<string, { version: number; since: number }>());
  const [announced, setAnnounced] = React.useState(new Map<string, number>());
  const [shownIn, setShownIn] = React.useState<HTMLElement | null>(null);
  const returnFocus = React.useRef<HTMLElement | null>(null);
  const refocus = React.useRef(false);
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const { toast: text } = useLocale().messages;
  const visible = records.slice(0, Math.max(1, max));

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

  /** Keeps a region with toasts in the top modal, and an empty one at home. */
  const place = React.useCallback((leaving = false) => {
    const node = region.current;
    const base = home.current;
    if (!node || !base) return;
    const doc = node.ownerDocument;
    const modal =
      node.childElementCount && !leaving ? topModal(doc)?.element : undefined;
    setShownIn(modal ?? null);
    // A provider rendered inside that modal already shows its toasts there.
    const target = modal && !modal.contains(base) ? modal : base;
    if (node.parentNode === target) return;
    node.removeAttribute("popover");
    target.append(node);
    if (target !== base && typeof node.showPopover === "function") {
      // The top layer keeps the region clear of the panel's clipping and transforms.
      node.setAttribute("popover", "manual");
      node.showPopover();
    }
    const now = Date.now();
    const versions = new Map<string, number>();
    shown.current.forEach((toast, id) => {
      if (now - toast.since >= announceTime) versions.set(id, toast.version);
      else toast.since = now;
    });
    setAnnounced(versions);
    setFocused(node.contains(doc.activeElement));
  }, []);
  useClientLayoutEffect(() => {
    const node = region.current;
    if (!node) return;
    const unsubscribe = subscribeModals(node.ownerDocument, place);
    place();
    return () => {
      unsubscribe();
      // React removes the region with its home.
      place(true);
    };
  }, [place]);

  useClientLayoutEffect(() => {
    const node = region.current;
    if (!node) return;
    const doc = node.ownerDocument;
    place();
    const now = Date.now();
    shown.current = new Map(
      visible.map(({ id, version }) => {
        const before = shown.current.get(id);
        return [id, before?.version === version ? before : { version, since: now }];
      })
    );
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
  }, [records, max, container]);

  useClientLayoutEffect(() => {
    if (shownIn && region.current) return clearActions(region.current, shownIn);
  }, [shownIn]);

  // WebKit fires no pointerleave for a hovered region that moved.
  React.useEffect(() => {
    const doc = region.current?.ownerDocument;
    if (!hovered || !doc) return;
    const leave = (event: PointerEvent) => {
      if (!region.current?.contains(event.target as Node)) setHovered(false);
    };
    doc.addEventListener("pointerover", leave);
    return () => doc.removeEventListener("pointerover", leave);
  }, [hovered]);

  // With focus in a toast, Escape goes back to the modal instead of closing it.
  useEscapeLayer(Boolean(shownIn) && focused, region, () => {
    returnFocus.current?.focus({ preventScroll: true });
    const active = region.current?.ownerDocument.activeElement;
    if (region.current?.contains(active ?? null)) (active as HTMLElement).blur();
  });
  const paused = hovered || focused;
  return (
    <ToastContext.Provider value={controller}>
      {children}
      <div ref={home} className="idsToastRegion-home">
        <div
          ref={setRegion}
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
          onKeyDown={(event) => {
            if (shownIn)
              topModal(event.currentTarget.ownerDocument)?.wrapTab(event);
          }}
        >
          {container &&
            createPortal(
              visible.map((record) => (
                <ManagedToast
                  key={record.id}
                  record={record}
                  duration={duration}
                  paused={paused}
                  announced={announced.get(record.id) === record.version}
                  onDismiss={controller.dismiss}
                />
              )),
              container
            )}
        </div>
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
