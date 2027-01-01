import { ExampleSource } from "../../../components/ExampleSource";
import completeExamples from "../../../dist/complete-examples.json";
import { NumberFieldAPIReference } from "./api-reference";
import { TemporalFieldFormExample } from "../../../temporal-field-form-example";
import { NumberBindingExample } from "./binding-example";
import { NumberFieldPlaygroundDemos } from "./playground-demo";
import { NumberFieldVariantDemo } from "./variant-demo";
import * as React from "react";
import { Grid, NumberField, Switch } from "@idenflu/idf-ui-react";
import { UserIcon, CalendarIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { sizes } from "../control-sizes";

export function NumberDemos() {
  const [selectAll, setSelectAll] = React.useState(true);
  return (
    <>
      <Section
        title="입력 형식"
        description="정수와 소수의 허용 자릿수를 구분합니다. 입력 후 포커스를 옮기면 형식을 확인합니다."
      >
        <ExampleFrame
          language="tsx"
          label="입력 형식 코드"
          code={`<NumberField
  label="정수만 입력"
  defaultValue="12"
  min="0"
  max="100"
  unit="개"
  helperText="0부터 100까지 정수로 입력합니다."
/>
<NumberField
  label="소수 입력"
  defaultValue="12.5"
  decimals={2}
  step="0.01"
  unit="시간"
  helperText="소수점 두 자리까지 입력할 수 있습니다."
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
            <NumberField
              label="정수만 입력"
              defaultValue="12"
              min="0"
              max="100"
              unit="개"
              helperText="0부터 100까지 정수로 입력합니다."
            />
            <NumberField
              label="소수 입력"
              defaultValue="12.5"
              decimals={2}
              step="0.01"
              unit="시간"
              helperText="소수점 두 자리까지 입력할 수 있습니다."
            />
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        id="number-usage"
        numbered={false}
        title="사용 기준"
        description="계산하거나 범위를 검증할 숫자는 NumberField로 입력합니다. 형식만 숫자인 값과 몇 개로 정해진 값은 다른 컴포넌트가 적합합니다."
      >
        <ul className="site-stack">
          <li>NumberField는 수량·금액·비율처럼 크기를 비교하거나 증감하는 값에 사용합니다. 값은 문자열 또는 null로 주고받아 큰 수와 소수의 정밀도를 유지합니다.</li>
          <li>증감 버튼을 누르고 있으면 방향키를 누르고 있을 때처럼 단계마다 onValueChange를 호출하며, 오래 누르면 초당 20번까지 빨라집니다. 값이 바뀔 때마다 서버에 요청하는 화면은 요청을 모아 보내거나 마지막 값만 보냅니다.</li>
          <li>증감 버튼에서 Enter나 Space를 눌러 최댓값이나 최솟값에 도달하면 포커스가 입력칸으로 돌아옵니다. 위·아래 방향키로 값을 계속 조정할 수 있습니다.</li>
          <li>전화번호·우편번호·코드처럼 계산하지 않는 숫자 문자열은 TextField를 사용합니다. 앞자리 0과 구분 기호를 입력한 그대로 유지합니다.</li>
          <li>정확한 값보다 범위 안의 대략적인 위치를 끌어서 조정할 때는 Slider를 사용합니다.</li>
          <li>인원 1~5명처럼 고를 수 있는 숫자가 몇 개로 정해져 있으면 Select나 Segmented로 제공합니다.</li>
        </ul>
      </Section>
      <NumberFieldPlaygroundDemos />
      <Section
        title="천 단위 구분"
        description="입력하는 동안 쉼표를 세 자리마다 다시 맞추고 커서는 입력하던 자리에 둡니다. 끝에 0을 더하거나 가운데 숫자를 지워 확인하세요."
      >
        <ExampleFrame
          language="tsx"
          label="천 단위 구분 코드"
          code={`<NumberField label="금액" defaultValue="12500" grouping step="1000" unit="원" />
<NumberField label="소수 금액" defaultValue="12500.5" grouping decimals={2} step="0.5" unit="원" />`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <NumberField
              label="금액"
              defaultValue="12500"
              grouping
              step="1000"
              unit="원"
            />
            <NumberField
              label="소수 금액"
              defaultValue="12500.5"
              grouping
              decimals={2}
              step="0.5"
              unit="원"
            />
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        title="정렬과 앞뒤 콘텐츠"
        description="alignment로 숫자를 정렬하고, prefix와 suffix로 입력값 앞뒤에 아이콘이나 텍스트를 표시합니다."
      >
        <ExampleFrame
          language="tsx"
          label="정렬과 앞뒤 콘텐츠 코드"
          code={`<NumberField
  label="참여 인원"
  alignment="start"
  prefix={<UserIcon />}
  defaultValue="8"
  min="0"
  max="100"
  unit="명"
/>
<NumberField
  label="작업 기간"
  alignment="center"
  prefix={<CalendarIcon />}
  defaultValue="3"
  min="0"
  step="0.5"
  decimals={1}
  suffix="일"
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
            <NumberField
              label="참여 인원"
              alignment="start"
              prefix={<UserIcon />}
              defaultValue="8"
              min="0"
              max="100"
              unit="명"
              helperText="참여할 인원을 입력해주세요."
            />
            <NumberField
              label="작업 기간"
              alignment="center"
              prefix={<CalendarIcon />}
              defaultValue="3"
              min="0"
              step="0.5"
              decimals={1}
              suffix="일"
              helperText="0.5일 단위로 조정할 수 있습니다."
            />
          </Grid>
        </ExampleFrame>
      </Section>
      <Section title="좌측 라벨">
        <ExampleFrame
          language="tsx"
          label="좌측 라벨 숫자 입력 코드"
          code={`<NumberField
  label="월간 한도"
  labelPosition="left"
  defaultValue="50000"
  grouping
  unit="원"
  helperText="한 달에 사용할 수 있는 최대 금액입니다."
/>
<NumberField label="월간 사용량" labelPosition="left" defaultValue="20000" grouping unit="원" />`}
        >
          <div className="site-stack site-horizontal-fields">
            <NumberField
              label="월간 한도"
              labelPosition="left"
              defaultValue="50000"
              grouping
              unit="원"
              helperText="한 달에 사용할 수 있는 최대 금액입니다."
            />
            <NumberField
              label="월간 사용량"
              labelPosition="left"
              defaultValue="20000"
              grouping
              unit="원"
            />
          </div>
        </ExampleFrame>
      </Section>
      <Section
        title="증감 단위"
        description="증감 버튼을 짧게 누르면 step만큼 한 번, 누르고 있으면 0.4초 뒤부터 계속 바뀌며 오래 누를수록 빨라집니다. 손을 떼거나 포인터가 버튼을 벗어나면 그때의 값에서 멈춥니다."
      >
        <ExampleFrame
          language="tsx"
          label="증감 단위 코드"
          code={`<NumberField label="1 단위" defaultValue="8" step="1" />
<NumberField label="10 단위" defaultValue="20" step="10" />
<NumberField label="0.1 단위" defaultValue="1.2" decimals={1} step="0.1" />
<NumberField label="0.5 단위" defaultValue="2.5" decimals={1} step="0.5" />`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <NumberField label="1 단위" defaultValue="8" step="1" />
            <NumberField label="10 단위" defaultValue="20" step="10" />
            <NumberField
              label="0.1 단위"
              defaultValue="1.2"
              decimals={1}
              step="0.1"
            />
            <NumberField
              label="0.5 단위"
              defaultValue="2.5"
              decimals={1}
              step="0.5"
            />
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        title="포커스 동작"
        description="기본 커서 이동과 첫 포커스에서 값 전체를 선택하는 동작을 비교합니다."
      >
        <ExampleFrame
          language="tsx"
          label="포커스 동작 코드"
          code={`<NumberField label="기본 동작" defaultValue="12500" grouping />
<NumberField label="전체 선택 옵션" defaultValue="12500" grouping selectOnFocus />`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <NumberField label="기본 동작" defaultValue="12500" grouping />
            <NumberField
              label="전체 선택 옵션"
              defaultValue="12500"
              grouping
              selectOnFocus={selectAll}
            />
          </Grid>
          <Switch
            label="포커스 시 전체 선택"
            checked={selectAll}
            onChange={(event) => setSelectAll(event.target.checked)}
          />
        </ExampleFrame>
      </Section>
      <Section title="범위와 상태">
        <ExampleFrame
          language="tsx"
          label="범위와 상태 코드"
          code={`<NumberField
  label="최소·최대 범위"
  defaultValue="5"
  min="0"
  max="5"
  unit="명"
  helperText="0~5명, 최댓값에서 증가 버튼이 비활성화됩니다."
/>
<NumberField label="수량" required />
<NumberField label="읽기 전용" defaultValue="12.5" decimals={1} readOnly />
<NumberField label="비활성" defaultValue="0" disabled />`}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <NumberField
              label="최소·최대 범위"
              defaultValue="5"
              min="0"
              max="5"
              unit="명"
              helperText="0~5명, 최댓값에서 증가 버튼이 비활성화됩니다."
            />
            <NumberField
              label="수량"
              required
              helperText="값을 비운 뒤 포커스를 옮겨 검증을 확인하세요."
            />
            <NumberField
              label="읽기 전용"
              defaultValue="12.5"
              decimals={1}
              readOnly
            />
            <NumberField label="비활성" defaultValue="0" disabled />
          </Grid>
        </ExampleFrame>
      </Section>
      <Section title="사이즈">
        <ExampleFrame
          language="tsx"
          label="숫자 입력 크기 코드"
          code={`{(["sm", "md", "lg"] as const).map((size) => (
  <NumberField key={size} size={size} label={\`\${size.toUpperCase()} 숫자 입력\`} defaultValue="10" unit="개" />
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
              <NumberField
                key={size}
                size={size}
                label={`${size.toUpperCase()} 숫자 입력`}
                defaultValue="10"
                unit="개"
              />
            ))}
          </Grid>
        </ExampleFrame>
      </Section>
      <NumberFieldVariantDemo />
      <Section
        id="number-binding"
        title="값 바인딩과 폼 제출"
        description="쉼표가 있는 표시값, 확정된 문자열, 실제 제출값을 비교합니다. 임시 입력까지 초기화하는 방법도 예제 코드에 포함합니다."
      >
        <ExampleSource
          id="doc-components-number-fields-section-15"
          code={completeExamples["components/number-fields"]}
          title="값 바인딩과 폼 제출 전체 TSX"
        >
          <NumberBindingExample />
        </ExampleSource>
      </Section>
      <TemporalFieldFormExample kind="number" />
      <NumberFieldAPIReference />
    </>
  );
}
