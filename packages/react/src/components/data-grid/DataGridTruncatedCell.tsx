import * as React from 'react';
import { useEscapeLayer } from '../../shared/escape-layer';
import { useClientLayoutEffect } from '../../shared/use-client-layout-effect';
import { tooltipClasses, tooltipContent } from '../tooltip/tooltip-styles';
import { useTooltipPosition } from '../tooltip/tooltip-position';

/** A pointer crossing the rows does not open one bubble after another. */
const hoverDelay = 300;
const control = 'a[href],button,input,select,textarea,[tabindex]';

/**
 * Cell content on one line. A cut value shows its whole text on hover and on keyboard focus,
 * and becomes a Tab stop unless the cell already has a control that can take the focus.
 * The text stays complete in the DOM, so assistive technology does not need the bubble.
 */
export function DataGridTruncatedCell({ columnId, children, action }: { columnId: string; children: React.ReactNode; action?: React.ReactNode }) {
  const wrap = React.useRef<HTMLSpanElement>(null), value = React.useRef<HTMLSpanElement>(null), bubble = React.useRef<HTMLSpanElement>(null);
  const [tabStop, setTabStop] = React.useState(false);
  const [full, setFull] = React.useState<string | null>(null);
  const open = full !== null;
  const hovered = React.useRef(false), focused = React.useRef(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const isCut = () => !!value.current && value.current.scrollWidth > value.current.clientWidth;
  const measure = React.useCallback(() => {
    const cut = isCut();
    setTabStop(cut && !value.current!.querySelector(control));
    // An open bubble follows new data, and closes once the value fits.
    setFull(shown => shown === null || !cut ? null : value.current!.textContent);
  }, []);
  useClientLayoutEffect(measure);
  useClientLayoutEffect(() => {
    const element = value.current, view = element?.ownerDocument.defaultView;
    if (!element || !view) return;
    // Dragging a column edge and loading a font change what fits without rendering the cell.
    const Observer = (view as Window & { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
    const observer = Observer ? new Observer(measure) : null;
    const fonts = element.ownerDocument.fonts;
    observer?.observe(element);
    fonts?.addEventListener?.('loadingdone', measure);
    return () => { observer?.disconnect(); fonts?.removeEventListener?.('loadingdone', measure); };
  }, [measure]);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const show = () => { if (isCut()) setFull(value.current!.textContent); };
  const hide = () => { clearTimeout(timer.current); setFull(null); };
  useTooltipPosition(open, 'top', wrap, bubble);
  useEscapeLayer(open, wrap, hide);
  return <div className="idsDataGrid-cellContent" data-grid-column-id={columnId} onFocus={event => {
    focused.current = event.target.matches(':focus-visible');
    if (focused.current) show();
  }} onBlur={event => {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    focused.current = false;
    if (!hovered.current) hide();
  }}>
    <span ref={wrap} className={tooltipClasses({className: "idsDataGrid-truncated"})} data-open={open || undefined} onMouseEnter={() => {
      hovered.current = true;
      clearTimeout(timer.current);
      timer.current = setTimeout(show, hoverDelay);
    }} onMouseLeave={() => {
      hovered.current = false;
      if (focused.current) clearTimeout(timer.current); else hide();
    }}>
      <span ref={value} className="idsDataGrid-truncatedValue" tabIndex={tabStop && !action ? 0 : undefined}>{children}</span>
      {open && <span ref={bubble} className={tooltipContent({className: "idsDataGrid-fullValue"})} aria-hidden="true" data-grid-ignore-row-click="true">{full}</span>}
    </span>
    {action}
  </div>;
}
