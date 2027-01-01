import { HiddenLabelDemos } from "../../../convenience-api-demos";
import { SelectAPIReference } from "./api-reference";
import { SelectBindingExample } from "./binding-example";
import { CustomOptionsExample } from "./custom-options.example";
import { CustomValuesExample } from "./custom-values.example";
import { CustomValueExample } from "./custom-value.example";
import { EmptyOptionExample } from "./empty-option.example";
import { ListNoteExample } from "./list-note.example";
import { LoadMoreExample } from "./load-more.example";
import { LongListExample } from "./long-list.example";
import { SelectFieldDemo } from "./field-demo";
import { SelectServerSearchDemo } from "./server-search-demo";
import { SelectVariantDemo } from "./variant-demo";
import { MultiSelectPlaygroundDemos, SearchSelectPlaygroundDemos, SelectPlaygroundDemos } from "./playground-demo";
import * as React from "react";
import { Grid, Button, MultiSelect, SearchSelect, Select } from "@idenflu/idf-ui-react";
import { ListIcon, GridIcon, CalendarIcon, UserIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { ExampleSource } from "../../../components/ExampleSource";
import completeExamples from "../../../dist/complete-examples.json";
import sources from "../../../dist/demo-sources.json";
import { sizes } from "../control-sizes";

const options = [
  { value: "design", label: "디자인" },
  { value: "development", label: "개발" },
  { value: "marketing", label: "마케팅" },
  { value: "operations", label: "운영", disabled: true },
];

const tagSummaryValues = ["design", "development", "marketing"];

// Spaces after commas let a long selection wrap on narrow screens.
const arrayText = (values: readonly string[]) =>
  `[${values.map((value) => JSON.stringify(value)).join(", ")}]`;

const multipleOptions = [
  { value: "design", label: "디자인" },
  { value: "development", label: "개발" },
  { value: "marketing", label: "마케팅" },
  { value: "operations", label: "운영" },
  { value: "product", label: "프로덕트 기획" },
  { value: "research", label: "사용자 리서치" },
  { value: "sales", label: "영업" },
  { value: "finance", label: "재무" },
  { value: "people", label: "인사" },
  { value: "support", label: "고객 지원" },
];

const describedOptions = [
  {
    value: "product",
    label: "프로덕트 디자인",
    description: "제품과 사용 경험을 설계합니다.",
  },
  {
    value: "brand",
    label: "브랜드 디자인",
    description: "브랜드의 일관된 인상을 만듭니다.",
  },
  {
    value: "engineering",
    label: "개발",
    description: "아이디어를 실제 제품으로 구현합니다.",
  },
  {
    value: "operations",
    label: "운영",
    description: "현재 선택할 수 없는 팀입니다.",
    disabled: true,
  },
];

const iconOptions = [
  { value: "list", label: "목록 보기", icon: <ListIcon /> },
  { value: "grid", label: "격자 보기", icon: <GridIcon /> },
  { value: "calendar", label: "캘린더 보기", icon: <CalendarIcon /> },
];

export function SelectDemos() {
  const [result, setResult] = React.useState("");
  const [multiple, setMultiple] = React.useState<string[]>(["development"]);
  const [simpleMultiple, setSimpleMultiple] = React.useState<string[]>([
    "design",
  ]);
  const [tags, setTags] = React.useState<string[]>(["design"]);
  const [simpleTags, setSimpleTags] = React.useState<string[]>([]);
  const [filterTeam, setFilterTeam] = React.useState("design");
  const [filterReviewer, setFilterReviewer] = React.useState("design");
  const [resultTeams, setResultTeams] = React.useState<string[]>(["development"]);
  const [resultTags, setResultTags] = React.useState<string[]>(["development"]);
  return (
    <>
      <Section
        title="기본 선택"
        description="정해진 목록에서 한 항목을 선택합니다. 운영 팀은 비활성 옵션입니다."
      >
        <ExampleFrame
          language="tsx"
          label="기본 선택 코드"
          code={`const options = [
  { value: "design", label: "디자인" },
  { value: "development", label: "개발" },
  { value: "marketing", label: "마케팅" },
  { value: "operations", label: "운영", disabled: true },
];

<Select label="담당 팀" options={options} defaultValue="design" />
<Select label="비활성" options={options} disabled />`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <Select label="담당 팀" options={options} defaultValue="design" />
            <Select label="비활성" options={options} disabled />
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        id="select-usage"
        numbered={false}
        title="사용 기준"
        description="정해진 목록에서 값을 고를 때 Select 계열을 사용합니다. 선택지 수와 함께 볼 필요가 있는지에 따라 다른 선택 컴포넌트를 고릅니다."
      >
        <ul className="site-stack">
          <li>Select는 값 하나를 고르며 선택지가 많아 화면에 모두 펼치기 어려울 때 사용합니다.</li>
          <li>SearchSelect는 선택지가 많아 이름을 입력해 찾는 편이 빠를 때 사용합니다. 선택값은 Select와 같은 문자열입니다. 입력이나 화살표를 누르거나, 글자를 입력하거나, 위·아래 방향키를 누르면 목록이 열리고 Tab으로 지나갈 때는 열리지 않습니다.</li>
          <li>담당자·거래처처럼 모든 선택지를 미리 받기 어렵거나 사번처럼 라벨에 없는 값으로 찾아야 하면 SearchSelect나 searchable MultiSelect에 searchMode="server"를 지정하고 검색어마다 서버 결과를 전달합니다.</li>
          <li>단위·분류처럼 자주 쓰는 값을 추천하면서 다른 문구도 받아야 하면 SearchSelect나 searchable MultiSelect에 allowCustomValue를 지정합니다. 추천할 값이 없으면 <a className="foundation-token-link" href="#/components/text-fields">TextField</a>를 사용합니다.</li>
          <li>MultiSelect는 여러 값을 고를 때 사용하며 선택값은 문자열 배열입니다. presentation="inline"은 선택한 값을 태그로 표시합니다.</li>
          <li>보기 방식·기간 필터처럼 선택지가 적고 모두 한눈에 비교해야 하면 <a className="foundation-token-link" href="#/components/segmented">Segmented</a>를 사용합니다.</li>
          <li>조직·상품 분류처럼 선택지에 상위와 하위가 있으면 경로를 펼쳐 고르는 <a className="foundation-token-link" href="#/components/tree-select">TreeSelect</a>를 사용합니다.</li>
          <li>예약 시작 시간처럼 정해진 값만 고르는 폼은 <a className="foundation-token-link" href="#/patterns/form/project?section=form-booking">일정 예약</a> 예제에서 확인합니다.</li>
          <li>폼에서 선택지가 적고 각 항목의 설명을 함께 읽어야 하면 하나만 고르는 Radio나 여러 개를 켜고 끄는 Checkbox를 사용합니다.</li>
        </ul>
      </Section>
      <SelectPlaygroundDemos />
      <SearchSelectPlaygroundDemos />
      <MultiSelectPlaygroundDemos />
      <Section
        title="읽기 전용"
        description="포커스와 값 제출을 유지하며 선택 변경을 막습니다."
      >
        <ExampleFrame
          language="tsx"
          label="읽기 전용 선택 코드"
          code={`<Select label="읽기 전용 선택" options={options} defaultValue="design" readOnly />
<SearchSelect label="읽기 전용 검색 선택" options={options} defaultValue="design" readOnly />
<MultiSelect
  label="읽기 전용 복수 선택"
  options={options}
  defaultValue={["design", "development"]}
  readOnly
  clearable
/>
<MultiSelect
  label="읽기 전용 태그 선택"
  options={options}
  defaultValue={["design", "development"]}
  readOnly
  presentation="inline"
  clearable
/>`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <Select
              label="읽기 전용 선택"
              options={options}
              defaultValue="design"
              readOnly
            />
            <SearchSelect
              label="읽기 전용 검색 선택"
              options={options}
              defaultValue="design"
              readOnly
            />
            <MultiSelect
              label="읽기 전용 복수 선택"
              options={options}
              defaultValue={["design", "development"]}
              readOnly
              clearable
            />
            <MultiSelect
              label="읽기 전용 태그 선택"
              options={options}
              defaultValue={["design", "development"]}
              readOnly
              presentation="inline"
              clearable
            />
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        title="보조 설명이 있는 옵션"
        description="옵션마다 보조 설명을 덧붙일 수 있습니다. 담당 팀 예제는 checkbox를 켜서 모든 옵션에 체크박스를 표시합니다. 팀 검색은 선택한 옵션에만 체크 아이콘을 표시합니다."
      >
        <ExampleFrame
          language="tsx"
          label="보조 설명 옵션 코드"
          code={`const describedOptions = [
  { value: "product", label: "프로덕트 디자인", description: "제품과 사용 경험을 설계합니다." },
  { value: "operations", label: "운영", description: "현재 선택할 수 없는 팀입니다.", disabled: true },
];

<Select
  label="담당 팀 · 설명"
  options={describedOptions}
  defaultValue="product"
  prefixIcon={<UserIcon />}
  checkbox
/>
<SearchSelect label="팀 검색 · 설명" options={describedOptions} placeholder="팀 검색" />`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <Select
              label="담당 팀 · 설명"
              options={describedOptions}
              defaultValue="product"
              prefixIcon={<UserIcon />}
              checkbox
            />
            <SearchSelect
              label="팀 검색 · 설명"
              options={describedOptions}
              placeholder="팀 검색"
            />
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        title="아이콘이 있는 옵션"
        description="아이콘은 옵션 이름을 보조하고, 선택한 값과 태그에도 함께 표시됩니다."
      >
        <ExampleFrame
          language="tsx"
          label="아이콘 옵션 코드"
          code={`const iconOptions = [
  { value: "list", label: "목록 보기", icon: <ListIcon /> },
  { value: "grid", label: "격자 보기", icon: <GridIcon /> },
  { value: "calendar", label: "캘린더 보기", icon: <CalendarIcon /> },
];

<Select label="보기 방식 · 아이콘" options={iconOptions} defaultValue="list" />
<MultiSelect
  label="표시 방식 · 아이콘"
  options={iconOptions}
  defaultValue={["grid"]}
  presentation="inline"
  clearable
/>`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <Select
              label="보기 방식 · 아이콘"
              options={iconOptions}
              defaultValue="list"
            />
            <MultiSelect
              label="표시 방식 · 아이콘"
              options={iconOptions}
              defaultValue={["grid"]}
              presentation="inline"
              clearable
            />
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        id="select-custom-option"
        numbered={false}
        title="커스텀 아이템과 선택값"
        description="목록은 renderOption으로, 선택한 값은 renderValue로 그립니다. 담당자 이름을 검색하면 아바타와 이메일이 보이고, 선택하면 이름과 팀만 남습니다. 프로젝트는 상태 칩과 함께 표시합니다."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="담당자와 프로젝트 커스텀 아이템 코드" code={sources["select/custom-options"]}>
          <CustomOptionsExample />
        </ExampleFrame>
        <p className="site-caption">
          상품 가격은 목록에만 표시하고 선택한 상품은 아이콘과 이름을 담은 태그로 보여 줍니다. 국가는 목록에서 이름을 확인하고 선택 후에는 국기와 전화번호 코드만 표시합니다.
        </p>
        <ExampleFrame language="tsx" maxHeight={480} label="상품 태그와 국가 번호 커스텀 선택값 코드" code={sources["select/custom-values"]}>
          <CustomValuesExample />
        </ExampleFrame>
        <ul className="site-stack">
          <li>옵션에 팀, 상태색 같은 데이터를 함께 넣으면 두 함수에서 해당 속성의 타입을 추론합니다. 검색과 선택값 안내에는 label, 폼 제출에는 value를 사용합니다.</li>
          <li>스크린 리더가 항목 이름과 보조 정보를 함께 읽도록 목록에 label을 포함하고 장식용 아이콘은 aria-hidden으로 숨기세요.</li>
          <li>단일 선택은 선택한 항목에만 체크 아이콘이 보입니다. 모든 항목에 체크박스를 보이려면 <code>checkbox</code>를 지정하세요. 복수 선택은 체크박스가 기본이며 <code>{"checkbox={false}"}</code>로 체크 아이콘을 사용할 수 있습니다.</li>
          <li>버튼이나 링크를 넣지 마세요. 선택 표시, 키보드 이동, 비활성 처리와 태그 삭제는 컴포넌트가 담당합니다.</li>
          <li>목록은 여러 줄로, 선택값은 한 줄로 구성하세요. 한쪽 함수만 지정하거나 항목별로 null을 반환하면 나머지는 기본 모양을 유지합니다.</li>
        </ul>
      </Section>
      <Section
        title="검색 선택"
        description="검색 결과가 없으면 안내를 표시하고, 방향키와 Enter로 선택할 수 있습니다."
      >
        <ExampleFrame
          language="tsx"
          label="검색 선택 코드"
          code={`<SearchSelect label="팀 검색" options={options} placeholder="팀 검색" />
<SearchSelect label="선택된 팀 검색" options={options} defaultValue="design" />`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <SearchSelect
              label="팀 검색"
              options={options}
              placeholder="팀 검색"
            />
            <SearchSelect
              label="선택된 팀 검색"
              options={options}
              defaultValue="design"
            />
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        id="select-clearable"
        numbered={false}
        title="선택 지우기"
        description="clearable은 값이 있을 때 필드 안에 지우기 버튼을 표시합니다. 버튼은 선택값만 ''로 되돌리고 필드로 포커스를 돌려주며 목록은 열지 않습니다. 검토 팀에서 검색어를 지우거나 Escape·Tab으로 닫으면 선택값이 유지되는 것과 비교해 보세요."
      >
        <ExampleFrame
          language="tsx"
          label="선택 지우기 코드"
          code={`const [team, setTeam] = useState("design");
const [reviewer, setReviewer] = useState("design");

<Select label="필터 · 담당 팀" options={options} value={team} onValueChange={setTeam} clearable />
<SearchSelect
  label="필터 · 검토 팀"
  options={options}
  value={reviewer}
  onValueChange={setReviewer}
  placeholder="팀 검색"
  clearable
/>`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <Select
              label="필터 · 담당 팀"
              options={options}
              value={filterTeam}
              onValueChange={setFilterTeam}
              clearable
            />
            <SearchSelect
              label="필터 · 검토 팀"
              options={options}
              value={filterReviewer}
              onValueChange={setFilterReviewer}
              placeholder="팀 검색"
              clearable
            />
          </Grid>
          <p className="component-helper">
            value: 담당 팀 {JSON.stringify(filterTeam)} · 검토 팀{" "}
            {JSON.stringify(filterReviewer)}
          </p>
        </ExampleFrame>
      </Section>
      <Section
        id="select-empty-option"
        numbered={false}
        title="지정 안 함 항목"
        description="고르지 않은 상태도 하나의 선택이면 emptyOptionLabel로 목록 맨 앞에 빈 값 항목을 둡니다. 앱에서 'none' 같은 대신할 값을 만들고 다시 바꿀 필요가 없습니다."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="지정 안 함 항목 코드" code={sources["select/empty-option"]}>
          <EmptyOptionExample />
        </ExampleFrame>
        <ul className="site-stack">
          <li>이 항목을 고르면 <code>onValueChange("")</code>를 호출하고 폼에는 빈 문자열을 제출합니다. 값이 비어 있으면 필드에 placeholder 대신 이 문구를 표시하고 목록에도 선택한 항목으로 표시합니다.</li>
          <li>SearchSelect의 placeholder는 목록을 연 빈 검색창에 표시합니다. 검색어를 입력하면 문구가 일치할 때만 이 항목이 남고, 서버 검색에서는 검색어가 없을 때만 표시합니다.</li>
          <li>아직 고르지 않은 값과 ‘지정 안 함’을 구분해 저장해야 하면 비어 있지 않은 value를 가진 일반 옵션을 추가하세요. required 필드에서는 이 항목도 선택이 없는 것으로 보아 제출을 막습니다.</li>
        </ul>
      </Section>
      <Section
        id="select-list-note"
        numbered={false}
        title="목록 아래 안내"
        description="결과를 일부만 보여 주거나 항목을 추가하는 방법처럼 목록을 보면서 알아야 할 내용은 listNote로 적습니다. 거래처에서 ‘한빛’을 검색하면 결과가 12건으로 줄어 안내가 사라집니다."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="목록 아래 안내 코드" code={sources["select/list-note"]}>
          <ListNoteExample />
        </ExampleFrame>
        <ul className="site-stack">
          <li>목록을 스크롤해도 안내는 아래에 남습니다. 목록을 열지 않아도 알아야 하는 형식이나 조건은 helperText에 적으세요.</li>
          <li>서버 검색의 대기와 실패 중에는 안내를 숨기고 상태 문구만 표시합니다. 결과에 따라 안내가 필요 없으면 앱에서 false나 undefined를 전달합니다.</li>
        </ul>
      </Section>
      <Section
        id="select-load-more"
        numbered={false}
        title="검색 결과 더 불러오기"
        description="서버가 결과를 나누어 보내면 hasMore와 onLoadMore로 다음 결과를 이어 받습니다. 목록을 끝까지 스크롤하거나 ↓로 이동해 보세요. ‘다음 페이지 실패’를 켜면 이미 받은 결과를 둔 채 다시 시도할 수 있습니다."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="검색 결과 더 불러오기 코드" code={sources["select/load-more"]}>
          <LoadMoreExample />
        </ExampleFrame>
        <ul className="site-stack">
          <li>목록 끝까지 한 화면 정도 남았거나 활성 옵션 뒤에 남은 항목이 5개보다 적으면 다음 결과를 요청합니다. 받은 결과가 목록 높이를 채우지 못할 때도 요청합니다. 요청 중에는 loadMoreStatus를 loading으로 두어 같은 페이지를 다시 요청하지 않게 하세요.</li>
          <li>다음 결과가 도착하면 options 뒤에 붙이고, 마지막 페이지이면 hasMore를 false로 바꿉니다. 검색어·스크롤 위치·활성 옵션·선택값은 그대로 유지됩니다.</li>
          <li>검색어가 바뀌면 이전 검색어의 다음 페이지 요청도 취소하고 loadMoreStatus를 idle로 되돌리세요. 늦게 온 응답을 붙이면 다른 검색어의 결과가 섞입니다.</li>
          <li>다음 결과가 남아 있으면 일괄 선택 버튼을 ‘불러온 결과 N개 선택’으로 표시합니다. 아직 받지 않은 결과는 선택하지 않습니다.</li>
          <li>서버가 빈 페이지나 이미 받은 항목만 보내 options의 개수와 마지막 항목이 그대로이면 자동으로 다시 요청하지 않습니다. 중복된 항목은 앱에서 걸러 붙이고, 더 받을 항목이 없으면 hasMore를 false로 바꾸세요.</li>
        </ul>
      </Section>
      <Section
        id="select-long-list"
        numbered={false}
        title="긴 목록"
        description="옵션이 수백 개 이상이면 virtualized로 보이는 옵션만 렌더링합니다. 두 필드에는 각각 3,000개의 품목이 있습니다."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="긴 목록 코드" code={sources["select/long-list"]}>
          <LongListExample />
        </ExampleFrame>
        <ul className="site-stack">
          <li>설명·아이콘·두 줄 이름처럼 높이가 다른 옵션도 그대로 사용합니다. 검색·키보드 이동·일괄 선택은 화면에 없는 옵션까지 포함합니다.</li>
          <li>화면 밖 옵션은 문서에 없으므로 브라우저의 페이지 내 검색과 테스트의 옵션 조회로 찾을 수 없습니다. 옵션이 적으면 지정하지 마세요.</li>
          <li>options와 renderOption은 렌더링할 때마다 새로 만들지 말고 컴포넌트 밖에 두거나 메모이제이션하세요.</li>
        </ul>
      </Section>
      <Section
        id="select-custom-value"
        numbered={false}
        title="목록에 없는 값 입력"
        description="자주 쓰는 값을 추천하면서 다른 문구도 받아야 하면 allowCustomValue를 지정합니다. 단위에 ‘팔레트’를 입력하고 Enter를 누르거나 다음 칸으로 이동해 보세요."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="목록에 없는 값 입력 코드" code={sources["select/custom-value"]}>
          <CustomValueExample />
        </ExampleFrame>
        <ul className="site-stack">
          <li>입력한 문구와 이름이 같은 항목이 없으면 목록 끝에 ‘직접 입력’ 항목이 나타납니다. 대소문자와 띄어쓰기만 다르면 같은 이름으로 보고 기존 항목을 사용합니다.</li>
          <li>SearchSelect에서 고르지 않고 Tab을 누르거나 바깥을 누르면 화면에 보이는 문구가 값으로 남습니다. Escape를 누르면 입력하기 전 값으로 돌아갑니다. Enter는 강조된 항목을 고릅니다.</li>
          <li>MultiSelect는 항목을 고를 때만 추가하고 검색창을 비워 이어서 입력할 수 있게 합니다. 고르지 않고 닫으면 입력한 문구를 버립니다.</li>
          <li>입력한 문구는 value이자 표시 문구입니다. 형식이나 길이 제한은 앱에서 확인해 error로 알려 주세요. 담당자처럼 등록된 값만 받아야 하면 사용하지 마세요.</li>
        </ul>
      </Section>
      <Section
        title="복수 선택"
        description="10개 팀을 검색하거나 목록에서 선택합니다. 모두 선택해도 입력 영역의 크기를 유지합니다."
      >
        <ExampleFrame
          language="tsx"
          label="복수 선택 코드"
          code={`const [teams, setTeams] = useState<string[]>(["development"]);

<MultiSelect
  label="여러 팀"
  options={options}
  value={teams}
  onValueChange={setTeams}
  searchable
  clearable
/>
<MultiSelect label="검색 없는 복수 선택" options={options} defaultValue={["design"]} clearable />
<Button variant="outline" onClick={() => setTeams(options.map((option) => option.value))}>
  모두 선택
</Button>
<Button variant="ghost" onClick={() => setTeams([])}>
  선택 초기화
</Button>`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <MultiSelect
              label="여러 팀"
              options={multipleOptions}
              value={multiple}
              onValueChange={setMultiple}
              searchable
              clearable
            />
            <MultiSelect
              label="검색 없는 복수 선택"
              options={multipleOptions}
              value={simpleMultiple}
              onValueChange={setSimpleMultiple}
              clearable
            />
          </Grid>
          <div className="site-row">
            <Button
              variant="outline"
              aria-label="복수 선택 10개 모두 선택"
              onClick={() => {
                const all = multipleOptions.map((item) => item.value);
                setMultiple(all);
                setSimpleMultiple(all);
              }}
            >
              10개 모두 선택
            </Button>
            <Button
              variant="ghost"
              aria-label="복수 선택 초기화"
              onClick={() => {
                setMultiple([]);
                setSimpleMultiple([]);
              }}
            >
              선택 초기화
            </Button>
          </div>
        </ExampleFrame>
      </Section>
      <Section
        title="태그형 복수 선택"
        description="10개 팀을 태그로 선택합니다. 너비를 넘는 태그는 +N개로 축약하며, 눌러 전체 옵션을 확인할 수 있습니다. 입력 크기는 유지됩니다."
      >
        <ExampleFrame
          language="tsx"
          label="태그형 복수 선택 코드"
          code={`const [tags, setTags] = useState<string[]>(["design"]);

<MultiSelect
  label="참여 팀"
  options={options}
  value={tags}
  onValueChange={setTags}
  searchable
  presentation="inline"
  clearable
/>
<MultiSelect label="검색 없는 태그 선택" options={options} presentation="inline" clearable />`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <MultiSelect
              label="참여 팀"
              options={multipleOptions}
              value={tags}
              onValueChange={setTags}
              searchable
              presentation="inline"
              clearable
            />
            <MultiSelect
              label="검색 없는 태그 선택"
              options={multipleOptions}
              value={simpleTags}
              onValueChange={setSimpleTags}
              presentation="inline"
              clearable
            />
          </Grid>
          <div className="site-row">
            <Button
              variant="outline"
              aria-label="태그형 복수 선택 10개 모두 선택"
              onClick={() => {
                const all = multipleOptions.map((item) => item.value);
                setTags(all);
                setSimpleTags(all);
              }}
            >
              10개 모두 선택
            </Button>
            <Button
              variant="ghost"
              aria-label="태그형 복수 선택 초기화"
              onClick={() => {
                setTags([]);
                setSimpleTags([]);
              }}
            >
              선택 초기화
            </Button>
          </div>
        </ExampleFrame>
      </Section>
      <Section
        id="select-search-results"
        numbered={false}
        title="검색 결과 일괄 선택"
        description="showSelectAll은 검색창 아래에 현재 검색 결과 중 선택 가능한 항목 수와 일괄 동작을 표시합니다. 개발을 선택한 채 ‘영’을 검색해 실행하면 운영·영업이 추가되고, 다시 실행하면 두 항목만 해제됩니다. 모두 지우기는 검색 결과와 관계없이 개발까지 지웁니다. 검색어가 비어 있으면 현재 제공된 모든 선택 가능 옵션이 대상이며 비활성 옵션과 아직 불러오지 않은 데이터는 포함하지 않습니다."
      >
        <ExampleFrame
          language="tsx"
          label="검색 결과 일괄 선택 코드"
          code={`const [teams, setTeams] = useState<string[]>(["development"]);

<MultiSelect
  label="일괄 선택 · 여러 팀"
  options={options}
  value={teams}
  onValueChange={setTeams}
  searchable
  showSelectAll
  clearable
/>
<MultiSelect
  label="일괄 선택 · 참여 팀"
  options={options}
  defaultValue={["development"]}
  searchable
  showSelectAll
  presentation="inline"
  clearable
/>`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <MultiSelect
              label="일괄 선택 · 여러 팀"
              options={multipleOptions}
              value={resultTeams}
              onValueChange={setResultTeams}
              searchable
              showSelectAll
              clearable
            />
            <MultiSelect
              label="일괄 선택 · 참여 팀"
              options={multipleOptions}
              value={resultTags}
              onValueChange={setResultTags}
              searchable
              showSelectAll
              presentation="inline"
              clearable
            />
          </Grid>
          <p className="component-helper">
            value: 여러 팀 {arrayText(resultTeams)} · 참여 팀{" "}
            {arrayText(resultTags)}
          </p>
        </ExampleFrame>
      </Section>
      <SelectServerSearchDemo />
      <Section title="태그 사이즈">
        <ExampleFrame
          language="tsx"
          label="태그 크기 코드"
          code={`{(["sm", "md", "lg"] as const).map((size) => (
  <MultiSelect
    key={size}
    size={size}
    label={\`\${size.toUpperCase()} 편집 가능 태그\`}
            options={options}
            presentation="inline"
            defaultValue={["design"]}
          />
        ))}
        <MultiSelect
          label="SM 읽기 전용 태그"
          size="sm"
          options={options}
          presentation="inline"
          defaultValue={["design"]}
          readOnly
        />`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            gap={24}
            alignItems="start"
            className="site-field-grid"
          >
            {sizes.flatMap((size) =>
              [false, true].map((readOnly) => {
                const label = `${size.toUpperCase()} ${readOnly ? "읽기 전용 태그" : "편집 가능 태그"}`;
                return (
                  <MultiSelect
                    key={label}
                    label={label}
                    options={options}
                    size={size}
                    presentation="inline"
                    defaultValue={["design"]}
                    readOnly={readOnly}
                  />
                );
              })
            )}
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        title="+N개 축약"
        description="선택한 세 팀을 태그 하나와 나머지 개수 또는 개수만으로 표시합니다. 읽기 전용에서는 +N개를 눌러 전체 목록을 확인하고 Escape로 닫을 수 있습니다."
      >
        <ExampleFrame
          language="tsx"
          label="+N개 축약 코드"
          code={`<MultiSelect
  label="태그 하나와 개수"
  options={options}
  presentation="inline"
  defaultValue={["design", "development", "marketing"]}
  maxVisibleTags={1}
/>
<MultiSelect
  label="개수만 표시 · 읽기 전용"
  options={options}
  presentation="inline"
  defaultValue={["design", "development", "marketing"]}
  maxVisibleTags={0}
  readOnly
/>`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            gap={24}
            alignItems="start"
            className="site-field-grid"
          >
            {[1, 0].flatMap((maxVisibleTags) =>
              [false, true].map((readOnly) => {
                const limit = maxVisibleTags === 1 ? "태그 하나와 개수" : "개수만 표시";
                const label = readOnly ? `${limit} · 읽기 전용` : limit;
                return (
                  <MultiSelect
                    key={label}
                    label={label}
                    options={options}
                    presentation="inline"
                    defaultValue={tagSummaryValues}
                    maxVisibleTags={maxVisibleTags}
                    readOnly={readOnly}
                  />
                );
              })
            )}
          </Grid>
        </ExampleFrame>
      </Section>
      <Section title="필수 선택">
        <ExampleFrame
          language="tsx"
          label="필수 선택 코드"
          code={`<form onSubmit={(event) => event.preventDefault()}>
  <Select
    label="담당 팀"
    name="team"
    options={options}
    required
    helperText="선택하지 않고 확인하면 필수 오류를 표시합니다."
  />
  <Select label="오류 상태" options={options} error="담당 팀 선택을 확인해주세요." />
  <Button type="submit">선택 확인</Button>
  <Button type="reset" variant="outline">
    선택 초기화
  </Button>
</form>`}
        >
          <form
            className="site-stack"
            onSubmit={(event) => {
              event.preventDefault();
              setResult("담당 팀을 확인했습니다.");
            }}
            onReset={() => setResult("")}
          >
            <Grid
              container
              columns={{ xs: 1, sm: 2 }}
              rowGap={24}
              columnGap={32}
              alignItems="start"
              className="site-field-grid"
            >
              <Select
                label="담당 팀"
                name="team"
                options={options}
                required
                helperText="선택하지 않고 확인하면 필수 오류를 표시합니다."
              />
              <Select
                label="오류 상태"
                options={options}
                error="담당 팀 선택을 확인해주세요."
              />
            </Grid>
            <div className="site-row">
              <Button type="submit">선택 확인</Button>
              <Button type="reset" variant="outline">
                선택 초기화
              </Button>
            </div>
            <p role="status" className="component-helper">
              {result}
            </p>
          </form>
        </ExampleFrame>
      </Section>
      <SelectFieldDemo />
      <Section title="사이즈">
        <ExampleFrame
          language="tsx"
          label="선택 크기 코드"
          code={`{(["sm", "md", "lg"] as const).map((size) => (
  <Select key={size} size={size} label={\`\${size.toUpperCase()} 선택\`} options={options} defaultValue="design" />
))}`}
        >
          <Grid
            container
            columns={{ xs: 1, md: 3 }}
            gap={24}
            alignItems="start"
            className="site-size-grid"
          >
            {sizes.map((size) => (
              <Select
                key={size}
                size={size}
                label={`${size.toUpperCase()} 선택`}
                options={options}
                defaultValue="design"
              />
            ))}
          </Grid>
        </ExampleFrame>
      </Section>
      <SelectVariantDemo />
      <HiddenLabelDemos kind="select" />
      <Section
        id="select-binding"
        title="값 바인딩과 폼 제출"
        description="부모 상태로 선택값을 관리하고, 단일 값과 같은 이름의 복수 값을 FormData에서 읽습니다. 초기값 복원도 함께 확인하세요."
      >
        <ExampleSource id="doc-components-select-section-23" title="값 바인딩과 폼 제출 전체 TSX" code={completeExamples["components/select"]}>
          <SelectBindingExample />
        </ExampleSource>
      </Section>
      <SelectAPIReference />
    </>
  );
}
