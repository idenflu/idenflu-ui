import * as React from 'react';
import { cva } from 'class-variance-authority';
import { Button } from '../button/Button';
import { Icon } from '../icon/Icon';
import { Popover } from '../popover/Popover';
import { dataAttributes, focusWithin, type FocusWithinProps } from '../../shared/forwarded-props';
import { useClientLayoutEffect } from '../../shared/use-client-layout-effect';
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
   * 닫기 버튼을 표시하고 Delete 키로 닫게 합니다. Tabs에 onClose를 지정해야 동작합니다.
   * @defaultValue false
   */
  closable?: boolean;
  /**
   * 닫기 버튼의 접근 가능한 이름입니다. label이 문자열이 아니면 지정합니다.
   * @defaultValue label이 문자열이면 '라벨 탭 닫기', 아니면 '탭 닫기' 문구
   */
  closeLabel?: string;
}

export interface TabsProps extends FocusWithinProps {
  /** 탭과 패널 목록입니다. */
  items: readonly TabOption[];
  /** 탭 목록의 접근 가능한 이름입니다. */
  label: string;
  /**
   * 앱이 관리하는 선택된 탭의 값입니다. 목록에 없거나 비활성인 값이면 첫 번째 활성 탭을
   * 표시합니다.
   * @defaultValue undefined
   */
  value?: string;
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
   * 탭 목록의 방향입니다. 가로는 왼쪽·오른쪽, 세로는 위·아래 방향키로 이동합니다.
   * @defaultValue 'horizontal'
   */
  orientation?: 'horizontal' | 'vertical';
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
}

const tabsClasses = cva('idsTabs-root', {
  variants: {
    orientation: {
      horizontal: 'idsTabs-horizontal',
      vertical: 'idsTabs-vertical',
    },
  },
});

