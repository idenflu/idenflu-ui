import * as React from "react";
import { cva } from "class-variance-authority";
import {
  DownloadIcon,
  ImageIcon,
  KeyboardArrowLeftIcon,
  KeyboardArrowRightIcon,
  MaximizeIcon,
  RotateIcon,
  UndoIcon,
  XIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "../../icons";
import { hidePressedRing } from "../../shared/press-focus";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";
import { Alert } from "../alert/Alert";
import { Button } from "../button/Button";
import { Dialog, DialogTitle, type DialogProps } from "../dialog/Dialog";
import { EmptyState } from "../empty-state/EmptyState";
import { IconButton } from "../icon-button/IconButton";
import { useLocale } from "../locale/LocaleProvider";
import { Spinner } from "../spinner/Spinner";
import { downloadImage, useSourceUrl, type ImageSource } from "./image-source";
import {
  initialView,
  layoutView,
  panBy,
  resetView,
  stepScale,
  turnView,
  zoomTo,
  type Box,
  type Point,
  type View,
} from "./image-view";
import { useStageGestures } from "./use-stage-gestures";

/** ImageViewer가 표시하는 이미지 한 장입니다. */
export interface ImageViewerImage {
  /**
   * 이미지 주소이거나 File·Blob입니다. File과 Blob은 브라우저 안에서만 읽습니다. 로컬 주소는
   * 이미지를 표시하는 동안에만 만들고 컴포넌트가 해제합니다.
   */
  src: string | Blob;
  /** 위쪽에 표시하는 파일 이름입니다. 내려받는 파일의 이름으로도 사용합니다. */
  name: string;
  /**
   * 이미지의 내용을 설명하는 대체 텍스트입니다.
   * @defaultValue name
   */
  alt?: string;
  /**
   * 내려받을 원본입니다. 화면에는 줄인 이미지를 표시하고 원본을 따로 제공할 때 지정합니다.
   * @defaultValue src
   */
  downloadSrc?: string | Blob;
}

/** ImageViewer 내부 요소에 추가할 클래스입니다. */
export interface ImageViewerClassNames {
  /** 이미지를 표시하고 끌어서 이동하는 영역입니다. */
  stage?: string;
  /** 현재 이미지입니다. */
  image?: string;
}

export interface ImageViewerProps
  extends Omit<
    DialogProps,
    | "children"
    | "closeOnBackdrop"
    | "initialFocusRef"
    | "modal"
    | "size"
    | "variant"
  > {
  /** 표시할 이미지 목록입니다. 열린 동안 바꿔도 현재 순번은 목록 안으로 맞춥니다. */
  images: readonly ImageViewerImage[];
  /**
   * 앱에서 관리하는 현재 이미지의 순번입니다. 0부터 시작하며 목록을 벗어난 값은 가장 가까운
   * 이미지로 맞춥니다.
   * @defaultValue undefined
   */
  index?: number;
  /**
   * index를 생략했을 때 처음 표시할 순번입니다. 닫았다가 다시 열면 마지막으로 본 이미지를
   * 표시합니다.
   * @defaultValue 0
   */
  defaultIndex?: number;
  /**
   * 버튼, 방향키, 스와이프로 이미지를 넘기면 새 순번을 전달합니다.
   * @defaultValue undefined
   */
  onIndexChange?: (index: number) => void;
  /**
   * 원본 다운로드 버튼을 표시합니다.
   * @defaultValue false
   */
  downloadable?: boolean;
  /**
   * 기본 다운로드 대신 실행합니다. 인증 헤더나 서버에서 만든 다운로드 주소가 필요할 때
   * 사용합니다. Promise를 반환하면 끝날 때까지 진행 중으로 표시하고, 거부되면 오류를 안내합니다.
   * @defaultValue undefined
   */
  onDownload?: (image: ImageViewerImage) => void | Promise<void>;
  /**
   * 내부 요소에 클래스를 추가합니다. stage, image 키를 사용합니다.
   * @defaultValue undefined
   */
  classNames?: ImageViewerClassNames;
}

const viewerClasses = cva("idsImageViewer-root");
const stageClasses = cva("idsImageViewer-stage");
const imageClasses = cva("idsImageViewer-image");

/** Size of the content box, which leaves the padding around a fitted image free. */
function useContentSize(ref: React.RefObject<HTMLElement | null>) {
  const [size, setSize] = React.useState<Box>({ width: 0, height: 0 });
  useClientLayoutEffect(() => {
    const element = ref.current;
    const view = element?.ownerDocument.defaultView as
      | (Window & { ResizeObserver?: typeof ResizeObserver })
      | null
      | undefined;
    if (!element || !view?.ResizeObserver) return;
    const observer = new view.ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize((current) =>
        current.width === width && current.height === height
          ? current
          : { width, height }
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

type ContentProps = Required<Pick<ImageViewerProps, "images" | "downloadable">> &
  Pick<ImageViewerProps, "onDownload" | "classNames"> & {
    index: number;
    onIndexChange: (index: number) => void;
    onClose: () => void;
    closeRef: React.RefObject<HTMLButtonElement | null>;
  };

function ViewerContent({
  images,
  index,
  onIndexChange,
  downloadable,
  onDownload,
  classNames,
  onClose,
  closeRef,
}: ContentProps) {
  const text = useLocale().messages.imageViewer;
  const body = React.useRef<HTMLDivElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const imageRef = React.useRef<HTMLImageElement>(null);
  const previousRef = React.useRef<HTMLButtonElement>(null);
  const nextRef = React.useRef<HTMLButtonElement>(null);
  const zoomOutRef = React.useRef<HTMLButtonElement>(null);
  const zoomInRef = React.useRef<HTMLButtonElement>(null);
  const [status, setStatus] = React.useState("");

  const image: ImageViewerImage | undefined = images[index];
  const count = images.length;
  const source = image?.src;
  const url = useSourceUrl(source);

  // A retry loads the same address again through a new element.
  const [attempt, setAttempt] = React.useState(0);
  const loadKey = `${attempt}:${url}`;
  const [loaded, setLoaded] = React.useState<{ key: string; size: Box | null }>();
  const natural = loaded?.key === loadKey ? loaded.size : undefined;
  const failed = natural === null || url === "";
  const settleLoad = (element: HTMLImageElement) =>
    setLoaded({
      key: loadKey,
      // An SVG without a size of its own reports 0 in some browsers and draws at 300 × 150.
      size: {
        width: element.naturalWidth || 300,
        height: element.naturalHeight || 150,
      },
    });
  useClientLayoutEffect(() => {
    // Server markup can finish loading before React listens.
    const element = imageRef.current;
    if (element?.complete && element.naturalWidth > 0 && natural === undefined)
      settleLoad(element);
  }, [loadKey]);

  // Zoom, turn and position belong to one visit of an image. The switch itself drops them, so
  // coming back starts over even when nothing in between was touched.
  const fresh = { source, index, view: initialView, animated: false };
  const [held, setHeld] = React.useState(fresh);
  const switched = held.source !== source || held.index !== index;
  if (switched) setHeld(fresh);
  const { view, animated } = switched ? fresh : held;
  const stage = useContentSize(stageRef);
  const change = (update: (view: View) => View, smooth = false) =>
    setHeld((state) => ({ ...state, view: update(state.view), animated: smooth }));
  const box = natural && stage.width > 0 && stage.height > 0 ? natural : null;
  const layout = box && layoutView(view, box, stage);

  const go = (step: 1 | -1) => {
    const next = index + step;
    if (next >= 0 && next < count) onIndexChange(next);
  };
  const zoomFrom = (scale: (current: number, fit: number) => number, at?: Point) => {
    if (!box || !layout) return;
    change((current) => {
      const { scale: from, fit } = layoutView(current, box, stage);
      return zoomTo(current, scale(from, fit), box, stage, at);
    }, true);
    const after = layoutView(
      zoomTo(view, scale(layout.scale, layout.fit), box, stage, at),
      box,
      stage
    );
    setStatus(text.zoomed(Math.round(after.scale * 100)));
  };
  const fit = () => zoomFrom((_, fitted) => fitted);
  const rotate = () => {
    change(turnView, true);
    setStatus(text.rotated(((view.turns + 1) % 4) * 90));
  };
  const reset = () => {
    change(resetView, true);
    setStatus(text.resetDone);
  };
  const pan = (delta: Point, smooth = false) => {
    if (box) change((current) => panBy(current, delta, box, stage), smooth);
  };

  const { handlers, swipe, dragging } = useStageGestures(stageRef, {
    pannable: !!layout?.pannable,
    swipeable: count > 1,
    onPan: pan,
    onZoom: (factor, at, to) => {
      if (!box) return;
      change((current) =>
        zoomTo(current, layoutView(current, box, stage).scale * factor, box, stage, at, to)
      );
    },
    onSwipe: go,
    onToggleZoom: (at) =>
      zoomFrom(
        (_, fitted) => (view.zoom !== null ? fitted : fitted < 1 ? 1 : 2),
        at
      ),
  });

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    const step = 80;
    const moves: Record<string, Point> = {
      ArrowLeft: { x: step, y: 0 },
      ArrowRight: { x: -step, y: 0 },
      ArrowUp: { x: 0, y: step },
      ArrowDown: { x: 0, y: -step },
    };
    const move = moves[event.key];
    if (move && event.shiftKey) pan(move, true);
    else if (event.key === "ArrowLeft") go(-1);
    else if (event.key === "ArrowRight") go(1);
    else if (event.key === "+" || event.key === "=")
      zoomFrom((scale) => stepScale(scale, 1));
    else if (event.key === "-") zoomFrom((scale) => stepScale(scale, -1));
    else if (event.key === "0") fit();
    else return;
    event.preventDefault();
  };

  // Read out the image that is now shown, whether a key, a swipe or the app chose it.
  const announced = React.useRef({ index, source });
  React.useEffect(() => {
    const last = announced.current;
    if (last.index === index && last.source === source) return;
    announced.current = { index, source };
    setStatus(image ? text.position(image.name, index + 1, count) : text.empty);
  }, [index, source]);

  // A button that reaches its limit, or leaves with the error, takes the focus with it and
  // the arrow keys would stop working. Its opposite button or the viewer takes over.
  useClientLayoutEffect(() => {
    const root = body.current;
    if (!root?.closest("dialog")?.open) return;
    const { activeElement: active, body: page } = root.ownerDocument;
    if (active && active !== page && !active.matches(":disabled")) return;
    const pairs = [
      [previousRef.current, nextRef.current],
      [zoomOutRef.current, zoomInRef.current],
    ];
    const opposite = pairs
      .flatMap(([a, b]) => (active === a ? [b] : active === b ? [a] : []))
      .find((button) => button && !button.disabled);
    (opposite ?? root).focus({ preventScroll: true });
    hidePressedRing(root.ownerDocument);
  });

  // Results are kept per original: another image may be open when one of them settles.
  const [downloads, setDownloads] = React.useState<
    ReadonlyMap<ImageSource, "pending" | "failed">
  >(new Map());
  const original = image && (image.downloadSrc ?? image.src);
  const download = original === undefined ? undefined : downloads.get(original);
  const save = async () => {
    if (!image || original === undefined || download === "pending") return;
    const report = (state?: "pending" | "failed") =>
      setDownloads((current) => {
        const next = new Map(current);
        if (state) next.set(original, state);
        else next.delete(original);
        return next;
      });
    report("pending");
    try {
      if (onDownload) await onDownload(image);
      else await downloadImage(body.current!.ownerDocument, original, image.name);
      report();
    } catch {
      report("failed");
    }
  };

  const position = layout ?? { x: 0, y: 0, scale: 1 };
  return (
    <div
      ref={body}
      className="idsImageViewer-body"
      // Pressing an empty area keeps the focus, and with it the arrow keys, inside.
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <div className="idsImageViewer-header">
        <DialogTitle className="idsImageViewer-title" title={image?.name}>
          {image ? image.name : text.viewer}
        </DialogTitle>
        {downloadable && image && (
          <IconButton
            label={text.download}
            tooltip
            tooltipPlacement="bottom"
            aria-busy={download === "pending"}
            onClick={save}
          >
            {download === "pending" ? (
              <Spinner size="sm" color="inherit" />
            ) : (
              <DownloadIcon />
            )}
          </IconButton>
        )}
        <IconButton ref={closeRef} label={text.close} onClick={onClose}>
          <XIcon />
        </IconButton>
      </div>
      <div
        ref={stageRef}
        className={stageClasses({ className: classNames?.stage })}
        aria-busy={!!image && !failed && !natural}
        data-pannable={layout?.pannable || undefined}
        data-dragging={dragging || undefined}
        {...handlers}
      >
        {image && url && !failed && (
          <img
            key={loadKey}
            ref={imageRef}
            className={imageClasses({ className: classNames?.image })}
            src={url}
            alt={image.alt ?? image.name}
            draggable={false}
            data-ready={!!layout || undefined}
            data-animated={(animated && !dragging) || undefined}
            style={{
              ...natural,
              transform: `translate(-50%, -50%) translate(${position.x + swipe}px, ${position.y}px) rotate(${view.turns * 90}deg) scale(${position.scale})`,
            }}
            onLoad={(event) => settleLoad(event.currentTarget)}
            onError={() => setLoaded({ key: loadKey, size: null })}
          />
        )}
        {image && !failed && !natural && (
          <Spinner className="idsImageViewer-notice" size="lg" label={text.loading} delay={200} />
        )}
        {(!image || failed) && (
          <EmptyState
            className="idsImageViewer-notice"
            size="sm"
            titleAs="p"
            role={image ? "alert" : undefined}
            icon={<ImageIcon />}
            title={image ? text.loadFailed : text.empty}
            description={image && text.loadFailedHint}
            actions={
              image &&
              typeof source === "string" && (
                <Button
                  variant="outline"
                  color="secondary"
                  onClick={() => setAttempt((value) => value + 1)}
                >
                  {text.retry}
                </Button>
              )
            }
          />
        )}
      </div>
      {download === "failed" && (
        <Alert className="idsImageViewer-alert" severity="danger" role="alert">
          {text.downloadFailed}
        </Alert>
      )}
      {image && (
        <div className="idsImageViewer-footer">
          {count > 1 && (
            <div className="idsImageViewer-group">
              <IconButton
                ref={previousRef}
                label={text.previous}
                tooltip
                aria-keyshortcuts="ArrowLeft"
                disabled={index === 0}
                onClick={() => go(-1)}
              >
                <KeyboardArrowLeftIcon />
              </IconButton>
              <span className="idsImageViewer-count">
                {index + 1} / {count}
              </span>
              <IconButton
                ref={nextRef}
                label={text.next}
                tooltip
                aria-keyshortcuts="ArrowRight"
                disabled={index === count - 1}
                onClick={() => go(1)}
              >
                <KeyboardArrowRightIcon />
              </IconButton>
            </div>
          )}
          <div className="idsImageViewer-group" role="group" aria-label={text.tools}>
            <IconButton
              ref={zoomOutRef}
              label={text.zoomOut}
              tooltip
              aria-keyshortcuts="-"
              disabled={failed || (!!layout && layout.scale <= layout.fit)}
              onClick={() => zoomFrom((scale) => stepScale(scale, -1))}
            >
              <ZoomOutIcon />
            </IconButton>
            <span className="idsImageViewer-scale">
              {layout && `${Math.round(layout.scale * 100)}%`}
            </span>
            <IconButton
              ref={zoomInRef}
              label={text.zoomIn}
              tooltip
              aria-keyshortcuts="+"
              disabled={failed || (!!layout && layout.scale >= layout.max)}
              onClick={() => zoomFrom((scale) => stepScale(scale, 1))}
            >
              <ZoomInIcon />
            </IconButton>
            <IconButton
              label={text.fit}
              tooltip
              aria-keyshortcuts="0"
              disabled={failed}
              onClick={fit}
            >
              <MaximizeIcon />
            </IconButton>
            <IconButton
              label={text.actualSize}
              tooltip
              disabled={failed}
              onClick={() => zoomFrom(() => 1)}
            >
              <span className="idsImageViewer-actual">1:1</span>
            </IconButton>
            <IconButton label={text.rotate} tooltip disabled={failed} onClick={rotate}>
              <RotateIcon />
            </IconButton>
            <IconButton label={text.reset} tooltip disabled={failed} onClick={reset}>
              <UndoIcon />
            </IconButton>
          </div>
        </div>
      )}
      <p className="idsImageViewer-status" role="status">
        {status}
      </p>
    </div>
  );
}

/**
 * 이미지를 화면 전체에 열어 확대, 회전, 이동하고 여러 장을 넘겨 봅니다. ref는 dialog 요소입니다.
 */
export const ImageViewer = React.forwardRef<HTMLDialogElement, ImageViewerProps>(
  function ImageViewer(
    {
      images,
      index: indexProp,
      defaultIndex = 0,
      onIndexChange,
      downloadable = false,
      onDownload,
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      className,
      classNames,
      ...props
    },
    ref
  ) {
    const [open, setOpen] = useValue(openProp, defaultOpen, onOpenChange);
    const [requested, setIndex] = useValue(indexProp, defaultIndex, onIndexChange);
    const index = Number.isFinite(requested)
      ? Math.max(0, Math.min(Math.trunc(requested), images.length - 1))
      : 0;
    const dialog = React.useRef<HTMLDialogElement>(null);
    React.useImperativeHandle(ref, () => dialog.current!, []);
    const closeRef = React.useRef<HTMLButtonElement>(null);

    // Images load only while the viewer is open. The content stays until the closing motion
    // ends, and every opening starts from the first view.
    const [session, setSession] = React.useState({ open, id: 0, closing: false });
    if (session.open !== open)
      setSession({ open, id: session.id + (open ? 1 : 0), closing: !open });
    const { closing } = session;
    React.useEffect(() => {
      if (!closing) return;
      let current = true;
      const motions = dialog.current?.getAnimations?.() ?? [];
      Promise.allSettled(motions.map((motion) => motion.finished)).then(() => {
        if (current) setSession((state) => ({ ...state, closing: false }));
      });
      return () => {
        current = false;
      };
    }, [closing]);

    return (
      <Dialog
        {...props}
        ref={dialog}
        open={open}
        onOpenChange={setOpen}
        initialFocusRef={closeRef}
        className={viewerClasses({ className })}
      >
        {(open || closing) && (
          <ViewerContent
            key={session.id}
            images={images}
            index={index}
            onIndexChange={setIndex}
            downloadable={downloadable}
            onDownload={onDownload}
            classNames={classNames}
            onClose={() => setOpen(false)}
            closeRef={closeRef}
          />
        )}
      </Dialog>
    );
  }
);
