import * as React from "react";
import { IconButton, Popover, Segmented } from "@idenflu/idf-ui-react";
import { LineHeightIcon } from "@idenflu/idf-ui-react/icons";
import type { ScreenDensity } from "@idenflu/idf-ui-react/theme";

type DensityProps = { values: { controlHeight: number; spacing: number } };

const options: { value: ScreenDensity; label: string }[] = [
  { value: "compact", label: "조밀" },
  { value: "default", label: "기본" },
  { value: "comfortable", label: "여유" },
];

/**
 * The density of the documentation, shared by the top bar and 화면 조정. It sets the control height
 * and spacing of 화면 조정, so areas with their own data-screen-density or theme keep theirs.
 */
export function DensityField({ values }: DensityProps) {
  const { controlHeight, spacing } = values;
  const density = window.IdenfluPreferences.density();
  return (
    <div className="site-density">
      <Segmented
        className="site-density-choices"
        label="문서 화면 밀도"
        options={options}
        value={density ?? ""}
        onValueChange={(value) => window.IdenfluPreferences.setDensity(value as ScreenDensity)}
      />
      <p>
        {density
          ? "문서와 예제의 컨트롤 높이와 여백을 함께 바꿉니다."
          : `직접 조정한 값(높이 ${controlHeight}px, 여백 ${spacing}%)을 쓰고 있습니다. 밀도를 고르면 두 값을 바꿉니다.`}
      </p>
    </div>
  );
}

function DensityPanel({ values }: DensityProps) {
  const panel = React.useRef<HTMLDivElement>(null);
  const [unsaved, setUnsaved] = React.useState(false);
  React.useEffect(() => {
    // Start on the current choice, or on the first one after a manual adjustment.
    const buttons = panel.current?.querySelectorAll("button");
    ([...(buttons ?? [])].find((button) => button.ariaPressed === "true") ?? buttons?.[0])?.focus({ preventScroll: true });
    const update = (event: Event) => {
      const { reason, saved } = (event as CustomEvent<{ reason: string; saved: boolean }>).detail;
      setUnsaved(reason === "set" && !saved);
    };
    document.addEventListener("preferenceschange", update);
    return () => document.removeEventListener("preferenceschange", update);
  }, []);
  return (
    <div ref={panel}>
      <DensityField values={values} />
      <p className="site-density-status" role="status">{unsaved && "저장할 수 없어 현재 화면에만 적용됩니다."}</p>
    </div>
  );
}

export function DensityControl({ values }: DensityProps) {
  const [open, setOpen] = React.useState(false);
  return (
    <Popover
      label="문서 화면 밀도"
      placement="bottom-end"
      open={open}
      onOpenChange={setOpen}
      classNames={{ popup: "site-density-popup" }}
      trigger={
        <IconButton type="button" className="site-density-open" label="화면 밀도" tooltip tooltipPlacement="bottom">
          <LineHeightIcon />
        </IconButton>
      }
    >
      {open && <DensityPanel values={values} />}
    </Popover>
  );
}
