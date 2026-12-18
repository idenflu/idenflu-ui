import * as React from 'react';
import {
  Slider,
  TextField,
  TextArea,
  NumberField,
  Select,
  SearchSelect,
  MultiSelect,
  DatePicker,
  DateRangePicker,
  TimePicker,
  DateTimePicker,
  DateTimeRangePicker,
  FileUpload,
  Checkbox,
  Radio,
  Switch,
  type FieldClassNames,
  type TextFieldClassNames,
  type SelectClassNames,
  type SelectionClassNames,
} from '../dist/index.js';

const options = [{ value: 'dev', label: '개발' }];
const fieldClasses: FieldClassNames = { label: 'label', input: 'input', helperText: 'help', error: 'error' };

<TextField
  label="이름"
  className="app-field"
  classNames={{ label: 'custom-label', input: 'custom-input', helperText: 'custom-helper', error: 'custom-error' }}
/>;
<Select
  label="팀"
  options={options}
  className="app-select"
  classNames={{ label: 'custom-label', trigger: 'custom-trigger', popup: 'custom-popup', option: 'custom-option', helperText: 'custom-helper', error: 'custom-error' }}
/>;
<SearchSelect label="팀 검색" options={options} classNames={{ trigger: 'custom-trigger', option: 'custom-option' }} />;
<MultiSelect label="참여 팀" options={options} presentation="inline" classNames={{ trigger: 'custom-trigger', popup: 'custom-popup' }} />;

// Every field shares one key set and the hideLabel prop.
<TextArea label="설명" hideLabel className="app-field" classNames={fieldClasses} />;
<NumberField label="수량" hideLabel className="app-field" classNames={fieldClasses} />;
<DatePicker label="날짜" hideLabel className="app-field" classNames={fieldClasses} />;
<DateRangePicker label="기간" hideLabel className="app-field" classNames={fieldClasses} />;
<TimePicker label="시간" hideLabel className="app-field" classNames={fieldClasses} />;
<DateTimePicker label="일시" hideLabel className="app-field" classNames={fieldClasses} />;
<DateTimeRangePicker label="일시 범위" hideLabel className="app-field" classNames={fieldClasses} />;
<FileUpload label="첨부" hideLabel className="app-field" classNames={fieldClasses} />;
<Checkbox label="동의" hideLabel className="app-choice" classNames={{ label: 'l', input: 'i', description: 'd' }} />;
<Radio label="선택" hideLabel classNames={{ input: 'i' }} />;
<Switch label="알림" hideLabel classNames={{ description: 'd' }} />;

// Shared key sets can be declared once and reused.
const textFieldClasses: TextFieldClassNames = fieldClasses;
const selectClasses: SelectClassNames = { trigger: 'trigger' };
const selectionClasses: SelectionClassNames = { label: 'label' };
<TextField label="이름" classNames={textFieldClasses} />;
<Select label="팀" options={options} classNames={selectClasses} />;
<Checkbox label="동의" classNames={selectionClasses} />;

// @ts-expect-error className is on the outer field; containerClassName is gone.
<TextField label="이름" containerClassName="app-field" />;
// @ts-expect-error TextArea has no containerClassName either.
<TextArea label="설명" containerClassName="app-field" />;
// @ts-expect-error FileUpload has no containerClassName.
<FileUpload label="첨부" containerClassName="app-field" />;
// @ts-expect-error Checkbox has no containerClassName.
<Checkbox label="동의" containerClassName="app-choice" />;
// @ts-expect-error className replaces the root key.
<TextField label="이름" classNames={{ root: 'x' }} />;
// @ts-expect-error Select uses className for the outer field too.
<Select label="팀" options={options} classNames={{ root: 'x' }} />;
// @ts-expect-error TextField has no trigger element.
<TextField label="이름" classNames={{ trigger: 'x' }} />;
// @ts-expect-error TextField has no popup element.
<TextField label="이름" classNames={{ popup: 'x' }} />;
// @ts-expect-error Select has no native input; trigger is the visible box.
<Select label="팀" options={options} classNames={{ input: 'x' }} />;
// @ts-expect-error SearchSelect shares the Select keys.
<SearchSelect label="팀 검색" options={options} classNames={{ group: 'x' }} />;
// @ts-expect-error MultiSelect shares the Select keys; tags are not a supported slot.
<MultiSelect label="참여 팀" options={options} classNames={{ tag: 'x' }} />;
// @ts-expect-error DatePicker shares the field keys; the calendar is not a slot.
<DatePicker label="날짜" classNames={{ popup: 'x' }} />;
// @ts-expect-error Checkbox has a description, not helperText.
<Checkbox label="동의" classNames={{ helperText: 'x' }} />;
// @ts-expect-error classNames values are class strings.
<TextField label="이름" classNames={{ label: ['a', 'b'] }} />;
// @ts-expect-error A typed key set still rejects unsupported keys.
const unsupported: SelectClassNames = { trigger: 'x', chevron: 'y' };
void unsupported;
void React;

// Slider shares the label and input keys; it has no helper or error messages.
<Slider label="음량" className="volume-field" classNames={{ label: 'volume-label', input: 'volume-input' }} />;
// @ts-expect-error Slider has no helperText slot.
<Slider label="음량" classNames={{ helperText: 'x' }} />;
