import * as React from 'react';
import {
  TextField,
  Select,
  SearchSelect,
  MultiSelect,
  type TextFieldClassNames,
  type SelectClassNames,
} from '../dist/index.js';

const options = [{ value: 'dev', label: '개발' }];

<TextField
  label="이름"
  className="app-input"
  containerClassName="app-field"
  classNames={{ root: 'custom-root', label: 'custom-label', input: 'custom-input', helperText: 'custom-helper', error: 'custom-error' }}
/>;
<Select
  label="팀"
  options={options}
  className="app-select"
  classNames={{ root: 'custom-root', label: 'custom-label', trigger: 'custom-trigger', popup: 'custom-popup', option: 'custom-option', helperText: 'custom-helper', error: 'custom-error' }}
/>;
<SearchSelect label="팀 검색" options={options} classNames={{ trigger: 'custom-trigger', option: 'custom-option' }} />;
<MultiSelect label="참여 팀" options={options} presentation="inline" classNames={{ trigger: 'custom-trigger', popup: 'custom-popup' }} />;

// Shared key sets can be declared once and reused.
const fieldClasses: TextFieldClassNames = { root: 'field' };
const selectClasses: SelectClassNames = { trigger: 'trigger' };
<TextField label="이름" classNames={fieldClasses} />;
<Select label="팀" options={options} classNames={selectClasses} />;

// @ts-expect-error TextField has no trigger element.
<TextField label="이름" classNames={{ trigger: 'x' }} />;
// @ts-expect-error TextField has no popup element.
<TextField label="이름" classNames={{ popup: 'x' }} />;
// @ts-expect-error Select keeps the selection wrapper on className; there is no input key.
<Select label="팀" options={options} classNames={{ input: 'x' }} />;
// @ts-expect-error SearchSelect shares the Select keys.
<SearchSelect label="팀 검색" options={options} classNames={{ group: 'x' }} />;
// @ts-expect-error MultiSelect shares the Select keys; tags are not a supported slot.
<MultiSelect label="참여 팀" options={options} classNames={{ tag: 'x' }} />;
// @ts-expect-error classNames values are class strings.
<TextField label="이름" classNames={{ root: ['a', 'b'] }} />;
// @ts-expect-error A typed key set still rejects unsupported keys.
const unsupported: SelectClassNames = { trigger: 'x', chevron: 'y' };
void unsupported;
void React;
