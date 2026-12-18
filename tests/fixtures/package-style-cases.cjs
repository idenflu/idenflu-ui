const React = require('../../packages/react/node_modules/react');
const { renderToStaticMarkup } = require('../../packages/react/node_modules/react-dom/server');
const C = require('../../packages/react/dist/index.cjs');
const h = React.createElement;
const noop = () => {};
const options = [{value:'one',label:'디자인'}, {value:'two',label:'개발'}];

function createCases() {
  return [
    ['button', '.idsButton-root', h(C.Button, null, '저장')],
    ['icon-button', '.idsIconButton-root', h(C.IconButton, {label:'추가'}, h(C.Icon, {name:'plus'}))],
    ['text-field', '.idsField-input', h(C.TextField, {label:'이름', defaultValue:'프로젝트'})],
    ['input-group', '.idsField-group', h(C.TextField, {label:'주소', prefix:'https://', defaultValue:'idenflu.io'})],
    ['text-area', '.idsTextArea-input', h(C.TextArea, {label:'설명', defaultValue:'상세 설명'})],
    ['select', '.idsSelect-root', h(C.Select, {label:'팀', options, defaultValue:'one'})],
    ['search-select', '.idsSelect-root', h(C.SearchSelect, {label:'팀 검색', options, defaultValue:'one'})],
    ['multi-select', '.idsSelect-root', h(C.MultiSelect, {label:'참여 팀', options, defaultValue:['one']})],
    ['inline-select', '.idsSelect-root', h(C.MultiSelect, {label:'태그 선택', options, presentation:'inline', defaultValue:['one']})],
    ['checkbox', '.idsSelection', h(C.Checkbox, {label:'동의', defaultChecked:true})],
    ['radio', '.idsSelection', h(C.Radio, {label:'선택', defaultChecked:true})],
    ['switch', '.idsSelection-switch', h(C.Switch, {label:'알림', defaultChecked:true})],
    ['badge', '.idsBadge-root', h(C.Badge, {color:'success'}, '완료')],
    ['alert', '.idsAlert-root', h(C.Alert, {severity:'warning'}, '입력 내용을 확인해주세요.')],
    ['progress', '.idsProgress-root', h(C.Progress, {value:60,max:100,'aria-label':'처리 진행률'})],
    ['circle-progress', '.idsCircleProgress-root', h(C.CircleProgress, {value:60,label:'전체 진행률'})],
    ['segmented-progress', '.idsSegmentedProgress-root', h(C.SegmentedProgress, {value:2,total:4,label:'등록 단계'})],
    ['spinner', '.idsSpinner-root', h(C.Spinner, {label:'로딩'})],
    ['nova-spinner', '.idsNovaSpinner-root', h(C.NovaSpinner, {size:32,label:'처리 중'})],
    ['skeleton', '.idsSkeleton-root', h(C.Skeleton, {style:{width:120,height:16}})],
    ['avatar', '.idsAvatar-root', h(C.Avatar, null, '김')],
    ['card', '.idsCard-root', h(C.Card, null, h(C.CardTitle,null,'프로젝트'), h(C.CardDescription,null,'작업 설명'))],
    ['table', '.idsTable-scroll', h(C.TableContainer, {label:'작업 목록'}, h(C.Table,null,h(C.TableHeader,null,h(C.TableRow,null,h(C.TableHeaderCell,null,'이름'))),h(C.TableBody,null,h(C.TableRow,null,h(C.TableCell,null,'디자인 시스템')))))],
    ['accordion', '.idsAccordion-root', h(C.Accordion,null,h(C.AccordionItem,{title:'공유 범위',open:true},h('p',null,'팀원에게만 공유됩니다.')))],
    ['list', '.idsList-root', h(C.List,null,h(C.ListItem,null,'디자인 시스템'))],
    ['selectable-list', '.idsSelectableList-root', h(C.SelectableList,{'aria-label':'프로젝트'},h(C.SelectableListItem,{'aria-current':true},'디자인 시스템'))],
    ['pagination', '.idsPagination-root', h(C.Pagination,{page:1,pageCount:2,onPageChange:noop})],
    ['stepper', '.idsStepper-root', h(C.Stepper,{steps:['기본 정보','검토'],currentStep:0})],
    ['tooltip', '.idsTooltip-root', h(C.Tooltip,{content:'안내'},h(C.Button,null,'안내'))],
    ['popover', '.idsPopover-root', h(C.Popover,{trigger:h('button', {type:'button'}, '상세'),label:'상세 정보',defaultOpen:true},h('p',null,'프로젝트 정보'))],
    ['dropdown-menu', '.idsDropdownMenu-root', h(C.DropdownMenu,{trigger:h('button',{className:'button button--outline button-inline'},'작업'),onSelect:noop},options.map(item => h(C.DropdownMenuItem,{key:item.value,value:item.value,disabled:item.disabled},item.label)))],
    ['slider', '.idsSlider-root', h(C.Slider,{'aria-label':'진행률',defaultValue:50})],
    ['file-upload', '.idsFileUpload-root', h(C.FileUpload,{label:'첨부 파일'})],
    ['toast', '.idsToast-root', h(C.Toast,{onDismiss:noop},'변경사항을 저장했습니다.')],
    ['slides', '.idsSlides-root', h(C.Slides,{slides:[h('p',null,'첫 번째 내용'),h('p',null,'두 번째 내용')]})],
    ['tabs', '.idsTabs-root', h(C.Tabs,{label:'상세 탭',items:[{value:'one',label:'기본',content:'기본 정보'},{value:'two',label:'기록',content:'변경 기록'}]})],
    ['segmented', '.idsSegmented-root', h(C.Segmented,{label:'보기',options,defaultValue:'one'})],
    ['tree', '.idsTree-root', h(C.Tree,{label:'프로젝트 트리',items:[{value:'root',label:'프로젝트',children:options}],defaultExpanded:['root']})],
    ['number-field', '.idsField-group', h(C.NumberField,{label:'금액',defaultValue:'1000',grouping:true,helperText:'원 단위로 입력하세요.',error:'금액을 확인해주세요.'})],
    ['date-picker', '.idsDatePicker-body', h(C.DatePicker,{label:'일자',defaultValue:'2026-11-12'})],
    ['date-range-picker', '.idsDatePicker-body', h(C.DateRangePicker,{label:'기간',defaultValue:['2026-11-12','2026-11-14']})],
    ['datetime-picker', '.idsDatePicker-body', h(C.DateTimePicker,{label:'시작 일시'})],
    ['datetime-range-picker', '.idsDatePicker-body', h(C.DateTimeRangePicker,{label:'예약 기간'})],
    ['time-picker', '.idsDatePicker-body', h(C.TimePicker,{label:'시작 시간',defaultValue:'09:00'})],
    ['data-state', '.data-state', h(C.DataState,{load:async()=>[],matches:()=>true,initialItems:['프로젝트'],getKey:value=>value,renderItem:value=>value})],
    ['divider', '.idsDivider-root', h(C.Divider,{label:'상세 정보'})],
    ['data-grid', '.idsDataGrid-root', h(C.DataGrid,{label:'프로젝트',columns:[{id:'name',header:'이름',accessor:row=>row.name}],rows:[{id:'one',name:'디자인 시스템'}],getRowId:row=>row.id})],
  ];
}

function renderCases() {
  const cases = createCases();
  return {
    cases: cases.map(([name,selector]) => ({name,selector})),
    markup: renderToStaticMarkup(h(React.Fragment,null,...cases.map(([name,,content])=>h('section',{'data-case':name,key:name},content)))),
  };
}

module.exports = { React, C, h, renderToStaticMarkup, renderCases };
