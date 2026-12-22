import * as React from 'react';
import { Button, CodeBlock, Icon, IconButton } from '@idenflu/idf-ui-react';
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
    <Section id="icon-button-sizes" title="아이콘 전용 버튼" description="label은 버튼의 접근 가능한 이름입니다. tooltip을 지정하면 안내를 표시하고, 위치와 표시·숨김 지연을 설정할 수 있습니다.">
      <div className="site-convenience-icon-sizes">{(['sm', 'md', 'lg'] as const).map(size => <div key={size} className="site-convenience-icon-sample">
        <IconButton label={`${size.toUpperCase()} 설정`} tooltip={`${size.toUpperCase()} 설정`} size={size} onClick={() => setFeedback(`${size.toUpperCase()} 설정 버튼을 눌렀습니다.`)}><Icon name="settings" /></IconButton>
        <span className="site-caption">{size.toUpperCase()}</span>
      </div>)}</div>
      <div className="site-row">{(['top', 'bottom', 'left', 'right'] as const).map(placement => <IconButton key={placement} tooltipPlacement={placement} label={`${placement} 설정`} tooltip={`${placement} 설정`}><Icon name="settings" /></IconButton>)}</div>
      <div className="site-row">
        <IconButton label="지연 툴팁 설정" tooltip="표시 500ms, 숨김 300ms" tooltipPlacement="bottom"
          tooltipEnterDelay={500} tooltipLeaveDelay={300}><Icon name="settings" /></IconButton>
      </div>
      <p role="status" className="component-helper">{feedback}</p>
      <CodeBlock code={sizeCode} language="tsx" copy aria-label="아이콘 전용 버튼 예제 코드" />
    </Section>
    <IconButtonPlaygroundDemos />
    <Section id="icon-button-states" title="툴팁과 선택 상태" description="북마크를 저장하면 아이콘이 Fill로 채워지고 해제하거나 초기화하면 Outline으로 돌아옵니다. 자세히 보기를 펼칠 수 있습니다. 비활성 버튼과 ref로 포커스를 이동하는 동작도 확인할 수 있습니다.">
      <div className="site-row">
        <IconButton ref={bookmarkRef} label="북마크" variant="outline" aria-pressed={bookmarked} onClick={() => setBookmarked(value => !value)}><Icon name="bookmark" variant={bookmarked ? 'fill' : 'outline'} /></IconButton>
        <IconButton label="북마크 초기화" tooltip={<span>저장한 북마크를 해제합니다.</span>} onClick={() => setBookmarked(false)}><Icon name="rotate" /></IconButton>
        <IconButton label="자세히 보기" aria-expanded={details} aria-controls={detailsId} onClick={() => setDetails(value => !value)}><Icon name="info" /></IconButton>
        <IconButton label="삭제할 항목 없음" disabled><Icon name="trash" /></IconButton>
        <Button variant="outline" onClick={() => bookmarkRef.current?.focus()}>북마크로 포커스</Button>
      </div>
      <p role="status" className="component-helper">{bookmarked ? '북마크 저장됨' : '북마크 해제됨'}</p>
      <p id={detailsId} hidden={!details} className="component-helper">북마크로 자주 찾는 항목을 저장합니다. 아이콘 모양과 aria-pressed를 함께 갱신합니다.</p>
      <ExampleSource id="icon-button-bookmark-example" title="접근 가능한 북마크와 도구 버튼" code={iconButtonCode} />
    </Section>
    <Section id="icon-button-usage-guide" numbered={false} title="사용 기준" description="공간이 좁은 도구 모음이나 표의 행 동작처럼 아이콘만으로 의미가 전달되는 반복 동작에 IconButton을 사용합니다.">
      <ul>
        <li>label은 화면에 보이지 않는 버튼 이름입니다. 동작이 드러나는 짧은 이름을 지정하고, 같은 문구를 tooltip으로 함께 보여 줍니다.</li>
        <li>아이콘만으로 뜻이 분명하지 않거나 화면의 주요 동작이라면 글자가 있는 Button을 사용합니다.</li>
        <li>버튼 없이 보조 설명만 필요한 요소에는 Tooltip을 직접 사용합니다.</li>
      </ul>
    </Section>
    <IconButtonReference />
    <IconButtonKeyboardReference />
  </>;
}

const sizeCode = `import { Icon, IconButton } from '@idenflu/idf-ui-react';

export function IconButtonToolbar() {
  return <>
    {(['sm', 'md', 'lg'] as const).map(size => (
      <IconButton key={size} size={size} label={\`\${size.toUpperCase()} 설정\`} tooltip={\`\${size.toUpperCase()} 설정\`}>
        <Icon name="settings" />
      </IconButton>
    ))}
    {(['top', 'bottom', 'left', 'right'] as const).map(placement => (
      <IconButton key={placement} tooltipPlacement={placement} label={\`\${placement} 설정\`} tooltip={\`\${placement} 설정\`}>
        <Icon name="settings" />
      </IconButton>
    ))}
    {/* 포인터가 들어오면 500ms 뒤에 표시하고, 떠나면 300ms 뒤에 숨깁니다. 키보드 포커스에서는 바로 표시합니다. */}
    <IconButton label="지연 툴팁 설정" tooltip="표시 500ms, 숨김 300ms" tooltipPlacement="bottom"
      tooltipEnterDelay={500} tooltipLeaveDelay={300}>
      <Icon name="settings" />
    </IconButton>
  </>;
}`;

const iconButtonCode = `import { useRef, useState } from 'react';
import { Button, Icon, IconButton } from '@idenflu/idf-ui-react';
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
        <Icon name="bookmark" variant={bookmarked ? 'fill' : 'outline'} />
      </IconButton>
      <IconButton label="북마크 초기화" tooltip={<span>저장한 북마크를 해제합니다.</span>}
        onClick={() => setBookmarked(false)}>
        <Icon name="rotate" />
      </IconButton>
      <IconButton label="자세히 보기"
        aria-expanded={details} aria-controls="bookmark-details"
        onClick={() => setDetails(value => !value)}>
        <Icon name="info" />
      </IconButton>
      <IconButton label="삭제할 항목 없음" disabled>
        <Icon name="trash" />
      </IconButton>
      <Button variant="outline"
        onClick={() => bookmarkRef.current?.focus()}>북마크로 포커스</Button>
    </div>
    <p role="status">{bookmarked ? '북마크 저장됨' : '북마크 해제됨'}</p>
    <p id="bookmark-details" hidden={!details}>북마크로 자주 찾는 항목을 저장합니다.</p>
  </div>;
}`;
