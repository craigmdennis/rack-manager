import type { CSSProperties, ReactNode, Ref, UIEventHandler } from 'react';
import { ScrollArea } from 'radix-ui';

interface ScrollPaneProps {
  children: ReactNode;
  style?: CSSProperties;
  viewportRef?: Ref<HTMLDivElement>;
  onScroll?: UIEventHandler<HTMLDivElement>;
}

/** A vertical scroll area with the app's thin scrollbar. It fills its flex parent. */
export function ScrollPane({ children, style, viewportRef, onScroll }: ScrollPaneProps) {
  return (
    <ScrollArea.Root className="flex-1 min-h-0" style={style}>
      <ScrollArea.Viewport ref={viewportRef} className="h-full w-full" onScroll={onScroll}>
        {children}
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" className="flex touch-none select-none p-0.5 transition-colors w-2.5 hover:bg-bg-secondary">
        <ScrollArea.Thumb className="relative flex-1 rounded-full bg-border-primary" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
}
