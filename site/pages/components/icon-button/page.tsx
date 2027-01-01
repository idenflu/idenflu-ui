import * as React from 'react';
import { Button, IconButton } from '@idenflu/idf-ui-react';
import { PlusIcon, SettingsIcon, BookmarkFillIcon, BookmarkIcon, RotateIcon, InfoIcon, TrashIcon } from '@idenflu/idf-ui-react/icons';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { ExampleSource } from '../../../components/ExampleSource';
import { IconButtonKeyboardReference, IconButtonReference } from './api-reference';
import { IconButtonPlaygroundDemos } from './playground-demo';

export function IconButtonDemos() {
  const [bookmarked, setBookmarked] = React.useState(false);
  const [details, setDetails] = React.useState(false);
  const [feedback, setFeedback] = React.useState('아이콘에 포인터를 올리거나 Tab으로 이동해 툴팁을 확인하세요.');
  const bookmarkRef = React.useRef<HTMLButtonElement>(null);
  const detailsId = React.useId();

  return <>
    <Section id="icon-button-sizes" title="아이콘 전용 버튼" description="label은 버튼의 접근 가능한 이름입니다. tooltip만 추가하면 label을 툴팁으로 보여 주고, 다른 안내가 필요하면 tooltip에 내용을 지정합니다. 위치와 표시·숨김 지연도 설정할 수 있습니다.">
      <ExampleFrame layout="center" language="tsx" label="아이콘 전용 버튼 예제 코드" code={sizeCode}>
        <div className="site-convenience-icon-sizes">{(['sm', 'md', 'lg'] as const).map(size => <div key={size} className="site-convenience-icon-sample">
          <IconButton label={`${size.toUpperCase()} 설정`} tooltip size={size} onClick={() => setFeedback(`${size.toUpperCase()} 설정 버튼을 눌렀습니다.`)}><SettingsIcon /></IconButton>
          <span className="site-caption">{size.toUpperCase()}</span>
        </div>)}</div>
        <div className="site-row">{(['top', 'bottom', 'left', 'right'] as const).map(placement => <IconButton key={placement} tooltipPlacement={placement} label={`${placement} 설정`} tooltip><SettingsIcon /></IconButton>)}</div>
        <div className="site-row">
          <IconButton label="지연 툴팁 설정" tooltip="표시 500ms, 숨김 300ms" tooltipPlacement="bottom"
            tooltipEnterDelay={500} tooltipLeaveDelay={300}><SettingsIcon /></IconButton>
        </div>
        <p role="status" className="component-helper">{feedback}</p>
      </ExampleFrame>
    </Section>
    <Section id="icon-button-usage-guide" numbered={false} title="사용 기준" description="공간이 좁은 도구 모음이나 표의 행 동작처럼 아이콘만으로 의미가 전달되는 반복 동작에 IconButton을 사용합니다.">
      <ul>
        <li>label은 화면에 보이지 않는 버튼 이름입니다. 동작이 드러나는 짧은 이름을 지정하고, tooltip을 추가해 같은 문구를 툴팁으로 보여 줍니다. label을 바꾸면 툴팁도 함께 바뀝니다.</li>
        <li>아이콘만 표시하는 동작에는 툴팁 유무와 관계없이 IconButton을, 글자가 있는 동작에는 <a className="foundation-token-link" href="#/components/buttons?section=button-icons-title">Button</a>을, 주소가 있는 화면 이동에는 <a className="foundation-token-link" href="#/components/buttons?section=button-link-title">ButtonLink</a>를 사용합니다.</li>
        <li>tooltip에 true를 전달하면 label을 표시합니다. 이전에는 true가 무시됐으므로 불리언 조건식을 전달하던 코드는 참일 때 툴팁이 필요한지 확인합니다.</li>
        <li>아이콘만으로 뜻이 분명하지 않거나 화면의 주요 동작이라면 글자가 있는 Button을 사용합니다.</li>
        <li>버튼 없이 보조 설명만 필요한 요소에는 Tooltip을 직접 사용합니다.</li>
      </ul>
    </Section>
    <IconButtonPlaygroundDemos />
    <Section id="icon-button-appearance" numbered={false} title="외형" description="variant와 color는 Button과 같은 값을 사용합니다. 기본값은 배경이 없는 ghost와 secondary입니다. 옆의 버튼보다 눈에 띄어야 하지만 화면의 주요 동작은 아니라면 옅은 배경의 soft를 사용합니다. secondary의 soft는 default와 모양이 같습니다. 선택된 행처럼 --ids-surface-selected를 칠한 영역에서는 outline을 사용합니다.">
      <ExampleFrame layout="center" language="tsx" label="아이콘 버튼 외형 예제 코드" code={appearanceCode}>
        {appearances.map(({ color, label, icon: ActionIcon }) => <div key={color} className="site-row" data-icon-button-color={color}>
          {(['default', 'soft', 'outline', 'ghost'] as const).map(variant => <IconButton key={variant} variant={variant} color={color} label={`${label} ${variant}`} tooltip={variant}><ActionIcon /></IconButton>)}
        </div>)}
      </ExampleFrame>
    </Section>
    <Section id="icon-button-states" title="툴팁과 선택 상태" description="북마크를 저장하면 아이콘이 Fill로 채워지고 해제하거나 초기화하면 Outline으로 돌아옵니다. 자세히 보기를 펼칠 수 있습니다. 비활성 버튼과 ref로 포커스를 이동하는 동작도 확인할 수 있습니다.">
      <ExampleSource layout="center" id="icon-button-bookmark-example" title="접근 가능한 북마크와 도구 버튼" code={iconButtonCode}>
        <div className="site-row">
          <IconButton ref={bookmarkRef} label="북마크" variant="outline" aria-pressed={bookmarked} onClick={() => setBookmarked(value => !value)}>{bookmarked ? <BookmarkFillIcon /> : <BookmarkIcon />}</IconButton>
          <IconButton label="북마크 초기화" tooltip={<span>저장한 북마크를 해제합니다.</span>} onClick={() => setBookmarked(false)}><RotateIcon /></IconButton>
          <IconButton label="자세히 보기" aria-expanded={details} aria-controls={detailsId} onClick={() => setDetails(value => !value)}><InfoIcon /></IconButton>
          <IconButton label="삭제할 항목 없음" disabled><TrashIcon /></IconButton>
          <Button variant="outline" onClick={() => bookmarkRef.current?.focus()}>북마크로 포커스</Button>
        </div>
        <p role="status" className="component-helper">{bookmarked ? '북마크 저장됨' : '북마크 해제됨'}</p>
        <p id={detailsId} hidden={!details} className="component-helper">북마크로 자주 찾는 항목을 저장합니다. 아이콘 모양과 aria-pressed를 함께 갱신합니다.</p>
      </ExampleSource>
    </Section>
    <IconButtonReference />
    <IconButtonKeyboardReference />
  </>;
}

