import { cva } from "class-variance-authority";
import * as React from "react";
import { CheckIcon } from "../../icons";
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
  return (
    <ol {...props} ref={ref} className={cva("idsStepper-root")({ className })}>
      {steps.map((step, index) => (
        <li
          key={index}
          aria-current={index === currentStep ? "step" : undefined}
          className="idsStepper-item"
          data-complete={index < currentStep ? "" : undefined}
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
