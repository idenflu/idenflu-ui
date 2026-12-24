import { RelatedLinks } from "../foundation-parts";
import * as React from "react";
import { Button, Dialog, EmptyState, Icon, Segmented, TextField, type IconName } from "@idenflu/idf-ui-react";
import * as generatedIcons from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../components/Section";
import { useLeavingValue } from "../../../leaving-value";
import { CodeContent } from "../../../usage-example";
import spriteIcons from "../../../dist/sprite-icons.json";
import { IconDemos } from "./demos";
import {
  allIconsCategory,
  filterIcons,
  iconCategoriesOf,
  iconCategoryLabels,
  iconDescriptions,
  supportsFill,
} from "./icon-catalog";

const iconUsage = `import { useState } from 'react';
import { Chip, Button, Icon, IconButton, TextField } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function IconExample() {
  const [pinned, setPinned] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  return <>
    <Button><Icon name="save" />저장</Button>
    <Button variant="outline"><Icon name="excel" />Excel 내보내기</Button>
    <IconButton label="알림"><Icon name="bell" /></IconButton>
    <IconButton label={pinned ? '고정 해제' : '상단에 고정'}
      onClick={() => setPinned(value => !value)}>
      <Icon name={pinned ? 'pin-off' : 'pin'} />
    </IconButton>
    <Button variant="outline"><Icon name="user-plus" />멤버 초대</Button>
    <Chip><Icon name="star" />소유자</Chip>
    <Chip color="success"><Icon name="shield-check" />접근 허용</Chip>
    <Chip color="danger"><Icon name="shield-off" />접근 거부</Chip>
    <Chip color="info"><Icon name="circle-dot" />진행 중</Chip>
    <Chip color="danger" variant="fill"><Icon name="x-circle" />오류</Chip>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Icon name="columns" size={20} />
      <span>표시 열</span>
    </div>
    <Button variant="outline" color="secondary" aria-pressed={bookmarked}
      onClick={() => setBookmarked(value => !value)}>
      <Icon name="bookmark" variant={bookmarked ? 'fill' : 'outline'} />북마크
    </Button>
    <TextField label="프로젝트 검색" prefix={<Icon name="search" />} prefixDecorative />
  </>;
}`;

const componentIcons = spriteIcons.map((name) => {
  const component =
    name
      .split("-")
      .map((part) => part[0].toUpperCase() + part.slice(1))
      .join("") + "Icon";
  return {
    name,
    component,
    IconComponent: generatedIcons[component as keyof typeof generatedIcons],
  };
});
const componentIconExample = `import { Button, IconButton } from '@idenflu/idf-ui-react';
import { SaveIcon, BellIcon, BookmarkIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

export function IconExample() {
  return <>
    <Button><SaveIcon />저장</Button>
    <IconButton label="알림"><BellIcon /></IconButton>
    <BookmarkIcon size={20} label="저장됨" />
  </>;
}`;

const iconPickerExample = `import { useState } from 'react';
import { Icon, IconButton, TextField, iconNames, type IconName } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function IconPicker({ savedIcon }: { savedIcon?: string }) {
  const [query, setQuery] = useState('');
  // 저장한 이름이 목록에 없으면 기본 아이콘을 사용합니다.
  const [selected, setSelected] = useState<IconName>(
    () => iconNames.find(name => name === savedIcon) ?? 'folder',
  );
  const visible = iconNames.filter(name => name.includes(query.trim().toLowerCase()));

  return <>
    <TextField type="search" label="아이콘 검색" placeholder="영문 이름"
      value={query} onChange={event => setQuery(event.target.value)} />
    <div role="group" aria-label="아이콘 선택" style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
      {visible.map(name => (
        <IconButton key={name} label={name} aria-pressed={selected === name}
          onClick={() => setSelected(name)}>
          <Icon name={name} />
        </IconButton>
      ))}
    </div>
    <p role="status">{visible.length ? \`선택한 아이콘: \${selected}\` : '검색 결과가 없습니다.'}</p>
  </>;
}`;

