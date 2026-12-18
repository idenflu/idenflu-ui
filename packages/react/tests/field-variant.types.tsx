import * as React from 'react';
import { MultiSelect, NumberField, SearchSelect, Select, TextArea, TextField } from '../dist/index.js';

const options = [{ value: 'design', label: '디자인' }];

<TextField label="검색" variant="fill" />;
<TextField label="검색" variant="default" />;
<TextArea label="설명" variant="fill" />;
<NumberField label="수량" variant="fill" />;
<Select label="팀" options={options} variant="fill" />;
<SearchSelect label="팀 검색" options={options} variant="fill" />;
<SearchSelect label="팀 검색" options={options} variant="default" />;
<MultiSelect label="참여 팀" options={options} variant="fill" />;
<MultiSelect label="태그 팀" options={options} presentation="inline" searchable clearable variant="fill" />;

// @ts-expect-error variant accepts only "default" or "fill".
<TextField label="검색" variant="outline" />;
// @ts-expect-error variant accepts only "default" or "fill".
<NumberField label="수량" variant="filled" />;
// @ts-expect-error variant accepts only "default" or "fill".
<SearchSelect label="팀 검색" options={options} variant="outline" />;
// @ts-expect-error variant accepts only "default" or "fill".
<MultiSelect label="참여 팀" options={options} variant="filled" />;

// SearchSelect accepts the same single-select properties as Select, including variant.
const searchProps: React.ComponentProps<typeof SearchSelect> = { label: '팀 검색', options, defaultValue: 'design', size: 'sm', variant: 'fill' };
<SearchSelect {...searchProps} />;
const multipleProps: React.ComponentProps<typeof MultiSelect> = { label: '참여 팀', options, defaultValue: ['design'], variant: 'fill' };
<MultiSelect {...multipleProps} />;