const appearances = [
  { color: 'primary', label: '추가', icon: PlusIcon },
  { color: 'secondary', label: '설정', icon: SettingsIcon },
  { color: 'danger', label: '삭제', icon: TrashIcon },
] as const;

const appearanceCode = `import { IconButton } from '@idenflu/idf-ui-react';
import { PlusIcon } from '@idenflu/idf-ui-react/icons';

export function IconButtonVariants() {
  return <>
    <IconButton variant="default" color="primary" label="추가"><PlusIcon /></IconButton>
    <IconButton variant="soft" color="primary" label="추가"><PlusIcon /></IconButton>
    <IconButton variant="outline" color="primary" label="추가"><PlusIcon /></IconButton>
    <IconButton color="primary" label="추가"><PlusIcon /></IconButton>
  </>;
}`;

const sizeCode = `import { IconButton } from '@idenflu/idf-ui-react';
import { SettingsIcon } from '@idenflu/idf-ui-react/icons';

export function IconButtonToolbar() {
  return <>
    {(['sm', 'md', 'lg'] as const).map(size => (
      <IconButton key={size} size={size} label={\`\${size.toUpperCase()} 설정\`} tooltip>
        <SettingsIcon />
      </IconButton>
    ))}
    {(['top', 'bottom', 'left', 'right'] as const).map(placement => (
      <IconButton key={placement} tooltipPlacement={placement} label={\`\${placement} 설정\`} tooltip>
        <SettingsIcon />
      </IconButton>
    ))}
    {/* label과 다른 툴팁은 버튼의 접근 가능한 설명으로도 전달합니다. */}
    {/* 포인터가 들어오면 500ms 뒤에 표시하고, 떠나면 300ms 뒤에 숨깁니다. 키보드 포커스에서는 바로 표시합니다. */}
    <IconButton label="지연 툴팁 설정" tooltip="표시 500ms, 숨김 300ms" tooltipPlacement="bottom"
      tooltipEnterDelay={500} tooltipLeaveDelay={300}>
      <SettingsIcon />
    </IconButton>
  </>;
}`;

const iconButtonCode = `import { useRef, useState } from 'react';
import { Button, IconButton } from '@idenflu/idf-ui-react';
import { BookmarkFillIcon, BookmarkIcon, RotateIcon, InfoIcon, TrashIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

export function BookmarkActions() {
  const [bookmarked, setBookmarked] = useState(false);
  const [details, setDetails] = useState(false);
  const bookmarkRef = useRef<HTMLButtonElement>(null);

  return <div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <IconButton ref={bookmarkRef} label="북마크"
        variant="outline" aria-pressed={bookmarked}
        onClick={() => setBookmarked(value => !value)}>
        {/* 저장하면 Fill, 해제하면 Outline으로 바뀝니다. 버튼 이름은 '북마크'로 유지합니다. */}
        {bookmarked ? <BookmarkFillIcon /> : <BookmarkIcon />}
      </IconButton>
      <IconButton label="북마크 초기화" tooltip={<span>저장한 북마크를 해제합니다.</span>}
        onClick={() => setBookmarked(false)}>
        <RotateIcon />
      </IconButton>
      <IconButton label="자세히 보기"
        aria-expanded={details} aria-controls="bookmark-details"
        onClick={() => setDetails(value => !value)}>
        <InfoIcon />
      </IconButton>
      <IconButton label="삭제할 항목 없음" disabled>
        <TrashIcon />
      </IconButton>
      <Button variant="outline"
        onClick={() => bookmarkRef.current?.focus()}>북마크로 포커스</Button>
    </div>
    <p role="status">{bookmarked ? '북마크 저장됨' : '북마크 해제됨'}</p>
    <p id="bookmark-details" hidden={!details}>북마크로 자주 찾는 항목을 저장합니다.</p>
  </div>;
}`;
