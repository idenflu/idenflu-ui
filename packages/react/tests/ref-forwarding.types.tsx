import * as React from 'react';
import {
  Dialog, Drawer, Slider, FileUpload, Segmented, Tabs, Alert, AlertTitle, AlertDescription,
  Card, CardTitle, CardDescription, CardLabel, CardFooter, Badge, BadgeAnchor, Avatar, Icon, Skeleton,
  Pagination, Tooltip, Popover, DropdownMenu, DropdownMenuItem, DropdownMenuDivider, CodeBlock, Toast,
  Stepper, CircleProgress, SegmentedProgress, List, ListItem, SelectableList, DataGrid, DataGridCellEditor,
  Spinner, Tree, Slides, SlideTitle, SlideDescription, DataState, CheckboxGroup, RadioGroup, Checkbox, Radio,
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
<Avatar ref={span}>AB</Avatar>;
<Icon ref={span} name="x" />;
<Skeleton ref={span} />;
<Pagination ref={element} page={1} pageCount={3} onPageChange={noop} />;
<Tooltip ref={span} content="도움말"><button type="button">도움</button></Tooltip>;
<Popover ref={div} trigger={<button type="button">열기</button>}>내용</Popover>;
<DropdownMenu ref={div} trigger={<button type="button">메뉴</button>} onSelect={noop}>
  <DropdownMenuItem ref={React.createRef<HTMLButtonElement>()} value="a">편집</DropdownMenuItem>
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
