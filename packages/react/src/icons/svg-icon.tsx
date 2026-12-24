import * as React from 'react';
import { iconAttributes } from './generated/attributes';

export type SvgIconProps = Omit<React.SVGProps<SVGSVGElement>, 'children' | 'dangerouslySetInnerHTML' | 'name'> & {
  /**
   * 아이콘의 너비와 높이(px)입니다.
   * @defaultValue 상위 컴포넌트가 정한 크기, 없으면 16
   */
  size?: number;
  /** 보조 기술이 읽을 이름입니다. 생략하면 장식으로 보고 보조 기술에서 숨깁니다. */
  label?: string;
};

/** A path's d value, or [tag, attributes, children]. "~" marks where the instance ID goes. */
export type IconShape = string | readonly [tag: string, attributes: Readonly<Record<string, string>>, children?: readonly IconShape[]];

function draw(shape: IconShape, instanceId: string): React.ReactElement {
  if (typeof shape === 'string') return React.createElement('path', { d: shape });
  const [tag, attributes, children = []] = shape;
  const props: Record<string, string> = {};
  for (const key in attributes) props[key] = attributes[key].replace(/~/g, () => `${instanceId}-`);
  return React.createElement(tag, props, ...children.map(child => draw(child, instanceId)));
}

type InternalProps = SvgIconProps & { shapes: readonly IconShape[] };

/** Draws every icon: the generated components and the dynamic Icon only pass their shapes. */
export const SvgIcon = React.forwardRef<SVGSVGElement, InternalProps>(function SvgIcon(
  { shapes, size, label, style, className, ...props }, ref,
) {
  const instanceId = React.useId();
  const attributes: React.SVGProps<SVGSVGElement> & { 'data-icon-size'?: 'auto' } = {
    ...iconAttributes, ...props, ref, width: size ?? 16, height: size ?? 16,
    className: className ? `idsIcon-root ${className}` : 'idsIcon-root',
    'data-icon-size': size === undefined ? 'auto' : undefined,
    ...(label ? { role: 'img', 'aria-label': label, 'aria-hidden': undefined } : { 'aria-hidden': true, focusable: false }),
    ...(style && { style }),
  };
  return React.createElement('svg', attributes, ...shapes.map(shape => draw(shape, instanceId)));
});

// The generated files call this instead of importing React. Bundlers keep an import of an external
// module even when the icon is unused, so one import per file would end up in every app.
export function createIcon(name: string, shapes: readonly IconShape[]) {
  const Icon = React.forwardRef<SVGSVGElement, SvgIconProps>((props, ref) => <SvgIcon {...props} ref={ref} shapes={shapes} />);
  Icon.displayName = name;
  return Icon;
}
