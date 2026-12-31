import * as React from 'react';
import {
  Avatar, Badge, Button, Card, Chip, DataGrid, Dialog, Drawer, DropdownMenu, IconButton, Pagination, Popover,
  Skeleton, Table, Tabs, Toast, Tooltip, Tree, type Placement, type ToastOptions,
} from '../dist/index.js';
// @ts-expect-error PopupAlign was replaced by Placement.
import type { PopupAlign } from '../dist/index.js';

// Shape: one vocabulary, each component accepts its own subset.
<Avatar shape="square" />;
<Avatar shape="circle" />;
<Badge shape="rounded">3</Badge>;
<Badge shape="pill">3</Badge>;
<Chip shape="rounded">필터</Chip>;
<Chip shape="pill">필터</Chip>;
<Skeleton shape="square" />;
<Skeleton shape="rounded" />;
<Skeleton shape="circle" />;
<Card variant="default" />;
<Card variant="outline" />;
<Card variant="shadow" shadowStrength="strong" />;
<Card variant="fill" style={{ borderRadius: 12 }} />;
// @ts-expect-error Avatar has no pill shape.
<Avatar shape="pill" />;
// @ts-expect-error A dot badge has no shape.
<Badge dot shape="pill" />;
// @ts-expect-error Skeleton has no pill shape.
<Skeleton shape="pill" />;
// @ts-expect-error Card follows --ids-control-radius instead of accepting shape.
<Card shape="rounded" />;
// @ts-expect-error The flat surface uses the existing fill variant.
<Card variant="flat" />;
// @ts-expect-error Only weak, medium and strong are valid shadow strengths.
<Card shadowStrength="high" />;
// @ts-expect-error Avatar variant was replaced by shape.
<Avatar variant="circle" />;
// @ts-expect-error Badge rounded was replaced by shape="pill".
<Badge rounded>3</Badge>;
// @ts-expect-error Chip rounded was replaced by shape="pill".
<Chip rounded>필터</Chip>;
// @ts-expect-error Skeleton variant was replaced by shape.
<Skeleton variant="circular" />;
// @ts-expect-error Individual card radii go through style.
<Card radius={8} />;

// Chip variant changes appearance. The old "default" variant stays removed.
<Chip variant="soft" color="info">진행 중</Chip>;
<Chip variant="outline" aria-pressed={false} onClick={() => {}}>필터</Chip>;
<Chip variant="tintedOutline" color="primary" shape="pill">작동 원리</Chip>;
<Chip variant="fill" onClose={() => {}}>디자인</Chip>;
// @ts-expect-error Chip has no default variant.
<Chip variant="default">필터</Chip>;
// @ts-expect-error Chip has no default variant on a button either.
<Chip variant="default" onClick={() => {}}>필터</Chip>;

// Badge: a count or a boolean dot attaches to the target it wraps.
<Badge count={3} max={99} offset={{ top: 2, right: 2 }}><IconButton label="알림 3개">i</IconButton></Badge>;
<Badge dot={Math.random() > 0.5} color="warning"><Avatar>AB</Avatar></Badge>;
<Badge count={3} dot variant="default" size="sm"><Avatar>AB</Avatar></Badge>;
<Badge max={99}>{124}</Badge>;
// @ts-expect-error A count takes no shape: one digit is a circle and more a capsule.
<Badge count={3} shape="rounded"><Avatar>AB</Avatar></Badge>;
// @ts-expect-error offset moves a count or dot over a target, not a text badge.
<Badge offset={{ top: 2 }}>완료</Badge>;
// @ts-expect-error An offset sets one side of each axis.
<Badge count={3} offset={{ top: 2, bottom: 2 }}><Avatar>AB</Avatar></Badge>;
// @ts-expect-error count is a number.
<Badge count="3"><Avatar>AB</Avatar></Badge>;

