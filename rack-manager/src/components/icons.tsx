const STROKE_PROPS = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export function CloseIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" strokeWidth={2} {...STROKE_PROPS}>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export function RemoveIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" strokeWidth={2} {...STROKE_PROPS}>
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  );
}

export function SearchIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" strokeWidth={2} {...STROKE_PROPS}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

export function CopyIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" strokeWidth={2} {...STROKE_PROPS}>
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

export function RackIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" strokeWidth={1.5} {...STROKE_PROPS}>
      <rect x="4" y="2" width="12" height="16" rx="2" />
      <line x1="7" y1="6" x2="13" y2="6" />
      <line x1="7" y1="10" x2="13" y2="10" />
      <line x1="7" y1="14" x2="13" y2="14" />
    </svg>
  );
}

export function DevicesIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" strokeWidth={1.5} {...STROKE_PROPS}>
      <rect x="2" y="4" width="16" height="5" rx="1.5" />
      <rect x="2" y="11" width="16" height="5" rx="1.5" />
      <line x1="5" y1="6.5" x2="5.01" y2="6.5" />
      <line x1="5" y1="13.5" x2="5.01" y2="13.5" />
    </svg>
  );
}

export function GamesIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" strokeWidth={1.5} {...STROKE_PROPS}>
      <path d="M7.5 4.5C5.5 5 4 6.5 3 9c-1 2.5-1.5 5.5-1 7.5.4 1.5 1.5 2.5 3 2 1.2-.4 2-1.5 3-3.5l1.5-3h5l1.5 3c1 2 1.8 3.1 3 3.5 1.5.5 2.6-.5 3-2 .5-2 0-5-1-7.5-1-2.5-2.5-4-4.5-4.5C14.5 4 13 4 12 4s-2.5 0-4.5.5Z" />
      <circle cx="8.5" cy="10" r="1.5" />
      <circle cx="15.5" cy="10" r="1.5" />
    </svg>
  );
}

export function ComponentsIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" strokeWidth={1.5} {...STROKE_PROPS}>
      <rect x="5" y="5" width="10" height="10" rx="1" />
      <line x1="8" y1="2" x2="8" y2="5" />
      <line x1="12" y1="2" x2="12" y2="5" />
      <line x1="8" y1="15" x2="8" y2="18" />
      <line x1="12" y1="15" x2="12" y2="18" />
      <line x1="2" y1="8" x2="5" y2="8" />
      <line x1="2" y1="12" x2="5" y2="12" />
      <line x1="15" y1="8" x2="18" y2="8" />
      <line x1="15" y1="12" x2="18" y2="12" />
    </svg>
  );
}

export function SunIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" strokeWidth={1.5} {...STROKE_PROPS}>
      <circle cx="9" cy="9" r="4" />
      <line x1="9" y1="1" x2="9" y2="3" /><line x1="9" y1="15" x2="9" y2="17" />
      <line x1="1" y1="9" x2="3" y2="9" /><line x1="15" y1="9" x2="17" y2="9" />
      <line x1="3.34" y1="3.34" x2="4.75" y2="4.75" /><line x1="13.25" y1="13.25" x2="14.66" y2="14.66" />
      <line x1="3.34" y1="14.66" x2="4.75" y2="13.25" /><line x1="13.25" y1="4.75" x2="14.66" y2="3.34" />
    </svg>
  );
}

export function MoonIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" strokeWidth={1.5} {...STROKE_PROPS}>
      <path d="M16 11.37A7 7 0 1 1 6.63 2a5.5 5.5 0 0 0 9.37 9.37z" />
    </svg>
  );
}

export function SettingsIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" strokeWidth={1.5} {...STROKE_PROPS}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

export function LogoIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="white">
      <path d="M4 14V2h5a3.5 3.5 0 0 1 .5 6.96L13 14h-2.8l-3.1-4.8H6.5V14H4Zm2.5-7h2.3a1.5 1.5 0 0 0 0-3H6.5v3Z" />
    </svg>
  );
}
