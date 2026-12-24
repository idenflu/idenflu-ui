import * as React from 'react';
import {
  LocaleProvider, TextField, TextArea, NumberField, Select, SearchSelect, MultiSelect, TreeSelect, DatePicker,
  DateRangePicker, TimePicker, DateTimePicker, DateTimeRangePicker, FileUpload, CheckboxGroup, RadioGroup, Checkbox, Radio,
} from '../dist/index.js';
import type { LocaleProviderProps, TextFieldProps } from '../dist/index.js';

const options = [{ value: 'dev', label: '개발' }];
const mark = <span>필수 입력</span>;

// Every field with a required mark takes the same React node.
<TextField label="이름" required requiredMark={mark} />;
<TextArea label="설명" required requiredMark={mark} />;
<NumberField label="수량" required requiredMark={mark} />;
<Select label="팀" options={options} required requiredMark={mark} />;
<SearchSelect label="팀 검색" options={options} required requiredMark={mark} />;
<MultiSelect label="참여 팀" options={options} required requiredMark={mark} />;
<TreeSelect label="부서" items={options} required requiredMark={mark} />;
<DatePicker label="날짜" required requiredMark={mark} />;
<DateRangePicker label="기간" required requiredMark={mark} />;
<TimePicker label="시간" required requiredMark={mark} />;
<DateTimePicker label="일시" required requiredMark={mark} />;
<DateTimeRangePicker label="일시 범위" required requiredMark={mark} />;
<FileUpload label="첨부" required requiredMark={mark} />;
<CheckboxGroup label="채널" required requiredMark={mark}><Checkbox label="메일" value="mail" /></CheckboxGroup>;
<RadioGroup label="주기" required requiredMark={mark}><Radio label="매일" value="daily" /></RadioGroup>;

// Text, numbers and the values that hide or inherit the mark.
<LocaleProvider requiredMark="*"><TextField label="이름" required requiredMark={0} /></LocaleProvider>;
<LocaleProvider requiredMark={mark}><TextField label="이름" required requiredMark={false} /></LocaleProvider>;
<LocaleProvider requiredMark={undefined}><TextField label="이름" required requiredMark={null} /></LocaleProvider>;

const provider: LocaleProviderProps['requiredMark'] = mark;
const field: TextFieldProps['requiredMark'] = provider;

// @ts-expect-error A function is not a mark.
<TextField label="이름" required requiredMark={() => '*'} />;
// @ts-expect-error Single checkboxes do not draw a mark.
<Checkbox label="동의" required requiredMark="*" />;
void field;
void React;
