import type { ReactNode } from 'react';
import { CloseIcon } from './icons';
import { ScrollPane } from './ScrollPane';

interface DetailPanelProps {
  open: boolean;
  /** Skips the slide, for a change of view. */
  suppressAnimation?: boolean;
  title: string;
  /** Shown under the title in the desktop header. */
  subtitle?: ReactNode;
  /** What the panel shows, for the close button's label: "device", "game". */
  noun: string;
  onClose: () => void;
  className?: string;
  /** A row between the header and the scrolling content. */
  tabs?: ReactNode;
  /** Stays visible below the scrolling content. */
  footer?: ReactNode;
  children: ReactNode;
}

/**
 * The panel every detail view opens in: a sheet from the bottom on a phone, a 440px column at the
 * right edge on a desktop. The header and the footer stay in place while the content scrolls.
 */
export function DetailPanel({ open, suppressAnimation, title, subtitle, noun, onClose, className = '', tabs, footer, children }: DetailPanelProps) {
  return (
    <>
      {/* Mobile overlay */}
      {open && <div className="fixed inset-0 bg-black/40 z-50 md:hidden animate-fade-in" onClick={onClose} />}
      <div
        className={`fixed z-50 inset-x-0 bottom-0 h-[85vh] rounded-t-2xl md:inset-y-0 md:right-0 md:left-auto md:bottom-auto md:w-110 md:h-full md:rounded-none bg-bg-card md:shadow-[-4px_0_24px_rgba(0,0,0,0.15)] md:border-l md:border-border-primary flex flex-col ${
          suppressAnimation
            ? open ? '' : 'hidden'
            : open
              ? 'animate-slide-up md:animate-slide-in-right'
              : 'translate-y-full md:translate-y-0 md:translate-x-[calc(100%+32px)]'
        } ${!open && !suppressAnimation ? 'pointer-events-none' : ''} ${className}`}
        role="complementary"
        aria-label={title}
      >
        {open && (
          <>
            {/* Mobile handle */}
            <div className="flex items-center justify-center px-4 pt-3 pb-2 shrink-0 relative md:hidden">
              <div className="w-9 h-1 rounded-full bg-text-faint" />
            </div>
            {/* Desktop header */}
            <div className="hidden md:flex items-center justify-between px-5 h-14 shrink-0 border-b border-border-secondary">
              <div>
                <span className="text-sm font-semibold text-text-primary">{title}</span>
                {subtitle}
              </div>
              <button type="button" aria-label={`Close ${noun} details`} className="w-8 h-8 text-text-muted flex items-center justify-center rounded-lg hover:text-text-primary hover:bg-bg-secondary transition-colors" onClick={onClose}><CloseIcon /></button>
            </div>
            {/* Mobile close */}
            <button type="button" aria-label={`Close ${noun} details`} className="md:hidden absolute top-1.5 right-3 w-9 h-9 text-text-muted flex items-center justify-center z-10 hover:text-text-primary transition-colors" onClick={onClose}><CloseIcon size={20} /></button>
            {tabs}
            <ScrollPane>{children}</ScrollPane>
            {footer && <div className="px-5 py-3 shrink-0 border-t border-border-secondary bg-bg-card space-y-2">{footer}</div>}
          </>
        )}
      </div>
    </>
  );
}