function FoundationIcons() {
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState(allIconsCategory);
  const [size, setSize] = React.useState("24");
  const [form, setForm] = React.useState<"outline" | "fill">("outline");
  const [selected, setSelected] = React.useState<string | null>(null);
  // Fill shows only the names with a Fill drawing, so no card falls back to the outline.
  const listed = form === "fill" ? componentIcons.filter((item) => supportsFill(item.name)) : componentIcons;
  const visible = filterIcons(listed, category, query);
  const chosen = useLeavingValue(componentIcons.find((item) => item.name === selected));
  const chosenDescription = chosen && iconDescriptions[chosen.name as IconName];
  return (
    <div className="site-icon-browser">
      <div className="site-icon-toolbar">
        <TextField
          type="search"
          label="아이콘 검색"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="이름, 컴포넌트, 분류 또는 한글 이름·용도 검색"
        />
        <Segmented
          label="목록 아이콘 크기"
          value={size}
          onValueChange={setSize}
          options={[14, 16, 20, 24, 32].map((value) => ({
            value: String(value),
            label: `${value}px`,
          }))}
        />
        <Segmented
          label="아이콘 형태"
          value={form}
          onValueChange={(value) => setForm(value === "fill" ? "fill" : "outline")}
          options={[
            { value: "outline", label: "Outline" },
            { value: "fill", label: "Fill" },
          ]}
        />
      </div>
      <div
        className="site-icon-filters"
        role="group"
        aria-label="아이콘 분류"
      >
        {[allIconsCategory, ...iconCategoryLabels].map((label) => {
          const current = category === label;
          return (
            <Button
              key={label}
              size="sm"
              variant="outline"
              color="secondary"
              aria-pressed={current}
              onClick={() => setCategory(label)}
            >
              {label}
            </Button>
          );
        })}
      </div>
      <p className="component-helper" role="status">
        {form === "fill" ? `Fill 지원 ${listed.length}개` : `전체 ${listed.length}개`} 중 {visible.length}개 · 아이콘을 선택하면
        사용 코드를 확인할 수 있습니다.
      </p>
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        closeOnBackdrop
        aria-label="아이콘 사용 코드"
        className="site-icon-dialog"
      >
        {chosen && (
          <div className="site-icon-detail">
            <div className="site-row">
              {supportsFill(chosen.name) ? (
                <span className="site-icon-variant-pair" role="group" aria-label={`${chosen.name} Outline과 Fill 비교`}>
                  <Icon name={chosen.name} size={Number(size)} />
                  <Icon name={chosen.name} variant="fill" size={Number(size)} />
                </span>
              ) : (
                <Icon name={chosen.name as IconName} size={Number(size)} />
              )}
              <strong>{chosen.name}</strong>
              {chosenDescription && <span>{chosenDescription.label}</span>}
              <Button
                size="sm"
                variant="outline"
                onClick={() => setSelected(null)}
              >
                선택 닫기
              </Button>
            </div>
            <p className="site-caption">
              분류: {iconCategoriesOf(chosen.name).join(", ")} · 형태:{" "}
              {supportsFill(chosen.name) ? "Outline, Fill" : "Outline"}
            </p>
            <CodeContent
              key={chosen.name}
              code={`import { Icon } from '@idenflu/idf-ui-react';\nimport { ${chosen.component} } from '@idenflu/idf-ui-react/icons';\n\n<${chosen.component} size={${size}} />\n// name으로 사용\n<Icon name="${chosen.name}" size={${size}} />${supportsFill(chosen.name) ? `\n// 선택하거나 강조할 때\n<Icon name="${chosen.name}" variant="fill" size={${size}} />` : ""}${chosenDescription ? `\n// 아이콘만으로 의미를 전달할 때\n<${chosen.component} size={${size}} label="${chosenDescription.label}" />` : ""}`}
            />
          </div>
        )}
      </Dialog>
      {visible.length ? (
        <ul className="site-icons">
          {visible.map(({ name, component }) => (
            <li key={name}>
              <button
                type="button"
                className="site-icon-card"
                aria-label={`${name} 사용 코드`}
                aria-pressed={selected === name}
                onClick={() => setSelected(name)}
              >
                {form === "fill" && supportsFill(name) ? (
                  <Icon name={name} variant="fill" size={Number(size)} />
                ) : (
                  <Icon name={name as IconName} size={Number(size)} />
                )}
                <span>{name}</span>
                <small>{component}</small>
                {iconDescriptions[name as IconName] && (
                  <small>{iconDescriptions[name as IconName]?.label}</small>
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          className="site-icon-empty"
          size="sm"
          titleAs="p"
          title="검색 결과가 없습니다."
          description="다른 이름이나 분류로 검색해 보세요."
          actions={
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                setCategory("전체");
                setForm("outline");
              }}
            >
              검색 초기화
            </Button>
          }
        />
      )}
    </div>
  );
}
export function IconsPage() {
  return (
    <>
      <Section
        title="아이콘 목록"
        description="영문 이름, 컴포넌트 이름 또는 북마크·경고·지게차 같은 한글 이름과 용도로 찾아보세요. 설비와 물류에 함께 쓰는 아이콘은 두 분류에서 모두 표시하고, 전체 목록에서는 한 번만 표시합니다. 형태를 Fill로 바꾸면 Fill 도형을 제공하는 22종만 표시합니다."
      >
        <FoundationIcons />
      </Section>
      <IconDemos />
      <Section
        title="React 사용 예시"
        description="name 기반 Icon과 개별 아이콘 컴포넌트를 사용할 수 있습니다. Fill 형태는 Icon의 variant로 선택합니다."
      >
        <h3>Icon</h3>
        <CodeContent code={iconUsage} label="Icon 사용 예시 코드" />
        <h3>개별 아이콘 컴포넌트</h3>
        <CodeContent code={componentIconExample} label="개별 아이콘 컴포넌트 예시 코드" />
        <h3>아이콘 이름 목록</h3>
        <p>
          아이콘 선택 화면처럼 전체 목록이 필요하면 <code>iconNames</code>를, Fill을 지원하는 이름만 필요하면{" "}
          <code>fillIconNames</code>를 사용합니다. 저장한 이름은 목록에서 찾아 지원 여부를 확인합니다.
        </p>
        <CodeContent code={iconPickerExample} label="아이콘 이름 목록 예시 코드" />
      </Section>
      <Section id="icons-related" title="관련 기준">
        <RelatedLinks items={[
          { href: "#/foundations/sizes", title: "Sizes", text: "버튼 높이와 아이콘 크기를 비교합니다." },
          { href: "#/foundations/states", title: "Interaction states", text: "아이콘 버튼의 상태를 구분합니다." },
          { href: "#/foundations/tokens?section=token-web-react-text", title: "Design Tokens", text: "아이콘이 따르는 글자색을 확인합니다." },
        ]} />
      </Section>
    </>
  );
}
