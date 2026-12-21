import * as React from 'react';
import { cva } from 'class-variance-authority';
import type { FillIconName, IconName } from '../../icons/icon-names';
export type { FillIconName, IconName } from '../../icons/icon-names';

/** Icon의 형태입니다. 'fill'은 FillIconName에 포함된 이름에서만 Fill 도형으로 표시합니다. */
export type IconVariant = 'outline' | 'fill';

export interface IconProps<Name extends IconName = IconName> extends React.HTMLAttributes<HTMLSpanElement> {
  name: Name;
  size?: number;
  /**
   * 아이콘 형태입니다. 선택하거나 강조할 때 'fill'을 지정합니다. JSX에 쓴 이름이 FillIconName이 아니면 'outline'만 허용합니다.
   * IconName처럼 범위가 넓은 이름에는 'fill'을 지정할 수 있으며, Fill 도형이 없는 이름은 Outline으로 표시합니다.
   * @defaultValue 'outline'
   */
  variant?: Name extends FillIconName ? IconVariant : 'outline';
}

const iconClasses = cva('idsIcon-root idsIcon', {
  variants: { variant: { outline: '', fill: 'idsIcon-fill' } },
  defaultVariants: { variant: 'outline' },
});

const IconWithRef = React.forwardRef<HTMLSpanElement, IconProps>(function Icon({ name, size, variant, className, style, ...props }, ref) {
  // The fill mask rule exists only for FillIconName, so other names keep the outline mask.
  return (
    <span
      {...props}
      ref={ref}
      aria-hidden="true"
      className={iconClasses({ variant, className: className ? `icon-${name} ${className}` : `icon-${name}` })}
      style={size === undefined ? style : { width: size, height: size, ...style }}
    />
  );
});

// Keeps the forwardRef statics (displayName, $$typeof) and adds a generic call so a literal name limits variant.
export const Icon = IconWithRef as Pick<typeof IconWithRef, keyof typeof IconWithRef> & (<Name extends IconName = IconName>(
  props: IconProps<Name> & React.RefAttributes<HTMLSpanElement>
) => React.ReactElement | null);
