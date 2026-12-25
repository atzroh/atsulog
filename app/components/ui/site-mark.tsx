import { useId } from "react";

/**
 * The site icon in the text colour. Drawn here because app/icon.svg turns white
 * in dark mode, which this always-white site has no background for. The shapes
 * are the same as there.
 */
export function SiteMark({ className }: { className?: string }) {
  const maskId = useId();

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <mask id={maskId}>
        <circle cx="32" cy="32" r="29" fill="#fff" />
        <path
          d="M32 14L50.76 46.5H43.55L32 26.5L20.45 46.5H13.24Z"
          fill="#000"
        />
      </mask>
      <g mask={`url(#${maskId})`} fill="currentColor">
        <path d="M0 0H50.48L13.52 64H0Z" />
        <path d="M50.48 0H64V64H13.52Z" opacity=".55" />
      </g>
    </svg>
  );
}
