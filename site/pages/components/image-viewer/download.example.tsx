import * as React from "react";
import { Button, ImageViewer, type ImageViewerImage } from "@idenflu/idf-ui-react";

const images: ImageViewerImage[] = [
  {
    src: "./assets/image-viewer/shipping-label.svg",
    name: "출고 송장 스캔본.svg",
    alt: "받는 곳과 바코드가 인쇄된 출고 송장",
  },
];

// 실제 앱에서는 인증 헤더를 넣어 원본을 요청하고 파일로 저장합니다.
const requestOriginal = (attempt: number) =>
  new Promise<void>((resolve, reject) => {
    setTimeout(() => (attempt === 1 ? reject(new Error("expired")) : resolve()), 900);
  });

export function PrivateOriginal() {
  const [open, setOpen] = React.useState(false);
  const [notice, setNotice] = React.useState("아직 요청하지 않았습니다.");
  const attempts = React.useRef(0);
  return (
    <>
      <Button
        variant="outline"
        color="secondary"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        송장 보기
      </Button>
      <p role="status">{notice}</p>
      <ImageViewer
        images={images}
        open={open}
        onOpenChange={setOpen}
        downloadable
        onDownload={async (image) => {
          attempts.current += 1;
          setNotice(`${image.name} 원본을 ${attempts.current}번 요청했습니다.`);
          await requestOriginal(attempts.current);
        }}
      />
    </>
  );
}
