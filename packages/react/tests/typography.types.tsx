import * as React from 'react';
import { Heading, Text, Caption, type HeadingProps, type TextProps, type CaptionProps } from '../dist/index.js';

const heading = React.createRef<HTMLHeadingElement>();
const element = React.createRef<HTMLElement>();
const span = React.createRef<HTMLSpanElement>();
const paragraph = React.createRef<HTMLParagraphElement>();

<Heading ref={heading}>제목</Heading>;
<Heading as="h1" size="lg" color="accent" align="center" truncate id="title" aria-label="제목">제목</Heading>;
<Heading onClick={event => event.currentTarget.align}>제목</Heading>;
<Text ref={element}>본문</Text>;
<Text ref={span}>본문</Text>;
<Text ref={paragraph} as="p" weight="medium" lineClamp={2}>문단</Text>;
<Text as="strong" color="danger" tabularNums style={{ marginBlock: 4 }}>1,000원</Text>;
<Text as="em" ref={node => { node?.focus(); }}>강조</Text>;
<Caption ref={element} as="small" color="default" align="end">고지</Caption>;
<Caption ref={paragraph} as="p">설명</Caption>;

// Apps can extend each props interface and spread the rest.
interface PageTitleProps extends HeadingProps { count: number }
const PageTitle = ({ count, children, ...props }: PageTitleProps) => <Heading as="h1" size="lg" {...props}>{children} {count}</Heading>;
<PageTitle count={3}>프로젝트</PageTitle>;
const Amount = (props: TextProps) => <Text tabularNums {...props} />;
<Amount as="strong">1,000원</Amount>;
const Hint = (props: CaptionProps) => <Caption as="p" {...props} />;
<Hint>설명</Hint>;

// @ts-expect-error Heading renders h1-h6 only.
<Heading as="p">제목</Heading>;
// @ts-expect-error Heading sizes are sm, md and lg.
<Heading size="xl">제목</Heading>;
// @ts-expect-error Heading weight is fixed.
<Heading weight="bold">제목</Heading>;
// @ts-expect-error Text renders span, p, strong and em.
<Text as="div">본문</Text>;
// @ts-expect-error Text has one size.
<Text size="sm">본문</Text>;
// @ts-expect-error Caption renders span, p and small.
<Caption as="strong">설명</Caption>;
// @ts-expect-error color takes a text role, not a CSS color.
<Text color="red">본문</Text>;
// @ts-expect-error align takes logical directions.
<Text align="left">본문</Text>;
// @ts-expect-error A heading ref is not a button ref.
<Heading ref={React.createRef<HTMLButtonElement>()}>제목</Heading>;
