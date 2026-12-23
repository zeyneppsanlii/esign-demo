export function SignatureScene() {
  return (
    <svg className="scene" viewBox="0 0 320 260" aria-hidden="true" focusable="false">
      <g className="scene-float">
        <rect className="paper-back" x="74" y="30" width="160" height="204" rx="4" />
        <rect className="paper" x="58" y="18" width="160" height="204" rx="4" />
        <path className="ink-line" d="M78 50h82M78 70h118M78 86h104M78 102h118M78 118h70" />
        <path className="rule-line" d="M78 180h104" />
        <path
          className="signature"
          pathLength="1"
          d="M82 172c8-26 18-30 18-12s-12 24-4 14 14-20 20-14-2 16 8 10 10-14 16-10 2 12 12 8 12-12 22-14"
        />
      </g>
      <g className="seal">
        <circle className="seal-ring" cx="228" cy="184" r="42" />
        <circle className="seal-inner" cx="228" cy="184" r="32" />
        <path className="seal-check" pathLength="1" d="M212 185l11 11 22-23" />
      </g>
    </svg>
  );
}
