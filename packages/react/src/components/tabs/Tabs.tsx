import { setDataFlag } from "../../shared/data-flag";
import * as React from 'react';
import { cva } from 'class-variance-authority';
import { CheckIcon, KeyboardArrowLeftIcon, KeyboardArrowRightIcon, MenuIcon, XIcon } from '../../icons';
import { IconButton } from '../icon-button/IconButton';
import { Popover } from '../popover/Popover';
import { dataAttributes, focusWithin, type FocusWithinProps } from '../../shared/forwarded-props';
import { useClientLayoutEffect } from '../../shared/use-client-layout-effect';
import { slideIndicator } from '../../shared/slide-indicator';
import { useValue } from '../../shared/use-value';
import { useLocale } from '../locale/LocaleProvider';
import type { Size } from '../../shared/types';

export interface TabOption {
  /** 탭을 구분하는 고유한 값입니다. */
  value: string;
  /** 탭에 표시할 이름입니다. */
  label: React.ReactNode;
  /** 탭을 선택했을 때 표시할 패널 내용입니다. 선택하지 않은 탭의 내용도 숨긴 채 유지합니다. */
  content: React.ReactNode;
  /**
   * 선택과 닫기를 막습니다.
   * @defaultValue false
   */
  disabled?: boolean;
  /**
   * 닫을 수 있는 탭인지 정합니다. Tabs의 onClose와 함께 쓰면 닫기 버튼과 Delete 키를
   * 제공하고, onCloseMany와 함께 쓰면 일괄 닫기 대상에 포함합니다.
   * @defaultValue false
   */
  closable?: boolean;
  /**
   * 닫기 버튼의 접근 가능한 이름입니다. label이 문자열이 아니면 지정합니다.
   * @defaultValue label이 문자열이면 '라벨 탭 닫기', 아니면 '탭 닫기' 문구
   */
  closeLabel?: string;
}

/**
 * 별도 영역에서 패널을 렌더링하는 탭입니다. 앱은 panelId를 패널의 id로,
 * tabId를 패널의 aria-labelledby로 지정하고 선택 상태에 맞춰 패널을 표시합니다.
 */
export interface ExternalTabOption extends Omit<TabOption, 'content'> {
  /** 탭 버튼의 고유한 id입니다. */
  tabId: string;
  /** 버튼의 aria-controls가 가리키는 외부 패널의 id입니다. */
  panelId: string;
  content?: never;
}

/** 전체 탭 메뉴에 추가하는 작업입니다. */
export interface TabsMenuItem {
  /** 작업을 구분하는 고유한 값입니다. */
  value: string;
  /** 메뉴에 표시할 작업 이름입니다. */
  label: React.ReactNode;
  /**
   * 작업을 실행할 수 없게 하고 메뉴의 키보드 이동에서 제외합니다.
   * @defaultValue false
   */
  disabled?: boolean;
  /**
   * 작업을 실행하면 메뉴를 닫고 현재 선택한 탭의 값을 전달합니다. 선택한 탭이 없으면
   * null입니다. 탭 선택은 바꾸지 않습니다.
   */
  onSelect: (selectedTab: string | null) => void;
}

/** 일괄 닫기의 종류입니다. others는 선택한 탭을 남기고, all은 선택한 탭도 포함합니다. */
export type TabsCloseScope = 'others' | 'all';

export interface TabsClassNames {
  /** 탭 목록입니다. */
  list?: string;
  /** 각 탭 버튼입니다. */
  tab?: string;
  /** 숨긴 패널을 포함한 각 탭의 패널입니다. */
  panel?: string;
  /** 닫을 수 있는 각 탭의 닫기 버튼입니다. */
  closeButton?: string;
  /** 탭 목록 양 끝의 이전·다음 이동 버튼입니다. */
  scrollButton?: string;
  /** 탭 목록 끝에서 전체 탭을 여는 버튼입니다. */
  allTabsButton?: string;
}