export const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(function Tabs({items, label, value, defaultValue, onValueChange, onClose, orientation = 'horizontal', size = 'md', id: idProp, className, onFocus, onBlur, ...rest}, ref) {
  const first = items.find(item => !item.disabled)?.value ?? '';
  const [current, setCurrent] = useValue(value, defaultValue ?? first, onValueChange);
  const id = React.useId();
  const visit = focusWithin({ onFocus, onBlur });
  const refs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const list = React.useRef<HTMLDivElement>(null);
  const closeLayer = React.useRef<HTMLDivElement>(null);
  const closeRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const pendingClose = React.useRef<string | null>(null);
  const pendingKeyboardFocus = React.useRef<string | null>(null);
  // Content updates alone should not undo a user's manual tab-list scroll.
  const itemStructure = JSON.stringify(items.map(item => [item.value, Boolean(item.disabled)]));
  const selected = items.some(item => item.value === current && !item.disabled) ? current : first;
  const allTabs = React.useRef<HTMLDivElement>(null);
  const allList = React.useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = React.useState(false);
  const [allOpen, setAllOpen] = React.useState(false);
  const showAll = orientation === 'horizontal' && overflow;
  if (allOpen && !showAll) setAllOpen(false);
  const reserved = React.useRef({ width: 0, base: 0 });
  const listFocus = React.useRef(false);
  const allTabsFocus = React.useRef(false);
  // Horizontal tabs that do not fit get an all-tabs button beside the list. The list gives up
  // the button's width as end margin, so the tabs count as fitting exactly when they would fit
  // without the button, and the button never flickers at the boundary.
  const fit = React.useRef(() => {});
  fit.current = () => {
    const container = list.current, layer = allTabs.current;
    const view = container?.ownerDocument.defaultView;
    if (!container || !view) return;
    const space = reserved.current, width = layer?.offsetWidth ?? 0;
    if (space.width !== width) {
      if (!space.width) space.base = parseFloat(view.getComputedStyle(container).marginInlineEnd) || 0;
      space.width = width;
      container.style.marginInlineEnd = width ? `${space.base + width}px` : '';
    }
    if (layer) {
      const rtl = view.getComputedStyle(container).direction === 'rtl';
      Object.assign(layer.style, { top: `${container.offsetTop}px`, height: `${container.offsetHeight}px`, left: `${rtl ? container.offsetLeft - width : container.offsetLeft + container.offsetWidth}px` });
    }
    setOverflow(orientation === 'horizontal' && container.scrollWidth > container.clientWidth + space.width + 1);
  };
  // A tab chosen from the list takes focus once the owner applies it. If the list goes away with
  // focus inside, as when the tabs come to fit, the selected tab takes it so focus stays here.
  useClientLayoutEffect(() => {
    fit.current();
    const gone = allTabsFocus.current && !allTabs.current;
    if (!listFocus.current && !gone) return;
    const chosen = listFocus.current;
    listFocus.current = false;
    allTabsFocus.current = false;
    const doc = list.current?.ownerDocument, active = doc?.activeElement;
    if (chosen || !active || active === doc?.body || !active.isConnected) refs.current[items.findIndex(item => item.value === selected)]?.focus();
  });
  useClientLayoutEffect(() => {
    if (!allOpen) return;
    const options = [...(allList.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
    (options.find(option => option.getAttribute('aria-current') === 'true') ?? options[0])?.focus();
  }, [allOpen]);
  const chooseFromList = (value: string) => {
    listFocus.current = true;
    setAllOpen(false);
    if (value !== selected) setCurrent(value);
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
  useClientLayoutEffect(() => {
    if (!pendingKeyboardFocus.current) return;
    if (pendingKeyboardFocus.current === selected) refs.current[items.findIndex(item => item.value === selected)]?.focus();
    pendingKeyboardFocus.current = null;
  }, [items, selected]);
  const requestClose = (index: number) => {
    const item = items[index];
    if (!item.closable || item.disabled || !onClose) return;
    pendingClose.current = item.value;
    onClose(item.value);
  };
  React.useEffect(() => {
    const container = list.current;
    if (!container) return;
    if (pendingClose.current !== null && !items.some(item => item.value === pendingClose.current)) {
      pendingClose.current = null;
      // A delayed removal must not take focus from a control the user moved to.
      const { activeElement: active, body } = container.ownerDocument;
      if (!active || active === body || container.contains(active) || active.closest('dialog:not([open])') || active.checkVisibility?.() === false) {
        refs.current[items.findIndex(item => item.value === selected)]?.focus();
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
  }, [itemStructure, selected, orientation]);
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
    pendingKeyboardFocus.current = items[target].value;
    setCurrent(items[target].value);
  };
  const text = useLocale().messages.tabs;
  const closeName = (item: TabOption) => item.closeLabel || (typeof item.label === 'string' ? text.close(item.label) : text.closeUnnamed);
  const closeHint = `${id}-close-hint`;
  const closableItems = onClose ? items.flatMap((item, index) => item.closable ? [{ item, index }] : []) : [];
  const closeKeys = JSON.stringify(closableItems.map(({ item }) => item.value));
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
  const hoverClose = (index: number, hovered: boolean) => closeRefs.current[index]?.toggleAttribute('data-tab-hover', hovered);
  // A tablist may own only tabs, so each named close button is a sibling of the tablist placed over its tab's end.
  return <div {...dataAttributes(rest)} ref={ref} id={idProp} className={tabsClasses({ orientation, className })} data-orientation={orientation} {...visit}><div ref={list} className="idsTabs-list" role="tablist" aria-label={label} aria-orientation={orientation}>
    {items.map((item, index) => {
      const closable = item.closable && !!onClose;
      const tab = <button ref={node => { refs.current[index] = node; }} type="button" role="tab" className="idsControl idsTabs-tab" data-size={size} id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`} aria-selected={item.value === selected} aria-keyshortcuts={closable ? 'Delete' : undefined} aria-describedby={closable && !item.disabled ? closeHint : undefined} tabIndex={item.value === selected ? 0 : -1} disabled={item.disabled} onClick={() => setCurrent(item.value)} onKeyDown={event => onKeyDown(event, index)} onPointerEnter={closable ? () => hoverClose(index, true) : undefined} onPointerLeave={closable ? () => hoverClose(index, false) : undefined}>{item.label}</button>;
      return closable ? <div className="idsTabs-item" key={item.value}>{tab}</div> : <React.Fragment key={item.value}>{tab}</React.Fragment>;
    })}
  </div>{closableItems.length > 0 && <div ref={closeLayer} className="idsTabs-closeLayer" role="group" aria-label={text.closeGroup(label)}>
    <span id={closeHint} hidden>{text.closeHint}</span>
    {closableItems.map(({ item, index }) => <span key={item.value} className="idsTabs-closeSlot" data-tab-index={index}>
      <button ref={node => { closeRefs.current[index] = node; }} type="button" className="idsTabs-close" tabIndex={-1} disabled={item.disabled} aria-label={closeName(item)} data-selected={item.value === selected ? '' : undefined} onMouseDown={event => event.preventDefault()} onClick={() => requestClose(index)}><Icon name="x" /></button>
    </span>)}
  </div>}{showAll && <div ref={allTabs} className="idsTabs-allTabs" onFocus={() => { allTabsFocus.current = true; }} onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) allTabsFocus.current = false; }}>
    <Popover label={text.allTabs} placement="bottom-end" open={allOpen} onOpenChange={setAllOpen} trigger={<Button variant="ghost" color="secondary" iconOnly size={size} aria-label={text.allTabs}><Icon name="list" /></Button>}>
      {allOpen && <div ref={allList} className="idsTabs-allList" onKeyDown={moveInList}>
        {items.map(item => <button key={item.value} type="button" className="idsControl idsTabs-allItem" data-size={size} aria-current={item.value === selected ? 'true' : undefined} disabled={item.disabled} onClick={() => chooseFromList(item.value)}><span className="idsTabs-allLabel">{item.label}</span>{item.value === selected && <Icon name="check" />}</button>)}
      </div>}
    </Popover>
  </div>}{items.map((item, index) => <div key={item.value} className="idsTabs-panel" role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`} hidden={item.value !== selected} tabIndex={0}>{item.content}</div>)}</div>;
});