// Placement: one vocabulary, each component accepts the placements it supports.
const placements: Placement[] = ['top', 'bottom-start', 'left-end', 'right'];
const trigger = <Button>열기</Button>;
<Tooltip content="설명" placement="left"><Button>정보</Button></Tooltip>;
<IconButton label="설정" tooltip="설정" tooltipPlacement="bottom">i</IconButton>;
<IconButton label="설정" tooltip variant="soft" color="danger">i</IconButton>;
<IconButton label="설정" tooltip={Math.random() > 0.5}>i</IconButton>;
<IconButton label="설정" tooltip={null}>i</IconButton>;
// @ts-expect-error The tooltip shorthand shows the label, which stays required.
<IconButton tooltip>i</IconButton>;
<Button variant="soft" color="primary">새 프로젝트</Button>;
<Popover trigger={trigger} placement="bottom-end">내용</Popover>;
<DropdownMenu trigger={trigger} placement="bottom" onSelect={() => {}}>항목</DropdownMenu>;
// @ts-expect-error Placement sides are top, bottom, left and right.
const center: Placement = 'center';
// @ts-expect-error Tooltip centers on a side and has no start or end alignment.
<Tooltip content="설명" placement="top-start"><Button>정보</Button></Tooltip>;
// @ts-expect-error Popover opens below its trigger and flips above on its own.
<Popover trigger={trigger} placement="top">내용</Popover>;
// @ts-expect-error Tooltip position was replaced by placement.
<Tooltip content="설명" position="bottom"><Button>정보</Button></Tooltip>;
// @ts-expect-error IconButton tooltipPosition was replaced by tooltipPlacement.
<IconButton label="설정" tooltipPosition="bottom">i</IconButton>;
// @ts-expect-error Popover align was replaced by placement.
<Popover trigger={trigger} align="end">내용</Popover>;
// @ts-expect-error DropdownMenu align was replaced by placement.
<DropdownMenu trigger={trigger} align="end" onSelect={() => {}}>항목</DropdownMenu>;

// Size: Table and DropdownMenu use size like other controls; Tabs, Tree and Pagination accept it too.
<Table size="sm" />;
<DropdownMenu trigger={trigger} size="lg" onSelect={() => {}}>항목</DropdownMenu>;
<Tabs label="설정" items={[]} size="sm" />;
<Tree label="메뉴" items={[]} size="lg" />;
<Pagination page={1} pageCount={3} onPageChange={() => {}} size="sm" />;
// DataGrid keeps density for its default and compact row spacing.
<DataGrid label="목록" rows={[]} columns={[]} getRowId={() => ''} density="compact" />;
// @ts-expect-error Table density was replaced by size.
<Table density="sm" />;
// @ts-expect-error DropdownMenu density was replaced by size.
<DropdownMenu trigger={trigger} density="sm" onSelect={() => {}}>항목</DropdownMenu>;
// @ts-expect-error Size is sm, md or lg.
<Tabs label="설정" items={[]} size="xl" />;

// Closing: closable shows the button, closeLabel names it and onClose handles it.
<Chip closable closeLabel="필터 제거" onClose={event => event.currentTarget.focus()}>필터</Chip>;
<Tabs label="문서" items={[{ value: 'a', label: 'A', content: 'A', closable: true, closeLabel: 'A 닫기' }]} onClose={(value: string) => value} />;
<Toast closeLabel="알림 닫기" onClose={() => {}}>저장했습니다.</Toast>;
const toast: ToastOptions = { message: '저장했습니다.', closable: false, onClose: () => {} };
// @ts-expect-error Chip onRemove was replaced by onClose.
<Chip closable onRemove={() => {}}>필터</Chip>;
// @ts-expect-error Chip removeLabel was replaced by closeLabel.
<Chip closable removeLabel="필터 제거">필터</Chip>;
// @ts-expect-error Tabs onTabClose was replaced by onClose.
<Tabs label="문서" items={[]} onTabClose={() => {}} />;
// @ts-expect-error Toast onDismiss was replaced by onClose.
<Toast onDismiss={() => {}}>저장했습니다.</Toast>;
// @ts-expect-error Toast dismissLabel was replaced by closeLabel.
<Toast dismissLabel="닫기">저장했습니다.</Toast>;
// @ts-expect-error ToastOptions dismissible was replaced by closable.
const legacyToast: ToastOptions = { message: '저장했습니다.', dismissible: false };

// Open state: every overlay is controlled with open or keeps its own state from defaultOpen.
const onOpenChange = (open: boolean) => open;
<Dialog defaultOpen>설정</Dialog>;
<Dialog open onOpenChange={onOpenChange}>설정</Dialog>;
<Drawer defaultOpen onOpenChange={onOpenChange}>필터</Drawer>;
<DropdownMenu trigger={<button />} onSelect={() => {}} open defaultOpen onOpenChange={onOpenChange}>{null}</DropdownMenu>;
<Popover trigger={<button />} open defaultOpen onOpenChange={onOpenChange}>내용</Popover>;
<Tooltip content="도움말" open defaultOpen onOpenChange={onOpenChange}><button /></Tooltip>;
// @ts-expect-error open is a boolean.
<Tooltip content="도움말" open="true"><button /></Tooltip>;

export type { PopupAlign };
export { placements, center, toast, legacyToast };
