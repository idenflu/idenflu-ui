import * as React from 'react';
import { Box, Grid, GridItem, type GridContainerColumns, type GridGap, type GridProps } from '../dist/index.js';
// @ts-expect-error GridSpacing token numbers were replaced by GridGap.
import type { GridSpacing } from '../dist/index.js';

// Grid gaps take the same values as Box: pixel numbers or CSS length strings.
const pixels: GridGap = 24;
const length: GridGap = 'var(--space-06)';
const props: GridProps = { gap: { base: 8, md: '2rem' }, rowGap: pixels, columnGap: length };
<Grid {...props} />;
<Grid gap={16} rowGap="1.5rem" columnGap={{ sm: 12, xl: 'calc(var(--space-06) + 4px)' }} />;
<Box display="grid" gap={16} rowGap="1.5rem" />;
<GridItem gap={8} />;

const byWidth: GridContainerColumns = { base: 1, '26rem': 2, '640px': 3 };
<Grid containerColumns={byWidth} columns={{ base: 2, sm: 4 }} ref={React.createRef<HTMLDivElement>()} />;
<Grid containerColumns={{ base: 1, '25.5rem': 2 }}><GridItem colSpan={2} /></Grid>;
// @ts-expect-error The initial column count is required.
<Grid containerColumns={{ '26rem': 2 }} />;
// @ts-expect-error Viewport breakpoints belong to columns.
<Grid containerColumns={{ base: 1, sm: 2 }} />;
// @ts-expect-error Widths use px or rem.
<Grid containerColumns={{ base: 1, '40em': 2 }} />;
// @ts-expect-error Column counts are numbers.
<Grid containerColumns={{ base: 1, '416px': '2' }} />;

// @ts-expect-error Breakpoint keys stay limited to the named breakpoints.
<Grid gap={{ tablet: 16 }} />;
// @ts-expect-error A gap is a number or a string.
<Grid gap={true} />;
export type { GridSpacing };
