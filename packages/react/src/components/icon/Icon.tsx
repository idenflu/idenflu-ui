import * as React from 'react';
import { cva } from 'class-variance-authority';
import type { FillIconName, IconName } from '../../icons/icon-names';
export { fillIconNames, iconNames, type FillIconName, type IconName } from '../../icons/icon-names';

/** Icon의 형태입니다. 'fill'은 FillIconName에 포함된 이름에서만 Fill 도형으로 표시합니다. */
export type IconVariant = 'outline' | 'fill';

export interface IconProps<Name extends IconName = IconName> extends React.HTMLAttributes<HTMLSpanElement> {
  /**
   * 표시할 아이콘 이름입니다. 아이콘은 보조 기술에 전달하지 않으므로 의미는 옆 문구나 버튼
   * 이름으로 전달합니다.
   */
  name: Name;
  /**
   * 아이콘의 너비와 높이(px)입니다. style에 지정한 크기가 우선합니다.
   * @defaultValue 상위 컴포넌트가 정한 크기, 없으면 16
   */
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
