import * as React from 'react';
import {
  Spinner, RingSpinner, DualRingSpinner, DotsSpinner, BarsSpinner,
  type SpinnerProps, type RingSpinnerProps, type DualRingSpinnerProps, type DotsSpinnerProps, type BarsSpinnerProps,
} from '../dist/index.js';

const span = React.createRef<HTMLSpanElement>();
const common = { size: 'lg', color: 'inherit', speed: 900, delay: 200, label: '목록 조회 중' } as const;

// Every shape shares the common props, the span ref and native attributes.
<RingSpinner {...common} ref={span} id="ring" onClick={event => event.currentTarget.title} thickness={3} track={false} arcLength={50} />;
<DualRingSpinner {...common} ref={span} aria-hidden thickness={3} track gap={6} />;
<DotsSpinner {...common} ref={span} data-part="dots" count={5} dotSize={6} gap={6} animation="bounce" />;
<BarsSpinner {...common} ref={span} title="저장" count={5} barWidth={3} gap={2} radius={0} />;
const ring: RingSpinnerProps = { arcLength: 50 };
const dual: DualRingSpinnerProps = { gap: 4 };
const dots: DotsSpinnerProps = { animation: 'pulse' };
const bars: BarsSpinnerProps = { radius: 1 };
<><RingSpinner {...ring} /><DualRingSpinner {...dual} /><DotsSpinner {...dots} /><BarsSpinner {...bars} /></>;

// Existing Spinner calls, including a variant only known at runtime, stay valid.
declare const variant: SpinnerProps['variant'];
<Spinner />;
<Spinner variant="dots" />;
<Spinner variant="dots" thickness={3} track />;
<Spinner {...common} ref={span} variant={variant} thickness={3} track />;

// @ts-expect-error A ring has no marks to count.
<RingSpinner count={3} />;
// @ts-expect-error gap separates the arcs of DualRingSpinner.
<RingSpinner gap={3} />;
// @ts-expect-error arcLength belongs to RingSpinner.
<DualRingSpinner arcLength={50} />;
// @ts-expect-error Dots have no background circle.
<DotsSpinner track />;
// @ts-expect-error Dots have no stroke.
<DotsSpinner thickness={3} />;
// @ts-expect-error radius belongs to BarsSpinner.
<DotsSpinner radius={2} />;
// @ts-expect-error Only pulse and bounce are supported.
<DotsSpinner animation="wave" />;
// @ts-expect-error Bars have no background circle.
<BarsSpinner track />;
// @ts-expect-error dotSize belongs to DotsSpinner.
<BarsSpinner dotSize={3} />;
// @ts-expect-error animation belongs to DotsSpinner.
<BarsSpinner animation="bounce" />;
// @ts-expect-error The component already decides the shape.
<BarsSpinner variant="bars" />;
// @ts-expect-error Shape options need the component of that shape.
<Spinner variant="dots" count={5} />;
