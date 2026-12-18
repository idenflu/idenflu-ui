import { HiddenLabelDemos } from "../../../convenience-api-demos";
import { SelectAPIReference } from "./api-reference";
import { SelectBindingExample } from "./binding-example";
import { SelectFieldDemo } from "./field-demo";
import { SelectVariantDemo } from "./variant-demo";
import * as React from "react";
import { Grid, Button, Icon, MultiSelect, SearchSelect, Select } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { ExampleSource } from "../../../components/ExampleSource";
import completeExamples from "../../../dist/complete-examples.json";
import { sizes } from "../control-sizes";

const options = [
  { value: "design", label: "디자인" },
  { value: "development", label: "개발" },
  { value: "marketing", label: "마케팅" },
  { value: "operations", label: "운영", disabled: true },
];

const tagSummaryValues = ["design", "development", "marketing"];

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
  { value: "list", label: "목록 보기", icon: <Icon name="list" /> },
  { value: "grid", label: "격자 보기", icon: <Icon name="grid" /> },
  { value: "calendar", label: "캘린더 보기", icon: <Icon name="calendar" /> },
];

export function SelectDemos() {
  const [result, setResult] = React.useState("");
  const [multiple, setMultiple] = React.useState<string[]>(["development"]);
  const [simpleMultiple, setSimpleMultiple] = React.useState<string[]>([
    "design",
  ]);
  const [tags, setTags] = React.useState<string[]>(["design"]);
  const [simpleTags, setSimpleTags] = React.useState<string[]>([]);
  return (
    <>
      <Section
        title="기본 선택"
        description="정해진 목록에서 한 항목을 선택합니다. 운영 팀은 비활성 옵션입니다."
      >
        <Grid
          columns={{ base: 1, sm: 2 }}
          rowGap={6}
          columnGap={8}
          alignItems="start"
          className="react-studio-field-grid"
        >
          <Select label="담당 팀" options={options} defaultValue="design" />
          <Select label="비활성" options={options} disabled />
        </Grid>
      </Section>
      <Section
        title="읽기 전용"
        description="포커스와 값 제출을 유지하며 선택 변경을 막습니다."
      >
        <Grid
          columns={{ base: 1, sm: 2 }}
          rowGap={6}
          columnGap={8}
          alignItems="start"
          className="react-studio-field-grid"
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
      </Section>
      <Section
        title="보조 설명이 있는 옵션"
        description="옵션마다 보조 설명을 덧붙일 수 있습니다. 담당 팀 예제는 checkbox={false}로 체크 아이콘을 표시합니다."
      >
        <Grid
          columns={{ base: 1, sm: 2 }}
          rowGap={6}
          columnGap={8}
          alignItems="start"
          className="react-studio-field-grid"
        >
          <Select
            label="담당 팀 · 설명"
            options={describedOptions}
            defaultValue="product"
            prefixIcon={<Icon name="user" />}
            checkbox={false}
          />
          <SearchSelect
            label="팀 검색 · 설명"
            options={describedOptions}
            placeholder="팀 검색"
          />
        </Grid>
      </Section>
      <Section
        title="아이콘이 있는 옵션"
        description="아이콘은 옵션 이름을 보조하고, 선택한 값과 태그에도 함께 표시됩니다."
      >
        <Grid
          columns={{ base: 1, sm: 2 }}
          rowGap={6}
          columnGap={8}
          alignItems="start"
          className="react-studio-field-grid"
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
      </Section>
      <Section
        title="검색 선택"
        description="검색 결과가 없으면 안내를 표시하고, 방향키와 Enter로 선택할 수 있습니다."
      >
        <Grid
          columns={{ base: 1, sm: 2 }}
          rowGap={6}
          columnGap={8}
          alignItems="start"
          className="react-studio-field-grid"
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
      </Section>
      <Section
        title="복수 선택"
        description="10개 팀을 검색하거나 목록에서 선택합니다. 모두 선택해도 입력 영역의 크기를 유지합니다."
      >
        <Grid
          columns={{ base: 1, sm: 2 }}
          rowGap={6}
          columnGap={8}
          alignItems="start"
          className="react-studio-field-grid"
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
        <div className="react-studio-row">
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
      </Section>
      <Section
        title="태그형 복수 선택"
        description="10개 팀을 태그로 선택합니다. 너비를 넘는 태그는 +N개로 축약하며, 눌러 전체 옵션을 확인할 수 있습니다. 입력 크기는 유지됩니다."
      >
        <Grid
          columns={{ base: 1, sm: 2 }}
          rowGap={6}
          columnGap={8}
          alignItems="start"
          className="react-studio-field-grid"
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
        <div className="react-studio-row">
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
      </Section>
      <Section title="태그 사이즈">
        <Grid
          columns={{ base: 1, sm: 2 }}
          gap={6}
          alignItems="start"
          className="react-studio-field-grid"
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
      </Section>
      <Section
        title="+N개 축약"
        description="선택한 세 팀을 태그 하나와 나머지 개수 또는 개수만으로 표시합니다. 읽기 전용에서는 +N개를 눌러 전체 목록을 확인하고 Escape로 닫을 수 있습니다."
      >
        <Grid
          columns={{ base: 1, sm: 2 }}
          gap={6}
          alignItems="start"
          className="react-studio-field-grid"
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
      </Section>
      <Section title="필수 선택">
        <form
          className="react-studio-stack"
          onSubmit={(event) => {
            event.preventDefault();
            setResult("담당 팀을 확인했습니다.");
          }}
          onReset={() => setResult("")}
        >
          <Grid
            columns={{ base: 1, sm: 2 }}
            rowGap={6}
            columnGap={8}
            alignItems="start"
            className="react-studio-field-grid"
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
          <div className="react-studio-row">
            <Button type="submit">선택 확인</Button>
            <Button type="reset" variant="outline">
              선택 초기화
            </Button>
          </div>
          <p role="status" className="component-helper">
            {result}
          </p>
        </form>
      </Section>
      <SelectFieldDemo />
      <Section title="사이즈">
        <Grid
          columns={{ base: 1, sm: 3 }}
          gap={6}
          alignItems="start"
          className="react-studio-size-grid"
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
      </Section>
      <SelectVariantDemo />
      <HiddenLabelDemos kind="select" />
      <Section
        id="select-binding"
        title="값 바인딩과 폼 제출"
        description="부모 상태로 선택값을 관리하고, 단일 값과 같은 이름의 복수 값을 FormData에서 읽습니다. 초기값 복원도 함께 확인하세요."
      >
        <SelectBindingExample />
        <ExampleSource
          id="doc-components-select-section-23"
          title="값 바인딩과 폼 제출 전체 TSX"
          code={completeExamples["components/select"]}
        />
      </Section>
      <SelectAPIReference />
    </>
  );
}
