import * as React from 'react';
import { Icon, type IconProps, type IconVariant } from '../dist/icons/dynamic.js';
import { BellFillIcon, PlusIcon, type SvgIconProps } from '../dist/icons/index.js';
import { fillIconNames, iconNames, type FillIconName, type IconName } from '../dist/icons/names.js';

declare const bookmarked: boolean;
declare const anyName: IconName;
declare const fillName: FillIconName;
declare const variant: IconVariant;

// Existing calls keep compiling without a variant.
<Icon name="search" />;
<Icon name="search" variant="outline" size={24} />;
<Icon name={anyName} />;
<Icon name="x" ref={React.createRef<SVGSVGElement>()} />;
<Icon name="x" label="닫기" strokeWidth={2} />;
React.createElement(Icon, { name: 'bell', variant: 'fill', ref: React.createRef<SVGSVGElement>() });
// @ts-expect-error The ref points to the <svg>, not to a span.
<Icon name="x" ref={React.createRef<HTMLSpanElement>()} />;

// Static icons take the same props without name and variant.
<PlusIcon size={20} label="추가" ref={React.createRef<SVGSVGElement>()} />;
<BellFillIcon className="app-icon" />;
// @ts-expect-error A component already has one drawing.
<PlusIcon name="plus" />;
const StaticIcon: React.ComponentType<SvgIconProps> = bookmarked ? BellFillIcon : PlusIcon;
<StaticIcon size={20} />;

// Fill names switch between the two drawings with the same name.
<Icon name="bookmark" variant="fill" />;
<Icon name="bookmark" variant={bookmarked ? 'fill' : 'outline'} />;
<Icon name={fillName} variant={variant} />;
// A wide IconName may choose fill; names without a Fill drawing keep the outline.
<Icon name={anyName} variant={variant} />;

// Existing apps can extend IconProps as an interface and spread the rest into Icon.
interface LegacyIconProps extends IconProps { rowId: number }
const Legacy = ({ rowId, ...props }: LegacyIconProps) => <Icon data-row={rowId} {...props} />;
<Legacy rowId={1} name="search" />;
<Legacy rowId={2} name="bookmark" variant="fill" />;
interface LegacyNamedProps extends IconProps { label: string }
function LegacyLabelled({ label, name, ...props }: LegacyNamedProps) { return <span title={label}><Icon name={name} {...props} /></span>; }
<LegacyLabelled label="검색" name="search" />;
// A generic wrapper keeps the check between name and variant.
interface NamedIconProps<Name extends IconName> extends IconProps<Name> { compact?: boolean }
function NamedIcon<Name extends IconName>({ compact, ...props }: NamedIconProps<Name>) { return <Icon size={compact ? 14 : 16} {...props} />; }
<NamedIcon name="bookmark" variant="fill" compact />;
// @ts-expect-error search has no Fill drawing.
<NamedIcon name="search" variant="fill" />;
// label stays optional, and a wrapper may require it.
const optionalLabel: IconProps['label'] = undefined;
void optionalLabel;
function Wrapper(props: IconProps) { return <Icon {...props} />; }
<Wrapper name="search" />;
<Wrapper name="bookmark" variant="fill" />;
// Keep the forwardRef statics available to consumers.
Icon.displayName = 'AppIcon';
const displayName: string | undefined = Icon.displayName;
const asRef: React.ForwardRefExoticComponent<IconProps & React.RefAttributes<SVGSVGElement>> = Icon;
const AsRef = asRef;
<AsRef name="search" />;
void displayName;
const wideProps: React.ComponentProps<typeof Icon> = { name: anyName, size: 20 };
<Icon {...wideProps} />;

// IconProps describes the prop objects, including Fill.
const outlineProps: IconProps = { name: 'search' };
const dynamicProps: IconProps = { name: anyName, size: 20, className: 'app-icon' };
const fillProps: IconProps = { name: 'bookmark', variant: 'fill' };
const toggledProps: IconProps = { name: 'bookmark', variant: bookmarked ? 'fill' : 'outline' };
const narrowedProps: IconProps<FillIconName> = { name: fillName, variant };
const bookmarkProps: IconProps<'bookmark'> = { name: 'bookmark', variant: 'fill' };
<Icon {...outlineProps} />;
<Icon {...dynamicProps} />;
<Icon {...fillProps} />;
<Icon {...toggledProps} />;
<Icon {...narrowedProps} />;
<Icon {...bookmarkProps} />;
const propsList: IconProps[] = [{ name: 'save' }, { name: 'star', variant: 'fill' }];
propsList.map(props => <Icon key={props.name} {...props} />);

const supported: FillIconName[] = ['bookmark', 'star', 'heart', 'pin', 'filter', 'home', 'dashboard', 'grid', 'folder', 'clock',
  'calendar', 'user', 'shield-check', 'settings', 'bell', 'info', 'check-circle', 'warning', 'x-circle', 'pause-circle', 'minus-circle', 'ban'];
void supported;

// JSX rejects Fill for a literal name without a Fill drawing.
// @ts-expect-error search has no Fill drawing.
<Icon name="search" variant="fill" />;
// @ts-expect-error circle-dot keeps its outline so the dot stays apart from circle-dashed.
<Icon name="circle-dot" variant="fill" />;
// @ts-expect-error bell-dot is a separate outline icon, not a Fill name.
<Icon name="bell-dot" variant="fill" />;
// @ts-expect-error bell-dot is not a FillIconName.
const unread: FillIconName = 'bell-dot';
void unread;
// @ts-expect-error only outline and fill exist.
<Icon name="bookmark" variant="solid" />;
// @ts-expect-error name must be an IconName.
<Icon name="unknown" />;

// Props narrowed to one name reject the same combinations as JSX.
// @ts-expect-error search has no Fill drawing.
const unsupportedProps: IconProps<'search'> = { name: 'search', variant: 'fill' };
// @ts-expect-error only outline and fill exist.
const unknownVariant: IconProps = { name: 'bookmark', variant: 'solid' };
// @ts-expect-error name is required.
const missingName: IconProps = { variant: 'fill' };
void unsupportedProps; void unknownVariant; void missingName;

// The name lists feed Icon directly, and find narrows a stored string to a supported name.
declare const stored: string;
iconNames.map(name => <Icon key={name} name={name} />);
fillIconNames.map(name => <Icon key={name} name={name} variant="fill" />);
const restored: IconName = iconNames.find(name => name === stored) ?? 'folder';
<Icon name={restored} />;
// @ts-expect-error The shared lists are read-only.
iconNames.push('search');