export interface TabsProps extends FocusWithinProps {
  /** content가 있는 탭은 패널을 만들고, tabId와 panelId가 있는 탭은 외부 패널에 연결합니다. */
  items: readonly (TabOption | ExternalTabOption)[];
  /** 탭 목록의 접근 가능한 이름입니다. */
  label: string;
  /**
   * 앱이 관리하는 선택된 탭의 값입니다. 목록에 없거나 비활성인 값이면 첫 번째 활성 탭을
   * 표시합니다. null이면 선택을 비우고 첫 번째 활성 탭에 키보드로 진입할 수 있습니다.
   * @defaultValue undefined
   */
  value?: string | null;
  /**
   * value를 생략했을 때 처음 선택할 탭의 값입니다.
   * @defaultValue 첫 번째 활성 탭의 값
   */
  defaultValue?: string;
  /**
   * 사용자가 다른 탭을 선택하면 새 탭의 값을 전달합니다. 탭을 닫거나 items에서 제거할 때는
   * 호출하지 않습니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: string) => void;
  /**
   * 닫기 버튼이나 Delete 키를 누르면 대상 탭의 값을 전달합니다. 닫으려면 앱이 items에서 탭을
   * 제거합니다.
   * @defaultValue undefined
   */
  onClose?: (value: string) => void;
  /**
   * 전체 탭 메뉴에 ‘다른 탭 닫기’와 ‘모두 닫기’를 추가합니다. 실행하면 닫을 탭의 값을 items
   * 순서로 모아 한 번 전달하며 onClose는 호출하지 않습니다. closable이 아니거나 비활성인
   * 탭은 제외합니다. 닫으려면 앱이 items에서 탭을 제거합니다.
   * @defaultValue undefined
   */
  onCloseMany?: (values: string[], scope: TabsCloseScope) => void;
  /**
   * 전체 탭 메뉴의 탭 목록 아래에 추가할 작업입니다. 세로 탭에는 메뉴를 표시하지 않습니다.
   * @defaultValue undefined
   */
  menuItems?: readonly TabsMenuItem[];
  /**
   * 탭 목록의 방향입니다. 가로는 왼쪽·오른쪽, 세로는 위·아래 방향키로 이동합니다.
   * @defaultValue 'horizontal'
   */
  orientation?: 'horizontal' | 'vertical';
  /**
   * 가로 탭이 넘칠 때 이전·다음 이동 버튼을 표시합니다. 터치 환경에서는 숨깁니다.
   * @defaultValue true
   */
  showScrollButtons?: boolean;
  /**
   * 가로 탭이 넘칠 때 전체 탭 메뉴를 여는 버튼을 표시합니다. menuItems에 작업이 있거나
   * onCloseMany를 지정하면 탭이 모두 보여도 표시합니다. false이면 항상 숨깁니다.
   * @defaultValue true
   */
  showAllTabsButton?: boolean;
  /**
   * 탭의 높이를 sm·md·lg로 정합니다.
   * @defaultValue 'md'
   */
  size?: Size;
  /**
   * 탭 목록과 패널을 감싼 바깥 요소의 id입니다.
   * @defaultValue undefined
   */
  id?: string;
  /**
   * 탭 목록과 패널을 감싼 바깥 요소에 추가할 클래스입니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 탭 목록, 각 탭과 패널, 이동·닫기 버튼에 클래스를 추가합니다.
   * @defaultValue undefined
   */
  classNames?: TabsClassNames;
}

const tabsClasses = cva('idsTabs-root', {
  variants: {
    orientation: {
      horizontal: 'idsTabs-horizontal',
      vertical: 'idsTabs-vertical',
    },
  },
});

/** Covers a tab with the indicator, in the coordinates of the scrolled list. */
function placeIndicator(indicator: HTMLElement, tab: HTMLElement) {
  const list = indicator.parentElement!;
  const bounds = list.getBoundingClientRect(), rect = tab.getBoundingClientRect();
  const x = list.offsetWidth ? bounds.width / list.offsetWidth || 1 : 1;
  const y = list.offsetHeight ? bounds.height / list.offsetHeight || 1 : 1;
  const left = (rect.left - bounds.left) / x - list.clientLeft + list.scrollLeft;
  const top = (rect.top - bounds.top) / y - list.clientTop + list.scrollTop;
  Object.assign(indicator.style, { transform: `translate(${left}px, ${top}px)`, width: `${rect.width / x}px`, height: `${rect.height / y}px` });
  // The line follows the tab's rounded corners.
  const style = tab.ownerDocument.defaultView?.getComputedStyle(tab);
  if (style) indicator.style.borderRadius = style.borderRadius;
}

