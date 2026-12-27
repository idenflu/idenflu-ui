import * as React from "react";
import { ImageViewer, type ImageViewerImage } from "@idenflu/idf-ui-react";

// 실제 앱에서는 서버가 내려준 주소로 바꿉니다.
const images: ImageViewerImage[] = [
  {
    src: "./assets/image-viewer/floor-plan.svg",
    name: "물류센터 1층 배치도.svg",
    alt: "입고 검수 구역에서 출고 대기 구역까지의 이동 경로를 표시한 물류센터 1층 배치도",
  },
  {
    src: "./assets/image-viewer/shipping-label.svg",
    name: "출고 송장 스캔본.svg",
    alt: "받는 곳과 바코드가 인쇄된 출고 송장",
  },
  {
    src: "./assets/image-viewer/conveyor-check.svg",
    name: "컨베이어 점검 기록.svg",
    alt: "점검 위치를 표시한 컨베이어 벨트",
  },
  {
    src: "./assets/image-viewer/name-plate.svg",
    name: "설비 명판.svg",
    alt: "모델명과 제조 번호가 적힌 설비 명판",
  },
];

export function InspectionImages() {
  const [open, setOpen] = React.useState(false);
  const [index, setIndex] = React.useState(0);
  return (
    <>
      <style>{`
        .imageList {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(min(100%, 136px), 1fr));
          gap: var(--ids-space-03);
          width: 100%;
          margin: 0;
          padding: 0;
          list-style: none;
        }
        .imageList button {
          display: grid;
          gap: var(--ids-space-02);
          width: 100%;
          padding: 0;
          border: 0;
          background: none;
          color: var(--ids-text);
          font: inherit;
          font-size: var(--ids-font-size-caption);
          line-height: var(--ids-line-height-caption);
          text-align: start;
          overflow-wrap: anywhere;
          cursor: zoom-in;
        }
        .imageList button:focus-visible {
          outline: 2px solid var(--ids-focus);
          outline-offset: 2px;
        }
        .imageList img {
          display: block;
          box-sizing: border-box;
          width: 100%;
          aspect-ratio: 4 / 3;
          border: 1px solid var(--ids-border);
          border-radius: var(--ids-control-radius);
          object-fit: cover;
        }
        .imageList button:hover img { border-color: var(--ids-border-strong); }
      `}</style>
      <ul className="imageList" aria-label="점검 이미지">
        {images.map((image, position) => (
          <li key={image.name}>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => {
                setIndex(position);
                setOpen(true);
              }}
            >
              <img src={String(image.src)} alt="" />
              {image.name}
            </button>
          </li>
        ))}
      </ul>
      <ImageViewer
        images={images}
        open={open}
        onOpenChange={setOpen}
        index={index}
        onIndexChange={setIndex}
        downloadable
      />
    </>
  );
}
