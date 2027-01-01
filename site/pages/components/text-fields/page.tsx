import { ExampleSource } from "../../../components/ExampleSource";
import { HiddenLabelDemos } from "../../../convenience-api-demos";
import * as React from "react";
import { Box, Grid, Button, TextArea, TextField } from "@idenflu/idf-ui-react";
import { SearchIcon, MailIcon, CheckIcon, LockIcon, UserIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { sizes } from "../control-sizes";
import { APIReference } from "./api-reference";
import { AutoHeightExample } from "./auto-height.example";
import { LeftLabelsExample } from "./left-labels.example";
import { TextFieldVariantDemo } from "./variant-demo";
import { TextAreaPlaygroundDemos, TextFieldPlaygroundDemos } from "./playground-demo";

function TextFieldHelpers() {
  const [search, setSearch] = React.useState("");
  const [email, setEmail] = React.useState("minsu@idenflu.com");
  const [emailValid, setEmailValid] = React.useState(true),
    [emailTouched, setEmailTouched] = React.useState(false);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const [description, setDescription] = React.useState("");
  const validEmail = Boolean(email.trim()) && emailValid;
  const invalidEmail = emailTouched && Boolean(email.trim()) && !emailValid;
  return (
    <Grid
      container
      columns={{ xs: 1, sm: 2 }}
      rowGap={24}
      columnGap={32}
      alignItems="start"
      className="site-field-grid"
    >
      <TextField
        ref={searchRef}
        label="검색"
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="컴포넌트 검색"
        prefixDecorative
        prefix={<SearchIcon />}
        clearable
        helperText={
          search
            ? `입력한 검색어: ${search}`
            : "검색 아이콘과 지우기 버튼을 함께 사용합니다."
        }
      />
      <TextField
        label="이메일"
        type="email"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          setEmailValid(event.target.validity.valid);
          setEmailTouched(false);
        }}
        onBlur={() => setEmailTouched(true)}
        prefixDecorative
        prefix={<MailIcon />}
        helperText={
          !invalidEmail
            ? validEmail
              ? "올바른 이메일 형식입니다."
              : "이메일 주소를 입력해주세요."
            : undefined
        }
        error={invalidEmail ? "올바른 이메일 주소를 입력해주세요." : undefined}
        suffix={validEmail && <CheckIcon className="input-status" />}
      />
      <TextField
        label="사번"
        prefix={
          <>
            <UserIcon style={{ marginInlineEnd: "var(--ids-space-01)" }} />
            EMP-
          </>
        }
        placeholder="0001"
      />
      <TextField
        label="비밀번호"
        type="password"
        defaultValue="idenflu-ui"
        prefixDecorative
        prefix={<LockIcon />}
      />
      <Grid size="full" className="site-field-wide">
        <TextArea
          label="설명"
          rows={3}
          maxLength={160}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="프로젝트에 대해 간단히 적어주세요."
          helperText={
            <span className="site-field-meta">
              <span>최대 160자</span>
              <span>{description.length} / 160</span>
            </span>
          }
        />
      </Grid>
    </Grid>
  );
}

function RequiredTextFields() {
  const [name, setName] = React.useState(""),
    [company, setCompany] = React.useState("");
  const [error, setError] = React.useState(""),
    [result, setResult] = React.useState("");
  const nameRef = React.useRef<HTMLInputElement>(null);
  return (
    <form
      className="site-stack"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim()) {
          setError("이름을 입력해주세요.");
          setResult("");
          nameRef.current?.focus();
          return;
        }
        setError("");
        setResult(`${name.trim()} · 회사명: ${company.trim() || "선택 안 함"}`);
      }}
      onReset={() => {
        setName("");
        setCompany("");
        setError("");
        setResult("");
        nameRef.current?.focus();
      }}
    >
      <Grid
        container
        columns={{ xs: 1, sm: 2 }}
        rowGap={24}
        columnGap={32}
        alignItems="start"
        className="site-field-grid"
      >
        <TextField
          ref={nameRef}
          label="이름"
          name="required-name"
          required
          autoComplete="name"
          prefix={<UserIcon />}
          prefixDecorative
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setResult("");
            if (event.target.value.trim()) setError("");
          }}
          error={error || undefined}
          helperText={error ? undefined : "반드시 입력해야 하는 항목입니다."}
          placeholder="이름을 입력해주세요"
        />
        <TextField
          label={
            <>
              회사명 <span className="form-pattern-optional">선택</span>
            </>
          }
          name="optional-company"
          autoComplete="organization"
          value={company}
          onChange={(event) => {
            setCompany(event.target.value);
            setResult("");
          }}
          helperText="입력하지 않아도 확인할 수 있습니다."
          placeholder="회사명을 입력해주세요"
        />
      </Grid>
      <div className="site-row">
        <Button type="submit">입력 확인</Button>
        <Button type="reset" variant="outline">
          입력 초기화
        </Button>
      </div>
      <p className="component-helper" role="status">
        {result}
      </p>
    </form>
  );
}

