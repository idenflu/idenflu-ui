import * as React from 'react';
import type { FillIconName, IconName } from './names';
import { fillIconShapes, iconShapes } from './shapes';
import { SvgIcon, type IconShape, type SvgIconProps } from './svg-icon';

/** Icon의 형태입니다. 'fill'은 FillIconName에 포함된 이름에서만 Fill 도형으로 표시합니다. */
export type IconVariant = 'outline' | 'fill';

export interface IconProps<Name extends IconName = IconName> extends Omit<SvgIconProps, 'ref' | 'key'> {
  /**
   * 표시할 아이콘 이름입니다. 저장소나 서버에서 받은 이름은 iconNames로 먼저 확인합니다.
   * 목록에 없는 값이 들어오면 크기와 label은 유지하고 도형은 그리지 않습니다.
   */
  name: Name;
  /**
   * 아이콘 형태입니다. 선택하거나 강조할 때 'fill'을 지정합니다. JSX에 쓴 이름이 FillIconName이 아니면 'outline'만 허용합니다.
   * IconName처럼 범위가 넓은 이름에는 'fill'을 지정할 수 있으며, Fill 도형이 없는 이름은 Outline으로 표시합니다.
   * @defaultValue 'outline'
   */
  variant?: Name extends FillIconName ? IconVariant : 'outline';
}

// Unchecked JavaScript input can be any value, including inherited keys such as "constructor".
function shapesOf(shapes: Readonly<Record<string, readonly IconShape[]>>, name: string) {
  return Object.prototype.hasOwnProperty.call(shapes, name) ? shapes[name] : undefined;
}

const IconWithRef = React.forwardRef<SVGSVGElement, IconProps>(function Icon({ name, variant, ...props }, ref) {
  const shapes = (variant === 'fill' ? shapesOf(fillIconShapes, name) : undefined) ?? shapesOf(iconShapes, name) ?? [];
  return <SvgIcon {...props} ref={ref} shapes={shapes} />;
});

// React 18's propTypes validates the whole name union and conflicts with createElement's literal inference.
export const Icon = IconWithRef as Pick<typeof IconWithRef, 'displayName' | '$$typeof'> & (<Name extends IconName = IconName>(
  props: IconProps<Name> & React.RefAttributes<SVGSVGElement>
) => React.ReactElement | null);
