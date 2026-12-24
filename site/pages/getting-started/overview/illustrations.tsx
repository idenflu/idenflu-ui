import * as React from "react";

// The grid, layout and finished interface share the same axes.
export function InterfaceLayers() {
  const dots = React.useId();
  return (
    <svg className="overview-layers" viewBox="0 0 416 304" aria-hidden="true">
      <defs>
        <pattern id={dots} width="16" height="16" patternUnits="userSpaceOnUse" x="8" y="8">
          <circle cx="8" cy="8" r="1" fill="currentColor" opacity=".23" />
        </pattern>
      </defs>
      <rect width="416" height="304" fill={`url(#${dots})`} />
      <g stroke="currentColor" fill="none">
        <path d="M10 16h12m-6-6v12M394 16h12m-6-6v12M10 288h12m-6-6v12M394 288h12m-6-6v12" />
        <path d="M32 108v124M240 12v124M384 72v132M176 168v124" strokeDasharray="3 4" />
        <g transform="matrix(1 -.42 1 .42 32 210)">
          <path d="M0 0H208V144H0Z" fill="currentColor" strokeWidth="2" />
          <path d="M32 0v144M64 0v144M96 0v144M128 0v144M160 0v144M192 0v144M0 24h208M0 48h208M0 72h208M0 96h208M0 120h208" stroke="var(--ids-canvas)" opacity=".36" />
        </g>
        <g transform="matrix(1 -.42 1 .42 32 166)" strokeWidth="1.5">
          <path d="M0 0H208V144H0Z" fill="var(--ids-canvas)" />
          <path d="M0 0H208V144H0Z" fill="currentColor" fillOpacity=".1" />
          <path d="M0 32H208M44 32V144M56 44h64v36H56zM132 44h64v36h-64zM56 92h140v40H56z" />
          <path d="M0 80h44M120 80v64M56 112h140" strokeDasharray="4 4" />
        </g>
        <g transform="matrix(1 -.42 1 .42 32 122)" strokeWidth="1.6">
          <path d="M0 0H208V144H0Z" fill="var(--ids-canvas)" />
          <path d="M0 0H44V144H0Z" fill="currentColor" />
          <path d="M10 14h10v10H10zM10 42h24m-24 14h18m-18 14h22m-22 14h15" stroke="var(--ids-canvas)" strokeWidth="3" />
          <path d="M58 20h56" strokeWidth="6" />
          <path d="M162 12h32v16h-32z" fill="currentColor" />
          <path d="M58 44h62v36H58zM132 44h62v36h-62z" fill="currentColor" fillOpacity=".12" />
          <path d="M66 56h34m40 0h34" strokeWidth="3" />
          <path d="M66 68h22m52 0h24" strokeWidth="6" />
          <path d="M58 94h136M58 112h136M58 130h136" opacity=".55" />
          <path d="M62 103h48m-48 18h36m65-18h27m-27 18h27" strokeWidth="4" />
        </g>
      </g>
    </svg>
  );
}

const marks: Record<string, React.ReactNode> = {
  Clarity: <><circle cx="16" cy="16" r="13" /><circle cx="16" cy="16" r="5" fill="currentColor" /></>,
  Restraint: <><path d="M3 3h26v26H3z" /><path d="M3 20h26v9H3z" fill="currentColor" /></>,
  Precision: <><path d="M10 1v30M22 1v30M1 10h30M1 22h30" /><path d="M10 10h12v12H10z" fill="currentColor" /></>,
  Consistency: <path d="M3 3h10v10H3zM19 3h10v10H19zM3 19h10v10H3zM19 19h10v10H19z" />,
  Efficiency: <path d="M2 4l12 12L2 28h7l12-12L9 4zM17 4l12 12-12 12" />,
  Accessibility: <><circle cx="11" cy="16" r="9" /><circle cx="21" cy="16" r="9" /><path d="M16 8.52a9 9 0 0 1 0 14.96 9 9 0 0 1 0-14.96" fill="currentColor" /></>,
};

export function PrincipleMark({ term }: { term: string }) {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      {marks[term]}
    </svg>
  );
}
