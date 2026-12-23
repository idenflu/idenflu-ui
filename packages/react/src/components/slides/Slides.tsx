import * as React from "react";
import { cva } from "class-variance-authority";
import type { Alignment } from "../../shared/types";
import { Button } from "../button/Button";
import { useLocale } from "../locale/LocaleProvider";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";

export interface SlidesProps extends FocusWithinProps {
  slides: React.ReactNode[];
  label?: string;
  /** Zero-based index of the visible slide. Pass it with onIndexChange to control Slides. */
  index?: number;
  /** Zero-based index shown first when `index` is not controlled. */
  defaultIndex?: number;
  /** Called with the requested zero-based index when the previous or next button is used. */
  onIndexChange?: (index: number) => void;
  /**
   * 슬라이드 바깥 요소의 id입니다.
   * @defaultValue undefined
   */
  id?: string;
  className?: string;
  height?: React.CSSProperties["height"];
}

interface SlideTextProps {
  size?: "caption" | "body" | "title" | "heading";
  weight?: "regular" | "medium" | "semibold" | "bold";
  align?: Alignment;
}

export interface SlideTitleProps
  extends React.HTMLAttributes<HTMLHeadingElement>,
    SlideTextProps {
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
}

export interface SlideDescriptionProps
  extends React.HTMLAttributes<HTMLParagraphElement>,
    SlideTextProps {}

const slidesClasses = cva("idsSlides-root");
const slideTitleClasses = cva("idsSlides-title");
const slideDescriptionClasses = cva("idsSlides-description");

export const Slides = React.forwardRef<
  HTMLElement,
  SlidesProps
>(function Slides({
  slides,
  label: labelProp,
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  id,
  className,
  height,
  onFocus,
  onBlur,
  ...rest
}, ref) {
  const text = useLocale().messages.slides;
  const label = labelProp ?? text.label;
  const [internalIndex, setInternalIndex] = React.useState(defaultIndex);
  const index = indexProp === undefined ? internalIndex : indexProp;
  const contentRef = React.useRef<HTMLDivElement>(null);
  const visit = focusWithin({ onFocus, onBlur });
  const safe = Number.isFinite(index)
    ? Math.max(0, Math.min(Math.trunc(index), slides.length - 1))
    : 0;
  const hasHeight = height !== undefined;
  // A new slide starts at the top, whether a button or the controlling parent changed it.
  const shown = React.useRef(safe);
  React.useEffect(() => {
    if (shown.current === safe) return;
    shown.current = safe;
    if (contentRef.current) contentRef.current.scrollTop = 0;
  }, [safe]);
  // Reaching the first or last slide disables the pressed button, which would
  // drop keyboard focus to the body. The opposite button takes it instead. Focus
  // already moved elsewhere stays put, and a controlled index may disable the
  // button on a later render.
  const previousRef = React.useRef<HTMLButtonElement>(null);
  const nextRef = React.useRef<HTMLButtonElement>(null);
  const pressed = React.useRef<HTMLButtonElement | null>(null);
  useClientLayoutEffect(() => {
    const button = pressed.current;
    if (!button?.disabled) return;
    pressed.current = null;
    const owner = button.ownerDocument;
    const active = owner.activeElement;
    if (active === button || active === null || active === owner.body)
      (button === previousRef.current ? nextRef : previousRef).current?.focus();
  });
  if (!slides.length) return null;

  const goToSlide = (
    event: React.MouseEvent<HTMLButtonElement>,
    nextIndex: number
  ) => {
    const button = event.currentTarget;
    // A press that leaves focus elsewhere, as pointer presses do in Safari, is not tracked.
    pressed.current = button.ownerDocument.activeElement === button ? button : null;
    if (indexProp === undefined) setInternalIndex(nextIndex);
    onIndexChange?.(nextIndex);
  };
  const keepPressed = (event: React.FocusEvent<HTMLButtonElement>) => {
    if (!event.currentTarget.disabled && pressed.current === event.currentTarget)
      pressed.current = null;
  };

  return (
    <section
      {...dataAttributes(rest)}
      ref={ref}
      id={id}
      className={slidesClasses({ className })}
      aria-label={label}
      aria-roledescription={text.roleDescription}
      data-has-height={hasHeight || undefined}
      style={hasHeight ? { height } : undefined}
      {...visit}
    >
      <div className="idsSlides-index" aria-live="polite">
        {safe + 1} / {slides.length}
      </div>
      <div
        ref={contentRef}
        className="idsSlides-content"
        role={hasHeight ? "region" : undefined}
        aria-label={hasHeight ? text.content : undefined}
        tabIndex={hasHeight ? 0 : undefined}
      >
        {slides[safe]}
      </div>
      <div className="idsSlides-actions">
        <Button
          ref={previousRef}
          variant="outline"
          color="secondary"
          disabled={safe === 0}
          onClick={(event) => goToSlide(event, safe - 1)}
          onBlur={keepPressed}
        >
          {text.previous}
        </Button>
        <Button
          ref={nextRef}
          variant="outline"
          color="secondary"
          disabled={safe === slides.length - 1}
          onClick={(event) => goToSlide(event, safe + 1)}
          onBlur={keepPressed}
        >
          {text.next}
        </Button>
      </div>
    </section>
  );
});

export const SlideTitle = React.forwardRef<
  HTMLHeadingElement,
  SlideTitleProps
>(function SlideTitle({
  as: Heading = "h3",
  size = "heading",
  weight = "semibold",
  align,
  className,
  ...props
}, ref) {
  return (
    <Heading
      {...props}
      ref={ref}
      className={slideTitleClasses({ className })}
      data-text-size={size}
      data-text-weight={weight}
      data-text-align={align}
    />
  );
});

export const SlideDescription = React.forwardRef<
  HTMLParagraphElement,
  SlideDescriptionProps
>(function SlideDescription({
  size = "body",
  weight = "regular",
  align,
  className,
  ...props
}, ref) {
  return (
    <p
      {...props}
      ref={ref}
      className={slideDescriptionClasses({ className })}
      data-text-size={size}
      data-text-weight={weight}
      data-text-align={align}
    />
  );
});
