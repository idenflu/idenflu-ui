import { cva } from "class-variance-authority";
import * as React from "react";
import { CheckIcon } from "../../icons";
import { useLocale } from "../locale/LocaleProvider";

export interface StepperProps extends React.OlHTMLAttributes<HTMLOListElement> {
  steps: readonly React.ReactNode[];
  currentStep: number;
}

/** currentStep is zero-based. */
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
