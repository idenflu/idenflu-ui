import * as React from 'react';
import { Select, SearchSelect, MultiSelect } from '../dist/index.js';
import type { SearchSelectProps } from '../dist/index.js';

const options = [{value:'design',label:'디자인'}];
const button = React.createRef<HTMLButtonElement>();
const input = React.createRef<HTMLInputElement>();

<Select label="팀" options={options} ref={button} helperText="팀을 선택하세요." error="접근 권한을 확인하세요." />;
<SearchSelect label="팀 검색" options={options} ref={input} helperText={<span>이름으로 검색하세요.</span>} />;
<MultiSelect label="참여 팀" options={options} ref={button} presentation="inline" />;

// @ts-expect-error Select exposes a button, not the hidden native select or a text input.
<Select label="팀" options={options} ref={input} />;
// @ts-expect-error SearchSelect exposes the visible search input.
<SearchSelect label="팀 검색" options={options} ref={button} />;
// @ts-expect-error MultiSelect exposes its trigger, including searchable/inline variants.
<MultiSelect label="참여 팀" options={options} searchable ref={input} />;

// #95 single selection clears to '', #93 bulk selection of search results.
<Select label="팀" options={options} clearable onValueChange={(value: string) => value} />;
<SearchSelect label="팀 검색" options={options} clearable />;
<MultiSelect label="참여 팀" options={options} searchable showSelectAll clearable onValueChange={(value: string[]) => value} />;
// @ts-expect-error Selecting every search result is a multiple-selection action.
<SearchSelect label="팀 검색" options={options} showSelectAll />;
// @ts-expect-error Select has no search results to select in bulk.
<Select label="팀" options={options} showSelectAll />;

// Server search: the search text, result status, retry and labels for saved values.
const serverProps: SearchSelectProps = { label: '담당자', options, searchMode: 'server', searchStatus: 'loading', selectedOptions: options };
<SearchSelect {...serverProps} ref={input} onQueryChange={(query: string) => query} onRetry={(query: string) => query} />;
<MultiSelect label="참여자" options={options} searchable searchMode="server" searchStatus="error" onQueryChange={() => {}} onRetry={() => {}} selectedOptions={options} />;
<SearchSelect label="담당자" options={options} searchMode="local" searchStatus="success" />;
// @ts-expect-error Select has no search text to send to a server.
<Select label="팀" options={options} searchMode="server" />;
// @ts-expect-error searchStatus is success, loading or error; empty results come from options.
<SearchSelect label="담당자" options={options} searchStatus="empty" />;
// @ts-expect-error The search text is reported, never controlled as a selection value.
<MultiSelect label="참여자" options={options} searchable onQueryChange={(query: string[]) => query} />;

// Extra option fields are inferred in both renderers, including saved server selections.
const projects = [{value:'home', label:'홈', amount: 1500}];
<Select label="프로젝트" options={projects}
  renderOption={(item, {selected, active, disabled}) =>
    <span data-active={active} aria-disabled={disabled}>{selected && '✓'} {item.amount.toFixed()}</span>}
  renderValue={item => item.amount.toLocaleString()} />;
<MultiSelect label="여러 프로젝트" options={projects} renderValue={item => item.amount.toFixed()} />;
<SearchSelect label="검색" options={projects} searchMode="server" selectedOptions={projects}
  renderOption={item => item.amount} renderValue={item => item.amount.toFixed()} />;
// @ts-expect-error These options contain no price.
<Select label="가격" options={projects} renderValue={item => item.price} />;
// @ts-expect-error An option renderer must return React content.
<MultiSelect label="항목" options={projects} renderOption={item => item} />;

// The empty value as an item belongs to single selection. Nothing selected is an empty list in MultiSelect.
<Select label="청구 회차" options={options} emptyOptionLabel="지정 안 함" />;
<SearchSelect label="거래처" options={options} emptyOptionLabel="지정 안 함" />;
// @ts-expect-error MultiSelect clears its list instead of selecting an empty value.
<MultiSelect label="팀" options={options} emptyOptionLabel="지정 안 함" />;

// Custom values come from typed text, so they need a search input.
<SearchSelect label="단위" options={options} allowCustomValue />;
<MultiSelect label="태그" options={options} searchable allowCustomValue />;
// @ts-expect-error Select has no text to use as a value.
<Select label="단위" options={options} allowCustomValue />;

// Further results and long lists belong to the fields that search.
<SearchSelect label="거래처" options={options} searchMode="server" hasMore loadMoreStatus="error" onLoadMore={(query: string) => query} virtualized />;
<MultiSelect label="거래처" options={options} searchable searchMode="server" hasMore={false} loadMoreStatus="loading" onLoadMore={() => {}} virtualized />;
// @ts-expect-error Select shows the options it is given.
<Select label="팀" options={options} hasMore />;
// @ts-expect-error The end of the results is hasMore, not a status.
<SearchSelect label="거래처" options={options} loadMoreStatus="done" />;
