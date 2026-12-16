import type { ReactNode, Ref } from 'react';
import { ScrollArea } from 'radix-ui';
import { CloseIcon } from './icons';

/** Width of every side panel, in px. The detail panels have the same width (md:w-110). */
export const SIDE_PANEL_W_PX = 440;
/** Duration and easing of the drawer, for content that moves clear of it. Same values as RACK_EASE. */
export const SIDE_PANEL_MOTION = 'duration-[450ms] ease-[cubic-bezier(0.45,0,0.15,1)]';

interface SideDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  count: number;
  /** Something is being dragged that the drawer could receive: it shows a drop zone, and peeks out while closed. */
  armed?: boolean;
  /** The dragged thing would land in the drawer if released now. */
  highlighted?: boolean;
  /** Drop zone text while armed, such as "Drag here to store". */
  dropHint?: string;
  ref?: Ref<HTMLElement>;
  children: ReactNode;
}

/**
 * A drawer that slides over the right edge of a view. Its parent must be `relative overflow-hidden`,
 * and the view moves its own content clear by SIDE_PANEL_W_PX while the drawer is open.
 */
export function SideDrawer({ open, onClose, title, count, armed = false, highlighted = false, dropHint, ref, children }: SideDrawerProps) {
  const dropZone = armed || highlighted;
  return (
    <aside
      ref={ref}
      aria-label={title}
      // inert while closed, so its off-screen items take no focus.
      inert={!open}
      // translate-none while open: any other value would position a dragged item's fixed copy inside the drawer.
      className={`absolute inset-y-0 right-0 z-10 flex flex-col border-l bg-bg-card transition-[translate,border-color] ${SIDE_PANEL_MOTION} ${open ? 'translate-none' : dropZone ? 'translate-x-[calc(100%-2.5rem)]' : 'translate-x-full'} ${highlighted ? 'border-accent' : 'border-border-secondary'}`}
      style={{ width: SIDE_PANEL_W_PX }}
    >
      {/* Same padding and row height as ViewHeader, so the two titles line up. */}
      <div className="flex h-[46px] items-center justify-between px-5 pt-4 shrink-0">
        <h2 className="text-[10px] uppercase tracking-widest text-text-muted font-medium">{title} — {count}</h2>
        <button type="button" aria-label={`Close ${title.toLowerCase()}`} className="text-text-muted hover:text-text-primary focus-visible:outline-2 focus-visible:outline-accent rounded" onClick={onClose}>
          <CloseIcon />
        </button>
      </div>
      <ScrollArea.Root className="flex-1 min-h-0">
        <ScrollArea.Viewport className="h-full w-full">
          <div className="px-5 pt-4 pb-6">{children}</div>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar orientation="vertical" className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary">
          <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
        </ScrollArea.Scrollbar>
      </ScrollArea.Root>
      {/* The drop zone: dashed while something is dragged, filled once a release would land here. */}
      {dropZone && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-1.5 z-10 flex items-end justify-center rounded-lg border-2 border-dashed pb-5 text-[11px] font-medium transition-colors ${highlighted ? 'border-accent bg-accent/10 text-accent' : 'border-text-faint text-text-muted'}`}
        >
          {/* While the closed drawer peeks out, its title reads down the visible strip. */}
          {!open && <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] uppercase tracking-widest [writing-mode:vertical-rl]">{title}</span>}
          {open && (highlighted ? 'Release to drop here' : dropHint)}
        </div>
      )}
    </aside>
  );
}