export const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(function Tabs({items, label, value, defaultValue, onValueChange, onClose, onCloseMany, menuItems, orientation = 'horizontal', size = 'md', showScrollButtons = true, showAllTabsButton = true, id: idProp, className, classNames, onFocus, onBlur, ...rest}, ref) {
  const first = items.find(item => !item.disabled)?.value ?? '';
  const [current, setCurrent] = useValue(value, defaultValue ?? first, next => {
    if (next !== null) onValueChange?.(next);
  });
  const id = React.useId();
  const visit = focusWithin({ onFocus, onBlur });
  const refs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const list = React.useRef<HTMLDivElement>(null);
  const closeLayer = React.useRef<HTMLDivElement>(null);
  const closeRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  // Tabs the app was asked to remove, and whether the all-tabs menu asked.
  const pendingClose = React.useRef<{ values: string[]; fromMenu: boolean } | null>(null);
  const pendingSelectionFocus = React.useRef<string | null>(null);
  // Content updates alone should not undo a user's manual tab-list scroll.
  const itemStructure = JSON.stringify(items.map(item => [item.value, Boolean(item.disabled)]));
  const selected = current === null || items.some(item => item.value === current && !item.disabled) ? current : first;
  const entry = selected ?? first;
  const allTabs = React.useRef<HTMLDivElement>(null);
  const allMenu = React.useRef<HTMLDivElement>(null);
  const allButton = React.useRef<HTMLButtonElement>(null);
  const [overflow, setOverflow] = React.useState(false);
  const [allOpen, setAllOpen] = React.useState(false);
  const overflowing = orientation === 'horizontal' && overflow;
  const showScroll = overflowing && showScrollButtons;
  // Actions stay within reach when every tab fits. The button waits for the first layout, which
  // makes room for it, so server markup never shows it over the tabs.
  const hasActions = orientation === 'horizontal' && (!!menuItems?.length || !!onCloseMany);
  const [actionsReady, setActionsReady] = React.useState(false);
  const showAll = showAllTabsButton && (overflowing || (hasActions && actionsReady));
  if (allOpen && !showAll) setAllOpen(false);
  const previousLayer = React.useRef<HTMLDivElement>(null);
  const nextLayer = React.useRef<HTMLDivElement>(null);
  // Whether tabs are hidden before and after the visible ones, in reading order.
  const [hidden, setHidden] = React.useState({ before: false, after: false });
  const reserved = React.useRef({ Start: { width: 0, base: 0 }, End: { width: 0, base: 0 } });
  const listFocus = React.useRef(false);
  const controlFocus = React.useRef<HTMLDivElement | null>(null);
  const trackHidden = React.useRef(() => {});
  trackHidden.current = () => {
    const container = list.current;
    if (!container) return;
    // scrollLeft is negative in right-to-left lists.
    const scrolled = Math.abs(container.scrollLeft), before = scrolled > 1;
    const after = scrolled + container.clientWidth < container.scrollWidth - 1;
    if (hidden.before !== before || hidden.after !== after) setHidden({ before, after });
  };
  // Horizontal tabs that do not fit get a scroll button at each end and an all-tabs button after
  // them. The list gives up their widths as margins, so the tabs count as fitting exactly when they
  // would fit without the buttons, and the buttons never flicker at the boundary. An all-tabs button
  // kept for its actions is always there, so tabs have to fit beside it. A button hidden by CSS has
  // no width and takes no room.
  const fit = React.useRef(() => {});
  fit.current = () => {
    const container = list.current, view = container?.ownerDocument.defaultView;
    if (!container || !view) return;
    const start = previousLayer.current?.offsetWidth ?? 0, next = nextLayer.current?.offsetWidth ?? 0;
    const all = allTabs.current?.offsetWidth ?? 0, end = next + all;
    const reserve = (side: 'Start' | 'End', width: number) => {
      const space = reserved.current[side], margin = `marginInline${side}` as const;
      if (space.width === width) return;
      if (!space.width) space.base = parseFloat(view.getComputedStyle(container)[margin]) || 0;
      space.width = width;
      container.style[margin] = width ? `${space.base + width}px` : '';
    };
    reserve('Start', start);
    reserve('End', end);
    if (previousLayer.current || allTabs.current) {
      const rtl = view.getComputedStyle(container).direction === 'rtl';
      const left = container.offsetLeft, right = left + container.offsetWidth;
      const place = (layer: HTMLElement | null, x: number) => {
        if (layer) Object.assign(layer.style, { top: `${container.offsetTop}px`, height: `${container.offsetHeight}px`, left: `${x}px` });
      };
      place(previousLayer.current, rtl ? right : left - start);
      place(nextLayer.current, rtl ? left - next : right);
      place(allTabs.current, rtl ? left - end : right + next);
    }
    setOverflow(orientation === 'horizontal' && container.scrollWidth > container.clientWidth + start + next + (hasActions ? 0 : all) + 1);
    setActionsReady(hasActions);
    trackHidden.current();
  };
  const indicator = React.useRef<HTMLSpanElement>(null);
  const indicated = React.useRef<HTMLButtonElement | null>(null);
  useClientLayoutEffect(() => {
    const bar = indicator.current, from = indicated.current;
    const to = refs.current[items.findIndex(item => item.value === selected)] ?? null;
    indicated.current = to;
    if (!bar) return;
    // Only slide between tabs that are both still shown.
    if (!from || !to || from === to || !bar.getAnimations || !list.current?.contains(from) || !from.getClientRects().length || !to.getClientRects().length) {
      bar.hidden = true;
      return;
    }
    return slideIndicator(bar, from, to, placeIndicator);
  }, [selected, orientation]);
  // Where a scroll button is taking the list, until the list comes to rest.
  const heading = React.useRef<number | null>(null);
  const restTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const waitForRest = () => {
    clearTimeout(restTimer.current);
    restTimer.current = setTimeout(() => { heading.current = null; }, 150);
  };
  const scrollTabs = (step: -1 | 1) => {
    const container = list.current, view = container?.ownerDocument.defaultView;
    if (!container || !view) return;
    // Another press before the list rests starts from where the last one was going.
    if (heading.current !== null) container.scrollTo({ left: heading.current, behavior: 'instant' });
    const bounds = container.getBoundingClientRect(), scale = container.offsetWidth ? bounds.width / container.offsetWidth || 1 : 1;
    const rtl = view.getComputedStyle(container).direction === 'rtl';
    // Each tab's edges, measured from the list's start edge in reading order.
    const tabs = refs.current.flatMap(tab => {
      if (!tab?.getClientRects().length) return [];
      const rect = tab.getBoundingClientRect();
      return [rtl ? { start: (bounds.right - rect.right) / scale, end: (bounds.right - rect.left) / scale } : { start: (rect.left - bounds.left) / scale, end: (rect.right - bounds.left) / scale }];
    });
    const width = container.clientWidth;
    // A page starts with a whole tab and always takes in the nearest tab that was not fully in
    // view, so none is skipped.
    const nearest = step === 1 ? tabs.find(tab => tab.end > width + 1) : [...tabs].reverse().find(tab => tab.start < -1);
    const first = step === 1 ? nearest : nearest && tabs.find(tab => nearest.end - tab.start <= width);
    // A tab wider than the list has no such page, so the list moves by its own width.
    const distance = first && first.start * step > 1 ? first.start : width * step;
    const scrolled = Math.min(container.scrollWidth - width, Math.max(0, Math.abs(container.scrollLeft) + distance));
    const left = rtl ? -scrolled : scrolled;
    heading.current = left;
    waitForRest();
    const still = container.closest('[data-motion]')?.getAttribute('data-motion') === 'none'
      || view.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    container.scrollTo({ left, behavior: still ? 'instant' : 'smooth' });
  };
  React.useEffect(() => {
    const container = list.current;
    const onScroll = () => { trackHidden.current(); if (heading.current !== null) waitForRest(); };
    container?.addEventListener('scroll', onScroll, { passive: true });
    return () => { container?.removeEventListener('scroll', onScroll); clearTimeout(restTimer.current); };
  }, []);
  // A tab chosen from the list takes focus once the owner applies it. If the buttons go away with
  // focus inside, as when the tabs come to fit, the selected tab takes it so focus stays here.
  useClientLayoutEffect(() => {
    fit.current();
    const gone = controlFocus.current && !controlFocus.current.isConnected;
    if (!listFocus.current && !gone) return;
    const chosen = listFocus.current;
    listFocus.current = false;
    controlFocus.current = null;
    const doc = list.current?.ownerDocument, active = doc?.activeElement;
    if (chosen || !active || active === doc?.body || !active.isConnected) refs.current[items.findIndex(item => item.value === entry)]?.focus();
  });
  useClientLayoutEffect(() => {
    if (!allOpen) return;
    const options = [...(allMenu.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
    (options.find(option => option.getAttribute('aria-current') === 'true') ?? options[0])?.focus();
  }, [allOpen]);
  const chooseFromList = (value: string) => {
    listFocus.current = true;
    pendingSelectionFocus.current = value === selected ? null : value;
    setAllOpen(false);
    if (value !== selected) setCurrent(value);
  };
  // Focus is back on the button before the app runs, so a dialog it opens returns focus there.
  const runMenuItem = (item: TabsMenuItem) => {
    allButton.current?.focus();
    setAllOpen(false);
    item.onSelect(items.some(tab => tab.value === selected) ? selected : null);
  };
  const moveInList = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const options = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    if (!options.length) return;
    event.preventDefault();
    const index = options.indexOf(event.target as HTMLButtonElement);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : index < 0 ? 0 : (index + step + options.length) % options.length;
    options[target].focus();
  };
  // A router can render new items before it commits the requested selection.
  // Keep focus in the list until then, but never take it back from another control.
  useClientLayoutEffect(() => {
    const requested = pendingSelectionFocus.current, container = list.current;
    pendingSelectionFocus.current = null;
    if (requested === null || requested !== selected || !container) return;
    const { activeElement, body } = container.ownerDocument;
    if (activeElement && activeElement !== body && !container.contains(activeElement)) return;
    refs.current[items.findIndex(item => item.value === selected)]?.focus();
  }, [selected]);
  const requestClose = (index: number) => {
    const item = items[index];
    if (!item.closable || item.disabled || !onClose) return;
    pendingClose.current = { values: [item.value], fromMenu: false };
    onClose(item.value);
  };
  const requestCloseMany = (values: string[], scope: TabsCloseScope) => {
    pendingClose.current = { values, fromMenu: true };
    onCloseMany?.([...values], scope);
  };
  React.useEffect(() => {
    const container = list.current;
    if (!container) return;
    const pending = pendingClose.current;
    const waiting = pending?.values.filter(value => items.some(item => item.value === value)) ?? [];
    if (pending && waiting.length < pending.values.length) {
      pendingClose.current = waiting.length ? { ...pending, values: waiting } : null;
      // A delayed removal must not take focus from a control the user moved to. The menu leaves
      // focus on its button, which counts as still waiting unless the menu is open again.
      const { activeElement: active, body } = container.ownerDocument;
      const onMenuButton = pending.fromMenu && !allOpen && active === allButton.current;
      if (!active || active === body || onMenuButton || container.contains(active) || active.closest('dialog:not([open])') || active.checkVisibility?.() === false) {
        refs.current[items.findIndex(item => item.value === entry)]?.focus();
      }
    }
    const reveal = () => {
      const element = refs.current[items.findIndex(item => item.value === selected)];
      if (!element) return;
      const tab = element.getBoundingClientRect(), bounds = container.getBoundingClientRect();
      if (orientation === 'vertical') {
        if (tab.top < bounds.top) container.scrollTop -= bounds.top - tab.top;
        else if (tab.bottom > bounds.bottom) container.scrollTop += tab.bottom - bounds.bottom;
      } else {
        if (tab.left < bounds.left) container.scrollLeft -= bounds.left - tab.left;
        else if (tab.right > bounds.right) container.scrollLeft += tab.right - bounds.right;
      }
    };
    // Size and label changes can make the tabs start or stop overflowing.
    const update = () => { fit.current(); reveal(); };
    update();
    const win = container.ownerDocument.defaultView;
    const Observer = (win as Window & {ResizeObserver?: typeof ResizeObserver} | null)?.ResizeObserver;
    const observer = Observer ? new Observer(update) : null;
    observer?.observe(container);
    refs.current.forEach(element => { if (element) observer?.observe(element); });
    win?.addEventListener('resize', update);
    return () => { observer?.disconnect(); win?.removeEventListener('resize', update); };
  }, [itemStructure, selected, entry, orientation]);
  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    if (event.key === 'Delete' && items[index].closable && onClose) { event.preventDefault(); requestClose(index); return; }
    const nextKey = orientation === 'horizontal' ? 'ArrowRight' : 'ArrowDown';
    const previousKey = orientation === 'horizontal' ? 'ArrowLeft' : 'ArrowUp';
    if (![nextKey, previousKey, 'Home', 'End'].includes(event.key)) return;
    const enabled = items.map((item, i) => item.disabled ? -1 : i).filter(i => i >= 0);
    if (!enabled.length) return;
    event.preventDefault();
    const position = enabled.indexOf(index);
    const target = event.key === 'Home' ? enabled[0] : event.key === 'End' ? enabled[enabled.length - 1] : enabled[(position + (event.key === nextKey ? 1 : -1) + enabled.length) % enabled.length];
    if (items[target].value === selected) { refs.current[target]?.focus(); return; }
    // With no selected panel, keyboard focus can move before a router accepts the selection.
    if (selected === null) refs.current[target]?.focus();
    pendingSelectionFocus.current = items[target].value;
    setCurrent(items[target].value);
  };
  const text = useLocale().messages.tabs;
  const closeName = (item: TabOption | ExternalTabOption) => item.closeLabel || (typeof item.label === 'string' ? text.close(item.label) : text.closeUnnamed);
  const closeHint = `${id}-close-hint`;
  const closableItems = onClose ? items.flatMap((item, index) => item.closable ? [{ item, index }] : []) : [];
  const closeKeys = JSON.stringify(closableItems.map(({ item }) => item.value));
  const closableValues = items.flatMap(item => item.closable && !item.disabled ? [item.value] : []);
  const closeManyItem = (scope: TabsCloseScope, label: string): TabsMenuItem => {
    // Without a selected tab there is no tab to keep, so there are no others either.
    const values = scope === 'all' ? closableValues : selected === null ? [] : closableValues.filter(value => value !== selected);
    return { value: scope, label, disabled: !values.length, onSelect: () => requestCloseMany(values, scope) };
  };
  const menuButton = (key: string, item: TabsMenuItem) => <button key={key} type="button" className="idsControl idsTabs-allItem" data-size={size} disabled={item.disabled} onClick={() => runMenuItem(item)}><span className="idsTabs-allLabel">{item.label}</span></button>;
  const placeCloses = React.useRef(() => {});
  // Each slot follows its tab so the close button sits at the tab's end while staying outside the tablist.
  useClientLayoutEffect(() => {
    const layer = closeLayer.current, container = list.current;
    const win = container?.ownerDocument.defaultView;
    if (!layer || !container || !win) return;
    const scale = () => {
      const bounds = container.getBoundingClientRect();
      return { bounds, x: container.offsetWidth ? bounds.width / container.offsetWidth || 1 : 1, y: container.offsetHeight ? bounds.height / container.offsetHeight || 1 : 1 };
    };
    const place = () => {
      const { bounds, x, y } = scale();
      // The layer covers the list's visible padding box, so buttons are clipped with tabs scrolled out of view.
      Object.assign(layer.style, { left: `${container.offsetLeft + container.clientLeft}px`, top: `${container.offsetTop + container.clientTop}px`, width: `${container.clientWidth}px`, height: `${container.clientHeight}px` });
      const left = bounds.left + container.clientLeft * x, top = bounds.top + container.clientTop * y;
      const laidOut = container.getClientRects().length > 0;
      for (const slot of layer.querySelectorAll<HTMLElement>('.idsTabs-closeSlot')) {
        const tab = refs.current[Number(slot.dataset.tabIndex)];
        if (!tab) continue;
        // A tab hidden by the page's CSS takes its close button with it.
        slot.hidden = laidOut && tab.getClientRects().length === 0;
        const rect = tab.getBoundingClientRect();
        Object.assign(slot.style, { width: `${rect.width / x}px`, height: `${rect.height / y}px`, transform: `translate(${(rect.left - left) / x}px, ${(rect.top - top) / y}px)` });
      }
    };
    placeCloses.current = place;
    place();
    // Close buttons sit outside the scroll container, so wheel and horizontal swipes over them still scroll the tabs.
    const onWheel = (event: WheelEvent) => {
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? container.clientWidth : 1;
      const dx = event.deltaX * unit, dy = event.deltaY * unit;
      const canScroll = (delta: number, position: number, min: number, max: number) => delta < 0 ? position > min + 0.5 : delta > 0 && position < max - 0.5;
      const maxX = container.scrollWidth - container.clientWidth, rtl = win.getComputedStyle(container).direction === 'rtl';
      if (!canScroll(dx, container.scrollLeft, rtl ? -maxX : 0, rtl ? 0 : maxX) && !canScroll(dy, container.scrollTop, 0, container.scrollHeight - container.clientHeight)) return;
      event.preventDefault();
      container.scrollBy({ left: dx, top: dy, behavior: 'instant' });
    };
    let swipe: { x: number; y: number; scroll: number; moved: boolean } | null = null;
    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      swipe = orientation === 'horizontal' && event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY, scroll: container.scrollLeft, moved: false } : null;
    };
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!swipe || !touch || event.touches.length !== 1) return;
      const dx = touch.clientX - swipe.x, dy = touch.clientY - swipe.y;
      if (!swipe.moved) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
        // Vertical swipes belong to the page, as they do over the tabs.
        if (Math.abs(dy) > Math.abs(dx)) { swipe = null; return; }
        swipe.moved = true;
      }
      container.scrollLeft = swipe.scroll - dx / scale().x;
    };
    // A swipe that started on a close button must not close the tab when the finger lifts.
    const onTouchEnd = (event: TouchEvent) => { if (swipe?.moved && event.cancelable) event.preventDefault(); swipe = null; };
    const Observer = (win as Window & {ResizeObserver?: typeof ResizeObserver}).ResizeObserver;
    const observer = Observer ? new Observer(place) : null;
    observer?.observe(container);
    refs.current.forEach(element => { if (element) observer?.observe(element); });
    container.addEventListener('scroll', place, { passive: true });
    layer.addEventListener('wheel', onWheel, { passive: false });
    layer.addEventListener('touchstart', onTouchStart, { passive: true });
    layer.addEventListener('touchmove', onTouchMove, { passive: true });
    layer.addEventListener('touchend', onTouchEnd);
    layer.addEventListener('touchcancel', onTouchEnd);
    win.addEventListener('resize', place);
    void container.ownerDocument.fonts?.ready.then(() => placeCloses.current());
    return () => {
      placeCloses.current = () => {};
      observer?.disconnect();
      container.removeEventListener('scroll', place);
      layer.removeEventListener('wheel', onWheel);
      layer.removeEventListener('touchstart', onTouchStart);
      layer.removeEventListener('touchmove', onTouchMove);
      layer.removeEventListener('touchend', onTouchEnd);
      layer.removeEventListener('touchcancel', onTouchEnd);
      win.removeEventListener('resize', place);
    };
  }, [closeKeys, itemStructure, orientation]);
  // Labels or page styles can move tabs without resizing the list, so every render re-aligns the buttons.
  useClientLayoutEffect(() => { placeCloses.current(); });
  const trackFocus = {
    onFocus: (event: React.FocusEvent<HTMLDivElement>) => { controlFocus.current = event.currentTarget; },
    onBlur: (event: React.FocusEvent<HTMLDivElement>) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) controlFocus.current = null; },
  };
  // Arrow keys already bring each tab into view, so the scroll buttons stay out of the Tab order and
  // never take focus from a press. aria-disabled keeps the focus a screen reader may have put there.
  const scrollButton = (step: -1 | 1) => {
    const previous = step === -1, more = previous ? hidden.before : hidden.after;
    return <div ref={previous ? previousLayer : nextLayer} className="idsTabs-scroll" data-direction={previous ? 'previous' : 'next'} {...trackFocus}>
      <IconButton size={size} className={classNames?.scrollButton} label={(previous ? text.previousTabs : text.nextTabs)!} tooltip tabIndex={-1} aria-disabled={more ? undefined : true} onMouseDown={event => event.preventDefault()} onClick={() => { if (more) scrollTabs(step); }}>
        {previous ? <KeyboardArrowLeftIcon /> : <KeyboardArrowRightIcon />}
      </IconButton>
    </div>;
  };
  const hoverClose = (index: number, hovered: boolean) => setDataFlag(closeRefs.current[index], 'data-tab-hover', hovered);
  // A tablist may own only tabs, so each named close button is a sibling of the tablist placed over its tab's end.
  return <div {...dataAttributes(rest)} ref={ref} id={idProp} className={tabsClasses({ orientation, className })} data-orientation={orientation} {...visit}><div ref={list} className={`idsTabs-list${classNames?.list ? ` ${classNames.list}` : ''}`} role="tablist" aria-label={label} aria-orientation={orientation} data-scroll-start={overflowing && hidden.before ? true : undefined} data-scroll-end={overflowing && hidden.after ? true : undefined}>
    {items.map((item, index) => {
      const closable = item.closable && !!onClose;
      const tabId = 'tabId' in item ? item.tabId : `${id}-tab-${index}`;
      const panelId = 'panelId' in item ? item.panelId : `${id}-panel-${index}`;
      const tab = <button ref={node => { refs.current[index] = node; }} type="button" role="tab" className={`idsControl idsTabs-tab${classNames?.tab ? ` ${classNames.tab}` : ''}`} data-size={size} id={tabId} aria-controls={panelId} aria-selected={item.value === selected} aria-keyshortcuts={closable ? 'Delete' : undefined} aria-describedby={closable && !item.disabled ? closeHint : undefined} tabIndex={item.value === entry ? 0 : -1} disabled={item.disabled} onClick={() => setCurrent(item.value)} onKeyDown={event => onKeyDown(event, index)} onPointerEnter={closable ? () => hoverClose(index, true) : undefined} onPointerLeave={closable ? () => hoverClose(index, false) : undefined}>{item.label}</button>;
      return closable ? <div className="idsTabs-item" key={item.value}>{tab}</div> : <React.Fragment key={item.value}>{tab}</React.Fragment>;
    })}
    <span ref={indicator} className="idsTabs-indicator" aria-hidden="true" hidden />
  </div>{closableItems.length > 0 && <div ref={closeLayer} className="idsTabs-closeLayer" role="group" aria-label={text.closeGroup(label)}>
    <span id={closeHint} hidden>{text.closeHint}</span>
    {closableItems.map(({ item, index }) => <span key={item.value} className="idsTabs-closeSlot" data-tab-index={index}>
      <button ref={node => { closeRefs.current[index] = node; }} type="button" className={`idsTabs-close${classNames?.closeButton ? ` ${classNames.closeButton}` : ''}`} tabIndex={-1} disabled={item.disabled} aria-label={closeName(item)} data-selected={item.value === selected ? true : undefined} onMouseDown={event => event.preventDefault()} onClick={() => requestClose(index)}><XIcon /></button>
    </span>)}
  </div>}{showScroll && scrollButton(-1)}{showScroll && scrollButton(1)}{showAll && <div ref={allTabs} className="idsTabs-allTabs" {...trackFocus}>
    <Popover label={text.allTabs} placement="bottom-end" open={allOpen} onOpenChange={setAllOpen} trigger={<IconButton ref={allButton} size={size} className={classNames?.allTabsButton} label={text.allTabs!} tooltip><MenuIcon /></IconButton>}>
      {allOpen && <div ref={allMenu} onKeyDown={moveInList}>
        {items.length > 0 && <div className="idsTabs-allList">{items.map(item => <button key={item.value} type="button" className="idsControl idsTabs-allItem" data-size={size} aria-current={item.value === selected ? 'true' : undefined} disabled={item.disabled} onClick={() => chooseFromList(item.value)}><span className="idsTabs-allLabel">{item.label}</span>{item.value === selected && <CheckIcon />}</button>)}</div>}
        {hasActions && <div className="idsTabs-allActions" role="group" aria-label={text.menuActions}>
          {menuItems?.map(item => menuButton(`item:${item.value}`, item))}
          {onCloseMany && menuButton('close:others', closeManyItem('others', text.closeOthers!))}
          {onCloseMany && menuButton('close:all', closeManyItem('all', text.closeAll!))}
        </div>}
      </div>}
    </Popover>
  </div>}{items.map((item, index) => 'panelId' in item ? null : <div key={item.value} className={`idsTabs-panel${classNames?.panel ? ` ${classNames.panel}` : ''}`} role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`} hidden={item.value !== selected} tabIndex={0}>{item.content}</div>)}</div>;
});
