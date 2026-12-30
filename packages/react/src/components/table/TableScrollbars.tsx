import { setDataFlag } from "../../shared/data-flag";
import * as React from 'react';
import { useLocale } from '../locale/LocaleProvider';
import { SCROLL_EDGE_TOLERANCE, scrollRemaining, syncTableScrollHeight } from './table-scroll-edges';

const useClientLayoutEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;

/** Called with the next offset before a scrollbar moves the rows. */
export type PrepareTableScrollRef = React.RefObject<((offset:number) => void) | null>;
interface Props {
  enabled: boolean;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  headerRef?: React.RefObject<HTMLTableSectionElement | null>;
  prepareScrollRef?: PrepareTableScrollRef;
  /** The same for the horizontal scrollbar. */
  prepareInlineScrollRef?: PrepareTableScrollRef;
  /** Styles the space beside a pinned footer, below the vertical scrollbar. */
  footerClassName?: string;
  controls: string;
  label: string;
  viewportWidth?: number;
}

/** Native scrollbar surfaces keep compositor dragging separate from the rows. */
export function TableScrollbars({enabled, scrollRef, headerRef, prepareScrollRef, prepareInlineScrollRef, footerClassName, controls, label, viewportWidth}: Props) {
  const text = useLocale().messages.table;
  const vertical = React.useRef<HTMLDivElement>(null), horizontal = React.useRef<HTMLDivElement>(null);
  const [metrics,setMetrics] = React.useState({width:0,height:0,extent:0,breadth:0,top:0,left:0,header:0,footer:0,split:0,borderTop:0,size:15});
  const [extent,setExtent] = React.useState({height:0,width:0});
  const size = React.useRef(15);
  const synced = React.useRef<{top:number|null;left:number|null}>({top:null,left:null});
  const active = React.useRef({top:false,left:false});
  const dragging = React.useRef<{axis:'top'|'left';pointer:number} | null>(null);
  const settle = React.useRef<{top?:number;left?:number}>({});
  const refreshExtent = React.useCallback(() => {
    const element = scrollRef.current;
    if (!element) return;
    setExtent(previous => {
      const height = active.current.top ? previous.height : element.scrollHeight;
      const width = active.current.left ? previous.width : element.scrollWidth;
      return height === previous.height && width === previous.width ? previous : {height,width};
    });
  },[scrollRef]);
  const syncControls = React.useCallback(() => {
    const element = scrollRef.current;
    if (!element) return;
    if (!active.current.top && vertical.current && vertical.current.scrollTop !== element.scrollTop) {
      vertical.current.scrollTop = element.scrollTop;
      synced.current.top = vertical.current.scrollTop;
    }
    if (!active.current.left && horizontal.current && horizontal.current.scrollLeft !== element.scrollLeft) {
      horizontal.current.scrollLeft = element.scrollLeft;
      synced.current.left = horizontal.current.scrollLeft;
    }
  },[scrollRef]);
  const updateMetrics = React.useCallback(() => {
    const element = scrollRef.current, win = element?.ownerDocument.defaultView;
    if (!element || !win || !enabled) return;
    // Hidden tabs have no geometry. Keep their last measured gutters so
    // showing the same results does not tear down and recreate scrollbars.
    if (!element.clientWidth || !element.clientHeight) return;
    // A gutter can change the viewport before responsive columns have adopted
    // that width. Measuring this intermediate table would create a false X
    // scrollbar, reduce the height and repeatedly toggle the Y gutter.
    if (viewportWidth !== undefined && element.clientWidth !== viewportWidth) return;
    // A shade still sized for a taller viewport would count as vertical overflow until
    // ResizeObserver runs, and each resulting scrollbar update would shrink the viewport again.
    syncTableScrollHeight(element);
    if (!element.hasAttribute('data-native-scrollbars')) {
      const style = win.getComputedStyle(element);
      const gutter = Math.max(element.offsetWidth - element.clientWidth - (parseFloat(style.borderLeftWidth)||0) - (parseFloat(style.borderRightWidth)||0), element.offsetHeight - element.clientHeight - (parseFloat(style.borderTopWidth)||0) - (parseFloat(style.borderBottomWidth)||0));
      if (gutter > 0) size.current = gutter;
    }
    const table = element.firstElementChild as HTMLTableElement | null;
    const header = headerRef?.current ?? table?.tHead;
    // A footer that scrolls with the rows takes no height from them.
    const footer = table?.tFoot?.hasAttribute('data-ids-static') ? null : table?.tFoot;
    // The line that continues beside the scrollbar is the one above the filters, below every column header.
    const split = headerRef && header ? header.querySelector(':scope > [data-ids-header-split]') : null;
    const next = {
      width:element.clientWidth, height:element.clientHeight, extent:element.scrollHeight, breadth:element.scrollWidth,
      top:element.scrollTop, left:element.scrollLeft, borderTop:element.clientTop,
      header:header?.getBoundingClientRect().height ?? 0, footer:footer?.getBoundingClientRect().height ?? 0,
      split:split && header ? split.getBoundingClientRect().top - header.getBoundingClientRect().top : 0,
      size:size.current,
    };
    refreshExtent();
    syncControls();
    setMetrics(previous => Object.keys(next).every(key => next[key as keyof typeof next] === previous[key as keyof typeof next]) ? previous : next);
  },[enabled,scrollRef,headerRef,syncControls,refreshExtent,viewportWidth]);
  useClientLayoutEffect(updateMetrics);
  useClientLayoutEffect(() => {
    const element = scrollRef.current, win = element?.ownerDocument.defaultView;
    if (!element || !win || !enabled) return;
    element.addEventListener('scroll',updateMetrics,{passive:true});
    const cancel = () => {
      active.current = {top:false,left:false};
      dragging.current = null;
      win.clearTimeout(settle.current.top);win.clearTimeout(settle.current.left);
      refreshExtent();
    };
    element.addEventListener('wheel',cancel,{passive:true});
    element.addEventListener('touchstart',cancel,{passive:true});
    element.addEventListener('keydown',cancel);
    const observer = win.ResizeObserver ? new win.ResizeObserver(updateMetrics) : null;
    const table = element.firstElementChild as HTMLTableElement | null;
    const observeSections = () => {
      observer?.disconnect();
      observer?.observe(element);
      if (table) observer?.observe(table);
      const header = headerRef?.current ?? table?.tHead;
      if (header) observer?.observe(header);
      if (table?.tFoot) observer?.observe(table.tFoot);
    };
    observeSections();
    const sections = table && !headerRef ? new win.MutationObserver(() => {
      observeSections();
      updateMetrics();
    }) : null;
    if (table) sections?.observe(table, {childList:true});
    return () => {sections?.disconnect();observer?.disconnect();element.removeEventListener('scroll',updateMetrics);element.removeEventListener('wheel',cancel);element.removeEventListener('touchstart',cancel);element.removeEventListener('keydown',cancel);active.current = {top:false,left:false};win.clearTimeout(settle.current.top);win.clearTimeout(settle.current.left);};
  },[enabled,scrollRef,headerRef,refreshExtent,updateMetrics]);
  const pinnedHeight = metrics.header + metrics.footer;
  const showVertical = enabled && metrics.extent > metrics.height && metrics.height > pinnedHeight;
  const showHorizontal = enabled && metrics.breadth > metrics.width && metrics.width > 0;
  useClientLayoutEffect(() => {
    if (!enabled || headerRef) return;
    const element = scrollRef.current;
    const win = element?.ownerDocument.defaultView;
    if (!element || !win) return;
    // Keep focused cells clear of both pinned sections during browser focus scrolling.
    element.style.scrollPaddingTop = `${metrics.header}px`;
    element.style.scrollPaddingBottom = `${metrics.footer}px`;
    let focusFrame = 0;
    const revealBodyFocus = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof win.HTMLElement) ||
          target.closest('tbody')?.parentElement !== element.firstElementChild) return;
      // Some browsers consider controls behind a sticky section visible.
      win.cancelAnimationFrame(focusFrame);
      focusFrame = win.requestAnimationFrame(() => {
        if (element.ownerDocument.activeElement !== target) return;
        const viewport = element.getBoundingClientRect();
        const viewportTop = viewport.top + element.clientTop;
        const bodyTop = viewportTop + metrics.header;
        const bodyBottom = viewportTop + element.clientHeight - metrics.footer;
        if (bodyBottom <= bodyTop) return;

        const focused = target.getBoundingClientRect();
        if (focused.top < bodyTop) {
          element.scrollTop -= Math.ceil(bodyTop - focused.top);
        } else if (focused.bottom > bodyBottom) {
          element.scrollTop += Math.ceil(focused.bottom - bodyBottom);
        }
      });
    };
    element.addEventListener('focusin', revealBodyFocus);
    return () => {
      win.cancelAnimationFrame(focusFrame);
      element.removeEventListener('focusin', revealBodyFocus);
      element.style.removeProperty('scroll-padding-top');
      element.style.removeProperty('scroll-padding-bottom');
    };
  },[enabled,headerRef,metrics.header,metrics.footer,scrollRef]);
  useClientLayoutEffect(syncControls,[extent.height,extent.width,metrics.height,metrics.width,showVertical,showHorizontal,syncControls]);
  useClientLayoutEffect(() => {
    const element = scrollRef.current;
    setDataFlag(element, 'data-native-scrollbars', showVertical || showHorizontal);
    return () => element?.removeAttribute('data-native-scrollbars');
  },[showVertical,showHorizontal,scrollRef]);
  const move = React.useCallback((axis:'top'|'left',offset:number) => {
    const element = scrollRef.current;
    if (!element) return;
    const next = axis === 'top' ? Math.max(0,Math.min(element.scrollHeight-element.clientHeight,offset)) : offset;
    if (axis === 'top' && next !== element.scrollTop) prepareScrollRef?.current?.(next);
    if (axis === 'top') element.scrollTop = next;
    else { prepareInlineScrollRef?.current?.(next); element.scrollLeft = next; }
    syncControls();
  },[scrollRef,prepareScrollRef,prepareInlineScrollRef,syncControls]);
  const finishAxis = React.useCallback((axis:'top'|'left') => {
    const control = axis === 'top' ? vertical.current : horizontal.current;
    const atEnd = control && scrollRemaining(control,axis) <= SCROLL_EDGE_TOLERANCE;
    active.current[axis] = false;refreshExtent();
    const element = scrollRef.current;
    if (atEnd && element) move(axis,axis === 'top' ? element.scrollHeight-element.clientHeight : Math.sign(control.scrollLeft)*(element.scrollWidth-element.clientWidth));
    else syncControls();
  },[refreshExtent,scrollRef,move,syncControls]);
  React.useEffect(() => {
    const win = scrollRef.current?.ownerDocument.defaultView;
    if (!enabled || !win) return;
    const release = (event:PointerEvent) => {
      const gesture = dragging.current;
      if (!gesture || gesture.pointer !== event.pointerId) return;
      dragging.current = null;
      win.setTimeout(() => finishAxis(gesture.axis),0);
    };
    win.addEventListener('pointerup',release,true);win.addEventListener('pointercancel',release,true);
    return () => {win.removeEventListener('pointerup',release,true);win.removeEventListener('pointercancel',release,true);dragging.current = null;};
  },[enabled,scrollRef,finishAxis]);
  const start = (axis:'top'|'left',event:React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    dragging.current = {axis,pointer:event.pointerId};active.current[axis] = true;
    event.currentTarget.ownerDocument.defaultView?.clearTimeout(settle.current[axis]);
  };
  const onScroll = (axis:'top'|'left',event:React.UIEvent<HTMLDivElement>) => {
    const offset = axis === 'top' ? event.currentTarget.scrollTop : event.currentTarget.scrollLeft;
    const expected = synced.current[axis];
    synced.current[axis] = null;
    // Resizing the virtual extent can temporarily clamp a synchronized thumb.
    // Its queued scroll event must not pull the real viewport back to that
    // stale position. Only user-originated offsets drive the rows.
    if (expected !== null && Math.abs(expected-offset) < 1) return;
    // While the native thumb is moving, it owns this axis. Writing the
    // viewport's previous scroll event back into that thumb would cancel or
    // reverse the next compositor step of a fast drag.
    active.current[axis] = true;
    move(axis,offset);
    const win = event.currentTarget.ownerDocument.defaultView;
    win?.clearTimeout(settle.current[axis]);
    settle.current[axis] = win?.setTimeout(() => {if (dragging.current?.axis !== axis) finishAxis(axis);},150);
  };
  const key = (axis:'top'|'left',event:React.KeyboardEvent<HTMLDivElement>) => {
    const element=scrollRef.current;
    if (!element || !['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End'].includes(event.key)) return;
    event.preventDefault();
    active.current[axis] = false;
    if (dragging.current?.axis === axis) dragging.current = null;
    event.currentTarget.ownerDocument.defaultView?.clearTimeout(settle.current[axis]);
    refreshExtent();
    const current = axis === 'top' ? element.scrollTop : element.scrollLeft;
    const max = axis === 'top' ? element.scrollHeight-element.clientHeight : element.scrollWidth-element.clientWidth;
    const direction = axis === 'left' && element.ownerDocument.defaultView?.getComputedStyle(element).direction === 'rtl' ? -1 : 1;
    const page = axis === 'top' ? element.clientHeight-pinnedHeight : element.clientWidth*direction;
    move(axis,event.key === 'Home' ? 0 : event.key === 'End' ? max*direction : current + (event.key === 'PageUp' ? -page : event.key === 'PageDown' ? page : ['ArrowUp','ArrowLeft'].includes(event.key) ? -40 : 40));
  };
  const scrollbarTop = metrics.header + metrics.borderTop;
  return <>
    {showVertical && <>
      {scrollbarTop > 0 && <div className="idsTable-scrollbarHeader" aria-hidden="true" style={{width:metrics.size,height:scrollbarTop}}>
        {metrics.split > 0 && <span className="idsTable-scrollbarHeaderDivider" style={{top:metrics.split-1}} />}
      </div>}
      {metrics.footer > 0 && <div className={['idsTable-scrollbarFooter', footerClassName].filter(Boolean).join(' ')} aria-hidden="true" style={{width:metrics.size,height:metrics.footer + metrics.borderTop}} />}
      <div ref={vertical} className="idsTable-scrollbarVertical" role="scrollbar" tabIndex={0} aria-label={text.verticalScroll(label)} aria-controls={controls} aria-orientation="vertical" aria-valuemin={0} aria-valuemax={Math.max(0,metrics.extent-metrics.height)} aria-valuenow={Math.max(0,metrics.top)}
        style={{width:metrics.size,height:metrics.height-pinnedHeight,marginTop:scrollbarTop}}
        onPointerDownCapture={event=>start('top',event)} onScroll={event=>onScroll('top',event)} onKeyDown={event=>key('top',event)}>
        <div aria-hidden="true" style={{width:1,height:Math.max(0,extent.height-pinnedHeight)}} />
      </div></>}
    {showHorizontal && <div ref={horizontal} className="idsTable-scrollbarHorizontal" role="scrollbar" tabIndex={0} aria-label={text.horizontalScroll(label)} aria-controls={controls} aria-orientation="horizontal" aria-valuemin={0} aria-valuemax={Math.max(0,metrics.breadth-metrics.width)} aria-valuenow={Math.abs(metrics.left)}
      style={{height:metrics.size}} onPointerDownCapture={event=>start('left',event)} onScroll={event=>onScroll('left',event)} onKeyDown={event=>key('left',event)}>
      <div aria-hidden="true" style={{height:1,width:extent.width}} />
    </div>}
    {showVertical && showHorizontal && <div aria-hidden="true" className="idsTable-scrollbarCorner" style={{width:metrics.size,height:metrics.size}} />}
  </>;
}
