import * as React from "react";
import { cva } from "class-variance-authority";
import type { Alignment } from "../../shared/types";
import { Button } from "../button/Button";
import { useLocale } from "../locale/LocaleProvider";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";

export interface SlidesProps extends FocusWithinProps {
  /** 순서대로 보여 줄 내용입니다. 빈 배열이면 아무것도 표시하지 않습니다. */
  slides: React.ReactNode[];
  /**
   * 슬라이드 영역의 접근 가능한 이름입니다.
   * @defaultValue LocaleProvider의 slides.label 문구
   */
  label?: string;
  /**
   * 앱이 관리하는 현재 슬라이드의 순서이며 0부터 시작합니다. onIndexChange와 함께 사용합니다.
   * @defaultValue undefined
   */
  index?: number;
  /**
   * index를 생략했을 때 처음 표시할 슬라이드의 순서입니다.
   * @defaultValue 0
   */
  defaultIndex?: number;
  /**
   * 이전·다음 버튼을 누르면 이동할 슬라이드의 순서를 전달합니다.
   * @defaultValue undefined
   */
  onIndexChange?: (index: number) => void;
  /**
   * 슬라이드 바깥 요소의 id입니다.
   * @defaultValue undefined
   */
  id?: string;
  /**
   * 바깥 section에 추가할 클래스입니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 전체 높이입니다. 지정하면 넘친 내용을 본문 안에서 스크롤하고, 본문이 키보드 포커스를
   * 받습니다.
   * @defaultValue undefined
   */
  height?: React.CSSProperties["height"];
}

interface SlideTextProps {
  /**
   * 글자 크기입니다.
   * @defaultValue SlideTitle은 'heading', SlideDescription은 'body'
   */
  size?: "caption" | "body" | "title" | "heading";
  /**
   * 글자 굵기입니다.
   * @defaultValue SlideTitle은 'semibold', SlideDescription은 'regular'
   */
  weight?: "regular" | "medium" | "semibold" | "bold";
  /**
   * 글자 정렬입니다. 생략하면 상위 정렬을 상속합니다.
   * @defaultValue undefined
   */
  align?: Alignment;
}

export interface SlideTitleProps
  extends React.HTMLAttributes<HTMLHeadingElement>,
    SlideTextProps {
  /**
   * 문서 구조에 맞는 제목 태그입니다. 글자 크기는 size로 정합니다.
   * @defaultValue 'h3'
   */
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
