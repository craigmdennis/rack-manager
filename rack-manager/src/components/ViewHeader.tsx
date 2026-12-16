import type { CSSProperties, ReactNode } from 'react';
import { SearchInput } from './SearchInput';

/** The buttons of a view header. */
export const headerBtn = 'shrink-0 px-3 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors aria-pressed:border-accent aria-pressed:text-accent';
export const headerPrimaryBtn = 'shrink-0 px-4 py-1.5 bg-accent border-none rounded-full text-white text-[11px] font-semibold hover:opacity-90 transition-opacity';

interface ViewHeaderProps {
  /** What the view shows, such as "12 Games". */
  label: ReactNode;
  /** With onSearchChange, a search box sits beside the label. */
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  /** Buttons, placed at the right. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/** The one header row every view has: label, search, then buttons at the right. 46px tall. */
export function ViewHeader({ label, search = '', onSearchChange, searchPlaceholder, children, className = '', style }: ViewHeaderProps) {
  return (
    <div className={`shrink-0 px-5 pt-4 ${className}`} style={style}>
      <div className="flex h-[30px] items-center gap-2">
        <span className="shrink-0 text-[10px] uppercase tracking-widest text-text-muted font-medium">{label}</span>
        {onSearchChange && <SearchInput value={search} onChange={onSearchChange} placeholder={searchPlaceholder} />}
        <div className="ml-auto flex min-w-0 items-center gap-2">{children}</div>
      </div>
    </div>
  );
}
