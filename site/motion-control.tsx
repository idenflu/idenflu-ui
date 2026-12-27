import * as React from "react";
import { Segmented } from "@idenflu/idf-ui-react";
import { motionNames, type Motion } from "./motion";

const options = Object.entries(motionNames).map(([value, label]) => ({ value, label }));
const descriptions = {
  none: "전환과 반복 애니메이션을 끕니다. 로딩 상태는 계속 표시합니다.",
  quick: "화면 전환 시간을 기본의 절반으로 줄입니다.",
  smooth: "기본 전환 시간을 사용합니다.",
};

const reducedQuery = "(prefers-reduced-motion: reduce)";

export function useReducedMotion() {
  const [reduced, setReduced] = React.useState(() => typeof matchMedia === "function" && matchMedia(reducedQuery).matches);
  React.useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const media = matchMedia(reducedQuery);
    const update = () => setReduced(media.matches);
    media.addEventListener("change", update);
    update();
    return () => media.removeEventListener("change", update);
  }, []);
  return reduced;
}

export function MotionControl({ motion = "smooth", onChange }: {
  motion?: Motion;
  onChange: (change: { motion: Motion }) => void;
}) {
  const reduced = useReducedMotion();
  const hint = React.useId();
  return (
    <fieldset className="site-motion" data-motion={motion} aria-describedby={hint}>
      <legend>모션 설정</legend>
      <Segmented label="모션" size="sm" options={options} value={motion}
        onValueChange={(value) => onChange({ motion: value as Motion })} />
      <p id={hint} className="site-caption" role="status">
        {reduced ? "운영체제의 움직임 줄이기가 켜져 있어 선택을 저장해도 모션은 꺼집니다." : descriptions[motion]}
      </p>
    </fieldset>
  );
}
