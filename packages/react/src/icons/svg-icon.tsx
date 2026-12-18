import * as React from 'react';
import { classes } from '../shared/classes';

export type SvgIconProps = Omit<React.SVGProps<SVGSVGElement>, 'children' | 'dangerouslySetInnerHTML' | 'name'> & {
  size?: number;
  label?: string;
};

type InternalProps = SvgIconProps & { children?: React.ReactNode };

export const SvgIcon = React.forwardRef<SVGSVGElement, InternalProps>(function SvgIcon(
  { size, label, style, className, children, ...props }, ref,
) {
  return <svg {...props} ref={ref} width={size ?? 16} height={size ?? 16}
    className={classes('idsIcon', className)}
    data-icon-size={size === undefined ? 'auto' : undefined}
    {...(label ? { role: 'img', 'aria-label': label, 'aria-hidden': undefined } : { 'aria-hidden': true, focusable: false })}
    {...(style ? { style } : {})}>
    {children}
  </svg>;
});
