import * as React from "react";
import { downloadFile } from "../../shared/download-file";

export type ImageSource = string | Blob;

/**
 * Address of an image. A File or Blob gets a local one that lasts exactly as long as the
 * image is shown, so apps have nothing to release and nothing leaves the browser.
 */
export function useSourceUrl(source: ImageSource | undefined) {
  const [local, setLocal] = React.useState<{ source: Blob; url: string }>();
  React.useEffect(() => {
    if (source === undefined || typeof source === "string") return;
    const url = URL.createObjectURL(source);
    setLocal({ source, url });
    return () => URL.revokeObjectURL(url);
  }, [source]);
  if (typeof source === "string") return source;
  return local && local.source === source ? local.url : undefined;
}

/**
 * Reads the original before saving it. A link with a download attribute would leave the
 * page for an image of another origin and would save an error page without a word.
 */
export async function downloadImage(
  document: Document,
  source: ImageSource,
  name: string
) {
  if (typeof source !== "string") return downloadFile(document, source, name);
  const url = new URL(source, document.baseURI);
  if (!/^(?:https?|blob|data):$/.test(url.protocol))
    throw new TypeError(`Unsupported image address: ${url.protocol}`);
  const response = await fetch(url.href, {
    // The browser may have cached the picture without the headers that another origin needs here.
    cache: url.origin === document.location.origin ? "default" : "no-store",
  });
  // A login page answers with 200.
  if (!response.ok || /^text\/html\b/i.test(response.headers.get("content-type") ?? ""))
    throw new Error(`Image download failed: ${response.status}`);
  downloadFile(document, await response.blob(), name);
}
