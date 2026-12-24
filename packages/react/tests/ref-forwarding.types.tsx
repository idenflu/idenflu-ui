import { Icon } from '../dist/icons/dynamic.js';
import * as React from 'react';
import {
  Dialog, Drawer, Slider, FileUpload, Segmented, Tabs, Alert, AlertTitle, AlertDescription,
  Card, CardTitle, CardDescription, CardLabel, CardFooter, Badge, BadgeAnchor, Avatar, Skeleton,
  Pagination, Tooltip, Popover, DropdownMenu, DropdownMenuItem, DropdownMenuLink, DropdownMenuDivider, ButtonLink, Link, CodeBlock, Toast,
  Stepper, CircleProgress, SegmentedProgress, List, ListItem, SelectableList, DataGrid, DataGridCellEditor,
  Spinner, Tree, Slides, SlideTitle, SlideDescription, DataState, CheckboxGroup, RadioGroup, Checkbox, Radio, Chip,
  type ButtonLinkProps, type LinkProps, type ChipProps, type ChipDisplayProps,
} from '../dist/index.js';

const noop = () => {};
const dialog = React.createRef<HTMLDialogElement>();
const input = React.createRef<HTMLInputElement>();
const div = React.createRef<HTMLDivElement>();
const span = React.createRef<HTMLSpanElement>();
const element = React.createRef<HTMLElement>();

// Each ref is typed by the element the component forwards to.
<Dialog ref={dialog} open={false} onOpenChange={noop} />;
<Drawer ref={dialog} open={false} onOpenChange={noop} />;
<Slider ref={input} aria-label="음량" />;
<FileUpload ref={input} label="첨부 파일" />;
<Segmented ref={div} label="보기" options={[{ value: 'a', label: '목록' }]} />;
<CheckboxGroup ref={React.createRef<HTMLFieldSetElement>()} label="알림 채널"><Checkbox label="이메일" value="email" /></CheckboxGroup>;
<RadioGroup ref={React.createRef<HTMLFieldSetElement>()} label="점검 주기"><Radio label="매일" value="daily" /></RadioGroup>;
<Tabs ref={div} label="탭" items={[{ value: 'a', label: '개요', content: '내용' }]} />;
<Alert ref={div}>알림</Alert>;
<AlertTitle ref={element}>제목</AlertTitle>;
<AlertDescription ref={React.createRef<HTMLParagraphElement>()}>설명</AlertDescription>;
<Card ref={element}>카드</Card>;
<CardTitle ref={React.createRef<HTMLHeadingElement>()}>제목</CardTitle>;
<CardDescription ref={React.createRef<HTMLParagraphElement>()}>설명</CardDescription>;
<CardLabel ref={span}>라벨</CardLabel>;
<CardFooter ref={div}>푸터</CardFooter>;
<Badge ref={span}>3</Badge>;
<Badge ref={span} dot />;
<BadgeAnchor ref={span} badge={<Badge dot />}>알림</BadgeAnchor>;
<Badge ref={span} count={3}><button type="button">알림</button></Badge>;
<Badge ref={span} dot={false}><button type="button">알림</button></Badge>;

// Chip: a read-only Chip forwards to its span, an acting Chip to a button.
const chipButton = React.createRef<HTMLButtonElement>();
<Chip ref={span} color="info">진행 중</Chip>;
<Chip ref={span} variant="fill" disabled onMouseEnter={event => event.currentTarget.title}>완료</Chip>;
<Chip ref={chipButton} onClick={event => event.currentTarget.form}>필터</Chip>;
<Chip ref={chipButton} aria-pressed={false}>필터</Chip>;
<Chip ref={chipButton} type="button">필터</Chip>;
<Chip ref={chipButton} type="submit" name="filter" value="design">필터</Chip>;
<Chip ref={chipButton} closable>디자인</Chip>;
<Chip ref={chipButton} onClose={event => event.currentTarget.form}>디자인</Chip>;
// Existing spreads of ChipProps keep the button ref.
declare const chipProps: ChipProps;
declare const chipDisplayProps: ChipDisplayProps;
<Chip ref={chipButton} {...chipProps} />;
<Chip ref={span} {...chipDisplayProps} />;
const chipRef: React.ComponentProps<typeof Chip>['ref'] = chipButton;
// @ts-expect-error A span ref cannot receive the button of an acting Chip.
<Chip ref={span} onClick={noop}>필터</Chip>;
// @ts-expect-error A span ref cannot receive the close button.
<Chip ref={span} onClose={noop}>디자인</Chip>;
// @ts-expect-error A read-only Chip stays out of the tab order; a focusable Chip sets an action or type.
<Chip ref={span} tabIndex={0}>진행 중</Chip>;

