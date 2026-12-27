import * as React from "react";
import { Card, Segmented } from "@idenflu/idf-ui-react";
import { surfaceNames, strengthNames, type SurfaceSettings } from "./surface";

const styles = Object.keys(surfaceNames) as (keyof typeof surfaceNames)[];
const strengths = Object.entries(strengthNames).map(([value, label]) => ({ value, label }));

export function SurfaceControl({ settings, onChange }: {
  settings: SurfaceSettings;
  onChange: (change: SurfaceSettings) => void;
}) {
  const name = React.useId();
  const { surfaceStyle = "outline", shadowStrength = "medium" } = settings;
  return (
    <fieldset className="site-surface">
      <legend>표면 스타일</legend>
      <div className="site-surface-options">
        {styles.map((style) => (
          <div className="site-surface-option" key={style}>
            <Card aria-hidden="true" className="site-surface-sample"
              variant={style === "flat" ? "fill" : style} shadowStrength={shadowStrength} />
            <label>
              <input type="radio" name={name} value={style} checked={style === surfaceStyle}
                onChange={() => onChange({ surfaceStyle: style })} />
              {surfaceNames[style]}
            </label>
          </div>
        ))}
      </div>
      {surfaceStyle === "shadow" && (
        <div className="site-surface-strength">
          <span aria-hidden="true">그림자 강도</span>
          <Segmented className="site-surface-strength-options" label="그림자 강도" size="sm" value={shadowStrength} options={strengths}
            onValueChange={(value) => onChange({ shadowStrength: value as keyof typeof strengthNames })} />
        </div>
      )}
    </fieldset>
  );
}
