import * as React from 'react';
import { Avatar, Badge, Card, Chip, Skeleton } from '../dist/index.js';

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
<Card shape="square" />;
<Card shape="rounded" style={{ borderRadius: 12 }} />;
// @ts-expect-error Avatar has no pill shape.
<Avatar shape="pill" />;
// @ts-expect-error A dot badge has no shape.
<Badge dot shape="pill" />;
// @ts-expect-error Skeleton has no pill shape.
<Skeleton shape="pill" />;
// @ts-expect-error Card radii other than the shapes go through style.
<Card shape="pill" />;
// @ts-expect-error Avatar variant was replaced by shape.
<Avatar variant="circle" />;
// @ts-expect-error Badge rounded was replaced by shape="pill".
<Badge rounded>3</Badge>;
// @ts-expect-error Chip rounded was replaced by shape="pill".
<Chip rounded>필터</Chip>;
// @ts-expect-error Skeleton variant was replaced by shape.
<Skeleton variant="circular" />;
// @ts-expect-error Card radius was replaced by shape and style.
<Card radius={8} />;

// Chip had a single "default" variant, which was removed.
// @ts-expect-error Chip has no variant.
<Chip variant="default">필터</Chip>;

export {};
