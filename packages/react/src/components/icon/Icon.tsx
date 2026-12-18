import type * as React from 'react';
import type { IconName } from '../../icons/icon-names';
export type { IconName } from '../../icons/icon-names';

export interface IconProps extends React.HTMLAttributes<HTMLSpanElement> {
  name: IconName;
  size?: number;
}

export function Icon({ name, size, className, style, ...props }: IconProps) {
  const iconClassName = `idsIcon-root idsIcon icon-${name}`;
  return (
    <span
      {...props}
      aria-hidden="true"
      className={className ? `${iconClassName} ${className}` : iconClassName}
      style={size === undefined ? style : { width: size, height: size, ...style }}
    />
  );
}
