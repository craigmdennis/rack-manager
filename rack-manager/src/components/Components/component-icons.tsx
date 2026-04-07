import type { ReactNode } from 'react';

const ICON_PROPS = { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

const ICONS: Record<string, ReactNode> = {
  cpu: (
    <svg {...ICON_PROPS}>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <rect x="9" y="9" width="6" height="6" rx="1" />
      <line x1="9" y1="1" x2="9" y2="4" /><line x1="15" y1="1" x2="15" y2="4" />
      <line x1="9" y1="20" x2="9" y2="23" /><line x1="15" y1="20" x2="15" y2="23" />
      <line x1="1" y1="9" x2="4" y2="9" /><line x1="1" y1="15" x2="4" y2="15" />
      <line x1="20" y1="9" x2="23" y2="9" /><line x1="20" y1="15" x2="23" y2="15" />
    </svg>
  ),
  gpu: (
    <svg {...ICON_PROPS}>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <circle cx="7" cy="12" r="2" />
      <line x1="12" y1="9" x2="12" y2="15" />
      <line x1="16" y1="9" x2="16" y2="15" />
      <line x1="19" y1="9" x2="19" y2="15" />
      <line x1="6" y1="4" x2="6" y2="6" /><line x1="10" y1="4" x2="10" y2="6" />
    </svg>
  ),
  ram: (
    <svg {...ICON_PROPS}>
      <rect x="2" y="6" width="20" height="12" rx="1" />
      <line x1="6" y1="6" x2="6" y2="2" />
      <line x1="10" y1="6" x2="10" y2="2" />
      <line x1="14" y1="6" x2="14" y2="2" />
      <line x1="18" y1="6" x2="18" y2="2" />
      <rect x="5" y="10" width="3" height="4" rx="0.5" />
      <rect x="10.5" y="10" width="3" height="4" rx="0.5" />
      <rect x="16" y="10" width="3" height="4" rx="0.5" />
    </svg>
  ),
  motherboard: (
    <svg {...ICON_PROPS}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <rect x="6" y="6" width="5" height="5" rx="1" />
      <rect x="14" y="13" width="4" height="4" rx="0.5" />
      <line x1="6" y1="15" x2="10" y2="15" />
      <line x1="6" y1="17" x2="10" y2="17" />
      <circle cx="16" cy="8" r="1.5" />
    </svg>
  ),
  psu: (
    <svg {...ICON_PROPS}>
      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
    </svg>
  ),
  cooler: (
    <svg {...ICON_PROPS}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 1v4M12 19v4M1 12h4M19 12h4" />
      <path d="M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" />
    </svg>
  ),
  storage: (
    <svg {...ICON_PROPS}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="1" />
      <line x1="3" y1="8" x2="6" y2="8" />
    </svg>
  ),
};

const FALLBACK = (
  <svg {...ICON_PROPS}>
    <rect x="5" y="5" width="14" height="14" rx="2" />
    <line x1="9" y1="2" x2="9" y2="5" /><line x1="15" y1="2" x2="15" y2="5" />
    <line x1="9" y1="19" x2="9" y2="22" /><line x1="15" y1="19" x2="15" y2="22" />
    <line x1="2" y1="9" x2="5" y2="9" /><line x1="2" y1="15" x2="5" y2="15" />
    <line x1="19" y1="9" x2="22" y2="9" /><line x1="19" y1="15" x2="22" y2="15" />
  </svg>
);

export function getComponentTypeIcon(type: string): ReactNode {
  return ICONS[type.toLowerCase()] || FALLBACK;
}
