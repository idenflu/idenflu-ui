import * as React from "react";
import { cva } from "class-variance-authority";
import type { Alignment } from "../../shared/types";
import { Button } from "../button/Button";
import { useLocale } from "../locale/LocaleProvider";

export interface SlidesProps {
  slides: React.ReactNode[];
  label?: string;
  initialIndex?: number;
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

export const Slides = ({
  slides,
  label: labelProp,
  initialIndex = 0,
  className,
  height,
}: SlidesProps) => {
  const text = useLocale().messages.slides;
  const label = labelProp ?? text.label;
  const [index, setIndex] = React.useState(initialIndex);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const safe = Math.max(0, Math.min(index, slides.length - 1));
  const hasHeight = height !== undefined;
  if (!slides.length) return null;

  const goToSlide = (nextIndex: number) => {
    if (hasHeight && contentRef.current) contentRef.current.scrollTop = 0;
    setIndex(nextIndex);
  };

  return (
    <section
      className={slidesClasses({ className })}
      aria-label={label}
      aria-roledescription={text.roleDescription}
      data-has-height={hasHeight || undefined}
      style={hasHeight ? { height } : undefined}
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
          variant="outline"
          color="secondary"
          disabled={safe === 0}
          onClick={() => goToSlide(safe - 1)}
        >
          {text.previous}
        </Button>
        <Button
          variant="outline"
          color="secondary"
          disabled={safe === slides.length - 1}
          onClick={() => goToSlide(safe + 1)}
        >
          {text.next}
        </Button>
      </div>
    </section>
  );
};

export const SlideTitle = ({
  as: Heading = "h3",
  size = "heading",
  weight = "semibold",
  align,
  className,
  ...props
}: SlideTitleProps) => {
  return (
    <Heading
      {...props}
      className={slideTitleClasses({ className })}
      data-text-size={size}
      data-text-weight={weight}
      data-text-align={align}
    />
  );
};

export const SlideDescription = ({
  size = "body",
  weight = "regular",
  align,
  className,
  ...props
}: SlideDescriptionProps) => {
  return (
    <p
      {...props}
      className={slideDescriptionClasses({ className })}
      data-text-size={size}
      data-text-weight={weight}
      data-text-align={align}
    />
  );
};
