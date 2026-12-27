import * as React from "react";
import type { Bookmark, EditorController } from "./controller";
import { insertImageAfter } from "./edits";
import type { RichTextEditorMessages } from "../locale/rich-text-editor-messages";
import { safeImage } from "./model";

export const imageTypes = ["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif"];

/** 올린 이미지의 주소입니다. alt를 생략하면 파일 이름을 대체 텍스트로 사용합니다. */
export interface RichTextImageSource {
  src: string;
  alt?: string;
}
export type RichTextImageUpload = (
  file: File,
  options: { signal: AbortSignal }
) => Promise<RichTextImageSource>;

export interface UploadProblem {
  id: number;
  message: string;
  retry?: () => void;
  /** Where a retry puts the image. It follows the text until the problem is dismissed. */
  place?: Bookmark;
}

const readFile: RichTextImageUpload = (file, { signal }) =>
  new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const reader = new FileReader();
    const stop = () => reader.abort();
    reader.onload = () => resolve({ src: String(reader.result) });
    reader.onerror = () => reject(reader.error);
    reader.onabort = () => reject(signal.reason);
    // The signal outlives the file, and a listener left on it would keep the whole result in memory.
    reader.onloadend = () => signal.removeEventListener("abort", stop);
    signal.addEventListener("abort", stop);
    reader.readAsDataURL(file);
  });

const formatLimit = (bytes: number, locale: string) => {
  const mega = bytes >= 1024 * 1024;
  const value = bytes / (mega ? 1024 * 1024 : 1024);
  return `${value.toLocaleString(locale, { maximumFractionDigits: 1 })} ${mega ? "MB" : "KB"}`;
};

/** Checks and uploads images, then puts them where they were added even if the text moved on. */
export function useImageUploads(
  controller: EditorController,
  {
    upload = readFile,
    maxBytes,
    locale,
    text,
  }: { upload?: RichTextImageUpload; maxBytes: number; locale: string; text: RichTextEditorMessages }
) {
  const [pending, setPending] = React.useState(0);
  const [problems, setProblems] = React.useState<readonly UploadProblem[]>([]);
  const session = React.useRef(new AbortController());
  const nextId = React.useRef(0);
  const report = (message: string, retry?: Required<Pick<UploadProblem, "retry" | "place">>) => {
    const id = nextId.current++;
    // The same message twice, such as two pastes in a row, is one problem.
    // Files that can be retried stay apart, because two of them may share a name.
    setProblems((list) => [
      ...list.filter((item) => retry || item.retry || item.message !== message),
      { id, message, ...retry },
    ]);
  };
  const dismiss = (id: number) => {
    const place = problems.find((item) => item.id === id)?.place;
    if (place) controller.bookmarks.delete(place);
    setProblems((list) => list.filter((item) => item.id !== id));
  };

  const send = (files: readonly File[], place: Bookmark) => {
    if (!files.length) return;
    const { signal } = session.current;
    controller.bookmarks.add(place);
    setPending((count) => count + files.length);
    // Requests run together, and the images still land in the order they were picked.
    let turn: Promise<unknown> = Promise.resolve();
    for (const file of files) {
      const request = Promise.resolve().then(() => upload(file, { signal }));
      // The handler is attached now; a failure waits for its turn below.
      request.catch(() => {});
      turn = turn.then(async () => {
        try {
          const result = await request;
          if (signal.aborted) return;
          const src = safeImage(result?.src);
          if (!src) throw new Error("The upload returned an address that images cannot use.");
          const image = { type: "image" as const, src, alt: result.alt ?? file.name.replace(/\.[^.]+$/, "") };
          const edit = insertImageAfter(controller, place.block, image);
          controller.commit(edit);
          place.block = edit.index;
        } catch {
          if (signal.aborted) return;
          const retryAt = { block: place.block };
          controller.bookmarks.add(retryAt);
          report(text.uploadFailed(file.name), { place: retryAt, retry: () => send([file], retryAt) });
        }
        setPending((count) => count - 1);
      });
    }
    void turn.then(() => controller.bookmarks.delete(place));
  };

  const tooLarge = (name: string) => report(text.imageTooLarge(name, formatLimit(maxBytes, locale)));
  const add = (files: readonly File[]) => {
    const accepted = files.filter((file) => {
      if (!imageTypes.includes(file.type)) report(text.imageType(file.name));
      else if (file.size > maxBytes) tooLarge(file.name);
      else return true;
      return false;
    });
    send(accepted, { block: controller.selection.focus.block });
  };

  /** Stops every upload. Images that arrive later are ignored. */
  const cancel = React.useCallback(() => {
    session.current.abort();
    session.current = new AbortController();
    controller.bookmarks.clear();
    setPending(0);
    setProblems((list) => (list.length ? [] : list));
  }, [controller]);
  React.useEffect(() => cancel, [cancel]);

  return { pending, problems, add, cancel, dismiss, report, tooLarge };
}