<ButtonLink ref={React.createRef<HTMLAnchorElement>()} href="#detail">상세 보기</ButtonLink>;
<ButtonLink render={<a href="#detail" />}>상세 보기</ButtonLink>;
<ButtonLink ref={React.createRef<HTMLAnchorElement>()} href="#detail" render={<a />} target="_blank" onClick={event => event.currentTarget.href}>상세 보기</ButtonLink>;
<ButtonLink href="#detail" render={undefined}>상세 보기</ButtonLink>;
<ButtonLink href={undefined} render={<a href="#detail" />}>상세 보기</ButtonLink>;
declare const buttonLinkProps: ButtonLinkProps;
<ButtonLink {...buttonLinkProps} />;
// @ts-expect-error A link needs a destination: href or render.
<ButtonLink>상세 보기</ButtonLink>;
// @ts-expect-error Both destinations are undefined.
<ButtonLink href={undefined} render={undefined}>상세 보기</ButtonLink>;
declare const optionalHref: string | undefined;
// @ts-expect-error The address may be missing; render the link once it is known.
<ButtonLink href={optionalHref}>상세 보기</ButtonLink>;
// @ts-expect-error A link has no disabled state.
<ButtonLink href="#detail" disabled>상세 보기</ButtonLink>;

<Link ref={React.createRef<HTMLAnchorElement>()} href="#rules" target="_blank" underline="hover" color="inherit" showExternalIcon={false}>정산 기준</Link>;
<Link render={<a href="#rules" />}>정산 기준</Link>;
declare const linkProps: LinkProps;
<Link {...linkProps} />;
// @ts-expect-error A link needs a destination: href or render.
<Link>정산 기준</Link>;
// @ts-expect-error The address may be missing; render the link once it is known.
<Link href={optionalHref}>정산 기준</Link>;
// @ts-expect-error Text links have no button colors.
<Link href="#rules" color="primary">정산 기준</Link>;
<Avatar ref={span}>AB</Avatar>;
<Icon ref={React.createRef<SVGSVGElement>()} name="x" />;
<Skeleton ref={span} />;
<Pagination ref={element} page={1} pageCount={3} onPageChange={noop} />;
<Tooltip ref={span} content="도움말"><button type="button">도움</button></Tooltip>;
<Popover ref={div} trigger={<button type="button">열기</button>}>내용</Popover>;
<DropdownMenu ref={div} trigger={<button type="button">메뉴</button>} onSelect={noop}>
  <DropdownMenuItem ref={React.createRef<HTMLButtonElement>()} value="a">편집</DropdownMenuItem>
  <DropdownMenuLink ref={React.createRef<HTMLAnchorElement>()} href="#history">변경 이력</DropdownMenuLink>
  <DropdownMenuDivider ref={div} />
</DropdownMenu>;
<CodeBlock ref={div} code="const a = 1;" language="ts" />;
<Toast ref={div}>저장했습니다.</Toast>;
<Stepper ref={React.createRef<HTMLOListElement>()} steps={['입력']} currentStep={0} />;
<CircleProgress ref={div} value={40} label="진행률" />;
<SegmentedProgress ref={div} value={1} total={3} label="단계" />;
<List ref={React.createRef<HTMLUListElement>()} />;
<ListItem ref={React.createRef<HTMLLIElement>()} />;
<SelectableList ref={div} aria-label="목록" />;
<DataGridCellEditor ref={input} value="" label="이름" onCommit={noop} onCancel={noop} />;
<Spinner ref={span} />;
<Tree ref={div} label="메뉴" items={[{ value: 'a', label: '개요' }]} />;
<Slides ref={element} slides={['첫 슬라이드']} />;
<SlideTitle ref={React.createRef<HTMLHeadingElement>()}>제목</SlideTitle>;
<SlideDescription ref={React.createRef<HTMLParagraphElement>()}>설명</SlideDescription>;

// DataGrid stays generic over its row type while accepting a ref.
type Row = { id: string; name: string };
<DataGrid<Row>
  ref={div}
  label="사용자"
  rows={[]}
  getRowId={row => row.id}
  columns={[{ id: 'name', header: '이름', accessor: row => row.name }]}
/>;

// DataState stays generic over its items while accepting a ref.
<DataState<string>
  ref={element}
  load={async () => ['사과']}
  matches={(item, query) => item.includes(query)}
  renderItem={item => item}
  getKey={item => item}
/>;

// A ref to a different element type is rejected.
// @ts-expect-error Slider forwards to an input, not a div.
<Slider ref={div} aria-label="음량" />;
// @ts-expect-error Dialog forwards to a dialog element.
<Dialog ref={span} open={false} onOpenChange={noop} />;
// @ts-expect-error RadioGroup forwards to a fieldset, not a div.
<RadioGroup ref={div} label="점검 주기"><Radio label="매일" value="daily" /></RadioGroup>;
// @ts-expect-error Tree forwards to a div, not a span.
<Tree ref={span} label="메뉴" items={[]} />;
// @ts-expect-error DataState items still follow the item type.
<DataState<string> load={async () => [1]} matches={() => true} renderItem={item => item} getKey={item => item} />;
// @ts-expect-error DataGrid rows still follow the row type.
<DataGrid<Row> label="사용자" rows={[{ id: 1 }]} getRowId={row => row.id} columns={[]} />;
