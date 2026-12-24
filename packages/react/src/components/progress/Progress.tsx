import { setDataFlag } from "../../shared/data-flag";
import * as React from "react";
import { cva } from "class-variance-authority";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";

/*
 * The default fill is the Info status color, so uploads and steps keep their color
 * when an app changes its brand. primary opts a progress into the brand steps.
 */
export interface ProgressProps
  extends Omit<React.ProgressHTMLAttributes<HTMLProgressElement>, "color"> {
  /**
   * 막대 두께입니다.
   * @defaultValue 'normal'
   */
  thickness?: "thin" | "normal" | "thick";
  /**
   * 막대 색입니다. info는 브랜드를 바꿔도 파란 상태색을 유지하고, primary는 브랜드 색을
   * 따릅니다.
   * @defaultValue 'info'
   */
  color?: "info" | "primary" | "success" | "warning" | "danger";
}

const progressClasses = cva("idsProgress-root", {
  variants: {
    thickness: {
      thin: "idsProgress-thin",
      normal: null,
      thick: "idsProgress-thick",
    },
    color: {
      info: null,
      primary: "idsProgress-primary",
      success: "idsProgress-success",
      warning: "idsProgress-warning",
      danger: "idsProgress-danger",
    },
  },
});

export const Progress = React.forwardRef<HTMLProgressElement, ProgressProps>(
  function Progress(
    { thickness = "normal", color = "info", className, ...props },
    ref
  ) {
    const progressRef = React.useRef<HTMLProgressElement>(null);

    useClientLayoutEffect(() => {
      const progress = progressRef.current;
      if (!progress) return;

      const syncPosition = () => {
        // Use the native ratio for default, clamped and imperative values.
        const position = progress.position;
        setDataFlag(progress, "data-determinate", position >= 0);
        if (position >= 0) {
          progress.style.setProperty("--_ids-progress-position", `${position * 100}%`);
        }
      };

      syncPosition();
      const observer = new MutationObserver(syncPosition);
      observer.observe(progress, { attributeFilter: ["value", "max"] });
      return () => observer.disconnect();
    }, []);

    React.useImperativeHandle(ref, () => progressRef.current!, []);

    return (
      <progress
        {...props}
        ref={progressRef}
        className={progressClasses({ thickness, color, className })}
      />
    );
  }
);

export interface CircleProgressProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "color"> {
  /** 현재 값입니다. 0부터 max까지로 제한하며 가운데에 백분율로 표시합니다. */
  value: number;
  /**
   * 완료를 뜻하는 값입니다. 0보다 큰 수가 아니면 100을 사용합니다.
   * @defaultValue 100
   */
  max?: number;
  /** 무엇의 진행률인지 알리는 접근 가능한 이름입니다. 화면에는 표시하지 않습니다. */
  label: string;
  /**
   * 진행 표시의 색입니다. primary는 브랜드 색을 따르고, success는 완료 상태에 사용합니다.
   * @defaultValue 'info'
   */
  color?: "info" | "primary" | "success";
}

const circleProgressClasses = cva("idsCircleProgress-root", {
  variants: {
    color: {
      info: null,
      primary: "idsCircleProgress-primary",
      success: "idsCircleProgress-success",
    },
  },
});

export const CircleProgress = React.forwardRef<
  HTMLDivElement,
  CircleProgressProps
>(function CircleProgress({
  value,
  max = 100,
  label,
  color = "info",
  className,
  ...props
}, ref) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
  const safeValue = Number.isFinite(value)
    ? Math.min(safeMax, Math.max(0, value))
    : 0;
  const percent = Math.round((safeValue / safeMax) * 100);

  return (
    <div
      {...props}
      ref={ref}
      className={circleProgressClasses({ color, className })}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={safeValue}
    >
      <svg
        className="idsCircleProgress-ring"
        viewBox="0 0 36 36"
        aria-hidden="true"
      >
        <circle
          className="idsCircleProgress-track"
          cx="18"
          cy="18"
          r="15.9155"
        />
        <circle
          className="idsCircleProgress-value"
          cx="18"
          cy="18"
          r="15.9155"
          pathLength={100}
          strokeDasharray="100 100"
          strokeDashoffset={100 - percent}
        />
      </svg>
      <span className="idsCircleProgress-label" aria-hidden="true">
        {percent}%
      </span>
    </div>
  );
});

export interface SegmentedProgressProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "color"> {
  /** 완료한 단계 수입니다. 0부터 total까지의 정수로 맞춥니다. */
  value: number;
  /** 전체 단계 수입니다. 1 이상의 정수를 사용합니다. */
  total: number;
  /** 무엇의 진행 단계인지 알리는 접근 가능한 이름입니다. 화면에는 표시하지 않습니다. */
  label: string;
  /**
   * 완료한 단계의 색입니다. primary는 브랜드 색을 따릅니다.
   * @defaultValue 'info'
   */
  color?: "info" | "primary";
}

const segmentedProgressClasses = cva("idsSegmentedProgress-root", {
  variants: {
    color: {
      info: null,
      primary: "idsSegmentedProgress-primary",
    },
  },
});

export const SegmentedProgress = React.forwardRef<
  HTMLDivElement,
  SegmentedProgressProps
>(function SegmentedProgress({
  value,
  total,
  label,
  color = "info",
  className,
  ...props
}, ref) {
  const count = Number.isFinite(total) ? Math.max(1, Math.floor(total)) : 1;
  const current = Number.isFinite(value)
    ? Math.min(count, Math.max(0, Math.floor(value)))
    : 0;

  return (
    <div
      {...props}
      ref={ref}
      className={segmentedProgressClasses({ color, className })}
      style={{
        ...props.style,
        gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
      }}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={count}
      aria-valuenow={current}
    >
      {Array.from({ length: count }, (_, index) => (
        <span
          key={index}
          className="idsSegmentedProgress-segment"
          data-complete={index < current ? true : undefined}
          aria-hidden="true"
        />
      ))}
    </div>
  );
});
