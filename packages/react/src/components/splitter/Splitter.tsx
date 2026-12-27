import * as React from "react";
import { cva } from "class-variance-authority";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";

/** start는 첫 패널, end는 두 번째 패널입니다. */
export type SplitterPanel = "start" | "end";

export interface SplitterProps extends FocusWithinProps {
  /** 크기 조절 손잡이의 접근 가능한 이름입니다. 조절할 영역을 알 수 있게 적습니다. */
  label: string;
  /** 비율의 기준이 되는 첫 패널입니다. 오른쪽에서 왼쪽으로 읽는 화면에서는 오른쪽에 놓입니다. */
  start: React.ReactNode;
  /** 남은 너비를 차지하는 두 번째 패널입니다. */
  end: React.ReactNode;
  /**
   * 앱이 관리하는 첫 패널의 너비 비율(%)입니다. 손잡이를 뺀 두 패널의 너비가 기준입니다.
   * @defaultValue undefined
   */
  value?: number;
  /**
   * 처음 비율이며 손잡이에서 Enter를 누르거나 더블클릭하면 돌아갈 값입니다. value를 지정해도
   * 복귀 값으로 사용합니다.
   * @defaultValue 50
   */
  defaultValue?: number;
  /**
   * 첫 패널의 최소 비율(%)입니다.
   * @defaultValue 10
   */
  min?: number;
  /**
   * 첫 패널의 최대 비율(%)입니다. min보다 작으면 min을 사용합니다.
   * @defaultValue 90
   */
  max?: number;
  /**
   * 방향키를 한 번 누를 때 바뀌는 비율(%p)입니다. 드래그는 1%p 단위로 조절합니다.
   * @defaultValue 1
   */
  step?: number;
  /**
   * 비율이 바뀌면 첫 패널의 새 비율을 전달합니다. 드래그하는 동안에도 호출합니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: number) => void;
  /**
   * 앱이 관리하는 접힌 패널입니다. 한쪽을 접으면 반대쪽이 남은 너비를 모두 차지합니다.
   * null이면 두 패널을 직전 비율로 나란히 표시합니다. 접힌 패널의 입력값은 유지됩니다.
   * @defaultValue undefined
   */
  collapsed?: SplitterPanel | null;
  /**
   * collapsed를 생략했을 때 처음 접어 둘 패널입니다.
   * @defaultValue null
   */
  defaultCollapsed?: SplitterPanel | null;
  /**
   * 접힌 패널이 바뀌면 새 상태를 전달합니다. 접힌 패널을 손잡이로 펼치면 null입니다.
   * @defaultValue undefined
   */
  onCollapsedChange?: (collapsed: SplitterPanel | null) => void;
  /**
   * 비율과 접힌 패널을 브라우저 localStorage에 저장할 키입니다. 화면과 사용자마다 다른
   * 키를 지정합니다. 저장한 배치는 마운트한 뒤 적용하며 value나 collapsed를 지정했다면
   * onValueChange와 onCollapsedChange로 전달합니다.
   * @defaultValue undefined
   */
  storageKey?: string;
  /**
   * 크기 조절 손잡이의 id입니다. data-* 속성도 손잡이에 전달합니다.
   * @defaultValue undefined
   */
  id?: string;
  /**
   * 두 패널과 손잡이를 감싼 바깥 요소에 추가할 클래스입니다.
   * @defaultValue undefined
   */
  className?: string;
}

const splitter = cva("idsSplitter-root");
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

interface Layout {
  value: number;
  collapsed: SplitterPanel | null;
}

interface Drag {
  id: number;
  x: number;
  /** Position of the handle when the drag began: 0 or 100 beside a collapsed panel. */
  position: number;
  scale: number;
  /** The panel still collapsed during this drag. */
  collapsed: SplitterPanel | null;
  /** What Escape returns to. */
  before: Layout;
}

/** Reads each saved part on its own, so one bad part does not discard the other. */
function readLayout(key: string): Partial<Layout> {
  try {
    const saved = JSON.parse(window.localStorage.getItem(key) ?? "null");
    const { value, collapsed } = (saved ?? {}) as Record<string, unknown>;
    return {
      value: typeof value === "number" && value >= 0 && value <= 100 ? value : undefined,
      collapsed: collapsed === "start" || collapsed === "end" || collapsed === null ? collapsed : undefined,
    };
  } catch {
    return {};
  }
}

function writeLayout(key: string, layout: Layout) {
  try {
    window.localStorage.setItem(key, JSON.stringify(layout));
  } catch {
    // Blocked or full storage: the layout still applies until the page closes.
  }
}

