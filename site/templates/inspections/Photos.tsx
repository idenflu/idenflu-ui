import * as React from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, FileUpload, IconButton } from "@idenflu/idf-ui-react";
import { KeyboardArrowLeftIcon, KeyboardArrowRightIcon, TrashIcon } from "@idenflu/idf-ui-react/icons";
import type { Photo } from "./data";
import { photoLimit } from "./rules";

/** 화면에 있는 동안만 파일의 임시 주소를 만들고, 사라지면 돌려줍니다. */
function PhotoImage({ photo, alt }: { photo: Photo; alt: string }) {
  const [url, setUrl] = React.useState<string>();
  React.useEffect(() => {
    const next = URL.createObjectURL(photo.file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [photo.file]);
  return <img src={url} alt={alt} />;
}

/** 작은 사진을 누르면 크게 봅니다. onRemove를 넘기면 사진마다 삭제 버튼을 함께 둡니다. */
export function PhotoList({ label, photos, disabled = false, onRemove }: { label: string; photos: Photo[]; disabled?: boolean; onRemove?: (photo: Photo) => void }) {
  const [index, setIndex] = React.useState<number | null>(null);
  const last = React.useRef(0);
  if (index !== null) last.current = index;
  const photo = photos[last.current];
  const move = (step: number) => setIndex((last.current + step + photos.length) % photos.length);
  if (!photos.length) return null;
  return (
    <>
      <ul className="qc-photos" aria-label={label}>
        {photos.map((item, position) => (
          <li key={item.id}>
            <button type="button" className="qc-photo" aria-label={`${item.name} 크게 보기`} onClick={() => setIndex(position)}><PhotoImage photo={item} alt="" /></button>
            {onRemove && <IconButton className="qc-photo-remove" size="sm" variant="outline" color="secondary" label={`${item.name} 삭제`} disabled={disabled} onClick={() => onRemove(item)}><TrashIcon /></IconButton>}
          </li>
        ))}
      </ul>
      <Dialog open={index !== null} size="lg" closeOnBackdrop onOpenChange={(open) => { if (!open) setIndex(null); }}
        onKeyDown={(event) => {
          if (photos.length < 2 || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }}>
        <DialogTitle>{label}</DialogTitle>
        <DialogContent>
          {photo && (
            <figure className="qc-preview">
              <PhotoImage photo={photo} alt={`${label}: ${photo.name}`} />
              <figcaption><span role="status">{photo.name}{photos.length > 1 && ` · ${last.current + 1}/${photos.length}`}</span></figcaption>
            </figure>
          )}
        </DialogContent>
        <DialogActions>
          {photos.length > 1 && (
            <>
              <IconButton variant="outline" color="secondary" label="이전 사진" onClick={() => move(-1)}><KeyboardArrowLeftIcon /></IconButton>
              <IconButton variant="outline" color="secondary" label="다음 사진" onClick={() => move(1)}><KeyboardArrowRightIcon /></IconButton>
            </>
          )}
          <Button variant="outline" color="secondary" onClick={() => setIndex(null)}>닫기</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

const empty: File[] = [];
let sequence = 0;
const same = (photo: Photo, file: File) =>
  photo.file instanceof File && photo.name === file.name && photo.file.size === file.size && photo.file.lastModified === file.lastModified;
/** 확장자만 이미지인 파일을 걸러 내도록 실제로 읽어 봅니다. */
const readable = (file: File) => createImageBitmap(file).then((image) => { image.close(); return true; }, () => false);

/** 고른 사진은 목록에 더하고 바로 미리 봅니다. 쓸 수 없는 파일은 이유를 알리며 앞서 고른 사진은 그대로 둡니다. */
export function PhotoField({ label, required, helperText, photos, error, disabled, onChange }: {
  label: string;
  required?: boolean;
  helperText: string;
  photos: Photo[];
  error?: string;
  disabled: boolean;
  onChange: (update: (photos: Photo[]) => Photo[]) => void;
}) {
  const input = React.useRef<HTMLInputElement>(null);
  const [problem, setProblem] = React.useState("");
  const [checking, setChecking] = React.useState(false);
  // 이미지를 읽는 동안 지우거나 더한 사진까지 세도록 최신 목록을 봅니다.
  const latest = React.useRef(photos);
  React.useEffect(() => { latest.current = photos; });
  const add = async (files: File[]) => {
    if (!files.length) return;
    setProblem("");
    setChecking(true);
    const checked = await Promise.all(files.map(readable));
    setChecking(false);
    const fresh = files.filter((file, index) => checked[index] && !latest.current.some((photo) => same(photo, file)));
    const broken = files.filter((_, index) => !checked[index]);
    if (latest.current.length + fresh.length > photoLimit.count) {
      setProblem(`사진은 ${photoLimit.count}장까지 추가할 수 있습니다. 새로 고른 사진은 추가하지 않았습니다.`);
      return;
    }
    if (broken.length) setProblem(`이미지로 읽을 수 없는 파일을 제외했습니다: ${broken.map((file) => file.name).join(", ")}`);
    if (!fresh.length) return;
    const added = fresh.map((file) => ({ id: `new-${(sequence += 1)}`, name: file.name, file }));
    onChange((current) => [...current, ...added]);
  };
  return (
    <div className="app-stack qc-photo-field">
      <FileUpload ref={input} label={label} required={required} multiple files={empty} triggerLabel="사진 추가" accept={photoLimit.accept}
        maxSizeBytes={photoLimit.bytes} invalidFileBehavior="keep" disabled={disabled} error={problem || error}
        helperText={`${helperText} JPG, PNG, WebP를 한 장에 ${photoLimit.bytes / 1024 / 1024}MB, ${photoLimit.count}장까지 추가합니다.`}
        onFilesChange={(files) => void add(files)} onInvalidFiles={() => setProblem("")} />
      <p className="app-hidden" role="status">{checking ? "사진을 확인하고 있습니다." : `${label} ${photos.length}장`}</p>
      <PhotoList label={label} photos={photos} disabled={disabled} onRemove={(photo) => {
        setProblem("");
        onChange((current) => current.filter((item) => item.id !== photo.id));
        // 누른 삭제 버튼이 사라지므로 사진을 다시 고를 수 있는 곳에서 이어 갑니다.
        input.current?.focus();
      }} />
    </div>
  );
}
