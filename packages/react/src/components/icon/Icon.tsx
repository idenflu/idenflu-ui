import * as React from 'react';
import type { IconName } from '../../icons/icon-names';
export type { IconName } from '../../icons/icon-names';

export interface IconProps extends React.HTMLAttributes<HTMLSpanElement> {
  name: IconName;
  size?: number;
}

export const Icon = React.forwardRef<HTMLSpanElement, IconProps>(function Icon({ name, size, className, style, ...props }, ref) {
  const iconClassName = `idsIcon-root idsIcon icon-${name}`;
  return (
    <span
      {...props}
      ref={ref}
      aria-hidden="true"
      className={className ? `${iconClassName} ${className}` : iconClassName}
      style={size === undefined ? style : { width: size, height: size, ...style }}
    />
  );
});