/** 너비를 조절하거나 한쪽을 접을 수 있는 두 패널입니다. ref는 키보드로 조절하는 손잡이를 가리킵니다. */
export const Splitter = React.forwardRef<HTMLDivElement, SplitterProps>(
  function Splitter({
    label, start, end, value, defaultValue = 50, min = 10, max = 90, step = 1, onValueChange,
    collapsed: collapsedProp, defaultCollapsed = null, onCollapsedChange, storageKey,
    id, className, onFocus, onBlur, ...rest
  }, ref) {
    const startId = React.useId();
    const startPanel = React.useRef<HTMLDivElement>(null);
    const drag = React.useRef<Drag | null>(null);
    const [dragging, setDragging] = React.useState(false);
    const low = Number.isFinite(min) ? clamp(min, 0, 100) : 10;
    const high = clamp(Number.isFinite(max) ? max : 90, low, 100);
    const initial = clamp(Number.isFinite(defaultValue) ? defaultValue : 50, low, high);
    const [raw, update] = useValue(value, initial, onValueChange);
    const current = Number.isFinite(raw) ? clamp(raw, low, high) : initial;
    const increment = Number.isFinite(step) && step > 0 ? step : 1;
    const [collapsed, updateCollapsed] =
      useValue<SplitterPanel | null>(collapsedProp, defaultCollapsed, onCollapsedChange);
    // The ratio stays as it was while a panel is collapsed, so reopening needs no other record.
    const shown = collapsed === "start" ? 0 : collapsed === "end" ? 100 : current;
    // A panel without width is hidden too: Tab must not reach controls nobody can see.
    const hidden = shown === 0 ? "start" : shown === 100 ? "end" : null;

    function change(next: number) {
      const bounded = clamp(next, low, high);
      if (bounded !== current) update(bounded);
    }

    // The element of this Splitter that has focus, and the one that lost it to a collapsed panel.
    const focused = React.useRef<HTMLElement | null>(null);
    const returnTo = React.useRef<HTMLElement | null>(null);
    const openedByHandle = React.useRef(false);
    const lastHidden = React.useRef(hidden);

    function open() {
      openedByHandle.current = true;
      updateCollapsed(null);
    }

    useClientLayoutEffect(() => {
      if (lastHidden.current === hidden) return;
      lastHidden.current = hidden;
      const handle = startPanel.current!.nextElementSibling as HTMLElement;
      const hiddenPanel = hidden && (hidden === "start" ? startPanel.current : handle.nextElementSibling);
      const { activeElement: active, body } = handle.ownerDocument;
      const last = focused.current;
      // Hiding or removing the focused control would leave the keyboard user on the document body.
      const lost = last && (!last.isConnected || hiddenPanel?.contains(last)) &&
        (!active || active === body || active === last);
      const target = returnTo.current;
      const reopened = target && active === handle && !openedByHandle.current;
      returnTo.current = lost && last.isConnected ? last : null;
      openedByHandle.current = false;
      if (!lost && !reopened) return;
      if (target?.isConnected && !hiddenPanel?.contains(target)) target.focus({ preventScroll: true });
      if (!target || handle.ownerDocument.activeElement !== target) handle.focus({ preventScroll: true });
    }, [hidden]);

    // An app that collapses or opens a panel during a drag takes over from the pointer.
    useClientLayoutEffect(() => {
      if (!drag.current || drag.current.collapsed === collapsed) return;
      drag.current = null;
      setDragging(false);
    }, [collapsed]);

    const ratio = Number.isFinite(raw) ? clamp(raw, 0, 100) : initial;
    const saved = React.useRef<(Layout & { key?: string }) | null>(null);
    useClientLayoutEffect(() => {
      const last = saved.current;
      if (last && last.key === storageKey) {
        // A drag is saved once, when it ends.
        if (dragging || (last.value === ratio && last.collapsed === collapsed)) return;
        saved.current = { key: storageKey, value: ratio, collapsed };
        if (storageKey !== undefined) writeLayout(storageKey, { value: ratio, collapsed });
        return;
      }
      saved.current = { key: storageKey, value: ratio, collapsed };
      if (storageKey === undefined) return;
      const stored = readLayout(storageKey);
      // Moving on from another key must not carry that key's layout over.
      const fallback: Partial<Layout> =
        last?.key === undefined ? {} : { value: initial, collapsed: defaultCollapsed };
      const nextValue = stored.value ?? fallback.value;
      const nextCollapsed = stored.collapsed === undefined ? fallback.collapsed : stored.collapsed;
      if (nextValue !== undefined) change(nextValue);
      if (nextCollapsed !== undefined && nextCollapsed !== collapsed) updateCollapsed(nextCollapsed);
    }, [storageKey, ratio, collapsed, dragging]);

    function direction(handle: HTMLElement) {
      return handle.ownerDocument.defaultView?.getComputedStyle(handle).direction === "rtl" ? -1 : 1;
    }

    function keyDown(event: React.KeyboardEvent<HTMLDivElement>) {
      const active = drag.current;
      if (event.key === "Escape" && active) {
        // Only the drag is cancelled, not a dialog around it.
        event.preventDefault();
        event.stopPropagation();
        drag.current = null;
        setDragging(false);
        event.currentTarget.releasePointerCapture(active.id);
        change(active.before.value);
        if (active.before.collapsed !== collapsed) updateCollapsed(active.before.collapsed);
        return;
      }
      let next = current;
      switch (event.key) {
        case "ArrowLeft":
        case "ArrowRight": {
          const delta = (event.key === "ArrowRight" ? 1 : -1) * direction(event.currentTarget);
          event.preventDefault();
          // Beside a collapsed panel only the arrow that points away from it does something.
          if (collapsed) {
            if (delta === (collapsed === "start" ? 1 : -1)) open();
            return;
          }
          next = Number((current + delta * increment).toFixed(8));
          break;
        }
        case "Home": next = low; break;
        case "End": next = high; break;
        case "Enter": if (!collapsed) next = initial; break;
        default: return;
      }
      event.preventDefault();
      if (collapsed) open();
      change(next);
    }

    function begin(event: React.PointerEvent<HTMLDivElement>) {
      if (event.button !== 0 || drag.current) return;
      const handle = event.currentTarget;
      const width = handle.previousElementSibling!.getBoundingClientRect().width +
        handle.nextElementSibling!.getBoundingClientRect().width;
      if (!width) return;
      handle.focus({ preventScroll: true });
      handle.setPointerCapture(event.pointerId);
      // Keep the grab point fixed. The handle itself takes no share of the ratio.
      drag.current = {
        id: event.pointerId, x: event.clientX, position: shown,
        scale: direction(handle) * 100 / width,
        collapsed, before: { value: current, collapsed },
      };
      setDragging(true);
    }

    function move(event: React.PointerEvent<HTMLDivElement>) {
      const active = drag.current;
      if (active?.id !== event.pointerId) return;
      const next = Math.round(active.position + (event.clientX - active.x) * active.scale);
      if (active.collapsed) {
        // Half of the smallest width opens the panel, so a click or a small slip does not.
        const [size, smallest] = active.collapsed === "start" ? [next, low] : [100 - next, 100 - high];
        if (size < Math.max(1, smallest / 2)) return;
        active.collapsed = null;
        open();
      }
      change(next);
    }

    function finish(event: React.PointerEvent<HTMLDivElement>) {
      if (drag.current?.id !== event.pointerId) return;
      drag.current = null;
      setDragging(false);
    }

    const columns = [
      hidden !== "start" && `minmax(0, ${hidden ? 1 : current}fr)`,
      "auto",
      hidden !== "end" && `minmax(0, ${hidden ? 1 : 100 - current}fr)`,
    ];
    return (
      <div
        className={splitter({ className })}
        style={{ gridTemplateColumns: columns.filter(Boolean).join(" ") }}
        {...focusWithin({ onFocus, onBlur })}
        onFocusCapture={(event) => { focused.current = event.target as HTMLElement; }}
        onBlurCapture={() => { focused.current = null; }}
      >
        <div ref={startPanel} className="idsSplitter-panel" id={startId} hidden={hidden === "start"}>{start}</div>
        <div
          {...dataAttributes(rest)}
          ref={ref}
          id={id}
          role="separator"
          tabIndex={0}
          className="idsSplitter-handle"
          data-dragging={dragging || undefined}
          aria-label={label}
          aria-orientation="vertical"
          aria-controls={startId}
          aria-valuemin={Math.min(low, shown)}
          aria-valuemax={Math.max(high, shown)}
          aria-valuenow={shown}
          aria-valuetext={shown + "%"}
          onKeyDown={keyDown}
          onDoubleClick={() => (collapsed ? open() : change(initial))}
          onPointerDown={begin}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={finish}
          onLostPointerCapture={finish}
        />
        <div className="idsSplitter-panel" hidden={hidden === "end"}>{end}</div>
      </div>
    );
  }
);
