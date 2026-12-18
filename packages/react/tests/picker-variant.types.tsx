import * as React from 'react';
import { DatePicker, DateRangePicker, DateTimePicker, DateTimeRangePicker, TimePicker } from '../dist/index.js';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Variant = 'default' | 'fill' | undefined;

// Every picker exposes exactly the same optional field style union.
const exact: [
  Equal<React.ComponentProps<typeof DatePicker>['variant'], Variant>,
  Equal<React.ComponentProps<typeof DateRangePicker>['variant'], Variant>,
  Equal<React.ComponentProps<typeof TimePicker>['variant'], Variant>,
  Equal<React.ComponentProps<typeof DateTimePicker>['variant'], Variant>,
  Equal<React.ComponentProps<typeof DateTimeRangePicker>['variant'], Variant>,
] = [true, true, true, true, true];
void exact;

<DatePicker label="등록일" variant="fill" />;
<DatePicker label="등록일" variant="default" />;
<DatePicker label="등록일" />;
<DateRangePicker label="조회 기간" variant="fill" startLabel="조회 시작일" endLabel="조회 종료일" defaultValue={['2026-11-02', '2026-11-06']} />;
<TimePicker label="회의 시간" variant="fill" minuteStep={15} />;
<DateTimePicker label="게시 일시" variant="fill" showSeconds />;
<DateTimeRangePicker label="점검 기간" variant="fill" defaultValue={['2026-11-12T09:00', '2026-11-12T17:30']} />;

// @ts-expect-error variant accepts only "default" or "fill".
<DatePicker label="등록일" variant="outline" />;
// @ts-expect-error variant accepts only "default" or "fill".
<DateRangePicker label="조회 기간" variant="filled" />;
// @ts-expect-error variant accepts only "default" or "fill".
<TimePicker label="회의 시간" variant="outline" />;
// @ts-expect-error variant accepts only "default" or "fill".
<DateTimePicker label="게시 일시" variant="filled" />;
// @ts-expect-error variant accepts only "default" or "fill".
<DateTimeRangePicker label="점검 기간" variant="outline" />;
