import * as React from 'react';
import { DatePicker, DateRangePicker, DateTimePicker, DateTimeRangePicker } from '../dist/index.js';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type RangeLayout = 'auto' | 'inline' | 'stacked' | undefined;

// Both range pickers expose exactly the same optional layout union.
const exact: [
  Equal<React.ComponentProps<typeof DateRangePicker>['rangeLayout'], RangeLayout>,
  Equal<React.ComponentProps<typeof DateTimeRangePicker>['rangeLayout'], RangeLayout>,
] = [true, true];
void exact;

<DateRangePicker label="조회 기간" />;
<DateRangePicker label="조회 기간" rangeLayout="auto" />;
<DateRangePicker label="조회 기간" rangeLayout="inline" />;
<DateRangePicker label="조회 기간" rangeLayout="stacked" variant="fill" />;
<DateTimeRangePicker label="점검 기간" />;
<DateTimeRangePicker label="점검 기간" rangeLayout="auto" />;
<DateTimeRangePicker label="점검 기간" rangeLayout="inline" />;
<DateTimeRangePicker label="점검 기간" rangeLayout="stacked" showSeconds />;

// @ts-expect-error rangeLayout accepts only "auto", "inline" or "stacked".
<DateRangePicker label="조회 기간" rangeLayout="row" />;
// @ts-expect-error rangeLayout accepts only "auto", "inline" or "stacked".
<DateTimeRangePicker label="점검 기간" rangeLayout="vertical" />;
// @ts-expect-error A single date has no range to arrange.
<DatePicker label="등록일" rangeLayout="inline" />;
// @ts-expect-error A single date and time has no range to arrange.
<DateTimePicker label="게시 일시" rangeLayout="stacked" />;
