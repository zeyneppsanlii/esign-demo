export function SealMark() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="10" r="7" />
      <path d="M8.5 10l2.5 2.5 4.5-5M8 16l-1 6 5-2.5 5 2.5-1-6" />
    </svg>
  );
}

export function DocumentUpload() {
  return (
    <svg className="drop-art" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path d="M14 6h26l12 12v40H14zM40 6v12h12" />
      <path className="drop-arrow" d="M32 48V28M23 37l9-9 9 9" />
    </svg>
  );
}

export function VerdictPass() {
  return (
    <svg className="verdict-art" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <circle pathLength="1" cx="24" cy="24" r="21" />
      <path pathLength="1" d="M14 25l7 7 14-15" />
    </svg>
  );
}

export function VerdictFail() {
  return (
    <svg className="verdict-art" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <circle pathLength="1" cx="24" cy="24" r="21" />
      <path pathLength="1" d="M16 16l16 16M32 16L16 32" />
    </svg>
  );
}
