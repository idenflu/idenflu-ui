// Every look the style policy checks render, written once for Node and for the browser bundle.
// Each entry takes the app class and the props of a state, and puts the class on the element that
// draws the box: the root, or the input or trigger of a field. Only public props are used.
module.exports = function createLooks(React, C) {
  const h = React.createElement;
  const noop = () => {};
  const options = [{ value: 'one', label: '디자인' }, { value: 'two', label: '개발' }];
  const tabs = [{ value: 'one', label: '기본', content: '기본 정보' }, { value: 'two', label: '기록', content: '변경 기록' }];
  // An app icon, so the samples do not depend on how the package ships its own icons (#243).
  const mark = h('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true }, h('path', { d: 'M8 2v12M2 8h12', stroke: 'currentColor', fill: 'none' }));

  const onRoot = (type, base, ...children) => (className, props) => h(type, { ...base, ...props, className }, ...children);
  const onInput = (type, base) => (className, props) => h(type, { ...base, ...props, classNames: { input: className } });
  const onTrigger = (type, base) => (className, props) => h(type, { ...base, ...props, classNames: { trigger: className } });
  const inList = (type, item, base, ...children) => (className, props) => h(type, { 'aria-label': '목록' }, h(item, { ...base, ...props, className }, ...children));

  // #238: the 39 looks behind 32/39. Do not add to this list; new looks go to `added`.
  const fixed = {
    button: onRoot(C.Button, null, '저장'),
    'button-outline': onRoot(C.Button, { variant: 'outline' }, '저장'),
    'icon-button': onRoot(C.IconButton, { label: '추가' }, mark),
    chip: onRoot(C.Chip, { type: 'button' }, '디자인'),
    'text-field': onInput(C.TextField, { label: '이름', defaultValue: '프로젝트' }),
    'text-field-fill': onInput(C.TextField, { label: '이름', defaultValue: '프로젝트', variant: 'fill' }),
    'text-area': onInput(C.TextArea, { label: '설명', defaultValue: '상세 설명' }),
    'number-field': onInput(C.NumberField, { label: '금액', defaultValue: '1000' }),
    select: onTrigger(C.Select, { label: '팀', options, defaultValue: 'one' }),
    'select-fill': onTrigger(C.Select, { label: '팀', options, defaultValue: 'one', variant: 'fill' }),
    'search-select': onTrigger(C.SearchSelect, { label: '팀 검색', options, defaultValue: 'one' }),
    'selectable-list-item': inList(C.SelectableList, C.SelectableListItem, null, '디자인 시스템'),
    checkbox: onRoot(C.Checkbox, { label: '동의', defaultChecked: true }),
    radio: onRoot(C.Radio, { label: '선택', defaultChecked: true }),
    switch: onRoot(C.Switch, { label: '알림', defaultChecked: true }),
    badge: onRoot(C.Badge, { color: 'success' }, '완료'),
    alert: onRoot(C.Alert, { severity: 'warning' }, '입력 내용을 확인해주세요.'),
    progress: onRoot(C.Progress, { value: 60, max: 100, 'aria-label': '처리 진행률' }),
    'circle-progress': onRoot(C.CircleProgress, { value: 60, label: '전체 진행률' }),
    'segmented-progress': onRoot(C.SegmentedProgress, { value: 2, total: 4, label: '등록 단계' }),
    spinner: onRoot(C.Spinner, { label: '로딩' }),
    skeleton: onRoot(C.Skeleton, { style: { width: 120, height: 16 } }),
    avatar: onRoot(C.Avatar, null, '김'),
    card: onRoot(C.Card, null, '작업 설명'),
    'card-fill': onRoot(C.Card, { variant: 'fill' }, '작업 설명'),
    accordion: onRoot(C.Accordion, null, h(C.AccordionItem, { title: '공유 범위', open: true }, '팀원에게만 공유됩니다.')),
    'list-item': inList(C.List, C.ListItem, null, '디자인 시스템'),
    pagination: onRoot(C.Pagination, { page: 1, pageCount: 2, onPageChange: noop }),
    stepper: onRoot(C.Stepper, { steps: ['기본 정보', '검토'], currentStep: 0 }),
    slider: onRoot(C.Slider, { 'aria-label': '진행률', defaultValue: 50 }),
    'file-upload': onRoot(C.FileUpload, { label: '첨부 파일' }),
    toast: onRoot(C.Toast, { onClose: noop }, '변경사항을 저장했습니다.'),
    slides: onRoot(C.Slides, { slides: [h('p', null, '첫 번째 내용'), h('p', null, '두 번째 내용')] }),
    tabs: onRoot(C.Tabs, { label: '상세 탭', items: tabs }),
    segmented: onRoot(C.Segmented, { label: '보기', options, defaultValue: 'one' }),
    tree: onRoot(C.Tree, { label: '프로젝트', items: [{ value: 'root', label: '프로젝트', children: options }], defaultExpanded: ['root'] }),
    divider: onRoot(C.Divider, { label: '상세 정보' }),
    table: onRoot(C.TableContainer, { label: '작업 목록' }, h(C.Table, null, h(C.TableBody, null, h(C.TableRow, null, h(C.TableCell, null, '디자인 시스템'))))),
    'data-grid': onRoot(C.DataGrid, { label: '프로젝트', columns: [{ id: 'name', header: '이름', accessor: row => row.name }], rows: [{ id: 'one', name: '디자인 시스템' }], getRowId: row => row.id }),
  };

  const added = {
    'button-soft': onRoot(C.Button, { variant: 'soft' }, '저장'),
    'button-ghost': onRoot(C.Button, { variant: 'ghost' }, '저장'),
    'button-danger-soft': onRoot(C.Button, { variant: 'soft', color: 'danger' }, '삭제'),
    'button-link': onRoot(C.ButtonLink, { href: '#stage' }, '상세 보기'),
    'chip-outline': onRoot(C.Chip, { type: 'button', variant: 'outline', color: 'primary' }, '디자인'),
    'chip-fill': onRoot(C.Chip, { type: 'button', variant: 'fill', color: 'primary' }, '디자인'),
    'badge-fill': onRoot(C.Badge, { color: 'danger', variant: 'fill' }, '오류'),
    'alert-outline': onRoot(C.Alert, { severity: 'danger', variant: 'outline' }, '저장하지 못했습니다.'),
    'text-area-fill': onInput(C.TextArea, { label: '설명', defaultValue: '상세 설명', variant: 'fill' }),
    'date-picker': onInput(C.DatePicker, { label: '일자', defaultValue: '2026-11-12' }),
    'multi-select': onTrigger(C.MultiSelect, { label: '참여 팀', options, defaultValue: ['one'] }),
    text: onRoot(C.Text, null, '본문'),
    heading: onRoot(C.Heading, { level: 3 }, '제목'),
    'empty-state': onRoot(C.EmptyState, { title: '표시할 항목이 없습니다.' }),
  };

  return { fixed, added };
};
