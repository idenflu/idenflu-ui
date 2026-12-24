import * as React from 'react';
import { Box, Grid, type GridGap, type GridProps, type GridBreakpoint } from '../dist/index.js';
// @ts-expect-error GridItem was removed.
import { GridItem } from '../dist/index.js';
// @ts-expect-error GridItemProps was removed.
import type { GridItemProps } from '../dist/index.js';
// @ts-expect-error Arbitrary min-width maps are no longer supported.
import type { GridContainerColumns } from '../dist/index.js';
// @ts-expect-error Old token numbers were replaced by GridGap.
import type { GridSpacing } from '../dist/index.js';

const pixels: GridGap = 24;
const keys: GridBreakpoint[] = ['xs', 'sm', 'md', 'lg', 'xl'];
const props: GridProps = { container: true, columns: {xs:1, sm:2, md:3}, gap: { xs: 'space-02', md: '2rem' }, rowGap: pixels, columnGap: 'var(--ids-space-06)' };
<Grid {...props} ref={React.createRef<HTMLDivElement>()}>
  <Grid size={{xs: 1, sm: 2, md: 'full'}} rowSpan={{md: 2}} />
  <Grid container size={2} columns={3} alignItems={{lg:'center'}} justifySelf="end" />
</Grid>;
<Grid container gap={16} rowGap="1.5rem" columnGap={{ sm: 12, xl: 'calc(var(--ids-space-06) + 4px)' }} />;
<Box display="grid" gap={16} rowGap="1.5rem" />;
// @ts-expect-error base is replaced by xs.
<Grid container columns={{base:1, sm:2}} />;
// @ts-expect-error Item sizes use the same breakpoints.
<Grid size={{base:1}} />;
// @ts-expect-error No legacy column maps.
<Grid container containerColumns={{base:1, '26rem':2}} />;
// @ts-expect-error No viewport switch.
<Grid container responsiveTo="viewport" />;
// @ts-expect-error Use size for a column span.
<Grid colSpan={2} />;
// @ts-expect-error Only numbers and full are supported.
<Grid size="auto" />;
// @ts-expect-error Breakpoint keys stay limited to the named breakpoints.
<Grid container gap={{ tablet: 16 }} />;
// @ts-expect-error A gap is a number or a string.
<Grid container gap={true} />;