export function TextFields() {
  return (
    <>
      <Section
        title="기본 입력"
        description="라벨로 입력 목적을 설명하고, 필요한 형식은 도움말로 안내합니다."
      >
        <ExampleFrame
          language="tsx"
          label="기본 입력 코드"
          code={`<TextField
  label="프로젝트 이름"
  defaultValue="디자인 시스템"
  helperText="목록에서 쉽게 구분할 이름을 입력해주세요."
/>
<TextField label="담당자" placeholder="이름을 입력해주세요" autoComplete="name" />`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <TextField
              label="프로젝트 이름"
              defaultValue="디자인 시스템"
              helperText="목록에서 쉽게 구분할 이름을 입력해주세요."
            />
            <TextField
              label="담당자"
              placeholder="이름을 입력해주세요"
              autoComplete="name"
            />
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        id="text-field-usage"
        numbered={false}
        title="사용 기준"
        description="자유롭게 입력하는 글에는 TextField와 TextArea를 사용합니다. 값의 형식이 정해져 있으면 전용 입력을 사용합니다."
      >
        <ul className="site-stack">
          <li>TextField는 이름·주소·검색어처럼 한 줄로 입력하는 값에 사용합니다. type으로 search, email, password 같은 네이티브 입력 형식을 지정합니다.</li>
          <li>TextArea는 설명·요청 사항처럼 여러 줄로 입력하는 글에 사용합니다. 길이 제한은 maxLength로 지정합니다. 글의 길이가 매번 다르면 autoHeight를 지정하고, 아래에 버튼이 있는 창에서는 maxRows도 함께 지정합니다.</li>
          <li>수량·금액처럼 범위를 검증하거나 증감할 숫자는 NumberField를 사용합니다. 우편번호·코드처럼 계산하지 않는 숫자는 TextField에 inputMode를 지정해 입력합니다.</li>
          <li>정해진 값 중에서 고르게 할 때는 Select 계열을, 날짜와 시간은 DatePicker, TimePicker, DateTimePicker를 사용합니다.</li>
        </ul>
      </Section>
      <TextFieldPlaygroundDemos />
      <TextAreaPlaygroundDemos />
      <Section
        title="필수와 선택"
        description="필수·선택 여부를 라벨에 표시합니다. 이름을 비운 채 확인하면 오류를 안내하고, 회사명은 생략할 수 있습니다."
      >
        <ExampleFrame
          language="tsx"
          label="필수와 선택 입력 코드"
          code={`const [name, setName] = useState("");
const [error, setError] = useState("");

<form
  noValidate
  onSubmit={(event) => {
    event.preventDefault();
    setError(name.trim() ? "" : "이름을 입력해주세요.");
  }}
>
  <TextField
    label="이름"
    name="name"
    required
    autoComplete="name"
    value={name}
    onChange={(event) => setName(event.target.value)}
    error={error || undefined}
    helperText={error ? undefined : "반드시 입력해야 하는 항목입니다."}
  />
  <TextField
    label={<>회사명 <span>선택</span></>}
    name="company"
    autoComplete="organization"
    helperText="입력하지 않아도 확인할 수 있습니다."
  />
  <Button type="submit">입력 확인</Button>
</form>`}
        >
          <RequiredTextFields />
        </ExampleFrame>
      </Section>
      <Section
        title="좌측 라벨"
        description="설정처럼 관련 항목을 연속해서 입력할 때 라벨의 시작점을 맞춥니다."
      >
        <ExampleFrame
          language="tsx"
          label="좌측 라벨 입력 코드"
          code={`<TextField
  label="웹사이트"
  labelPosition="left"
  prefix="https://"
  defaultValue="idenflu.app"
  helperText="프로토콜을 제외한 주소를 입력해주세요."
/>
<TextField label="이메일 계정" labelPosition="left" suffix="@idenflu.com" defaultValue="minsu" />`}
        >
          <div className="site-stack site-horizontal-fields">
            <TextField
              label="웹사이트"
              labelPosition="left"
              prefix="https://"
              defaultValue="idenflu.app"
              helperText="프로토콜을 제외한 주소를 입력해주세요."
            />
            <TextField
              label="이메일 계정"
              labelPosition="left"
              suffix="@idenflu.com"
              defaultValue="minsu"
            />
          </div>
        </ExampleFrame>
      </Section>
      <Section
        id="text-field-left-labels"
        numbered={false}
        title="좌측 라벨 폼"
        description="모든 필드에 labelPosition=&quot;left&quot;를 지정하면 라벨과 입력의 시작점이 같습니다. 라벨 열의 기본 너비는 120px이며, 폼에 --ids-field-label-width를 지정하면 모든 필드에 적용됩니다. 화면 너비가 600px 이하이면 라벨이 입력 위로 올라갑니다."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="좌측 라벨 폼 코드" code={sources["text-fields/left-labels"]}>
          <div className="site-horizontal-fields">
            <LeftLabelsExample />
          </div>
        </ExampleFrame>
      </Section>
      <Section
        title="텍스트 정렬"
        description="일반 문장은 왼쪽, 코드와 숫자는 내용의 성격에 맞춰 정렬합니다."
      >
        <ExampleFrame
          language="tsx"
          label="텍스트 정렬 코드"
          code={`<TextField label="왼쪽 정렬" alignment="start" defaultValue="프로젝트 이름" />
<TextField label="가운데 정렬" alignment="center" defaultValue="A-1024" />
<TextField label="오른쪽 정렬" alignment="end" defaultValue="12,500" />`}
        >
          <Grid
            container
            columns={{ xs: 1, md: 3 }}
            gap={24}
            alignItems="start"
            className="site-size-grid"
          >
            <TextField
              label="왼쪽 정렬"
              alignment="start"
              defaultValue="프로젝트 이름"
            />
            <TextField
              label="가운데 정렬"
              alignment="center"
              defaultValue="A-1024"
            />
            <TextField
              label="오른쪽 정렬"
              alignment="end"
              defaultValue="12,500"
            />
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        title="프리픽스와 서픽스"
        description="고정된 주소나 단위는 입력값과 구분하며 제출할 값에는 포함하지 않습니다."
      >
        <ExampleFrame
          language="tsx"
          label="프리픽스와 서픽스 코드"
          code={`<TextField
  label="프로젝트 주소"
  prefix="idenflu.app /"
  defaultValue="idenflu"
  helperText="프로젝트의 짧은 주소를 입력해주세요."
/>
<TextField
  label="너비"
  inputMode="numeric"
  suffix="px"
  defaultValue="100"
  helperText="값의 단위를 오른쪽에 표시합니다."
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
            <TextField
              label="프로젝트 주소"
              prefix="idenflu.app /"
              defaultValue="idenflu"
              helperText="프로젝트의 짧은 주소를 입력해주세요."
            />
            <TextField
              label="너비"
              inputMode="numeric"
              suffix="px"
              defaultValue="100"
              helperText="값의 단위를 오른쪽에 표시합니다."
            />
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        title="아이콘과 입력 보조"
        description="검색 초기화, 이메일 검증, 비밀번호 표시와 글자 수를 직접 확인할 수 있습니다. 사번의 EMP-는 고정 표시이므로 0001처럼 뒤의 번호만 입력하며, 입력값에도 번호만 담깁니다. 뜻이 있는 prefix에는 prefixDecorative를 생략해 스크린 리더에 입력의 설명으로 전달합니다."
      >
        <ExampleFrame
          language="tsx"
          label="아이콘과 입력 보조 코드"
          code={`const [search, setSearch] = useState("");
const [emailError, setEmailError] = useState("");
const [description, setDescription] = useState("");

<TextField
  label="검색"
  type="search"
  value={search}
  onChange={(event) => setSearch(event.target.value)}
  placeholder="컴포넌트 검색"
  prefix={<SearchIcon />}
  prefixDecorative
  clearable
/>
<TextField
  label="이메일"
  type="email"
  prefix={<MailIcon />}
  prefixDecorative
  onBlur={(event) =>
    setEmailError(event.currentTarget.validity.valid ? "" : "올바른 이메일 주소를 입력해주세요.")
  }
  error={emailError || undefined}
/>
<TextField
  label="사번"
  prefix={<><UserIcon style={{ marginInlineEnd: "var(--ids-space-01)" }} />EMP-</>}
  placeholder="0001"
/>
<TextField label="비밀번호" type="password" prefix={<LockIcon />} prefixDecorative />
<TextArea
  label="설명"
  rows={3}
  maxLength={160}
  value={description}
  onChange={(event) => setDescription(event.target.value)}
  helperText={\`\${description.length} / 160\`}
/>`}
        >
          <TextFieldHelpers />
        </ExampleFrame>
        <ExampleSource id="doc-components-text-fields-section-12" code={usage} />
      </Section>
      <Section title="입력 상태">
        <ExampleFrame
          language="tsx"
          label="입력 상태 코드"
          code={`<TextField label="기본 상태" placeholder="내용을 입력해주세요" helperText="입력 전의 기본 상태입니다." />
<TextField label="오류 상태" defaultValue="잘못된 값" error="입력한 내용을 확인해주세요." />
<TextField label="읽기 전용" readOnly defaultValue="IDN-1024" helperText="값을 읽고 복사할 수 있습니다." />
<TextField label="비활성" disabled defaultValue="수정할 수 없음" helperText="현재 사용할 수 없는 항목입니다." />`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <TextField
              label="기본 상태"
              placeholder="내용을 입력해주세요"
              helperText="입력 전의 기본 상태입니다."
            />
            <TextField
              label="오류 상태"
              defaultValue="잘못된 값"
              error="입력한 내용을 확인해주세요."
            />
            <TextField
              label="읽기 전용"
              readOnly
              defaultValue="IDN-1024"
              helperText="값을 읽고 복사할 수 있습니다."
            />
            <TextField
              label="비활성"
              disabled
              defaultValue="수정할 수 없음"
              helperText="현재 사용할 수 없는 항목입니다."
            />
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        title="사이즈"
        description="같은 크기의 TextField와 TextArea는 글자가 시작하는 위치가 같습니다. TextArea의 높이는 rows로 정하고, autoHeight를 지정하면 내용에 맞춥니다."
      >
        <ExampleFrame
          language="tsx"
          label="텍스트 입력 크기 코드"
          code={`{(["sm", "md", "lg"] as const).map((size) => (
  <Box key={size} display="grid" gap="var(--ids-space-04)">
    <TextField size={size} label={\`\${size.toUpperCase()} 텍스트 입력\`} defaultValue="Idenflu UI" />
    <TextArea size={size} label={\`\${size.toUpperCase()} 여러 줄 입력\`} defaultValue="디자인 시스템" />
  </Box>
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
              <Box key={size} display="grid" gap="var(--ids-space-04)">
                <TextField
                  size={size}
                  label={`${size.toUpperCase()} 텍스트 입력`}
                  defaultValue="Idenflu UI"
                />
                <TextArea
                  size={size}
                  label={`${size.toUpperCase()} 여러 줄 입력`}
                  defaultValue="디자인 시스템"
                />
              </Box>
            ))}
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        id="text-area-auto-height"
        numbered={false}
        title="내용에 맞춘 높이"
        description="autoHeight를 지정하면 입력한 내용만큼 높이가 늘고 줄어듭니다. rows는 처음 높이, maxRows는 늘어날 최대 줄 수입니다. 여러 줄을 입력해 확인하세요."
      >
        <ExampleFrame language="tsx" label="내용에 맞춘 높이 코드" code={sources["text-fields/auto-height"]}>
          <AutoHeightExample />
        </ExampleFrame>
      </Section>
      <TextFieldVariantDemo />
      <HiddenLabelDemos />
      <APIReference />
    </>
  );
}

export const usage = `import { TextField } from '@idenflu/idf-ui-react';
import { UserIcon, SearchIcon } from '@idenflu/idf-ui-react/icons';

<TextField
  label="이름"
  required prefix={<UserIcon />} prefixDecorative
  placeholder="이름을 입력해주세요"
/>
<TextField
  label={<>회사명 <span className="form-pattern-optional">선택</span></>}
  placeholder="회사명을 입력해주세요"
/>
<TextField label="웹사이트" labelPosition="left"
           prefix="https://" defaultValue="idenflu.app" />
<TextField label="프로젝트 검색" hideLabel type="search"
           placeholder="프로젝트 검색" prefix={<SearchIcon />} prefixDecorative />`;
