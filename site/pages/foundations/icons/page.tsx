import { RelatedLinks } from "../foundation-parts";
import * as React from "react";
import { Button, Dialog, EmptyState, Segmented, TextField } from "@idenflu/idf-ui-react";
import { Icon } from "@idenflu/idf-ui-react/icons/dynamic";
import { iconNames, type IconName } from "@idenflu/idf-ui-react/icons/names";
import { Section } from "../../../components/Section";
import { useLeavingValue } from "../../../leaving-value";
import { CodeContent } from "../../../usage-example";
import { IconDemos } from "./demos";
import {
  allIconsCategory,
  catalogItem,
  iconExample,
  filterIcons,
  iconCategoriesOf,
  iconCategoryLabels,
  iconDescriptions,
  supportsFill,
} from "./icon-catalog";

const iconUsage = `import { useState } from 'react';
import { Chip, Button, IconButton, TextField } from '@idenflu/idf-ui-react';
import {
  BellIcon,
  BookmarkFillIcon,
  BookmarkIcon,
  CircleDotIcon,
  ColumnsIcon,
  ExcelIcon,
  PinIcon,
  PinOffIcon,
  SaveIcon,
  SearchIcon,
  ShieldCheckIcon,
  ShieldOffIcon,
  StarIcon,
  UserPlusIcon,
  XCircleIcon,
} from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

export function IconExample() {
  const [pinned, setPinned] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  return <>
    <Button><SaveIcon />저장</Button>
    <Button variant="outline"><ExcelIcon />Excel 내보내기</Button>
    <IconButton label="알림"><BellIcon /></IconButton>
    <IconButton label={pinned ? '고정 해제' : '상단에 고정'}
      onClick={() => setPinned(value => !value)}>
      {pinned ? <PinOffIcon /> : <PinIcon />}
    </IconButton>
    <Button variant="outline"><UserPlusIcon />멤버 초대</Button>
    <Chip><StarIcon />소유자</Chip>
    <Chip color="success"><ShieldCheckIcon />접근 허용</Chip>
    <Chip color="danger"><ShieldOffIcon />접근 거부</Chip>
    <Chip color="info"><CircleDotIcon />진행 중</Chip>
    <Chip color="danger" variant="fill"><XCircleIcon />오류</Chip>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <ColumnsIcon size={20} />
      <span>표시 열</span>
    </div>
    <Button variant="outline" color="secondary" aria-pressed={bookmarked}
      onClick={() => setBookmarked(value => !value)}>
      {bookmarked ? <BookmarkFillIcon /> : <BookmarkIcon />}북마크
    </Button>
    <TextField label="프로젝트 검색" prefix={<SearchIcon />} prefixDecorative />
  </>;
}`;

const componentIcons = iconNames.map(catalogItem);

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

const dynamicIconExample = `import { Icon } from '@idenflu/idf-ui-react/icons/dynamic';
import { iconNames, type IconName } from '@idenflu/idf-ui-react/icons/names';
import '@idenflu/idf-ui-react/styles.css';

// 서버에서 받은 이름은 목록에서 확인하고, 없으면 앱이 정한 기본 아이콘을 사용합니다.
const toIconName = (value: string): IconName =>
  iconNames.find(name => name === value) ?? 'folder';

const savedMenus = [
  { id: 'stock', label: '재고', icon: 'warehouse' },
  { id: 'legacy', label: '이전 메뉴', icon: 'add' },
];

export function ServerMenu() {
  return (
    <ul>
      {savedMenus.map(menu => (
        <li key={menu.id}><Icon name={toIconName(menu.icon)} /> {menu.label}</li>
      ))}
    </ul>
  );
}`;

const iconNamesExample = `import { iconNames, type IconName } from '@idenflu/idf-ui-react/icons/names';

// 도형과 React 없이 저장한 이름만 확인합니다. 서버 코드에서도 사용할 수 있습니다.
export const isIconName = (value: string): value is IconName =>
  iconNames.some(name => name === value);

export const unknownIcons = (saved: readonly string[]) =>
  saved.filter(value => !isIconName(value));`;

const iconPickerExample = `import { useState } from 'react';
import { IconButton, TextField } from '@idenflu/idf-ui-react';
import { Icon } from '@idenflu/idf-ui-react/icons/dynamic';
import { iconNames, type IconName } from '@idenflu/idf-ui-react/icons/names';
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
  const [selected, setSelected] = React.useState<IconName | null>(null);
  // Fill shows only the names with a Fill drawing, so no card falls back to the outline.
  const listed = form === "fill" ? componentIcons.filter((item) => supportsFill(item.name)) : componentIcons;
  const visible = filterIcons(listed, category, query);
  const chosen = useLeavingValue(componentIcons.find((item) => item.name === selected));
  const chosenDescription = chosen && iconDescriptions[chosen.name];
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
                <Icon name={chosen.name} size={Number(size)} />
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
              code={iconExample(chosen, Number(size), form)}
            />
          </div>
        )}
      </Dialog>
      {visible.length ? (
        <ul className="site-icons">
          {visible.map(({ name, component, fillComponent }) => (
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
                  <Icon name={name} size={Number(size)} />
                )}
                <span>{name}</span>
                <small>{form === "fill" ? fillComponent : component}</small>
                {iconDescriptions[name] && (
                  <small>{iconDescriptions[name]?.label}</small>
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
        description="아이콘이 정해져 있으면 개별 컴포넌트를 가져옵니다. 이름을 실행 중에 고를 때만 /icons/dynamic의 Icon을 사용합니다."
      >
        <h3>아이콘 컴포넌트</h3>
        <CodeContent code={iconUsage} label="아이콘 사용 예시 코드" />
        <h3>크기와 접근 가능한 이름</h3>
        <p>크기를 지정하지 않으면 상위 컴포넌트의 크기 규칙을 따르며 기본값은 16px입니다. 아이콘만으로 뜻을 전달하면 label을 지정합니다. 장식용 아이콘은 label을 생략하고 아이콘 버튼에는 버튼 이름을 지정합니다.</p>
        <CodeContent code={componentIconExample} label="개별 아이콘 컴포넌트 예시 코드" />
        <h3>이름을 실행 중에 고르는 Icon</h3>
        <p>목록에 없는 이름과 빈 문자열은 크기와 label만 유지하고 도형을 그리지 않습니다. 저장된 이름을 먼저 확인하고 기본 아이콘을 정하세요. 실행 중 Fill을 지원하지 않는 아이콘에 fill을 지정하면 Outline으로 표시합니다.</p>
        <CodeContent code={dynamicIconExample} label="동적 Icon 예시 코드" />
        <h3>아이콘 이름 목록</h3>
        <p>
          저장한 이름을 확인하거나 선택 화면을 만들 때는 <code>/icons/names</code>의 <code>iconNames</code>를, Fill을 지원하는 이름만 필요하면{" "}
          <code>fillIconNames</code>를 가져옵니다. 이 경로에는 도형과 React 코드가 없습니다.
        </p>
        <CodeContent code={iconNamesExample} label="저장한 이름 확인 예시 코드" />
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
