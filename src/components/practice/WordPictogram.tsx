import type { WordIconId } from '@/types/kotha-boli';

interface WordPictogramProps {
  iconId: WordIconId;
  label: string;
}

export function WordPictogram({ iconId, label }: WordPictogramProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      width="112"
      height="112"
      role="img"
      aria-label={label}
      className="size-24 sm:size-28 text-primary"
      fill="none"
    >
      <rect width="120" height="120" rx="20" className="fill-secondary" />
      {iconId === 'rice' ? (
        <g stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 64h72c0 19-15 32-36 32S24 83 24 64Z" fill="#FFFFFF" />
          <path d="M32 64c4-15 15-22 28-22s24 7 28 22" fill="#FFFFFF" />
          <path d="M44 26c-2 5 2 8 0 12M60 22c-2 5 2 8 0 12M76 26c-2 5 2 8 0 12" />
        </g>
      ) : null}
      {iconId === 'water' ? (
        <g stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M36 28h48l-6 64a6 6 0 0 1-6 5H48a6 6 0 0 1-6-5l-6-64Z" fill="#FFFFFF" />
          <path d="M39 54c8-4 14 4 21 0s13 4 21 0" />
          <path d="M60 66c6 8 9 13 9 17a9 9 0 0 1-18 0c0-4 3-9 9-17Z" className="fill-secondary" />
        </g>
      ) : null}
      {iconId === 'medicine' ? (
        <g stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="36" y="34" width="48" height="60" rx="10" fill="#FFFFFF" />
          <rect x="42" y="22" width="36" height="12" rx="4" fill="#FFFFFF" />
          <path d="M60 52v24M48 64h24" />
        </g>
      ) : null}
      {iconId === 'rickshaw' ? (
        <g stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="34" cy="82" r="13" fill="#FFFFFF" />
          <circle cx="86" cy="82" r="13" fill="#FFFFFF" />
          <path d="M34 82l18-24h20l14 24" />
          <path d="M44 58V34h26c6 0 10 8 8 24H44Z" fill="#FFFFFF" />
          <path d="M74 44h12l4-8" />
        </g>
      ) : null}
      {iconId === 'glass' ? (
        <g stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M38 26h44l-6 68H44l-6-68Z" fill="#FFFFFF" />
          <path d="M41 52h38" />
        </g>
      ) : null}
    </svg>
  );
}
