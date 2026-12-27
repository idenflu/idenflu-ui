import * as React from 'react';
import { ImageViewer, type ImageViewerClassNames, type ImageViewerImage, type ImageViewerProps } from '../dist/index.js';

const file = new File([], '현장.png', { type: 'image/png' });
const images = [
  { src: '/a.png', name: 'a.png' },
  { src: file, name: file.name, alt: '현장 사진', downloadSrc: '/original.png' },
] as const satisfies readonly ImageViewerImage[];
const classNames: ImageViewerClassNames = { stage: 'stage', image: 'image' };
const controlled: ImageViewerProps = { images, open: true, onOpenChange: open => open.valueOf(), index: 0, onIndexChange: index => index.toFixed() };

<ImageViewer ref={React.createRef<HTMLDialogElement>()} images={images} defaultOpen defaultIndex={1} classNames={classNames} id="viewer" data-testid="viewer" motion={false} />;
<ImageViewer {...controlled} downloadable onDownload={async image => { image.name.trim(); }} />;

// @ts-expect-error images are required.
<ImageViewer open />;
// @ts-expect-error every image needs a file name.
<ImageViewer images={[{ src: '/a.png' }]} />;
// @ts-expect-error the viewer renders its own content.
<ImageViewer images={images}>내용</ImageViewer>;
// @ts-expect-error it always covers the screen.
<ImageViewer images={images} size="lg" />;
// @ts-expect-error it is always modal.
<ImageViewer images={images} modal={false} />;
// @ts-expect-error only documented keys are accepted.
<ImageViewer images={images} classNames={{ footer: 'footer' }} />;
