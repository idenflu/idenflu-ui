import { setDataFlag } from "../../shared/data-flag";
import { cva } from "class-variance-authority";
import * as React from "react";
import { CheckIcon } from "../../icons";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useLocale } from "../locale/LocaleProvider";

export interface StepperProps extends React.OlHTMLAttributes<HTMLOListElement> {
  /** 순서대로 표시할 단계 이름입니다. */
  steps: readonly React.ReactNode[];
  /**
   * 현재 단계의 순서이며 0부터 시작합니다. 앞선 단계는 완료로 표시하고, steps의 개수와 같으면
   * 모든 단계를 완료로 표시합니다.
   */
  currentStep: number;
}

/** Stacks the steps while the words of their labels need more room than one row has. */
function arrangeSteps(root: HTMLElement) {
  root.setAttribute("data-measure", "true");
  // An area sized by its content offers more than the stacked width, so both are read as one row.
  const available = root.getBoundingClientRect().width;
  const needed = [...root.children].reduce(
    (sum, item) => sum + item.getBoundingClientRect().width,
    0
  );
  root.removeAttribute("data-measure");
  // Nothing to measure while the list is not rendered.
  if (available) setDataFlag(root, "data-stacked", needed > available + 0.5);
}

/** 순서가 있는 작업의 현재 단계와 완료한 단계를 보여 줍니다. */
export const Stepper = React.forwardRef<
  HTMLOListElement,
  StepperProps
>(function Stepper({
  steps,
  currentStep,
  className,
  ...props
}, ref) {
  const { completed } = useLocale().messages.stepper;
  const root = React.useRef<HTMLOListElement>(null);
  React.useImperativeHandle(ref, () => root.current!, []);
  useClientLayoutEffect(() => {
    const list = root.current;
    const view = list?.ownerDocument.defaultView;
    if (!list || !view) return;
    arrangeSteps(list);
    const Observer = (view as Window & { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
    if (!Observer) return;
    let frame = 0;
    const update = () => {
      // Resizing inside the observer callback would report an undelivered notification.
      view.cancelAnimationFrame(frame);
      frame = view.requestAnimationFrame(() => arrangeSteps(list));
    };
    const observer = new Observer(update);
    // A label grows when its font loads or its content changes, even in a fixed area.
    for (const element of [list, ...list.querySelectorAll(".idsStepper-label")])
      observer.observe(element);
    return () => {
      view.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [steps, currentStep]);
  return (
    <ol {...props} ref={root} className={cva("idsStepper-root")({ className })}>
      {steps.map((step, index) => (
        <li
          key={index}
          aria-current={index === currentStep ? "step" : undefined}
          className="idsStepper-item"
          data-complete={index < currentStep ? true : undefined}
        >
          <span className="idsStepper-counter" aria-hidden="true">
            {index < currentStep ? <CheckIcon size={20} /> : index + 1}
          </span>
          <span className="idsStepper-label">{step}</span>
          {index < currentStep && (
            <span className="idsStepper-status">{completed}</span>
          )}
        </li>
      ))}
    </ol>
  );
});
