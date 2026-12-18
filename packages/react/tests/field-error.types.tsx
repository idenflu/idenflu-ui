import * as React from 'react';
import {
  TextField, TextArea, NumberField, Select, SearchSelect, MultiSelect, DatePicker, DateRangePicker,
  TimePicker, DateTimePicker, DateTimeRangePicker, FileUpload,
} from '../dist/index.js';

const options = [{ value: 'dev', label: '개발' }];
const message = <><strong>날짜</strong>를 확인하세요.</>;

// Every field accepts the same React node as its error.
<TextField label="이름" error={message} />;
<TextArea label="설명" error={message} />;
<NumberField label="수량" error={message} />;
<Select label="팀" options={options} error={message} />;
<SearchSelect label="팀 검색" options={options} error={message} />;
<MultiSelect label="참여 팀" options={options} error={message} />;
<DatePicker label="날짜" error={message} />;
<DateRangePicker label="기간" error={message} />;
<TimePicker label="시간" error={message} />;
<DateTimePicker label="일시" error={message} />;
<DateTimeRangePicker label="일시 범위" error={message} />;
<FileUpload label="첨부" error={message} />;

// Strings and empty values keep working.
<NumberField label="수량" error="1 이상 입력해주세요." />;
<TimePicker label="시간" error={undefined} />;
<DatePicker label="날짜" error={null} />;
void React;
