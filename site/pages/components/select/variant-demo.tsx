import { Grid, MultiSelect, SearchSelect, Select } from "@idenflu/idf-ui-react";
import { ListIcon, GridIcon, SearchIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const variants = [
  { variant: "default", title: "기본 · default", suffix: "기본" },
  { variant: "fill", title: "채움 · fill", suffix: "채움" },
] as const;

const sortOptions = [
  { value: "latest", label: "최신순" },
  { value: "title", label: "제목순" },
  { value: "updated", label: "수정일순" },
];

const periodOptions = [
  { value: "30d", label: "30일" },
  { value: "90d", label: "90일" },
  { value: "1y", label: "1년" },
];

const scopeOptions = [
  { value: "all", label: "전체 공개" },
  { value: "team", label: "팀 공개" },
  { value: "private", label: "비공개" },
];

const teamOptions = [
  { value: "design", label: "디자인" },
  { value: "development", label: "개발" },
  { value: "marketing", label: "마케팅" },
  { value: "operations", label: "운영" },
];

const statusOptions = [
  { value: "draft", label: "작성 중" },
  { value: "review", label: "검토 중" },
  { value: "published", label: "게시됨" },
  { value: "archived", label: "보관됨" },
];

const code = `import { MultiSelect, SearchSelect, Select } from '@idenflu/idf-ui-react';
import { ListIcon, SearchIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

const sortOptions = [
  { value: 'latest', label: '최신순' },
  { value: 'title', label: '제목순' },
  { value: 'updated', label: '수정일순' },
];

const teamOptions = [
  { value: 'design', label: '디자인' },
  { value: 'development', label: '개발' },
  { value: 'marketing', label: '마케팅' },
  { value: 'operations', label: '운영' },
];

export function FillSelectExample() {
  return <>
    <Select label="정렬 기준 · 채움" variant="fill" options={sortOptions}
      defaultValue="latest" prefixIcon={<ListIcon />} />
    <SearchSelect label="담당 팀 찾기 · 채움" variant="fill" options={teamOptions}
      placeholder="팀 이름 검색" prefixIcon={<SearchIcon />} />
    <MultiSelect label="협업 팀 · 채움" variant="fill" options={teamOptions}
      defaultValue={['design', 'development']} presentation="inline" searchable clearable />
  </>;
}`;

export function SelectVariantDemo() {
  return (
    <Section
      id="select-variant"
      title="기본과 채움 스타일"
      description={'variant="fill"은 입력 영역에만 적용합니다. Select와 MultiSelect는 트리거, SearchSelect는 아이콘을 포함한 검색 입력, 태그형 MultiSelect는 태그와 지우기·열기 버튼을 감싼 영역을 채우고, 편집할 수 있으면 얇은 하단선을 함께 표시합니다. 읽기 전용은 두 스타일 모두 같은 옅은 배경과 테두리로 표시합니다. 옵션 목록과 팝업 검색창, 키보드 조작은 기본과 같습니다.'}
    >
      <ExampleFrame language="tsx" label="채움 스타일 선택 코드" code={code}>
        <Grid
          container
          columns={{ xs: 1, sm: 2 }}
          rowGap={24}
          columnGap={32}
          alignItems="start"
          className="site-field-grid"
        >
          {variants.map(({ variant, title, suffix }) => (
            // Grid keeps a minmax(0, 1fr) column so inline tags and long values fit the column instead of widening it.
            <Grid container columns={1} key={variant} gap={16}>
              <h3 className="site-example-title">{title}</h3>
              <Select
                label={`정렬 기준 · ${suffix}`}
                variant={variant}
                options={sortOptions}
                defaultValue="latest"
                prefixIcon={<ListIcon />}
              />
              <Select
                label={`보관 기간 · ${suffix}`}
                variant={variant}
                options={periodOptions}
                placeholder="기간을 고르세요"
              />
              <Select
                label={`검토 주기 · ${suffix}`}
                variant={variant}
                options={periodOptions}
                placeholder="주기를 고르세요"
                error="검토 주기를 지정해주세요."
              />
              <Select
                label={`공개 범위 · ${suffix}`}
                variant={variant}
                options={scopeOptions}
                defaultValue="team"
                readOnly
              />
              <Select
                label={`고정 정렬 · ${suffix}`}
                variant={variant}
                options={sortOptions}
                defaultValue="latest"
                prefixIcon={<GridIcon />}
                disabled
              />
              <SearchSelect
                label={`담당 팀 찾기 · ${suffix}`}
                variant={variant}
                options={teamOptions}
                placeholder="팀 이름 검색"
                prefixIcon={<SearchIcon />}
              />
              <SearchSelect
                label={`검수 팀 · ${suffix}`}
                variant={variant}
                options={teamOptions}
                placeholder="팀 이름 검색"
                error="검수 팀을 선택해주세요."
              />
              <MultiSelect
                label={`문서 상태 · ${suffix}`}
                variant={variant}
                options={statusOptions}
                defaultValue={["draft", "review"]}
                searchable
                clearable
              />
              <MultiSelect
                label={`협업 팀 · ${suffix}`}
                variant={variant}
                options={teamOptions}
                defaultValue={["design", "development"]}
                presentation="inline"
                searchable
                clearable
              />
              <MultiSelect
                label={`공유 대상 · ${suffix}`}
                variant={variant}
                options={teamOptions}
                defaultValue={["marketing"]}
                presentation="inline"
                disabled
              />
            </Grid>
          ))}
        </Grid>
      </ExampleFrame>
    </Section>
  );
}
